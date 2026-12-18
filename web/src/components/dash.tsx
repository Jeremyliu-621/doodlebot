// Small pieces shared by the dashboard pages.

import type { Entry, Outcome } from '@/lib/history';

const OUTCOME: Record<Outcome, { label: string; className: string }> = {
  done: { label: 'Done', className: 'text-ok' },
  confirmed: { label: 'Done after you said yes', className: 'text-ok' },
  declined: { label: 'You said no', className: 'text-muted' },
  'needs-connect': { label: 'Needed an app connected', className: 'text-muted' },
  error: { label: 'Failed', className: 'text-err' },
  nothing: { label: 'Nothing to do', className: 'text-muted' },
};

export function OutcomeText({ outcome }: { outcome: Outcome }) {
  const o = OUTCOME[outcome];
  return <span className={o.className}>{o.label}</span>;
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

export function Thumb({ entry, size = 48 }: { entry: Entry; size?: number }) {
  if (!entry.thumb) return <span className="block border border-line bg-paper" style={{ width: size, height: size }} />;
  // eslint-disable-next-line @next/next/no-img-element -- a local data URL, nothing to optimize
  return <img src={entry.thumb} alt={`Your doodle of a ${entry.label}`} width={size} height={size} className="border border-line" />;
}

export function PageTitle({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <h1 className="text-[clamp(1.6rem,3vw,2.1rem)] font-extrabold tracking-tight text-ink">{title}</h1>
      {children}
    </div>
  );
}
