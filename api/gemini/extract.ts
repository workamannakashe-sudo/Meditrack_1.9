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

const ExtractRequestSchema = z.object({
  text: z.string().max(50000).optional(),
  fileBase64: z.string().max(6_000_000).optional(),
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

export default async function handler(req: ApiRequest, res: ApiResponse): Promise<void> {
  if (!ensurePost(req, res)) return;

  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      code: 'AI_NOT_CONFIGURED',
      error: 'Live AI scanning needs GEMINI_API_KEY configured in server environment variables.',
    });
    return;
  }

  const parsedBody = ExtractRequestSchema.safeParse(getJsonBody(req));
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
    const inputContent =
      fileBase64 && mimeType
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

    res.status(200).json(result);
  } catch (err) {
    console.error('[api/gemini/extract] failed:', err instanceof Error ? err.message : err);
    const info = classifyGeminiError(err, 'AI extraction unavailable right now.');
    res.status(info.status).json({code: info.code, error: info.error});
  }
}
