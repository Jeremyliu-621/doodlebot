// Talks back when someone texts doodlebot words instead of a drawing (used by the iMessage bot).
// It knows every doodle and what it does, and what happened with the last one, but it never acts:
// actions only come from drawings, so a chat message can't change anyone's apps.
//
// POST { messages: [{ role, content }], last?: string } -> { text }

import { z } from 'zod';
import { ACTIONS, appsFor } from '@/lib/actions';
import { generate, pickModels } from '@/lib/model';

const Body = z.object({
  messages: z.array(z.object({ role: z.enum(['user', 'assistant']), content: z.string().max(2000) })).min(1).max(24),
  last: z.string().max(500).optional(), // what happened with the last doodle, in a sentence
});

const DOODLES = Object.entries(ACTIONS)
  .map(([label, a]) => {
    const apps = appsFor(a).map((x) => x.name);
    return `- ${label}: ${a.says}${apps.length ? ` (${apps.join(' + ')})` : ''}${a.ask ? ', asks first' : ''}`;
  })
  .join('\n');

export async function POST(req: Request) {
  const body = Body.safeParse(await req.json().catch(() => null));
  if (!body.success) return Response.json({ text: 'bad request' }, { status: 400 });
  if (!pickModels().length) return Response.json({ text: 'no model key set. see .env.example' }, { status: 503 });

  try {
    const { text } = await generate({
      system: [
        "You are doodlebot, texting over iMessage. People draw a doodle in Messages and send it to you; a small model you run guesses it, and each doodle does one thing in their apps through Composio.",
        'Write like a friend texting: lowercase, short (one to three short lines), warm, a bit funny. No markdown, no lists unless asked.',
        "You can't do anything from a text message. Only drawings trigger actions. If they ask you to do something, tell them which doodle to draw.",
        'To draw: tap + in Messages, then the heart (Digital Touch), or turn the phone sideways for handwriting.',
        'Never make up a result. If they ask what happened, use the last doodle below.',
        `The doodles:\n${DOODLES}`,
        body.data.last ? `The last doodle: ${body.data.last}` : 'They have not sent a doodle yet.',
      ].join('\n\n'),
      // Start at their first message: some models refuse a conversation that opens with the assistant.
      messages: body.data.messages.slice(Math.max(0, body.data.messages.findIndex((m) => m.role === 'user'))),
    });
    return Response.json({ text: text.trim() || 'draw me something ✏️' });
  } catch (err) {
    console.error('chat failed', err);
    return Response.json({ text: 'my brain hiccuped. try again?' }, { status: 500 });
  }
}
