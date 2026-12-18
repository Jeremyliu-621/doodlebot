// doodlebot over iMessage. Text the bot a drawing (Messages' sketch or handwriting); it guesses the
// doodle with the same model as the website, then runs that doodle's action through the website's
// /api/act route (Composio + Gemini). Risky doodles ask you to reply "yes" first.
import { createHash } from 'node:crypto';
import { Spectrum } from 'spectrum-ts';
import { imessage } from '@spectrum-ts/imessage';
import { ACTIONS, DONE } from '../../web/src/lib/actions.ts';
import { guess } from './see.ts';

// Same shape as ActResponse in web/src/app/api/act/route.ts.
type ActResponse =
  | { kind: 'said'; text: string; ran?: { tool: string; ok: boolean }[] }
  | { kind: 'connect'; url: string; toolkit: string }
  | { kind: 'confirm'; text: string; tool: string; args: Record<string, unknown> }
  | { kind: 'error'; text: string };

const SERVER = process.env.DOODLEBOT_URL ?? 'http://localhost:3456';
const ACT_URL = `${SERVER}/api/act`;
const CHAT_URL = `${SERVER}/api/chat`;
const TIMEZONE = process.env.DOODLEBOT_TIMEZONE ?? Intl.DateTimeFormat().resolvedOptions().timeZone;
const SURE = 0.35; // phone drawings score lower than the website's canvas, so the bar is lower

const app = await Spectrum({
  projectId: process.env.PROJECT_ID!,
  projectSecret: process.env.PROJECT_SECRET!,
  providers: [imessage.config()],
});

// A stable, private id per phone number, so each person's connected apps stay theirs.
const userIdOf = (sender: string) => 'imsg-' + createHash('sha256').update(sender).digest('hex').slice(0, 24);

// The last few messages per conversation, so text replies have context, and what the last doodle did.
type Turn = { role: 'user' | 'assistant'; content: string };
const history = new Map<string, Turn[]>();
const lastDoodle = new Map<string, string>();
function remember(spaceId: string, ...turns: Turn[]) {
  const h = [...(history.get(spaceId) ?? []), ...turns].slice(-16);
  history.set(spaceId, h);
}

async function chat(spaceId: string): Promise<string> {
  try {
    const res = await fetch(CHAT_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ messages: history.get(spaceId) ?? [], last: lastDoodle.get(spaceId) }),
    });
    return ((await res.json()) as { text: string }).text;
  } catch {
    return 'draw me something ✏️';
  }
}

// Doodles that put something on the calendar wait for "when?" before they run, per conversation.
const askWhen = new Map<string, { label: string; at: number }>();
const WHEN_TTL = 10 * 60_000;
const makesEvent = (label: string) => ACTIONS[label]?.tools?.includes('GOOGLECALENDAR_CREATE_EVENT') ?? false;

// Risky actions waiting for a "yes", per conversation.
const pending = new Map<string, { label: string; tool: string; args: Record<string, unknown> }>();

async function act(userId: string, label: string, confirm?: { tool: string; args: Record<string, unknown> }, note?: string): Promise<ActResponse> {
  try {
    const res = await fetch(ACT_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ userId, label, timezone: TIMEZONE, confirm, note }),
    });
    return (await res.json()) as ActResponse;
  } catch {
    return { kind: 'error', text: "can't reach doodlebot's server right now." };
  }
}

function say(r: ActResponse, spaceId: string, label: string): string {
  if (r.kind === 'said') {
    const lines = (r.ran ?? []).filter((x) => !x.ok || DONE[x.tool]).map((x) => (x.ok ? `✓ ${DONE[x.tool]}` : `✗ ${x.tool} didn't work`));
    return [r.text, ...lines].join('\n');
  }
  if (r.kind === 'connect') return `first, let me into your ${r.toolkit}:\n${r.url}\n\nthen send the doodle again.`;
  if (r.kind === 'confirm') {
    pending.set(spaceId, { label, tool: r.tool, args: r.args });
    return `${r.text}\n\nreply yes to do it.`;
  }
  return r.text;
}

console.log(`doodlebot on iMessage. actions go to ${ACT_URL}`);

for await (const [space, message] of app.messages) {
  const c = message.content;
  const sender = message.sender?.id;
  if (message.direction !== 'inbound' || !sender) continue;
  const userId = userIdOf(sender);

  if (c.type === 'attachment' && c.mimeType.startsWith('image/')) {
    await message.read();
    const reply = await space.responding(async () => {
      const g = guess(await c.read());
      console.log(new Date().toISOString(), g.map((x) => `${x.label} ${Math.round(x.p * 100)}%`).join(', '));
      const top = g[0];
      if (!top) return "i couldn't find a drawing in that.";
      if (top.p < SURE) return `hmm. a ${top.label}? or a ${g[1]?.label}? try again, a bit bigger.`;
      pending.delete(space.id);
      const head = `a ${top.label}! (${Math.round(top.p * 100)}% sure)`;
      askWhen.delete(space.id);
      if (makesEvent(top.label)) {
        askWhen.set(space.id, { label: top.label, at: Date.now() });
        return `${head}\ni can ${ACTIONS[top.label]!.says}.\n\nwhen? (like "friday at 3", "tomorrow morning for 2 hours", or "now")`;
      }
      const out = say(await act(userId, top.label), space.id, top.label);
      lastDoodle.set(space.id, `a ${top.label}. doodlebot replied: ${out.replace(/https?:\S+/g, '<link>')}`);
      return `${head}\n\n${out}`;
    });
    remember(space.id, { role: 'user', content: '(sent a drawing)' }, { role: 'assistant', content: reply });
    await space.send(reply);
    continue;
  }

  if (c.type === 'text') {
    await message.read();
    remember(space.id, { role: 'user', content: c.text });
    const wait = pending.get(space.id);
    const when = askWhen.get(space.id);
    let reply: string;
    if (when && Date.now() - when.at < WHEN_TTL && !wait) {
      askWhen.delete(space.id);
      if (/^\s*(nvm|never ?mind|cancel|no|nope|stop)\b/i.test(c.text)) {
        reply = 'okay, never mind.';
      } else {
        const note = /^\s*(now|asap|right now|whenever|any ?time)\s*[.!]*\s*$/i.test(c.text) ? 'now' : c.text;
        const r = await space.responding(() => act(userId, when.label, undefined, note));
        if (r.kind === 'connect') {
          // Keep the doodle; once they've connected, the time is all we need again.
          askWhen.set(space.id, { label: when.label, at: Date.now() });
          reply = `first, let me into your ${r.toolkit}:\n${r.url}\n\nthen text me the time again.`;
        } else reply = say(r, space.id, when.label);
        lastDoodle.set(space.id, `a ${when.label}, for "${c.text}". result: ${reply.replace(/https?:\S+/g, '<link>')}`);
      }
    } else if (wait && /^\s*(y|yes|yep|yeah|do it|ok)\b/i.test(c.text)) {
      pending.delete(space.id);
      reply = say(await space.responding(() => act(userId, wait.label, { tool: wait.tool, args: wait.args })), space.id, wait.label);
      lastDoodle.set(space.id, `a ${wait.label}, confirmed. result: ${reply}`);
    } else if (wait && /^\s*(n|no|nope|cancel)\b/i.test(c.text)) {
      pending.delete(space.id);
      reply = 'okay, leaving it alone.';
    } else {
      reply = await space.responding(() => chat(space.id));
    }
    remember(space.id, { role: 'assistant', content: reply });
    await space.send(reply);
  }
  // Read receipts, typing, reactions and the rest: ignore, or the bot talks to itself.
}
