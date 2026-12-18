// Runs the action for a doodle.
//
// 1. If an app the doodle needs is not connected for this user, return a Composio connect link for it.
// 2. Otherwise let the model (Gemini or Claude) fill in the tools' arguments (and look things up first, if the
//    action needs to find "your next meeting"), then run the tools through Composio. One doodle can touch
//    several apps; the reply lists which tools ran and whether each worked.
// 3. Actions marked `ask` stop before the tool runs and return what they would do. The
//    page shows it, and a second request with `confirm` runs exactly those arguments.

import { anthropic } from '@ai-sdk/anthropic';
import { google } from '@ai-sdk/google';
import { Composio } from '@composio/core';
import { VercelProvider } from '@composio/vercel';
import { generateText, stepCountIs, type ToolSet } from 'ai';
import { z } from 'zod';
import { ACTIONS, APPS, toolkitOf } from '@/lib/actions';

// Created on first request, so builds and previews without keys still work.
let client: Composio<VercelProvider> | undefined;
const getComposio = () => (client ??= new Composio({ provider: new VercelProvider() }));
// Uses Gemini if GOOGLE_GENERATIVE_AI_API_KEY is set (free tier works), else Claude.
// DOODLEBOT_MODEL overrides the model id.
function pickModel() {
  if (process.env.GOOGLE_GENERATIVE_AI_API_KEY) return google(process.env.DOODLEBOT_MODEL ?? 'gemini-flash-latest');
  if (process.env.ANTHROPIC_API_KEY) return anthropic(process.env.DOODLEBOT_MODEL ?? 'claude-sonnet-5-5');
  return null;
}

const Body = z.object({
  userId: z.string().min(8).max(64),
  label: z.string(),
  note: z.string().max(300).optional(),
  timezone: z.string().max(64).default('UTC'),
  confirm: z.object({ tool: z.string(), args: z.record(z.string(), z.unknown()) }).optional(),
});

export type Ran = { tool: string; ok: boolean };
export type ActResponse =
  | { kind: 'said'; text: string; ran?: Ran[] }
  | { kind: 'connect'; url: string; toolkit: string }
  | { kind: 'confirm'; text: string; tool: string; args: Record<string, unknown> }
  | { kind: 'error'; text: string };

const reply = (r: ActResponse, status = 200) => Response.json(r, { status });

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return reply({ kind: 'error', text: 'bad request' }, 400);
  const { userId, label, note, timezone, confirm } = parsed.data;
  const action = ACTIONS[label];
  if (!action) return reply({ kind: 'error', text: `no action for ${label}` }, 400);
  if (!action.tools?.length) return reply({ kind: 'said', text: `i'll ${action.says}.` });

  const model = pickModel();
  if (!process.env.COMPOSIO_API_KEY || !model) {
    return reply({ kind: 'error', text: 'this doodlebot has no keys yet. see .env.example' }, 503);
  }
  const composio = getComposio();

  try {
    // Every app this doodle touches that needs a login must be connected first.
    const kits = [...new Set([...action.tools, ...(action.uses ?? [])].map(toolkitOf))];
    const needLogin = kits.filter((k) => APPS.find((a) => a.toolkit === k)?.login !== false);
    if (needLogin.length) {
      const connected = await composio.connectedAccounts.list({ userIds: [userId], toolkitSlugs: needLogin, statuses: ['ACTIVE'] });
      const have = new Set(connected.items.map((c) => c.toolkit.slug));
      const missing = needLogin.find((k) => !have.has(k));
      if (missing) {
        const link = await composio.toolkits.authorize(userId, missing);
        return reply({ kind: 'connect', url: link.redirectUrl ?? '', toolkit: missing });
      }
    }

    // The user said yes: run exactly what they saw, and only a tool this doodle allows.
    if (confirm) {
      if (!action.ask || !action.tools.includes(confirm.tool)) return reply({ kind: 'error', text: 'that is not what this doodle does' }, 400);
      const res = await composio.tools.execute(confirm.tool, {
        userId,
        arguments: confirm.args,
        dangerouslySkipVersionCheck: true,
      });
      return reply(
        res.successful
          ? { kind: 'said', text: 'done ✓', ran: [{ tool: confirm.tool, ok: true }] }
          : { kind: 'error', text: res.error ?? 'that did not work' },
      );
    }

    const tools = (await composio.tools.get(userId, { tools: [...action.tools, ...(action.uses ?? [])] })) as ToolSet;

    // Record what each of this doodle's tools did, so the page can say which apps it reached.
    // For `ask` actions, record the call instead of running it.
    const ran: Ran[] = [];
    let planned: { tool: string; args: Record<string, unknown> } | undefined;
    for (const name of action.tools) {
      const t = tools[name];
      if (!t?.execute) continue;
      const run = t.execute.bind(t);
      tools[name] = {
        ...t,
        execute: async (args: Record<string, unknown>, opts: Parameters<typeof run>[1]) => {
          if (action.ask) {
            planned = { tool: name, args };
            return { status: 'waiting for the user to confirm. do not call this tool again.' };
          }
          const out = await run(args, opts);
          const ok = !(out && typeof out === 'object' && 'successful' in out && out.successful === false);
          ran.push({ tool: name, ok });
          return out;
        },
      };
    }

    const now = new Date().toLocaleString('en-US', { timeZone: timezone, dateStyle: 'full', timeStyle: 'short' });
    const result = await generateText({
      model,
      tools,
      stopWhen: stepCountIs(5),
      system: [
        'You are doodlebot. The user drew a doodle, and each doodle means one small action in their apps.',
        `The user drew: ${label}. That means: ${action.says}.`,
        `Do it with ${action.tools.join(' and ')}. Call each of those once. Use other tools only to look up what you need first.`,
        `It is ${now} in ${timezone}. Use that timezone for any time you set.`,
        'Pick sensible defaults (title, time, length) instead of asking questions.',
        action.ask
          ? 'Call the tool once. Then, in one short line, say exactly what it will do (which event, when, to whom) so the user can confirm.'
          : 'After the tools run, reply in one short, playful line, lowercase, that says what happened. If a tool failed, say which.',
        'Never invent email addresses. If the action needs one and the note has none, draft instead of sending.',
      ].join('\n'),
      prompt: note ? `Note from the user: ${note}` : 'No note. Use defaults.',
    });

    if (action.ask) {
      if (!planned) return reply({ kind: 'said', text: result.text || "couldn't find anything to do that to." });
      return reply({ kind: 'confirm', text: result.text, tool: planned.tool, args: planned.args });
    }
    return reply({ kind: 'said', text: result.text || 'done ✓', ran });
  } catch (err) {
    console.error('act failed', err);
    return reply({ kind: 'error', text: 'something broke. try again?' }, 500);
  }
}
