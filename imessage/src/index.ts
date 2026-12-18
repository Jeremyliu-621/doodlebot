// doodlebot over iMessage. Text the bot a drawing (Messages' sketch or handwriting); it guesses the
// doodle with the same model as the website, then runs that doodle's action through the website's
// /api/act route (Composio + Gemini). Risky doodles ask you to reply "yes" first.
import { createHash } from 'node:crypto';
import { Spectrum } from 'spectrum-ts';
import { imessage } from '@spectrum-ts/imessage';
import { DONE } from '../../web/src/lib/actions.ts';
import { guess } from './see.ts';

// Same shape as ActResponse in web/src/app/api/act/route.ts.
type ActResponse =
  | { kind: 'said'; text: string; ran?: { tool: string; ok: boolean }[] }
  | { kind: 'connect'; url: string; toolkit: string }
  | { kind: 'confirm'; text: string; tool: string; args: Record<string, unknown> }
  | { kind: 'error'; text: string };

const ACT_URL = process.env.DOODLEBOT_ACT_URL ?? 'http://localhost:3456/api/act';
const TIMEZONE = process.env.DOODLEBOT_TIMEZONE ?? Intl.DateTimeFormat().resolvedOptions().timeZone;
const SURE = 0.35; // phone drawings score lower than the website's canvas, so the bar is lower

const app = await Spectrum({
  projectId: process.env.PROJECT_ID!,
  projectSecret: process.env.PROJECT_SECRET!,
  providers: [imessage.config()],
});

// A stable, private id per phone number, so each person's connected apps stay theirs.
const userIdOf = (sender: string) => 'imsg-' + createHash('sha256').update(sender).digest('hex').slice(0, 24);

// Risky actions waiting for a "yes", per conversation.
const pending = new Map<string, { label: string; tool: string; args: Record<string, unknown> }>();

async function act(userId: string, label: string, confirm?: { tool: string; args: Record<string, unknown> }): Promise<ActResponse> {
  try {
    const res = await fetch(ACT_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ userId, label, timezone: TIMEZONE, confirm }),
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
      return `${head}\n\n${say(await act(userId, top.label), space.id, top.label)}`;
    });
    await space.send(reply);
    continue;
  }

  if (c.type === 'text') {
    await message.read();
    const wait = pending.get(space.id);
    if (wait && /^\s*(y|yes|yep|yeah|do it|ok)\b/i.test(c.text)) {
      pending.delete(space.id);
      const r = await space.responding(() => act(userId, wait.label, { tool: wait.tool, args: wait.args }));
      await space.send(say(r, space.id, wait.label));
    } else if (wait && /^\s*(n|no|nope|cancel)\b/i.test(c.text)) {
      pending.delete(space.id);
      await space.send('okay, leaving it alone.');
    } else {
      await space.send('draw me something ✏️\ntap + then the heart (digital touch), or turn your phone sideways for handwriting.');
    }
  }
  // Read receipts, typing, reactions and the rest: ignore, or the bot talks to itself.
}
