'use client';

import { useCallback, useState } from 'react';
import { DoodlePad } from '@/components/DoodlePad';
import { ACTIONS } from '@/lib/actions';
import type { Guess } from '@/lib/doodle';
import type { ActResponse } from './api/act/route';

const SURE = 0.6; // below this the bot asks you to keep drawing

// One anonymous id per browser. Composio keeps your connected accounts under it.
function userId() {
  let v = localStorage.getItem('doodlebot-user');
  if (!v) {
    v = `doodle-${crypto.randomUUID()}`;
    localStorage.setItem('doodlebot-user', v);
  }
  return v;
}

export default function Home() {
  const [guesses, setGuesses] = useState<Guess[]>([]);
  const [ms, setMs] = useState(0);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<ActResponse | null>(null);

  const onGuess = useCallback((g: Guess[], t: number) => {
    setGuesses(g);
    setMs(t);
    setResult(null);
  }, []);
  const onClear = useCallback(() => {
    setGuesses([]);
    setResult(null);
  }, []);

  const top = guesses[0];
  const action = top ? ACTIONS[top.label] : undefined;
  const sure = !!top && top.p >= SURE;

  async function act(confirm?: { tool: string; args: Record<string, unknown> }) {
    if (!top) return;
    setBusy(true);
    try {
      const res = await fetch('/api/act', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          userId: userId(),
          label: top.label,
          note: note || undefined,
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
          confirm,
        }),
      });
      setResult((await res.json()) as ActResponse);
    } catch {
      setResult({ kind: 'error', text: 'could not reach the server' });
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-6 px-5 py-10">
      <header>
        <h1 className="text-6xl">doodlebot</h1>
        <p className="text-2xl text-ink/70">draw something bad. it does something useful.</p>
      </header>

      <DoodlePad onGuess={onGuess} onClear={onClear} />

      <section className="min-h-32 rounded-2xl border-2 border-ink bg-white p-5 text-2xl shadow-[4px_4px_0_#1f1d1a]">
        {!top && <p className="text-ink/50">i&apos;ll guess while you draw.</p>}
        {top && action && (
          <>
            <p>
              <span className="wobble mr-2 inline-block">{action.emoji}</span>
              {sure ? (
                <>
                  that&apos;s a <b>{top.label}</b>. i can {action.says}.
                </>
              ) : (
                <>
                  is that a <b>{top.label}</b>? keep going…
                </>
              )}
            </p>

            {sure && !result && (
              <div className="mt-4 flex gap-2">
                <input
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="add a note (optional): mom's birthday, friday"
                  className="min-w-0 flex-1 rounded-xl border-2 border-ink px-3 py-1 text-xl"
                />
                <button
                  disabled={busy}
                  onClick={() => act()}
                  className="rounded-xl border-2 border-ink bg-yellow-200 px-4 py-1 hover:bg-yellow-300 disabled:opacity-50"
                >
                  {busy ? <span className="wobble inline-block">✏️</span> : 'do it'}
                </button>
              </div>
            )}

            {result?.kind === 'said' && <p className="mt-4">{result.text}</p>}
            {result?.kind === 'error' && <p className="mt-4 text-red-700">{result.text}</p>}
            {result?.kind === 'connect' && (
              <p className="mt-4">
                first, let me into your {result.toolkit}:{' '}
                <a href={result.url} target="_blank" rel="noreferrer" className="underline decoration-wavy">
                  connect
                </a>
                . then hit do it again.
                <button onClick={() => setResult(null)} className="ml-2 underline">
                  ok
                </button>
              </p>
            )}
            {result?.kind === 'confirm' && (
              <div className="mt-4">
                <p>{result.text}</p>
                <div className="mt-3 flex gap-2">
                  <button
                    disabled={busy}
                    onClick={() => act({ tool: result.tool, args: result.args })}
                    className="rounded-xl border-2 border-ink bg-green-200 px-4 py-1 hover:bg-green-300"
                  >
                    yes
                  </button>
                  <button
                    onClick={() => setResult({ kind: 'said', text: 'ok, never mind.' })}
                    className="rounded-xl border-2 border-ink px-4 py-1 hover:bg-zinc-100"
                  >
                    no
                  </button>
                </div>
              </div>
            )}

            <p className="mt-4 font-mono text-sm text-ink/50">
              {guesses.map((g) => `${g.label} ${(g.p * 100).toFixed(0)}%`).join(' · ')} · {ms.toFixed(1)}ms on your device
            </p>
          </>
        )}
      </section>
    </main>
  );
}
