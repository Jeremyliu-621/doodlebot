'use client';

import { useCallback, useRef, useState } from 'react';
import { DoodlePad, type PadHandle } from '@/components/DoodlePad';
import { ACTIONS } from '@/lib/actions';
import type { Guess } from '@/lib/doodle';
import { addEntry, userId, type Outcome } from '@/lib/history';
import type { ActResponse } from '@/app/api/act/route';

const SURE = 0.6; // below this the bot asks you to keep drawing

// The drawing pad and the bot's side of the conversation.
export function Studio() {
  const pad = useRef<PadHandle>(null);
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
    setNote('');
  }, []);

  const top = guesses[0];
  const action = top ? ACTIONS[top.label] : undefined;
  const sure = !!top && top.p >= SURE;

  function log(outcome: Outcome, text: string) {
    if (!top) return;
    addEntry({ label: top.label, p: top.p, ms, thumb: pad.current?.thumb() ?? '', outcome, text });
  }

  async function act(confirm?: { tool: string; args: Record<string, unknown> }) {
    if (!top) return;
    setBusy(true);
    let r: ActResponse;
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
      r = (await res.json()) as ActResponse;
    } catch {
      r = { kind: 'error', text: "Couldn't reach the server. Check that it's running." };
    }
    setResult(r);
    setBusy(false);
    if (r.kind === 'said') log(confirm ? 'confirmed' : action?.tool ? 'done' : 'nothing', r.text);
    if (r.kind === 'error') log('error', r.text);
    if (r.kind === 'connect') log('needs-connect', `Asked to connect ${r.toolkit}`);
  }

  return (
    <div className="grid gap-6 md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
      <DoodlePad ref={pad} onGuess={onGuess} onClear={onClear} />

      <div className="flex flex-col border border-ink/25 bg-sheet">
        <div className="flex-1 p-6">
          {!top && (
            <p className="font-hand text-3xl leading-snug text-pencil">
              go on, draw something. i&apos;ll guess while you draw.
            </p>
          )}

          {top && action && (
            <div key={`${top.label}-${sure}`} className="write-in font-hand text-3xl leading-snug">
              {sure ? (
                <p>
                  {action.emoji} that&apos;s a <span className="marker">{top.label}</span>. i can {action.says}.
                </p>
              ) : (
                <p>
                  {action.emoji} is that a <span className="marker">{top.label}</span>? keep going…
                </p>
              )}
            </div>
          )}

          {sure && action?.tool && !result && (
            <form
              className="mt-6 flex flex-col gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                void act();
              }}
            >
              <label htmlFor="note" className="text-sm text-pencil">
                Anything I should know? (optional)
              </label>
              <div className="flex gap-2">
                <input
                  id="note"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="mom's birthday, friday"
                  className="min-w-0 flex-1 border border-ink/25 bg-paper px-3 py-2 focus:border-ink"
                />
                <button
                  type="submit"
                  disabled={busy}
                  className="border border-ink bg-marker px-5 py-2 font-semibold hover:brightness-95 disabled:opacity-60"
                >
                  {busy ? 'Working…' : 'Do it'}
                </button>
              </div>
            </form>
          )}

          {result && <Reply result={result} busy={busy} onConfirm={act} onDecline={() => {
            setResult({ kind: 'said', text: 'ok, never mind.' });
            log('declined', 'You said no');
          }} onDismiss={() => setResult(null)} />}
        </div>

        <Guesses guesses={guesses} ms={ms} />
      </div>
    </div>
  );
}

function Reply({ result, busy, onConfirm, onDecline, onDismiss }: {
  result: ActResponse;
  busy: boolean;
  onConfirm: (c: { tool: string; args: Record<string, unknown> }) => void;
  onDecline: () => void;
  onDismiss: () => void;
}) {
  if (result.kind === 'said') return <p className="write-in mt-6 font-hand text-3xl leading-snug">{result.text}</p>;
  if (result.kind === 'error') return <p className="mt-6 text-redpen">{result.text}</p>;
  if (result.kind === 'connect') {
    return (
      <div className="mt-6">
        <p className="font-hand text-3xl leading-snug">first, let me into your {result.toolkit}.</p>
        <div className="mt-3 flex gap-2">
          <a href={result.url} target="_blank" rel="noreferrer" className="border border-ink bg-marker px-5 py-2 font-semibold">
            Connect {result.toolkit}
          </a>
          <button onClick={onDismiss} className="border border-ink/25 px-4 py-2 hover:border-ink">
            I&apos;ve connected it
          </button>
        </div>
      </div>
    );
  }
  return (
    <div className="mt-6">
      <p className="font-hand text-3xl leading-snug">{result.text}</p>
      <div className="mt-3 flex gap-2">
        <button
          disabled={busy}
          onClick={() => onConfirm({ tool: result.tool, args: result.args })}
          className="border border-redpen bg-redpen px-5 py-2 font-semibold text-sheet hover:brightness-95 disabled:opacity-60"
        >
          {busy ? 'Working…' : 'Yes, do it'}
        </button>
        <button onClick={onDecline} className="border border-ink/25 px-4 py-2 hover:border-ink">
          No
        </button>
      </div>
    </div>
  );
}

// The model's top three guesses, live.
function Guesses({ guesses, ms }: { guesses: Guess[]; ms: number }) {
  return (
    <div className="border-t border-ink/15 px-6 py-4">
      <div className="mb-2 flex justify-between text-sm text-pencil">
        <span>What the model sees</span>
        <span>{guesses.length ? `${ms.toFixed(1)} ms on this device` : 'runs in your browser'}</span>
      </div>
      <ol className="space-y-1.5">
        {[0, 1, 2].map((i) => {
          const g = guesses[i];
          return (
            <li key={i} className="grid grid-cols-[7.5rem_1fr_3rem] items-center gap-3 text-sm">
              <span className={g ? 'truncate' : 'text-pencil/50'}>{g?.label ?? '—'}</span>
              <span className="h-2 bg-grid/60">
                <span
                  className={`block h-full ${i === 0 ? 'bg-marker' : 'bg-pencil/40'}`}
                  style={{ width: `${(g?.p ?? 0) * 100}%`, transition: 'width 120ms linear' }}
                />
              </span>
              <span className="text-right tabular-nums">{g ? `${Math.round(g.p * 100)}%` : ''}</span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
