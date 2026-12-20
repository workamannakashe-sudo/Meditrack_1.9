import {z} from 'zod';
import {
  callJsonWithRetry,
  classifyGeminiError,
  ensurePost,
  GEMINI_MODEL,
  getGeminiClient,
  getJsonBody,
  LANGUAGE_NAME,
  type ApiRequest,
  type ApiResponse,
} from '../_lib/gemini.ts';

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

export default async function handler(req: ApiRequest, res: ApiResponse): Promise<void> {
  if (!ensurePost(req, res)) return;

  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      code: 'AI_NOT_CONFIGURED',
      error: 'Live AI explanations need GEMINI_API_KEY configured in server environment variables.',
    });
    return;
  }

  const parsedBody = InterpretRequestSchema.safeParse(getJsonBody(req));
  if (!parsedBody.success) {
    res.status(400).json({code: 'INVALID_REQUEST', error: 'Invalid interpretation request'});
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

    res.status(200).json(result);
  } catch (err) {
    console.error('[api/gemini/interpret] failed:', err instanceof Error ? err.message : err);
    const info = classifyGeminiError(err, 'AI interpretation unavailable right now.');
    res.status(info.status).json({code: info.code, error: info.error});
  }
}
