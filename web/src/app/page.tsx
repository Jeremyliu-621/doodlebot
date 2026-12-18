import { Playground } from '@/components/Playground';

export default function Page() {
  return (
    <main className="px-6 pb-8 pt-14 sm:pt-16">
      <h1 className="mx-auto max-w-[980px] text-[clamp(1.9rem,3.6vw,2.6rem)] font-extrabold leading-[1.1] tracking-[-0.01em] text-ink">
        <span className="relative inline-block pb-[0.28em]">
          Doodle something for your day.
          {/* One pen stroke under the title, drawn once when the page opens. */}
          <svg aria-hidden viewBox="0 0 600 22" preserveAspectRatio="none" className="doodle-draw absolute inset-x-0 bottom-0 h-[0.4em] w-full overflow-visible">
            <path
              pathLength={1}
              style={{ ['--i' as string]: 0, ['--pace' as string]: '0.7s' }}
              d="M6 13C90 8 170 15 260 10S420 6 520 11c30 1.5 52 2 72-1"
              fill="none"
              stroke="currentColor"
              strokeWidth="4"
              strokeLinecap="round"
            />
          </svg>
        </span>
      </h1>
      <Playground />
    </main>
  );
}
