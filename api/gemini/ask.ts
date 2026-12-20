import {z} from 'zod';
import {
  classifyGeminiError,
  ensurePost,
  GEMINI_MODEL,
  getGeminiClient,
  getJsonBody,
  LANGUAGE_NAME,
  runWithTimeout,
  type ApiRequest,
  type ApiResponse,
} from '../_lib/gemini.ts';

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

export default async function handler(req: ApiRequest, res: ApiResponse): Promise<void> {
  if (!ensurePost(req, res)) return;

  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      code: 'AI_NOT_CONFIGURED',
      error: 'Live AI Q&A needs GEMINI_API_KEY configured in server environment variables.',
    });
    return;
  }

  const parsedBody = AskRequestSchema.safeParse(getJsonBody(req));
  if (!parsedBody.success) {
    res.status(400).json({code: 'INVALID_REQUEST', error: 'Invalid question request'});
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
      res.status(502).json({code: 'EMPTY_RESPONSE', error: 'Empty AI response'});
      return;
    }
    res.status(200).json({answer});
  } catch (err) {
    console.error('[api/gemini/ask] failed:', err instanceof Error ? err.message : err);
    const info = classifyGeminiError(err, 'AI Q&A unavailable right now.');
    res.status(info.status).json({code: info.code, error: info.error});
  }
}
