'use client';

import { useCallback, useImperativeHandle, useRef, useState, type Ref } from 'react';
import { DoodlePad, type PadHandle } from '@/components/DoodlePad';
import { ACTIONS, APPS, DONE, READS, toolkitOf } from '@/lib/actions';
import { Doodle, DOODLES, type Strokes } from '@/components/Doodle';
import type { Guess } from '@/lib/doodle';
import { addEntry, userId, type Outcome } from '@/lib/history';
import type { ActResponse, Ran } from '@/app/api/act/route';

const TRY = ['birthday cake', 'coffee cup', 'skull', 'calendar']; // shown before you draw: one of each kind
const SURE = 0.6; // below this the bot asks you to keep drawing


export type StudioHandle = { play: (strokes: Strokes) => void };

// The app itself, as two pieces of paper taped down: the pad, and the bot's index card.
export function Studio({ ref }: { ref?: Ref<StudioHandle> }) {
  const pad = useRef<PadHandle>(null);
  const [guesses, setGuesses] = useState<Guess[]>([]);
  const [ms, setMs] = useState(0);
  const [when, setWhen] = useState<WhenValue>({ day: null, time: '' });
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<ActResponse | null>(null);
  const [ran, setRan] = useState<Ran[]>([]);
  useImperativeHandle(ref, () => ({ play: (s) => pad.current?.play(s) }), []);

  const onGuess = useCallback((g: Guess[], t: number) => {
    setGuesses(g);
    setMs(t);
    setResult(null);
    setRan([]);
  }, []);
  const onClear = useCallback(() => {
    setGuesses([]);
    setResult(null);
    setRan([]);
    setWhen({ day: null, time: '' });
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
          note: whenNote(when) || undefined,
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
      log(confirm ? 'confirmed' : action?.tools?.length ? 'done' : 'nothing', r.text);
      setRan(r.ran ?? []);
    }
    if (r.kind === 'error') log('error', r.text);
    if (r.kind === 'connect') log('needs-connect', `Asked to connect ${r.toolkit}`);
  }

  return (
    <div className="grid items-stretch gap-10 md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] md:gap-14">
      {/* The pad: one plain sheet, like the cards below. */}
      <div className="sheet">
        <DoodlePad ref={pad} onGuess={onGuess} onClear={onClear} />
        {guesses.length > 0 && (
          <span className="pointer-events-none absolute bottom-3 left-4 font-mono text-[13px] text-muted">{ms.toFixed(1)}ms</span>
        )}
      </div>

      {/* The bot talks in the margin: what it sees, when, and how sure it is, split by pencil lines. */}
      <section aria-live="polite" className="flex min-h-full flex-col md:pt-4">
        {top && (
          <>
            <p key={top.label} className="animate-pop text-[clamp(2.2rem,4vw,3.2rem)] font-extrabold leading-[1.05] tracking-tight text-ink">
              a {top.label}{sure ? '.' : '?'}
            </p>
            <p className="mt-3 min-h-[1.6em] text-[19px] text-ink-soft">
              {sure ? (action ? `I can ${action.says}.` : '') : 'Keep going.'}
            </p>
          </>
        )}

        {/* Before the first stroke the margin only offers a few to try. */}
        {!top && (
          <>
            <p className="mb-3 text-[14px] text-muted">Try one</p>
            <ul className="animate-pop grid grid-cols-2 gap-x-6 gap-y-5">
              {TRY.map((label) => (
                <li key={label}>
                  <button
                    type="button"
                    onClick={() => pad.current?.play(DOODLES[label])}
                    className="flex w-full items-start gap-3 rounded-md text-left"
                  >
                    <Doodle label={label} className="redraw-on-hover size-11 shrink-0 text-ink" weight={1.3} />
                    <span className="min-w-0 leading-snug">
                      <span className="block text-[18px] font-bold text-ink">{label}</span>
                      <span className="mt-0.5 block text-[14px] text-muted">{ACTIONS[label].says}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}

        {sure && action?.tools?.length && !result && (
          <>
            <PencilRule />
            <form
              className="animate-pop"
              onSubmit={(e) => {
                e.preventDefault();
                void act();
              }}
            >
              <div className="flex items-end gap-5">
                <div className="min-w-0 flex-1">
                  {action.tools.includes('GOOGLECALENDAR_CREATE_EVENT') ? (
                    <When value={when} onChange={setWhen} />
                  ) : (
                    <p className="pb-2 text-[16px] text-muted">{action.ask
                        ? 'I’ll check with you before changing anything.'
                        : action.tools.every((t) => READS.has(t))
                          ? 'Read-only. Nothing changes.'
                          : 'Saved as a draft. Nothing is sent.'}</p>
                  )}
                </div>
                <button type="submit" disabled={busy} aria-label="Do it" title="Do it" className="ink-btn size-14 shrink-0 rounded-full">
                  {busy ? <Scribble /> : <Arrow />}
                </button>
              </div>
            </form>
          </>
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
        {/* One line per app the doodle changed, so a two-app doodle shows both, or which one failed. */}
        {ran.some((r) => !r.ok || DONE[r.tool]) && (
          <ul className="animate-pop mt-3 space-y-1">
            {ran.filter((r) => !r.ok || DONE[r.tool]).map((r, i) => (
              <li key={i} className={`flex items-center gap-2 text-[16px] ${r.ok ? 'text-ok' : 'text-err'}`}>
                <svg aria-hidden viewBox="0 0 17 17" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d={r.ok ? 'M3 9.5l3.5 3.5L14 4' : 'M4 4l9 9M13 4l-9 9'} />
                </svg>
                {r.ok ? DONE[r.tool] : `${APPS.find((a) => a.toolkit === toolkitOf(r.tool))?.name ?? 'One app'} didn’t work`}
              </li>
            ))}
          </ul>
        )}

        <div className="mt-auto">
          <PencilRule />
          <Guesses guesses={guesses} />
        </div>
      </section>
    </div>
  );
}

type WhenValue = { day: number | null; time: string };

// The next seven days as words, then a time. Both optional: no pick means "use the default".
function days() {
  const out: { label: string; date: Date }[] = [];
  const now = new Date();
  for (let i = 0; i < 7; i++) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
    const label = i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : `${d.toLocaleDateString(undefined, { weekday: 'short' })} ${d.getDate()}`;
    out.push({ label, date: d });
  }
  return out;
}

function whenNote(w: WhenValue): string {
  const day = w.day === null ? null : days()[w.day].date;
  const date = day?.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
  if (date && w.time) return `${date} at ${w.time}`;
  if (date) return date;
  if (w.time) return `today at ${w.time}`;
  return '';
}

function When({ value, onChange }: { value: WhenValue; onChange: (v: WhenValue) => void }) {
  const list = days();
  return (
    <fieldset className="min-w-0">
      <legend className="text-[15px] text-muted">
        When? <span className="text-faint">optional</span>
      </legend>
      <div className="no-scrollbar -mx-1 mt-2 flex gap-1.5 overflow-x-auto px-1 py-1 pr-8 [mask-image:linear-gradient(to_right,#000_85%,transparent)]">
        {list.map((d, i) => {
          const on = value.day === i;
          return (
            <button
              key={d.label}
              type="button"
              aria-pressed={on}
              onClick={() => onChange({ ...value, day: on ? null : i })}
              className={`day-chip shrink-0 ${on ? 'on' : ''}`}
            >
              {d.label}
            </button>
          );
        })}
      </div>
      <label className="mt-3 flex items-baseline gap-3 text-[15px] text-muted">
        at
        <input
          type="time"
          step={900}
          value={value.time}
          onChange={(e) => onChange({ ...value, time: e.target.value })}
          className="w-[8.5rem] border-b-[1.5px] border-ink bg-transparent px-0.5 pb-1 text-[18px] text-ink outline-none focus:border-b-2"
        />
        {value.time && (
          <button type="button" onClick={() => onChange({ ...value, time: '' })} className="link-btn text-[14px]">
            any time
          </button>
        )}
      </label>
    </fieldset>
  );
}

// A pencil line drawn across the margin. Slightly uneven, like it was ruled by hand without a ruler.
function PencilRule() {
  return (
    <svg aria-hidden viewBox="0 0 400 8" preserveAspectRatio="none" className="my-7 block h-2 w-full text-line">
      <path d="M2 4.5C60 3.2 120 5.4 190 4.1S330 3 398 4.8" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

// A hand-drawn arrow: one shaft, one hook.
function Arrow() {
  return (
    <svg aria-hidden viewBox="0 0 28 28" className="size-7" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4.5 14.5C10 13.6 16 14.2 22.5 13.8" />
      <path d="M16.5 7.5c2.4 2.3 4.4 4.3 6.2 6.4-2 2-4 4.1-6 6.4" />
    </svg>
  );
}

const appName = (toolkit: string) => APPS.find((a) => a.toolkit === toolkit)?.name ?? toolkit;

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
        <p className="max-w-[34ch] text-[18px] text-ink-soft">First, let me into your {appName(result.toolkit)}. It opens in a new tab.</p>
        <div className="mt-4 flex flex-wrap items-center gap-5">
          <a href={result.url} target="_blank" rel="noreferrer" className="ink-btn h-11 px-6 text-[16px]">
            Connect {appName(result.toolkit)}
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
    <div className={`transition-opacity duration-300 ${guesses.length ? '' : 'opacity-40'}`}>
      <p className="mb-3 text-[14px] text-muted">What the model sees</p>
      <ol className="space-y-2.5">
        {[0, 1, 2].map((i) => {
          const g = guesses[i];
          return (
            <li key={i} className="text-[15px]">
              <div className="flex items-baseline justify-between">
                <span className={g ? (i === 0 ? 'text-ink' : 'text-muted') : 'text-line-strong'}>{g?.label ?? '\u00a0'}</span>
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
