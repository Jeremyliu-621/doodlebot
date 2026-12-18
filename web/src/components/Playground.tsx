'use client';

import { useRef } from 'react';
import { Doodle, DOODLES } from '@/components/Doodle';
import { RedDot } from '@/components/paper';
import { Studio, type StudioHandle } from '@/components/Studio';
import { ACTIONS } from '@/lib/actions';

// The studio, and under it every doodle it knows. Clicking one draws a real person's version
// onto the pad, so you can watch the model guess without drawing anything yourself.
export function Playground() {
  const studio = useRef<StudioHandle>(null);

  return (
    <>
      <div id="draw" tabIndex={-1} className="mx-auto mt-8 max-w-[980px] scroll-mt-24 outline-none">
        <Studio ref={studio} />
      </div>

      <section className="mx-auto mt-36 max-w-[980px]" aria-labelledby="cheatsheet">
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
          <h2 id="cheatsheet" className="text-[26px] font-extrabold text-ink">
            Thirty things it knows
          </h2>
          <p className="text-[16px] text-muted">
            Tap one to watch it drawn on the pad. <RedDot /> means it asks first.
          </p>
        </div>

        <ul className="mt-6 grid grid-cols-3 gap-3 sm:grid-cols-5 lg:grid-cols-6">
          {Object.entries(ACTIONS).map(([label, a], i) => (
            <li key={label}>
              <button
                onClick={(e) => {
                  const draw = document.getElementById('draw');
                  draw?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                  // From the keyboard, carry focus to the studio so Tab reaches "Do it" next.
                  if (e.detail === 0) draw?.focus({ preventScroll: true });
                  studio.current?.play(DOODLES[label]);
                }}
                title={a.ask ? `${a.says} (asks first)` : a.says}
                className="tile sheet group relative flex w-full flex-col items-center gap-1 px-2 pb-2.5 pt-3 text-ink"
                style={{ ['--r' as string]: `${((i * 37) % 7) - 3}deg` }}
              >
                <Doodle label={label} className="redraw-on-hover size-14 sm:size-16" weight={1.25} />
                <span className="text-[14.5px] leading-tight">{label}</span>
                {a.ask && <RedDot className="absolute right-2 top-2" />}
              </button>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
