import {GoogleGenAI} from '@google/genai';
import {z} from 'zod';

export const GEMINI_MODEL = 'gemini-helium';
export const REQUEST_TIMEOUT_MS = 28000;

export interface ApiRequest {
  method?: string;
  body?: unknown;
}

export interface ApiResponse {
  setHeader: (name: string, value: string) => void;
  status: (code: number) => ApiResponse;
  json: (payload: unknown) => void;
  end: () => void;
}

export const LANGUAGE_NAME: Record<'en' | 'hi' | 'mr', string> = {
  en: 'English',
  hi: 'simple spoken Hindi (Devanagari script)',
  mr: 'simple spoken Marathi (Devanagari script)',
};

export function getGeminiClient(): GoogleGenAI | null {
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

export function getJsonBody(req: ApiRequest): unknown {
  if (typeof req.body === 'string') {
    try {
      return JSON.parse(req.body);
    } catch {
      return {};
    }
  }
  return req.body ?? {};
}

export function ensurePost(req: ApiRequest, res: ApiResponse): boolean {
  if (req.method === 'OPTIONS') {
    res.setHeader('Allow', 'POST, OPTIONS');
    res.status(204).end();
    return false;
  }
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST, OPTIONS');
    res.status(405).json({code: 'METHOD_NOT_ALLOWED', error: 'Use POST for this endpoint.'});
    return false;
  }
  return true;
}

export async function runWithTimeout<T>(fn: () => Promise<T>): Promise<T> {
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

export function parseJsonFromOutput(rawText: string): unknown {
  const trimmed = rawText.trim();
  const unfenced = trimmed
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  return JSON.parse(unfenced);
}

export function classifyGeminiError(
  err: unknown,
  fallbackMessage: string,
): {status: number; code: string; error: string} {
  const msg = err instanceof Error ? err.message : String(err ?? '');
  const lower = msg.toLowerCase();
  if (
    lower.includes('api_key_invalid') ||
    lower.includes('invalid api key') ||
    lower.includes('permission_denied') ||
    lower.includes('403')
  ) {
    return {
      status: 401,
      code: 'API_KEY_INVALID',
      error:
        'The server Gemini API key is invalid or lacks permission. Please verify GEMINI_API_KEY in your Vercel Environment Variables.',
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

export async function callJsonWithRetry<T>(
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
