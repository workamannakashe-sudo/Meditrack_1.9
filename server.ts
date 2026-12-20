import 'dotenv/config';
import express, {type Request, type Response} from 'express';
import path from 'path';
import fs from 'fs';
import {fileURLToPath} from 'url';
import {GoogleGenAI} from '@google/genai';
import {z} from 'zod';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Single model constant — verify against current Gemini API docs if updating
const GEMINI_MODEL = 'gemini-helium';
const REQUEST_TIMEOUT_MS = 15000;

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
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

async function runWithTimeout<T>(fn: (signal: AbortSignal) => Promise<T>): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    return await fn(controller.signal);
  } finally {
    clearTimeout(timer);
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

async function callJsonWithRetry<T>(
  ai: GoogleGenAI,
  params: Parameters<GoogleGenAI['interactions']['create']>[0],
  schema: z.ZodType<T>,
): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const interaction = await runWithTimeout((_signal) =>
        ai.interactions.create({
          ...params,
          stream: false,
          store: false,
        }),
      );
      const rawText = 'output_text' in interaction ? interaction.output_text?.trim() ?? '' : '';
      if (!rawText) throw new Error('Empty AI response');
      const parsed: unknown = JSON.parse(rawText);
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
      res.status(503).json({error: 'AI service not configured'});
      return;
    }
    const parsedBody = ExtractRequestSchema.safeParse(req.body);
    if (!parsedBody.success) {
      res.status(400).json({error: 'Invalid extraction request'});
      return;
    }

    const {text, fileBase64, mimeType} = parsedBody.data;
    if (!text && !fileBase64) {
      res.status(400).json({error: 'Provide text or file content'});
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
              text: 'Extract every clinical lab test parameter literally visible in this report.',
            },
          ]
        : `Extract every clinical lab test parameter literally present in this text:\n\n${text}`;

      const result = await callJsonWithRetry(
        ai,
        {
          model: GEMINI_MODEL,
          input: inputContent,
          system_instruction:
            'Extract only values that literally appear in the report. Do not invent, estimate or infer any value. If something is unclear, omit it.',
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
    } catch {
      res.status(502).json({error: 'AI extraction unavailable'});
    }
  });

  app.post('/api/gemini/interpret', async (req: Request, res: Response) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({error: 'AI service not configured'});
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
    } catch {
      res.status(502).json({error: 'AI interpretation unavailable'});
    }
  });

  app.post('/api/gemini/ask', async (req: Request, res: Response) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({error: 'AI service not configured'});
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
      const interaction = await runWithTimeout((_signal) =>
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
    } catch {
      res.status(502).json({error: 'AI Q&A unavailable'});
    }
  });

  app.post('/api/gemini/prescription', async (req: Request, res: Response) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({error: 'AI service not configured'});
      return;
    }
    const parsedBody = PrescriptionRequestSchema.safeParse(req.body);
    if (!parsedBody.success) {
      res.status(400).json({error: 'Invalid prescription image request'});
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
              text: 'Extract the prescription date as YYYY-MM-DD (or null if missing) and any clearly legible medicines, dosage, timings (morning/afternoon/night), mealRelation (before/after/with), and durationDays as a draft for user review.',
            },
          ],
          system_instruction:
            'Extract only values and medicines that are clearly written in the prescription image. Format prescriptionDate strictly as YYYY-MM-DD if visible, else null. If a medicine is unclear, omit the item. Default durationDays to 30 if omitted.',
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
    } catch {
      res.status(502).json({error: 'Prescription scan unavailable'});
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
      app.use(express.static(distPath));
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
