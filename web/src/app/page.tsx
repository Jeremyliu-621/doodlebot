import { Logo } from '@/components/Logo';
import { Studio } from '@/components/Studio';
import { ACTIONS } from '@/lib/actions';

export default function Page() {
  return (
    <main className="px-6 pt-14 sm:pt-16">
      <h1 className="text-center text-[clamp(2rem,4.4vw,3rem)] font-extrabold leading-[1.1] tracking-[-0.01em] text-ink">
        <Logo className="tilt-1 mr-2 inline-block h-[0.9em] w-auto align-[-0.12em]" />
        Doodle something for your <span className="hand-underline">calendar</span>.
      </h1>

      <div id="draw" className="mx-auto mt-10 max-w-[1100px] scroll-mt-20">
        <Studio />
      </div>

      <section className="mx-auto mt-16 max-w-[1100px]" aria-labelledby="cheatsheet">
        <h2 id="cheatsheet" className="text-[15px] font-bold text-ink">
          What you can draw
        </h2>
        <ul className="mt-3 flex flex-wrap gap-2">
          {Object.entries(ACTIONS).map(([label, a]) => (
            <li
              key={label}
              title={a.ask ? `${a.says} (asks first)` : a.says}
              className="sketch-soft flex items-center gap-1.5 bg-paper px-2.5 py-1 text-[14px] text-ink"
            >
              <span aria-hidden>{a.emoji}</span>
              {label}
              {a.ask && <span className="size-1.5 rounded-full bg-err" aria-label="asks first" />}
            </li>
          ))}
        </ul>
        <p className="mt-4 text-[14px] text-muted">
          The model runs in your browser. Composio adds the event to your Google Calendar. Red dots ask before changing
          anything you already have.
        </p>
      </section>
    </main>
  );
}
