// doodlebot over iMessage. Text the bot a drawing (Messages' sketch or handwriting); it guesses the
// doodle with the same model as the website, then runs that doodle's action through the website's
// /api/act route (Composio + Gemini). Risky doodles ask you to reply "yes" first.
//
// It answers in drawings wherever it can: what it thinks you drew, a check when it's done, a cross
// when something failed, and little doodle sentences when you text it. Words only where a drawing
// can't do the job: connect links, "are you sure?", polls, and what it read from your inbox.
import { createHash } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { Spectrum, attachment, poll, type ContentInput } from 'spectrum-ts';
import { imessage } from '@spectrum-ts/imessage';
import { ACTIONS, DONE } from '../../web/src/lib/actions.ts';
import { VOCAB, drawRow } from './draw.ts';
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

// A reply: any of a row of drawings, some words, and a poll, sent in that order.
type Reply = { draw?: string[]; text?: string; poll?: { title: string; options: string[] } };

async function send(space: { send(c: ContentInput): Promise<unknown> }, r: Reply) {
  const png = r.draw?.length ? drawRow(r.draw) : null;
  if (png) await space.send(attachment(png, { name: 'doodle.png', mimeType: 'image/png' }));
  if (r.text) await space.send(r.text);
  if (r.poll) await space.send(poll(r.poll.title, r.poll.options));
}
const describe = (r: Reply) => [r.draw?.length ? `(drew: ${r.draw.join(', ')})` : '', r.text ?? '', r.poll ? `(poll: ${r.poll.title})` : ''].filter(Boolean).join(' ');

// Text messages get a doodle sentence back, written by the model from the doodles we can draw.
async function chat(spaceId: string): Promise<Reply> {
  try {
    const res = await fetch(CHAT_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ messages: history.get(spaceId) ?? [], last: lastDoodle.get(spaceId), draw: VOCAB }),
    });
    const body = (await res.json()) as { text: string; doodles?: string[] };
    const words = (body.doodles ?? []).filter((w) => VOCAB.includes(w));
    return words.length ? { draw: words } : { text: body.text };
  } catch {
    return { draw: ['pencil', 'question'] };
  }
}

// Doodles that put something on the calendar wait for "when?" before they run, per conversation.
const askWhen = new Map<string, { label: string; at: number; choices?: Map<string, string> }>();

// Picking a time takes two taps: a day, then an hour on that day. Each choice maps to what we tell
// the model ("Saturday, December 19 at 3pm"), or for a day, to the next poll. Typing a time still works.
const hourIn = (d: Date) => Number(d.toLocaleString('en-US', { timeZone: TIMEZONE, hour: 'numeric', hour12: false })) % 24;
const dayName = (d: Date, opts: Intl.DateTimeFormatOptions) => d.toLocaleDateString('en-US', { timeZone: TIMEZONE, ...opts });
const ampm = (h: number) => `${h % 12 || 12}${h < 12 ? 'am' : 'pm'}`;

function dayChoices(): [string, string][] {
  const now = new Date();
  const out: [string, string][] = [['right now', 'now']];
  if (hourIn(now) < 21) out.push([hourIn(now) < 17 ? 'later today' : 'tonight', 'day:0']);
  out.push(['tomorrow', 'day:1']);
  for (const k of [2, 3]) out.push([dayName(new Date(now.getTime() + k * 86_400_000), { weekday: 'long' }).toLowerCase(), `day:${k}`]);
  return out;
}

function timeChoices(offset: number): [string, string][] {
  const day = new Date(Date.now() + offset * 86_400_000);
  const date = dayName(day, { weekday: 'long', month: 'long', day: 'numeric' });
  const from = offset === 0 ? hourIn(new Date()) + 1 : 9;
  const hours = offset === 0 ? [0, 1, 2, 3, 4].map((i) => from + i).filter((h) => h <= 22) : [9, 11, 13, 15, 17, 19];
  return hours.map((h) => [ampm(h), `${date} at ${ampm(h)}`]);
}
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

function say(r: ActResponse, spaceId: string, label: string): Reply {
  if (r.kind === 'said') {
    const ran = r.ran ?? [];
    const failed = ran.filter((x) => !x.ok);
    if (failed.length) return { draw: [label, 'cross'], text: `${failed.map((x) => x.tool.split('_')[0].toLowerCase()).join(' and ')} didn't work` };
    if (ran.some((x) => DONE[x.tool])) return { draw: [label, 'check'] }; // it changed something: a check says it all
    if (!ran.length && !ACTIONS[label]?.tools?.length) return { draw: [label, 'heart'] }; // the potato
    return { text: r.text }; // it read something for you, like your inbox: that needs words
  }
  if (r.kind === 'connect') return { text: `first, let me into your ${r.toolkit}:\n${r.url}\n\nthen send the doodle again.` };
  if (r.kind === 'confirm') {
    pending.set(spaceId, { label, tool: r.tool, args: r.args });
    return { draw: [label, 'question'], text: `${r.text}\n\nreply yes to do it.` };
  }
  return { draw: ['cross'], text: r.text };
}

