import {getGeminiClient, type ApiRequest, type ApiResponse} from './_lib/gemini.ts';

export default function handler(_req: ApiRequest, res: ApiResponse): void {
  const aiReady = Boolean(getGeminiClient());
  res.status(200).json({ok: true, aiConfigured: aiReady});
}
