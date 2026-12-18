'use client';

import { useCallback, useEffect, useState } from 'react';
import { Doodle } from '@/components/Doodle';
import { PageTitle } from '@/components/dash';
import { ACTIONS, APPS, appsFor } from '@/lib/actions';
import { userId } from '@/lib/history';

type App = { toolkit: string; name: string; login: boolean; connected: boolean };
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
        Doodles reach your apps through Composio. Connect each one once; a doodle asks for the apps it needs.
      </p>

      {state.status === 'loading' && <p className="text-[17px] text-muted">Checking your apps…</p>}
      {state.status === 'error' && <p className="text-err">{state.message}</p>}
      {state.status === 'ok' && (
        <ul className="space-y-8">
          {state.apps.map((app) => {
            const doodles = Object.entries(ACTIONS).filter(([, a]) => appsFor(a).some((x) => x.toolkit === app.toolkit));
            const icon = APPS.find((a) => a.toolkit === app.toolkit)?.doodle ?? 'calendar';
            return (
              <li key={app.toolkit} className="sheet max-w-3xl p-6 sm:p-8">
                <div className="flex flex-wrap items-center gap-5">
                  <Doodle label={icon} className="size-14 shrink-0 text-ink" weight={1.2} />
                  <div className="min-w-0 flex-1">
                    <p className="text-[22px] font-extrabold text-ink">{app.name}</p>
                    <p className={`mt-0.5 flex items-center gap-1.5 text-[16px] ${app.connected ? 'text-ok' : 'text-muted'}`}>
                      <svg aria-hidden viewBox="0 0 17 17" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                        <path d={app.connected ? 'M3 9.5l3.5 3.5L14 4' : 'M4 9c3-1 6 1 9 0'} />
                      </svg>
                      {!app.login ? 'Works without a login.' : app.connected ? 'Connected.' : 'Not connected yet.'}
                    </p>
                  </div>
                  {!app.connected && (
                    <button onClick={() => connect(app.toolkit)} disabled={opening === app.toolkit} className="ink-btn h-11 px-6 text-[16px]">
                      {opening === app.toolkit ? 'Opening…' : `Connect ${app.name}`}
                    </button>
                  )}
                </div>
                <p className="mt-6 text-[15px] text-muted">The {doodles.length} doodles that use it</p>
                <ul className="mt-3 flex flex-wrap gap-x-3 gap-y-2">
                  {doodles.map(([label]) => (
                    <li key={label} title={label}>
                      <Doodle label={label} className="size-9 text-ink-soft" weight={1.4} title={label} />
                    </li>
                  ))}
                </ul>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
