'use client';

import { useCallback, useRef, useState } from 'react';
import { DoodlePad, type PadHandle } from '@/components/DoodlePad';
import { ACTIONS } from '@/lib/actions';
import type { Guess } from '@/lib/doodle';
import { addEntry, userId, type Outcome } from '@/lib/history';
import type { ActResponse } from '@/app/api/act/route';

const SURE = 0.6; // below this the bot asks you to keep drawing

const button = 'sketch-soft inline-flex h-10 items-center px-5 text-[15px] font-bold transition-transform hover:-translate-y-px disabled:translate-y-0 disabled:opacity-60';
const primary = `${button} bg-ink text-bg`;
const secondary = `${button} bg-paper text-ink`;

// The app itself, in a window: the pad on the left, the bot on the right.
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
    <div className="sketch overflow-hidden bg-paper">
      <div className="flex h-10 items-center gap-3 border-b-2 border-ink px-4">
        <span className="flex gap-1.5" aria-hidden>
          <span className="size-3 rounded-full border-[1.5px] border-ink" />
          <span className="size-3 rounded-full border-[1.5px] border-ink" />
          <span className="size-3 rounded-full border-[1.5px] border-ink bg-ink" />
        </span>
        <span className="flex-1 text-center text-[14px] font-semibold text-ink">
          {top && sure ? `a ${top.label}, probably` : 'untitled doodle'}
        </span>
        <span className="font-mono text-[12px] text-faint">{guesses.length ? `${ms.toFixed(1)}ms` : 'on-device'}</span>
      </div>

      <div className="grid md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <div className="border-b-2 border-ink md:border-b-0 md:border-r-2">
          <DoodlePad ref={pad} onGuess={onGuess} onClear={onClear} />
        </div>

        <div className="flex min-h-[320px] flex-col">
          <div className="flex-1 p-6 sm:p-8">
            {!top && (
              <p className="text-[22px] font-semibold leading-snug text-ink">
                Draw something. I&apos;ll guess while you draw.
              </p>
            )}

            {top && action && (
              <div key={`${top.label}-${sure}`} className="animate-pop">
                <p className="text-[26px] font-extrabold leading-tight tracking-tight text-ink">
                  <span className="mr-2">{action.emoji}</span>
                  {sure ? (
                    <>
                      That&apos;s a <span className="hand-underline">{top.label}</span>.
                    </>
                  ) : (
                    <>Is that a {top.label}?</>
                  )}
                </p>
                <p className="mt-2 text-[17px] leading-relaxed text-ink-soft">
                  {sure ? `I can ${action.says}.` : 'Keep going, I’m not sure yet.'}
                </p>
              </div>
            )}

            {sure && action?.tool && !result && (
              <form
                className="mt-6"
                onSubmit={(e) => {
                  e.preventDefault();
                  void act();
                }}
              >
                <label htmlFor="note" className="text-[14px] text-muted">
                  Anything I should know? (optional)
                </label>
                <input
                  id="note"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="mom's birthday, friday"
                  className="sketch-soft mt-1.5 block w-full bg-bg px-3 py-2 text-[16px] outline-none placeholder:text-faint"
                />
                <button type="submit" disabled={busy} className={`${primary} mt-3`}>
                  {busy ? 'On it…' : 'Do it'}
                </button>
              </form>
            )}

            {result && (
              <Reply
                result={result}
                busy={busy}
                onConfirm={act}
                onDecline={() => {
                  setResult({ kind: 'said', text: 'Okay, never mind.' });
                  log('declined', 'You said no');
                }}
                onDismiss={() => setResult(null)}
              />
            )}
          </div>

          <Guesses guesses={guesses} />
        </div>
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
  if (result.kind === 'said') {
    return <p className="animate-pop mt-6 text-[19px] font-semibold leading-snug text-ink">{result.text}</p>;
  }
  if (result.kind === 'error') return <p className="mt-6 text-[16px] text-err">{result.text}</p>;
  if (result.kind === 'connect') {
    return (
      <div className="animate-pop mt-6">
        <p className="text-[17px] text-ink-soft">First, let me into your {result.toolkit}.</p>
        <div className="mt-3 flex flex-wrap gap-3">
          <a href={result.url} target="_blank" rel="noreferrer" className={primary}>
            Connect {result.toolkit}
          </a>
          <button onClick={onDismiss} className={secondary}>
            I&apos;ve connected it
          </button>
        </div>
      </div>
    );
  }
  return (
    <div className="animate-pop mt-6">
      <p className="text-[17px] leading-relaxed text-ink">{result.text}</p>
      <div className="mt-3 flex gap-3">
        <button disabled={busy} onClick={() => onConfirm({ tool: result.tool, args: result.args })} className={`${button} bg-err text-bg`} style={{ borderColor: 'var(--color-err)' }}>
          {busy ? 'On it…' : 'Yes, do it'}
        </button>
        <button onClick={onDecline} className={secondary}>
          No
        </button>
      </div>
    </div>
  );
}

// The model's top three guesses, live.
function Guesses({ guesses }: { guesses: Guess[] }) {
  return (
    <div className="border-t-2 border-dashed border-line px-6 py-4 sm:px-8">
      <p className="mb-2 text-[13px] text-muted">What the model thinks</p>
      <ol className="space-y-1.5">
        {[0, 1, 2].map((i) => {
          const g = guesses[i];
          return (
            <li key={i} className="grid grid-cols-[8rem_1fr_2.5rem] items-center gap-3 text-[14px]">
              <span className={g ? 'truncate text-ink' : 'text-faint'}>{g?.label ?? '·'}</span>
              <span className="h-2.5 overflow-hidden rounded-full bg-paper-2">
                <span
                  className={`block h-full rounded-full ${i === 0 ? 'bg-ink' : 'bg-line-strong'}`}
                  style={{ width: `${(g?.p ?? 0) * 100}%`, transition: 'width 120ms linear' }}
                />
              </span>
              <span className="text-right font-mono text-[12px] text-muted">{g ? `${Math.round(g.p * 100)}%` : ''}</span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
