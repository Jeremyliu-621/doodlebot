// Small pieces shared by the dashboard pages: polaroids, sticky notes, outcome marks.

import type { Entry, Outcome } from '@/lib/history';

const OUTCOME: Record<Outcome, { label: string; className: string; mark: 'check' | 'cross' | 'dash' }> = {
  done: { label: 'Done', className: 'text-ok', mark: 'check' },
  confirmed: { label: 'Done after you said yes', className: 'text-ok', mark: 'check' },
  declined: { label: 'You said no', className: 'text-muted', mark: 'dash' },
  'needs-connect': { label: 'Needed an app connected', className: 'text-muted', mark: 'dash' },
  error: { label: 'Failed', className: 'text-err', mark: 'cross' },
  nothing: { label: 'Nothing to do', className: 'text-muted', mark: 'dash' },
};

const MARKS = {
  check: 'M3 9.5l3.5 3.5L14 4',
  cross: 'M4 4l9 9M13 4l-9 9',
  dash: 'M4 9c3-1 6 1 9 0',
};

export function OutcomeText({ outcome }: { outcome: Outcome }) {
  const o = OUTCOME[outcome];
  return (
    <span className={`inline-flex items-start gap-1 ${o.className}`}>
      <svg aria-hidden viewBox="0 0 17 17" className="mt-[0.2em] size-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <path d={MARKS[o.mark]} />
      </svg>
      {o.label}
    </span>
  );
}

export function ago(at: number, now = Date.now()) {
  const s = Math.round((now - at) / 1000);
  if (s < 60) return 'just now';
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} h ago`;
  return new Date(at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

/** A stable small angle per item, so the wall looks hand-pasted but doesn't jump around. */
export function tilt(seed: string, max = 2.4) {
  let h = 0;
  for (const c of seed) h = (h * 31 + c.charCodeAt(0)) | 0;
  return `${(((h % 1000) + 1000) % 1000 / 1000 * 2 - 1) * max}deg`;
}

/** A doodle from your history, pasted in as a polaroid. */
export function Polaroid({ entry, children }: { entry: Entry; children?: React.ReactNode }) {
  return (
    <figure className="tile sheet p-2.5 pb-3" style={{ ['--r' as string]: tilt(entry.id) }}>
      {entry.thumb ? (
        // eslint-disable-next-line @next/next/no-img-element -- a local data URL, nothing to optimize
        <img src={entry.thumb} alt={`Your doodle of a ${entry.label}`} className="graph aspect-square w-full mix-blend-multiply" />
      ) : (
        <span className="graph block aspect-square w-full" />
      )}
      <figcaption className="px-1 pt-2">
        <p className="truncate text-[17px] font-bold text-ink">{entry.label}</p>
        <p className="text-[13.5px]"><OutcomeText outcome={entry.outcome} /></p>
        {children}
      </figcaption>
    </figure>
  );
}

/** A sticky note with one number on it. */
export function Note({ label, value, seed, children }: { label: string; value?: string; seed: string; children?: React.ReactNode }) {
  return (
    <div className="sheet px-5 pb-4 pt-5" style={{ rotate: tilt(seed, 1.2) }}>
      <dt className="text-[15px] text-ink-soft">{label}</dt>
      <dd className="mt-1 break-words text-[24px] font-extrabold leading-tight text-ink sm:text-[30px]">{value ?? children}</dd>
    </div>
  );
}

export function PageTitle({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
      <h1 className="text-[clamp(1.8rem,3.4vw,2.4rem)] font-extrabold tracking-tight text-ink">
        <span className="hand-underline">{title}</span>
      </h1>
      {children}
    </div>
  );
}