// Runs a calendar doodle for a time, picked on the poll or typed.
async function runWhen(space: { id: string; responding<T>(fn: () => T | Promise<T>): Promise<T> }, userId: string, label: string, note: string, said: string): Promise<Reply> {
  const r = await space.responding(() => act(userId, label, undefined, note));
  let reply: Reply;
  if (r.kind === 'connect') {
    // Keep the doodle; once they've connected, the time is all we need again.
    askWhen.set(space.id, { label, at: Date.now() });
    reply = { text: `first, let me into your ${r.toolkit}:\n${r.url}\n\nthen text me the time again.` };
  } else reply = say(r, space.id, label);
  lastDoodle.set(space.id, `a ${label}, for "${said}". result: ${describe(reply).replace(/https?:\S+/g, '<link>')}`);
  return reply;
}

await mkdir('probes', { recursive: true });
console.log(`doodlebot on iMessage. actions go to ${ACT_URL}`);

for await (const [space, message] of app.messages) {
  const c = message.content;
  const sender = message.sender?.id;
  if (message.direction !== 'inbound' || !sender) continue;
  const userId = userIdOf(sender);
  let reply: Reply | null = null;
  let heard = '';

  if (c.type === 'attachment' && c.mimeType.startsWith('image/')) {
    await message.read();
    heard = '(sent a drawing)';
    reply = await space.responding(async (): Promise<Reply> => {
      const bytes = await c.read();
      // Keep a local copy (probes/ is gitignored) to tune the model on real phone drawings.
      await writeFile(`probes/${Date.now()}.png`, bytes).catch(() => {});
      const g = guess(bytes);
      console.log(new Date().toISOString(), g.map((x) => `${x.label} ${Math.round(x.p * 100)}%`).join(', '));
      const top = g[0];
      if (!top) return { draw: ['pencil', 'question'] };
      const pct = Math.round(top.p * 100);
      if (top.p < SURE) return { draw: [top.label, 'question'], text: `a ${top.label}? only ${pct}% sure. draw it again?` };
      const caption = `a ${top.label}. ${pct}% sure`;
      pending.delete(space.id);
      askWhen.delete(space.id);
      if (makesEvent(top.label)) {
        const choices = dayChoices();
        askWhen.set(space.id, { label: top.label, at: Date.now(), choices: new Map(choices) });
        return { draw: [top.label], text: caption, poll: { title: `${ACTIONS[top.label]!.says}. when?`, options: choices.map(([t]) => t) } };
      }
      const r = say(await act(userId, top.label), space.id, top.label);
      lastDoodle.set(space.id, `a ${top.label}. doodlebot replied: ${describe(r).replace(/https?:\S+/g, '<link>')}`);
      return { ...r, text: r.text ? `${caption}\n\n${r.text}` : caption };
    });
  }

  // A tap on a "when?" poll: a day opens the hours for that day; an hour runs the doodle.
  else if (c.type === 'poll_option' && c.selected) {
    const when = askWhen.get(space.id);
    const note = when?.choices?.get(c.title);
    if (!when || !note || Date.now() - when.at > WHEN_TTL) continue;
    heard = `(picked "${c.title}")`;
    if (note.startsWith('day:')) {
      const times = timeChoices(Number(note.slice(4)));
      askWhen.set(space.id, { label: when.label, at: Date.now(), choices: new Map(times) });
      reply = { poll: { title: `${c.title}, what time?`, options: times.map(([t]) => t) } };
    } else {
      askWhen.delete(space.id);
      reply = await runWhen(space, userId, when.label, note, c.title);
    }
  }

  else if (c.type === 'text') {
    await message.read();
    heard = c.text;
    remember(space.id, { role: 'user', content: c.text });
    const wait = pending.get(space.id);
    const when = askWhen.get(space.id);
    if (when && Date.now() - when.at < WHEN_TTL && !wait) {
      askWhen.delete(space.id);
      if (/^\s*(nvm|never ?mind|cancel|no|nope|stop)\b/i.test(c.text)) reply = { draw: ['heart'] };
      else {
        const note = /^\s*(now|asap|right now|whenever|any ?time)\s*[.!]*\s*$/i.test(c.text) ? 'now' : c.text;
        reply = await runWhen(space, userId, when.label, note, c.text);
      }
    } else if (wait && /^\s*(y|yes|yep|yeah|do it|ok)\b/i.test(c.text)) {
      pending.delete(space.id);
      reply = say(await space.responding(() => act(userId, wait.label, { tool: wait.tool, args: wait.args })), space.id, wait.label);
      lastDoodle.set(space.id, `a ${wait.label}, confirmed. result: ${describe(reply)}`);
    } else if (wait && /^\s*(n|no|nope|cancel)\b/i.test(c.text)) {
      pending.delete(space.id);
      reply = { draw: [wait.label, 'cross'] };
    } else {
      reply = await space.responding(() => chat(space.id));
    }
    heard = '';
  }
  // Read receipts, typing, reactions and the rest: ignore, or the bot talks to itself.
  if (!reply) continue;

  if (heard) remember(space.id, { role: 'user', content: heard });
  remember(space.id, { role: 'assistant', content: describe(reply) });
  await send(space, reply);
}
