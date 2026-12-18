'use client';

import Link from 'next/link';
import { Doodle } from '@/components/Doodle';
import { Note, PageTitle, Polaroid, ago } from '@/components/dash';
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
      <PageTitle title="Your doodles" />

      <dl className="grid grid-cols-2 gap-6 lg:grid-cols-4">
        <Note seed="drawn" label="Doodles drawn" value={history.length.toString()} />
        <Note seed="ran" label="Done in your apps" value={ran.toString()} />
        <Note seed="ms" label="Average guess" value={history.length ? `${avgMs.toFixed(1)} ms` : '–'} />
        <Note seed="fav" label="You draw most">
          {favorite ? (
            <span className="flex items-center gap-2">
              <Doodle label={favorite[0]} className="size-9 shrink-0" weight={1.4} />
              <span className="text-[19px] leading-tight sm:text-[22px]">{favorite[0]}</span>
            </span>
          ) : (
            '–'
          )}
        </Note>
      </dl>

      <section className="mt-16" aria-labelledby="recent">
        <div className="mb-6 flex items-baseline justify-between">
          <h2 id="recent" className="text-[22px] font-extrabold text-ink">Pasted in lately</h2>
          {history.length > 0 && (
            <Link href="/dashboard/history" className="text-[16px] text-muted underline decoration-dashed underline-offset-4 hover:text-ink">
              See all {history.length}
            </Link>
          )}
        </div>

        {history.length === 0 ? (
          <Empty />
        ) : (
          <ul className="grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-3 lg:grid-cols-6">
            {history.slice(0, 6).map((e) => (
              <li key={e.id}>
                <Polaroid entry={e}>
                  <p className="text-[13px] text-faint">{ago(e.at)}</p>
                </Polaroid>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

export function Empty() {
  return (
    <div className="flex flex-col items-center gap-4 border-2 border-dashed border-line-strong px-8 py-14 text-center">
      <Doodle label="pencil" draw pace={0.3} className="size-20 text-faint" weight={1.2} />
      <p className="text-[24px] font-extrabold text-ink">Nothing pasted in yet.</p>
      <p className="max-w-[36ch] text-[17px] text-muted">Every doodle you run ends up here as a polaroid, with what it did.</p>
      <Link href="/#draw" className="ink-btn mt-2 h-11 px-5 text-[16px]">
        Draw a doodle
      </Link>
    </div>
  );
}
