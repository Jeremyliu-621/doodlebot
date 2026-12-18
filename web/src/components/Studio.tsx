'use client';

import { useCallback, useImperativeHandle, useRef, useState, type Ref } from 'react';
import { DoodlePad, type PadHandle } from '@/components/DoodlePad';
import { ACTIONS } from '@/lib/actions';
import { type Strokes } from '@/components/Doodle';
import type { Guess } from '@/lib/doodle';
import { addEntry, userId, type Outcome } from '@/lib/history';
import type { ActResponse } from '@/app/api/act/route';

const SURE = 0.6; // below this the bot asks you to keep drawing

const STAMPS: Record<string, string> = {
  GOOGLECALENDAR_CREATE_EVENT: 'Added',
  GOOGLECALENDAR_PATCH_EVENT: 'Moved',
  GOOGLECALENDAR_DELETE_EVENT: 'Cancelled',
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
    <div className="grid items-start gap-10 md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] md:gap-14">
      {/* The pad: one plain sheet, like the cards below. */}
      <figure>
        <div className="sheet">
          <DoodlePad ref={pad} onGuess={onGuess} onClear={onClear} />
        </div>
        <figcaption className="mt-3 text-[15px] text-muted">
          {guesses.length ? (
            <>guessed in <span className="font-mono text-[13px] text-ink">{ms.toFixed(1)}ms</span> on your computer</>
          ) : (
            <>runs on your computer, nothing is uploaded</>
          )}
        </figcaption>
      </figure>

      {/* The bot talks in the margin, straight on the page. */}
      <section aria-live="polite" className="flex min-h-full flex-col md:pt-6">
        <p className="text-[17px] text-muted">{!top ? 'Start drawing.' : sure ? 'That’s' : 'Maybe'}</p>
        <p key={top?.label ?? 'none'} className="animate-pop mt-1 text-[clamp(2.2rem,4vw,3.2rem)] font-extrabold leading-[1.05] tracking-tight text-ink">
          {top ? <>a {top.label}{sure ? '.' : '?'}</> : <span className="text-line-strong">a …</span>}
        </p>
        <p className="mt-3 min-h-[1.6em] text-[19px] text-ink-soft">
          {!top ? 'I’ll guess while you draw.' : sure ? (action ? `I can ${action.says}.` : '') : 'Keep going.'}
        </p>

        {sure && action?.tool && !result && (
          <form
            className="animate-pop mt-8"
            onSubmit={(e) => {
              e.preventDefault();
              void act();
            }}
          >
            <label htmlFor="note" className="text-[15px] text-muted">
              When? <span className="text-faint">optional</span>
            </label>
            <div className="mt-1 flex items-end gap-4">
              <input
                id="note"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="friday at 3, for 2 hours"
                autoComplete="off"
                className="min-w-0 flex-1 border-b-[1.5px] border-ink bg-transparent px-0.5 pb-1.5 pt-1 text-[18px] text-ink outline-none placeholder:text-faint focus:border-b-2"
              />
              <button type="submit" disabled={busy} className="ink-btn h-11 shrink-0 px-6 text-[16px]">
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
              log('declined', 'You said no');
            }}
            onDismiss={() => setResult(null)}
          />
        )}
        {stamp && stamp.tone === 'ok' && (
          <p className="animate-pop mt-3 flex items-center gap-2 text-[16px] text-ok">
            <svg aria-hidden viewBox="0 0 17 17" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 9.5l3.5 3.5L14 4" /></svg>
            {stamp.word} on your Google Calendar
          </p>
        )}

        <Guesses guesses={guesses} />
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
    return <p className="animate-pop mt-8 max-w-[34ch] text-[20px] font-semibold leading-snug text-ink">{result.text}</p>;
  }
  if (result.kind === 'error') {
    return (
      <div className="animate-pop mt-8">
        <p className="text-[17px] text-err">{result.text}</p>
        <button onClick={onDismiss} className="link-btn mt-2 text-[16px]">Try again</button>
      </div>
    );
  }
  if (result.kind === 'connect') {
    return (
      <div className="animate-pop mt-8">
        <p className="max-w-[34ch] text-[18px] text-ink-soft">First, let me into your Google Calendar. It opens in a new tab.</p>
        <div className="mt-4 flex flex-wrap items-center gap-5">
          <a href={result.url} target="_blank" rel="noreferrer" className="ink-btn h-11 px-6 text-[16px]">
            Connect Google Calendar
          </a>
          <button onClick={onDismiss} className="link-btn text-[16px]">I’ve connected it</button>
        </div>
      </div>
    );
  }
  return (
    <div className="animate-pop mt-8 border-l-[3px] border-err pl-4">
      <p className="text-[14px] font-semibold text-err">This changes your calendar. Check it first.</p>
      <p className="mt-1 max-w-[34ch] text-[19px] leading-snug text-ink">{result.text}</p>
      <div className="mt-4 flex items-center gap-5">
        <button disabled={busy} onClick={() => onConfirm({ tool: result.tool, args: result.args })} className="ink-btn danger h-11 px-6 text-[16px]">
          {busy ? <Scribble /> : 'Yes, do it'}
        </button>
        <button onClick={onDecline} className="link-btn text-[16px]">No</button>
      </div>
    </div>
  );
}

// The model's top three guesses, live: a thin ink line per guess.
function Guesses({ guesses }: { guesses: Guess[] }) {
  return (
    <div className="mt-auto pt-12">
      <p className="mb-3 text-[14px] text-muted">What the model sees</p>
      <ol className="space-y-2.5">
        {[0, 1, 2].map((i) => {
          const g = guesses[i];
          return (
            <li key={i} className="text-[15px]">
              <div className="flex items-baseline justify-between">
                <span className={g ? (i === 0 ? 'text-ink' : 'text-muted') : 'text-line-strong'}>{g?.label ?? '…'}</span>
                <span className="font-mono text-[12.5px] text-muted">{g ? `${Math.round(g.p * 100)}%` : ''}</span>
              </div>
              <span className="mt-1 block h-[2px] bg-line">
                <span
                  className={`block h-full ${i === 0 ? 'bg-ink' : 'bg-faint'}`}
                  style={{ width: `${(g?.p ?? 0) * 100}%`, transition: 'width 120ms linear' }}
                />
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
