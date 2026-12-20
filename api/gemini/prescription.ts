import {z} from 'zod';
import {
  callJsonWithRetry,
  classifyGeminiError,
  ensurePost,
  GEMINI_MODEL,
  getGeminiClient,
  getJsonBody,
  type ApiRequest,
  type ApiResponse,
} from '../_lib/gemini.ts';

const PrescriptionRequestSchema = z.object({
  fileBase64: z.string().min(10).max(6_000_000),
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

export default async function handler(req: ApiRequest, res: ApiResponse): Promise<void> {
  if (!ensurePost(req, res)) return;

  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      code: 'AI_NOT_CONFIGURED',
      error: 'Live medicine scanning needs GEMINI_API_KEY configured in server environment variables.',
    });
    return;
  }

  const parsedBody = PrescriptionRequestSchema.safeParse(getJsonBody(req));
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

    res.status(200).json(result);
  } catch (err) {
    console.error('[api/gemini/prescription] failed:', err instanceof Error ? err.message : err);
    const info = classifyGeminiError(err, 'Medicine / prescription scan unavailable right now.');
    res.status(info.status).json({code: info.code, error: info.error});
  }
}
