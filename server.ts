import dotenv from 'dotenv';
import express, {type Request, type Response} from 'express';
import path from 'path';
import fs from 'fs';
import {fileURLToPath} from 'url';
import {GoogleGenAI} from '@google/genai';
import {z} from 'zod';

dotenv.config({path: '.env.local'});
dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Single model constant — verify against current Gemini API docs if updating
const GEMINI_MODEL = 'gemini-helium';
const REQUEST_TIMEOUT_MS = 30000;

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {'User-Agent': 'aistudio-build'},
    },
  });
}

async function runWithTimeout<T>(fn: () => Promise<T>): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      fn(),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error('Request timeout')), REQUEST_TIMEOUT_MS);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

const ExtractRequestSchema = z.object({
  text: z.string().max(50000).optional(),
  fileBase64: z.string().max(14_000_000).optional(),
  mimeType: z.string().max(100).optional(),
});

const ExtractResponseSchema = z.object({
  reportDate: z.string().nullable(),
  labName: z.string().nullable(),
  parameters: z.array(
    z.object({
      name: z.string(),
      value: z.number(),
      unit: z.string(),
      referenceLow: z.number().nullable(),
      referenceHigh: z.number().nullable(),
    }),
  ),
});

const InterpretRequestSchema = z.object({
  parameters: z.array(
    z.object({
      id: z.string(),
      displayName: z.string(),
      value: z.number(),
      unit: z.string(),
      refLow: z.number().nullable(),
      refHigh: z.number().nullable(),
      status: z.enum(['Normal', 'Low', 'High', 'Critical']),
    }),
  ),
  profile: z.object({
    age: z.number(),
    sex: z.enum(['male', 'female', 'other']),
    language: z.enum(['en', 'hi', 'mr']),
  }),
  medicineNames: z.array(z.string()).max(40),
});

const InterpretResponseSchema = z.object({
  summary: z.string(),
  items: z.array(
    z.object({
      id: z.string(),
      explanation: z.string(),
    }),
  ),
  doctorQuestions: z.array(z.string()),
  followUpNote: z.string(),
});

const AskRequestSchema = z.object({
  question: z.string().min(1).max(600),
  language: z.enum(['en', 'hi', 'mr']),
  parameters: z.array(
    z.object({
      displayName: z.string(),
      value: z.number(),
      unit: z.string(),
      status: z.string(),
      indicates: z.string(),
    }),
  ),
});

const PrescriptionRequestSchema = z.object({
  fileBase64: z.string().min(10).max(14_000_000),
  mimeType: z.string().max(100),
});

const PrescriptionResponseSchema = z.object({
  prescriptionDate: z.string().nullable(),
  medicines: z.array(
    z.object({
      name: z.string(),
      dosage: z.string(),
      timings: z.array(z.enum(['morning', 'afternoon', 'night'])),
      mealRelation: z.enum(['before', 'after', 'with']),
      durationDays: z.number(),
    }),
  ),
});

const LANGUAGE_NAME: Record<'en' | 'hi' | 'mr', string> = {
  en: 'English',
  hi: 'simple spoken Hindi (Devanagari script)',
  mr: 'simple spoken Marathi (Devanagari script)',
};

function parseJsonFromOutput(rawText: string): unknown {
  const trimmed = rawText.trim();
  const unfenced = trimmed
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  return JSON.parse(unfenced);
}

function classifyGeminiError(err: unknown, fallbackMessage: string): {
  status: number;
  code: string;
  error: string;
} {
  const msg = err instanceof Error ? err.message : String(err ?? '');
  const lower = msg.toLowerCase();
  if (lower.includes('api_key_invalid') || lower.includes('invalid api key') || lower.includes('permission_denied') || lower.includes('403')) {
    return {
      status: 401,
      code: 'API_KEY_INVALID',
      error: 'The server Gemini API key is invalid or lacks permission. Please verify it in Settings > Secrets.',
    };
  }
  if (lower.includes('resource_exhausted') || lower.includes('429') || lower.includes('quota')) {
    return {
      status: 429,
      code: 'RATE_LIMITED',
      error: 'AI quota limit reached right now. Please try again shortly or enter details manually.',
    };
  }
  if (lower.includes('abort') || lower.includes('timeout')) {
    return {
      status: 504,
      code: 'TIMEOUT',
      error: 'The scan timed out on a slow connection. Try a closer, clearer photo or enter manually.',
    };
  }
  return {
    status: 502,
    code: 'AI_UNAVAILABLE',
    error: fallbackMessage,
  };
}

