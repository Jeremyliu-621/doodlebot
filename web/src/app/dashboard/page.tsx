'use client';

import Link from 'next/link';
import { ago, OutcomeText, PageTitle, Thumb } from '@/components/dash';
import { ACTIONS } from '@/lib/actions';
import { useHistory } from '@/lib/history';

export default function Overview() {
  const history = useHistory();
  const ran = history.filter((e) => e.outcome === 'done' || e.outcome === 'confirmed').length;
  const avgMs = history.length ? history.reduce((s, e) => s + e.ms, 0) / history.length : 0;
  const counts = new Map<string, number>();
  history.forEach((e) => counts.set(e.label, (counts.get(e.label) ?? 0) + 1));
  const favorite = [...counts.entries()].sort((a, b) => b[1] - a[1])[0];

  return (
    <>
      <PageTitle title="Overview" />

      <dl className="grid grid-cols-2 gap-px border border-line bg-line lg:grid-cols-4">
        <Stat label="Doodles drawn" value={history.length.toString()} />
        <Stat label="Actions run" value={ran.toString()} />
        <Stat label="Average guess time" value={history.length ? `${avgMs.toFixed(1)} ms` : '–'} />
        <Stat label="Drawn most" value={favorite ? `${ACTIONS[favorite[0]]?.emoji ?? ''} ${favorite[0]}` : '–'} />
      </dl>

      <section className="mt-12" aria-labelledby="recent">
        <div className="mb-4 flex items-baseline justify-between">
          <h2 id="recent" className="text-xl font-extrabold text-ink">Recent doodles</h2>
          {history.length > 0 && (
            <Link href="/dashboard/history" className="text-[15px] text-muted hover:text-ink">
              See all {history.length}
            </Link>
          )}
        </div>

        {history.length === 0 ? (
          <div className="graph flex flex-col items-start gap-3 border border-line-strong p-8">
            <p className="text-2xl font-extrabold text-ink">nothing here yet.</p>
            <p className="text-muted">Draw something and run it, and it shows up here.</p>
            <Link href="/" className="sketch-soft bg-ink px-4 py-2 font-bold text-bg transition-transform hover:-translate-y-px">
              Draw a doodle
            </Link>
          </div>
        ) : (
          <ul className="divide-y divide-line border-y border-line">
            {history.slice(0, 6).map((e) => (
              <li key={e.id} className="flex items-center gap-4 py-3">
                <Thumb entry={e} />
                <div className="min-w-0 flex-1">
                  <p className="font-medium">{e.label}</p>
                  <p className="truncate text-[15px] text-muted">{e.text}</p>
                </div>
                <div className="text-right text-sm">
                  <OutcomeText outcome={e.outcome} />
                  <p className="text-muted">{ago(e.at)}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-paper p-5">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="mt-1 truncate text-2xl font-semibold">{value}</dd>
    </div>
  );
}
