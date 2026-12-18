'use client';

import { useCallback, useEffect, useState } from 'react';
import { PageTitle } from '@/components/dash';
import { ACTIONS } from '@/lib/actions';
import { userId } from '@/lib/history';

type App = { toolkit: string; name: string; connected: boolean };
type State = { status: 'loading' } | { status: 'error'; message: string } | { status: 'ok'; apps: App[] };

export default function Connections() {
  const [state, setState] = useState<State>({ status: 'loading' });
  const [opening, setOpening] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/connections?userId=${encodeURIComponent(userId())}`);
      const body = await res.json();
      setState(res.ok ? { status: 'ok', apps: body.apps } : { status: 'error', message: body.error ?? 'Could not load your apps.' });
    } catch {
      setState({ status: 'error', message: "Couldn't reach the server. Check that it's running." });
    }
  }, []);

  useEffect(() => {
    let live = true;
    fetch(`/api/connections?userId=${encodeURIComponent(userId())}`)
      .then(async (res) => ({ res, body: await res.json() }))
      .then(({ res, body }) => {
        if (live) setState(res.ok ? { status: 'ok', apps: body.apps } : { status: 'error', message: body.error ?? 'Could not load your apps.' });
      })
      .catch(() => live && setState({ status: 'error', message: "Couldn't reach the server. Check that it's running." }));
    // Coming back from the connect tab: check again.
    const onFocus = () => void load();
    window.addEventListener('focus', onFocus);
    return () => {
      live = false;
      window.removeEventListener('focus', onFocus);
    };
  }, [load]);

  async function connect(toolkit: string) {
    setOpening(toolkit);
    const tab = window.open('about:blank', '_blank');
    try {
      const res = await fetch('/api/connections', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ userId: userId(), toolkit }),
      });
      const body = await res.json();
      if (res.ok && body.url && tab) tab.location.href = body.url;
      else tab?.close();
    } finally {
      setOpening(null);
    }
  }

  return (
    <>
      <PageTitle title="Connected apps" />
      <p className="-mt-4 mb-8 max-w-xl text-muted">
        Doodles act in these apps through Composio. Connect one and every doodle that uses it starts working.
      </p>

      {state.status === 'loading' && <p className="text-muted">Checking your apps…</p>}
      {state.status === 'error' && <p className="text-err">{state.message}</p>}
      {state.status === 'ok' && (
        <ul className="divide-y divide-line border-y border-line">
          {state.apps.map((app) => {
            const doodles = Object.entries(ACTIONS).filter(([, a]) => a.toolkit === app.toolkit);
            return (
              <li key={app.toolkit} className="flex flex-wrap items-center gap-4 py-5">
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-2 font-semibold">
                    <span
                      className={`inline-block size-2 rounded-full ${app.connected ? 'bg-ok' : 'border border-muted'}`}
                      aria-hidden
                    />
                    {app.name}
                    <span className="font-normal text-muted">{app.connected ? 'Connected' : 'Not connected'}</span>
                  </p>
                  <p className="mt-1 text-[15px] text-muted">
                    Used by {doodles.length} doodles: {doodles.map(([l, a]) => `${a.emoji} ${l}`).join(', ')}
                  </p>
                </div>
                {!app.connected && (
                  <button
                    onClick={() => connect(app.toolkit)}
                    disabled={opening === app.toolkit}
                    className="sketch-soft bg-ink px-4 py-2 font-bold text-bg transition-transform hover:-translate-y-px disabled:opacity-60"
                  >
                    {opening === app.toolkit ? 'Opening…' : `Connect ${app.name}`}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