async function callJsonWithRetry<T>(
  ai: GoogleGenAI,
  params: Parameters<GoogleGenAI['interactions']['create']>[0],
  schema: z.ZodType<T>,
): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const interaction = await runWithTimeout(() =>
        ai.interactions.create({
          ...params,
          stream: false,
          store: false,
        }),
      );
      const rawText = 'output_text' in interaction ? interaction.output_text?.trim() ?? '' : '';
      if (!rawText) throw new Error('Empty AI response');
      const parsed: unknown = parseJsonFromOutput(rawText);
      const validated = schema.safeParse(parsed);
      if (!validated.success) {
        throw new Error('Schema validation failed');
      }
      return validated.data;
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError instanceof Error ? lastError : new Error('AI request failed');
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({limit: '15mb'}));

  app.get('/api/health', (_req: Request, res: Response) => {
    const aiReady = Boolean(getGeminiClient());
    res.json({ok: true, aiConfigured: aiReady});
  });

  app.post('/api/gemini/extract', async (req: Request, res: Response) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        code: 'AI_NOT_CONFIGURED',
        error: 'Live AI scanning needs GEMINI_API_KEY configured in server environment secrets.',
      });
      return;
    }
    const parsedBody = ExtractRequestSchema.safeParse(req.body);
    if (!parsedBody.success) {
      res.status(400).json({code: 'INVALID_REQUEST', error: 'Invalid extraction request'});
      return;
    }

    const {text, fileBase64, mimeType} = parsedBody.data;
    if (!text && !fileBase64) {
      res.status(400).json({code: 'INVALID_REQUEST', error: 'Provide text or file content'});
      return;
    }

    try {
      const inputContent = fileBase64 && mimeType
        ? [
            {
              type: (mimeType === 'application/pdf' ? 'document' : 'image') as 'document' | 'image',
              mime_type: mimeType,
              data: fileBase64,
            },
            {
              type: 'text' as const,
              text: 'Extract every clinical lab test parameter literally visible in this report, including its test name, numeric value, unit, and printed reference low/high range if shown. Also extract the report date (YYYY-MM-DD if visible) and lab name.',
            },
          ]
        : `Extract every clinical lab test parameter literally present in this text:\n\n${text}`;

      const result = await callJsonWithRetry(
        ai,
        {
          model: GEMINI_MODEL,
          input: inputContent,
          system_instruction:
            'Extract only values that literally appear in the report. Do not invent, estimate or infer any value. Format reportDate as YYYY-MM-DD if visible, else null. If a numeric value is unclear, omit that parameter.',
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'object',
              properties: {
                reportDate: {type: ['string', 'null']},
                labName: {type: ['string', 'null']},
                parameters: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      name: {type: 'string'},
                      value: {type: 'number'},
                      unit: {type: 'string'},
                      referenceLow: {type: ['number', 'null']},
                      referenceHigh: {type: ['number', 'null']},
                    },
                    required: ['name', 'value', 'unit', 'referenceLow', 'referenceHigh'],
                  },
                },
              },
              required: ['reportDate', 'labName', 'parameters'],
            },
          },
        },
        ExtractResponseSchema,
      );

      res.json(result);
    } catch (err) {
      console.error('[api/gemini/extract] failed:', err instanceof Error ? err.message : err);
      const info = classifyGeminiError(err, 'AI extraction unavailable right now.');
      res.status(info.status).json({code: info.code, error: info.error});
    }
  });

  app.post('/api/gemini/interpret', async (req: Request, res: Response) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        code: 'AI_NOT_CONFIGURED',
        error: 'Live AI explanations need GEMINI_API_KEY configured in server environment secrets.',
      });
      return;
    }
    const parsedBody = InterpretRequestSchema.safeParse(req.body);
    if (!parsedBody.success) {
      res.status(400).json({error: 'Invalid interpretation request'});
      return;
    }

    const {parameters, profile, medicineNames} = parsedBody.data;
    const langLabel = LANGUAGE_NAME[profile.language];

    const prompt = JSON.stringify({
      patientAge: profile.age,
      patientSex: profile.sex,
      language: langLabel,
      currentMedicineNames: medicineNames,
      ruleEvaluatedParameters: parameters,
    });

    try {
      const result = await callJsonWithRetry(
        ai,
        {
          model: GEMINI_MODEL,
          input: `Explain these rule-evaluated lab results clearly for the patient:\n${prompt}`,
          system_instruction: [
            `Write all fields in ${langLabel}.`,
            'Use a warm tone at a Class-8 reading level.',
            'Max 150 words per abnormal item. Normal items get one short reassuring sentence.',
            'Never diagnose. Never recommend, start, stop, or change any medicine or dose.',
            'Never say a result is "nothing to worry about". State clearly that only a doctor can interpret results.',
            'End summary and followUpNote with a brief educational disclaimer.',
            'Do NOT introduce any numbers other than the exact values or reference limits given in the input JSON.',
          ].join(' '),
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'object',
              properties: {
                summary: {type: 'string'},
                items: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      id: {type: 'string'},
                      explanation: {type: 'string'},
                    },
                    required: ['id', 'explanation'],
                  },
                },
                doctorQuestions: {
                  type: 'array',
                  items: {type: 'string'},
                },
                followUpNote: {type: 'string'},
              },
              required: ['summary', 'items', 'doctorQuestions', 'followUpNote'],
            },
          },
        },
        InterpretResponseSchema,
      );

      res.json(result);
    } catch (err) {
      console.error('[api/gemini/interpret] failed:', err instanceof Error ? err.message : err);
      const info = classifyGeminiError(err, 'AI interpretation unavailable right now.');
      res.status(info.status).json({code: info.code, error: info.error});
    }
  });

  app.post('/api/gemini/ask', async (req: Request, res: Response) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        code: 'AI_NOT_CONFIGURED',
        error: 'Live AI Q&A needs GEMINI_API_KEY configured in server environment secrets.',
      });
      return;
    }
    const parsedBody = AskRequestSchema.safeParse(req.body);
    if (!parsedBody.success) {
      res.status(400).json({error: 'Invalid question request'});
      return;
    }

    const {question, language, parameters} = parsedBody.data;
    const langLabel = LANGUAGE_NAME[language];

    try {
      const interaction = await runWithTimeout(() =>
        ai.interactions.create({
          model: GEMINI_MODEL,
          input: `Report parameters:\n${JSON.stringify(parameters)}\n\nQuestion: ${question}`,
          system_instruction: [
            `Answer in ${langLabel} using ONLY the provided report parameters and their glossary meanings.`,
            'If the user asks for a diagnosis, dosing advice, or whether to start/stop/change a medicine, reply with exactly: "I can\'t advise on that. Please ask your doctor or pharmacist."',
            'Keep the answer warm, concise (max 80 words), and non-diagnostic.',
          ].join(' '),
          store: false,
        }),
      );
      const answer = interaction.output_text?.trim() ?? '';
      if (!answer) {
        res.status(502).json({error: 'Empty AI response'});
        return;
      }
      res.json({answer});
    } catch (err) {
      console.error('[api/gemini/ask] failed:', err instanceof Error ? err.message : err);
      const info = classifyGeminiError(err, 'AI Q&A unavailable right now.');
      res.status(info.status).json({code: info.code, error: info.error});
    }
  });

  app.post('/api/gemini/prescription', async (req: Request, res: Response) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        code: 'AI_NOT_CONFIGURED',
        error: 'Live medicine scanning needs GEMINI_API_KEY configured in server environment secrets.',
      });
      return;
    }
    const parsedBody = PrescriptionRequestSchema.safeParse(req.body);
    if (!parsedBody.success) {
      res.status(400).json({code: 'INVALID_REQUEST', error: 'Invalid prescription image request'});
      return;
    }

    const {fileBase64, mimeType} = parsedBody.data;
    try {
      const result = await callJsonWithRetry(
        ai,
        {
          model: GEMINI_MODEL,
          input: [
            {
              type: 'image',
              mime_type: mimeType,
              data: fileBase64,
            },
            {
              type: 'text',
              text: 'Inspect this image. It may be either (a) a doctor prescription OR (b) a medicine strip, tablet blister pack, box, bottle, or syrup label. Extract the clearly legible medicine name(s), dosage/strength (e.g. 500mg, 650mg, 5ml, 1 tablet), timings (morning/afternoon/night), mealRelation (before/after/with), durationDays, and prescriptionDate as YYYY-MM-DD (or null if not printed) as a draft for user review.',
            },
          ],
          system_instruction:
            'Extract only medicines that are clearly visible in the image (either on a written prescription or printed on medicine packaging/strip/bottle/box). For packaging without schedule directions, use timings: ["morning"], mealRelation: "after", durationDays: 30 as editable draft defaults. Format prescriptionDate strictly as YYYY-MM-DD if visible, else null. If a medicine name is unreadable, omit it.',
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'object',
              properties: {
                prescriptionDate: {type: ['string', 'null']},
                medicines: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      name: {type: 'string'},
                      dosage: {type: 'string'},
                      timings: {
                        type: 'array',
                        items: {type: 'string', enum: ['morning', 'afternoon', 'night']},
                      },
                      mealRelation: {type: 'string', enum: ['before', 'after', 'with']},
                      durationDays: {type: 'number'},
                    },
                    required: ['name', 'dosage', 'timings', 'mealRelation', 'durationDays'],
                  },
                },
              },
              required: ['prescriptionDate', 'medicines'],
            },
          },
        },
        PrescriptionResponseSchema,
      );

      res.json(result);
    } catch (err) {
      console.error('[api/gemini/prescription] failed:', err instanceof Error ? err.message : err);
      const info = classifyGeminiError(err, 'Medicine / prescription scan unavailable right now.');
      res.status(info.status).json({code: info.code, error: info.error});
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const {createServer: createViteServer} = await import('vite');
    const vite = await createViteServer({
      server: {middlewareMode: true},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(
        express.static(distPath, {
          setHeaders: (res, filePath) => {
            if (filePath.toLowerCase().endsWith('.apk')) {
              res.setHeader('Content-Type', 'application/vnd.android.package-archive');
              res.setHeader(
                'Content-Disposition',
                `attachment; filename="${path.basename(filePath)}"`,
              );
            }
          },
        }),
      );
      app.get('*', (_req: Request, res: Response) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  const port = Number(process.env.PORT ?? 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`MediTrack Lite server running on http://localhost:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
