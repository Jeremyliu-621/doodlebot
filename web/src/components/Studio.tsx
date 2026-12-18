'use client';

import { useCallback, useImperativeHandle, useRef, useState, type Ref } from 'react';
import { DoodlePad, type PadHandle } from '@/components/DoodlePad';
import { ACTIONS } from '@/lib/actions';
import { Doodle, type Strokes } from '@/components/Doodle';
import { Logo } from '@/components/Logo';
import { Arrow, RedCircle, Stamp, Tape } from '@/components/paper';
import type { Guess } from '@/lib/doodle';
import { addEntry, userId, type Outcome } from '@/lib/history';
import type { ActResponse } from '@/app/api/act/route';

const SURE = 0.6; // below this the bot asks you to keep drawing

const STAMPS: Record<string, string> = {
  GOOGLECALENDAR_CREATE_EVENT: 'added',
  GOOGLECALENDAR_PATCH_EVENT: 'moved',
  GOOGLECALENDAR_DELETE_EVENT: 'cancelled',
};

export type StudioHandle = { play: (strokes: Strokes) => void };

// The app itself, as two pieces of paper taped down: the pad, and the bot's index card.
export function Studio({ ref }: { ref?: Ref<StudioHandle> }) {
  const pad = useRef<PadHandle>(null);
  const [guesses, setGuesses] = useState<Guess[]>([]);
  const [ms, setMs] = useState(0);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<ActResponse | null>(null);
  const [stamp, setStamp] = useState<{ word: string; tone: 'ok' | 'no' } | null>(null);
  useImperativeHandle(ref, () => ({ play: (s) => pad.current?.play(s) }), []);

  const onGuess = useCallback((g: Guess[], t: number) => {
    setGuesses(g);
    setMs(t);
    setResult(null);
    setStamp(null);
  }, []);
  const onClear = useCallback(() => {
    setGuesses([]);
    setResult(null);
    setStamp(null);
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
    if (r.kind === 'said') {
      log(confirm ? 'confirmed' : action?.tool ? 'done' : 'nothing', r.text);
      const word = STAMPS[confirm?.tool ?? action?.tool ?? ''];
      if (word) setStamp({ word, tone: 'ok' });
    }
    if (r.kind === 'error') log('error', r.text);
    if (r.kind === 'connect') log('needs-connect', `Asked to connect ${r.toolkit}`);
  }

  return (
    <div className="relative grid items-start gap-10 md:grid-cols-[minmax(0,1.12fr)_minmax(0,1fr)] md:gap-0">
      {/* The pad: graph paper, taped at the top corners. */}
      <figure className="relative md:-rotate-[0.7deg]">
        <Tape className="-left-5 -top-2 -rotate-[32deg]" />
        <Tape className="-right-5 -top-2 rotate-[28deg]" />
        <div className="sheet p-2.5">
          <DoodlePad ref={pad} onGuess={onGuess} onClear={onClear} />
        </div>
        <figcaption className="mt-3 pl-2 text-[15px] text-muted">
          {guesses.length ? (
            <>guessed in <span className="font-mono text-[13px] text-ink">{ms.toFixed(1)}ms</span>, on your own computer</>
          ) : (
            <>nothing leaves your computer until you say so</>
          )}
        </figcaption>
      </figure>

      {/* The bot: an index card, overlapping the pad a little. */}
      <section aria-live="polite" className="relative md:-ml-4 md:mt-10 md:rotate-[1.1deg]">
        <Tape className="left-1/2 -top-3 -translate-x-1/2 rotate-[-3deg]" />
        <Logo
          key={sure ? top?.label : 'unsure'}
          className={`pointer-events-none absolute -top-14 right-6 z-[1] h-16 w-auto ${sure ? 'cat-hop' : top ? 'cat-tilt' : 'rotate-6'}`}
        />
        <div className="sheet index-card flex min-h-[440px] flex-col">
          <div className={`flex-1 px-7 pb-6 pt-20 sm:px-9 ${stamp ? 'thud' : ''}`}>
            {!top && (
              <div className="text-ink">
                <p className="text-[24px] font-bold leading-[32px]">Draw something.</p>
                <p className="text-[19px] leading-[32px] text-ink-soft">I&apos;ll guess while you draw, then put it in your calendar.</p>
                <Arrow className="mt-3 hidden h-12 w-20 -scale-x-100 -rotate-12 text-faint md:block" />
              </div>
            )}

            {top && action && (
              <div key={`${top.label}-${sure}`} className="animate-pop flex items-start gap-4">
                <div className="min-w-0 flex-1">
                  <p className="text-[27px] font-extrabold leading-[32px] tracking-tight text-ink">
                    {sure ? (
                      <>
                        That&apos;s a <span className="hand-underline">{top.label}</span>.
                      </>
                    ) : (
                      <>A {top.label}, maybe?</>
                    )}
                  </p>
                  <p className="text-[18px] leading-[32px] text-ink-soft">
                    {sure ? `I can ${action.says}.` : 'Keep going, I’m not sure yet.'}
                  </p>
                </div>
                {sure && (
                  <span className="sticker sticker-on mt-1 shrink-0 rounded-[30%] bg-paper p-1.5 text-ink" title={`How someone else drew a ${top.label}`}>
                    <Doodle label={top.label} className="size-16" weight={1.3} />
                  </span>
                )}
              </div>
            )}

            {sure && action?.tool && !result && (
              <form
                className="animate-pop mt-6"
                onSubmit={(e) => {
                  e.preventDefault();
                  void act();
                }}
              >
                <label htmlFor="note" className="text-[16px] text-muted">
                  When? <span className="text-faint">(you can skip this)</span>
                </label>
                <div className="mt-1 flex items-end gap-4">
                  <input
                    id="note"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="friday at 3, for 2 hours"
                    autoComplete="off"
                    className="line-input min-w-0 flex-1 px-0.5 pb-1.5 pt-1 text-[18px] text-ink placeholder:text-faint"
                  />
                  <button type="submit" disabled={busy} className="ink-btn h-11 shrink-0 px-5 text-[16px]">
                    {busy ? <Scribble /> : 'Do it'}
                  </button>
                </div>
              </form>
            )}

            {result && (
              <Reply
                result={result}
                busy={busy}
                onConfirm={act}
                onDecline={() => {
                  setResult({ kind: 'said', text: 'Okay, leaving it alone.' });
                  setStamp({ word: 'nope', tone: 'no' });
                  log('declined', 'You said no');
                }}
                onDismiss={() => setResult(null)}
              />
            )}
          </div>

          {stamp && (
            <Stamp
              key={stamp.word}
              word={stamp.word}
              className={`stamp-down pointer-events-none absolute bottom-24 right-6 size-32 ${stamp.tone === 'no' ? 'text-err' : ''}`}
            />
          )}

          <Guesses guesses={guesses} />
        </div>
      </section>
    </div>
  );
}

// A pencil scribbling while the server works.
function Scribble() {
  return (
    <svg viewBox="0 0 40 16" className="h-4 w-10" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-label="Working">
      <path className="scribble" pathLength={1} d="M2 10c4-8 6 6 10-2s6 6 10-2 6 6 10-2 4 4 6 2" />
    </svg>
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
    return <p className="animate-pop mt-6 max-w-[30ch] text-[19px] font-semibold leading-[32px] text-ink">{result.text}</p>;
  }
  if (result.kind === 'error') {
    return (
      <div className="animate-pop mt-6">
        <p className="text-[17px] leading-[30px] text-err">{result.text}</p>
        <button onClick={onDismiss} className="ink-btn ghost mt-3 h-10 px-4 text-[15px]">Try again</button>
      </div>
    );
  }
  if (result.kind === 'connect') {
    return (
      <div className="animate-pop mt-6">
        <p className="text-[18px] leading-[30px] text-ink-soft">First, let me into your Google Calendar. It opens in a new tab.</p>
        <div className="mt-3 flex flex-wrap gap-3">
          <a href={result.url} target="_blank" rel="noreferrer" className="ink-btn h-11 px-5 text-[16px]">
            Connect Google Calendar
          </a>
          <button onClick={onDismiss} className="ink-btn ghost h-11 px-5 text-[16px]">
            Done, try again
          </button>
        </div>
      </div>
    );
  }
  return (
    <div className="animate-pop mt-7">
      <RedCircle>
        <p className="max-w-[32ch] text-[18px] leading-[30px] text-ink">{result.text}</p>
      </RedCircle>
      <div className="mt-6 flex gap-3">
        <button disabled={busy} onClick={() => onConfirm({ tool: result.tool, args: result.args })} className="ink-btn danger h-11 px-5 text-[16px]">
          {busy ? <Scribble /> : 'Yes, do it'}
        </button>
        <button onClick={onDecline} className="ink-btn ghost h-11 px-5 text-[16px]">
          No
        </button>
      </div>
    </div>
  );
}

// The model's top three guesses, live, as pencil-hatched bars.
function Guesses({ guesses }: { guesses: Guess[] }) {
  return (
    <div className="px-7 pb-6 pt-2 sm:px-9">
      <p className="mb-2 text-[15px] text-muted">What the model thinks</p>
      <ol className="space-y-2">
        {[0, 1, 2].map((i) => {
          const g = guesses[i];
          return (
            <li key={i} className="grid grid-cols-[7.5rem_1fr_2.75rem] items-center gap-3 text-[15px]">
              <span className={g ? 'truncate text-ink' : 'text-faint'}>{g?.label ?? '…'}</span>
              <span className="relative h-3.5">
                <span aria-hidden className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-line-strong" />
                <span
                  className={`hatch absolute inset-y-0 left-0 ${i === 0 ? 'text-ink' : 'text-faint'}`}
                  style={{ width: `${(g?.p ?? 0) * 100}%`, transition: 'width 140ms steps(3, end)' }}
                />
              </span>
              <span className="text-right font-mono text-[12.5px] text-muted">{g ? `${Math.round(g.p * 100)}%` : ''}</span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
