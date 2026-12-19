// Which apps this browser's user has connected, and a link to connect the rest.
//
// GET  /api/connections?userId=…           -> { apps: [{ toolkit, name, login, connected }] }
// POST /api/connections { userId, toolkit } -> { url }

import { Composio } from '@composio/core';
import { z } from 'zod';
import { APPS } from '@/lib/actions';

let client: Composio | undefined;
const composio = () => (client ??= new Composio());

// Apps that need a login.
const TOOLKITS = APPS.filter((a) => a.login).map((a) => a.toolkit);
// Only the random ids the site makes (lib/history.ts); other ids (iMessage, tests) are off limits.
const UserId = z.string().regex(/^doodle-[0-9a-f-]{36}$/, 'web ids only');

export async function GET(req: Request) {
  const userId = UserId.safeParse(new URL(req.url).searchParams.get('userId'));
  if (!userId.success) return Response.json({ error: 'userId required' }, { status: 400 });
  if (!process.env.COMPOSIO_API_KEY) return Response.json({ error: 'no Composio key' }, { status: 503 });
  try {
    const res = await composio().connectedAccounts.list({ userIds: [userId.data], toolkitSlugs: TOOLKITS, statuses: ['ACTIVE'] });
    const connected = new Set(res.items.map((a) => a.toolkit.slug));
    return Response.json({
      apps: APPS.map((a) => ({ toolkit: a.toolkit, name: a.name, login: a.login, connected: !a.login || connected.has(a.toolkit) })),
    });
  } catch (err) {
    console.error('connections failed', err);
    return Response.json({ error: 'Could not reach Composio' }, { status: 502 });
  }
}

export async function POST(req: Request) {
  const body = z.object({ userId: UserId, toolkit: z.enum(TOOLKITS as [string, ...string[]]) }).safeParse(await req.json().catch(() => null));
  if (!body.success) return Response.json({ error: 'bad request' }, { status: 400 });
  if (!process.env.COMPOSIO_API_KEY) return Response.json({ error: 'no Composio key' }, { status: 503 });
  try {
    const link = await composio().toolkits.authorize(body.data.userId, body.data.toolkit);
    return Response.json({ url: link.redirectUrl });
  } catch (err) {
    console.error('connect failed', err);
    return Response.json({ error: 'Could not start the connection' }, { status: 502 });
  }
}
