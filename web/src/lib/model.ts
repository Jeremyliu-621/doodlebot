import { anthropic } from '@ai-sdk/anthropic';
import { google } from '@ai-sdk/google';
import { generateText } from 'ai';

type Model = Parameters<typeof generateText>[0]['model'];

// Uses Gemini if GOOGLE_GENERATIVE_AI_API_KEY is set (free tier works), else Claude.
// DOODLEBOT_MODEL overrides the first model id. The light Gemini model goes first: it answers in
// a second or two, while the main one is often overloaded on the free tier and stands by instead.
export function pickModels(): Model[] {
  if (process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
    const first = process.env.DOODLEBOT_MODEL ?? 'gemini-flash-lite-latest';
    return [...new Set([first, 'gemini-flash-latest'])].map((id) => google(id));
  }
  if (process.env.ANTHROPIC_API_KEY) return [anthropic(process.env.DOODLEBOT_MODEL ?? 'claude-sonnet-5-5')];
  return [];
}

type Options = Omit<Parameters<typeof generateText>[0], 'model'>;

/**
 * generateText that moves on to the next model when one is down or slow, instead of retrying
 * the same busy model for a minute. `canRetry` says whether trying again is safe: once a tool has
 * changed something, it is not, or the change would happen twice.
 */
export async function generate(opts: Options, canRetry: () => boolean = () => true) {
  const models = pickModels();
  let last: unknown;
  for (const [i, model] of models.entries()) {
    try {
      return await generateText({ ...opts, model, maxRetries: 0, abortSignal: AbortSignal.timeout(25_000) } as Parameters<typeof generateText>[0]);
    } catch (err) {
      last = err;
      if (i === models.length - 1 || !canRetry()) break;
      console.warn('model failed, trying the next one:', err instanceof Error ? err.message.slice(0, 120) : err);
    }
  }
  throw last;
}
