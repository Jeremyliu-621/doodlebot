import { GITHUB_URL } from '@/components/SiteNav';
import { Studio } from '@/components/Studio';
import { ActGraphic, AskGraphic, DrawGraphic, GuessGraphic } from '@/components/HowGraphics';
import { Logo } from '@/components/Logo';
import { ACTIONS } from '@/lib/actions';
import { card } from '@/lib/modelCard';

const cta =
  'sketch inline-flex h-11 items-center bg-ink px-6 text-[15px] font-bold text-bg transition-transform hover:-translate-y-0.5';

function Hero() {
  return (
    <section className="px-6 pt-16 sm:pt-20">
      <div className="mx-auto max-w-[820px] text-center">
        <h1 className="text-[clamp(2.1rem,4.6vw,3.25rem)] font-extrabold leading-[1.08] tracking-[-0.01em] text-ink">
          Draw something <span className="hand-underline">bad</span>.
          <br />
          It does something useful.
        </h1>
        <p className="mx-auto mt-4 max-w-[34rem] text-[19px] leading-relaxed text-ink-soft">
          Draw a cake and it adds a birthday to your calendar. Draw a skull and it offers to cancel your next meeting.
        </p>
        <div className="mt-7 flex items-center justify-center gap-4">
          <a href="#draw" className={cta}>
            Start drawing
          </a>
          <a href={GITHUB_URL} target="_blank" rel="noopener noreferrer" className="text-[15px] font-semibold text-ink underline-offset-4 hover:underline">
            View source
          </a>
        </div>
      </div>

      <div id="draw" className="mx-auto mt-12 max-w-[1100px] scroll-mt-20 sm:mt-14">
        <Studio />
      </div>
    </section>
  );
}

function HowItWorks() {
  const steps = [
    { t: 'Draw', d: 'Badly is fine. Mouse, trackpad or finger.', cls: 'sketch tilt-3', g: <DrawGraphic /> },
    { t: 'It guesses', d: 'A tiny model runs in your browser. Nothing is uploaded.', cls: 'sketch-alt', g: <GuessGraphic /> },
    { t: 'It does the thing', d: 'Composio runs the action in your real calendar or inbox.', cls: 'sketch tilt-2', g: <ActGraphic /> },
    { t: 'Risky ones ask', d: 'Deleting, sending or inviting waits for your yes.', cls: 'sketch-alt tilt-3', g: <AskGraphic /> },
  ];
  return (
    <section id="how" className="scroll-mt-16 px-6 pt-24 sm:pt-32">
      <div className="mx-auto max-w-[1100px]">
        <h2 className="text-[clamp(1.5rem,3vw,2rem)] font-extrabold tracking-tight text-ink">How it works</h2>
        <div className="mt-8 grid items-stretch gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((s, i) => (
            <div key={s.t} className={`${s.cls} flex flex-col bg-paper p-6`}>
              <div className="flex size-9 items-center justify-center rounded-full border-2 border-ink text-[16px] font-extrabold text-ink">
                {i + 1}
              </div>
              <h3 className="mt-4 text-xl font-bold text-ink">{s.t}</h3>
              <p className="mt-1.5 text-[15px] leading-relaxed text-muted">{s.d}</p>
              <div className="mt-5 flex-1">{s.g}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function WhatYouCanDraw() {
  return (
    <section className="px-6 pt-24 sm:pt-32">
      <div className="mx-auto max-w-[1100px]">
        <h2 className="text-[clamp(1.5rem,3vw,2rem)] font-extrabold tracking-tight text-ink">Thirty things you can draw</h2>
        <p className="mt-2 text-[17px] text-muted">The ones with a red dot ask before they run.</p>
        <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {Object.entries(ACTIONS).map(([label, a], i) => (
            <li key={label} className={`sketch-soft flex items-center gap-3 bg-paper px-4 py-3 ${i % 7 === 3 ? 'tilt-3' : ''}`}>
              <span aria-hidden className="text-2xl">{a.emoji}</span>
              <span className="min-w-0">
                <span className="flex items-center gap-1.5 font-bold text-ink">
                  {label}
                  {a.ask && <span className="size-2 rounded-full bg-err" title="Asks first" aria-label="asks first" />}
                </span>
                <span className="block truncate text-[14px] text-muted">{a.says}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function TheModel() {
  const stat = (v: string | null, label: string) => (
    <div className="sketch-soft bg-bg px-4 py-3">
      <div className="text-[13px] text-muted">{label}</div>
      <div className="mt-0.5 text-2xl font-extrabold text-ink">{v ?? '…'}</div>
    </div>
  );
  return (
    <section className="px-6 pt-24 sm:pt-32">
      <div className="sketch-alt mx-auto grid max-w-[1100px] gap-8 bg-paper p-8 sm:p-10 md:grid-cols-2">
        <div>
          <h2 className="text-[clamp(1.5rem,3vw,2rem)] font-extrabold tracking-tight text-ink">A model small enough to doodle with</h2>
          <p className="mt-3 text-[17px] leading-relaxed text-ink-soft">
            Trained here on 540,000 doodles from Google&apos;s Quick, Draw!, then run by about 100 lines of TypeScript. No ML
            library, no server, no waiting.
          </p>
          <a href="/dashboard/model" className="mt-5 inline-block text-[15px] font-semibold text-ink underline underline-offset-4">
            See how it does on each doodle
          </a>
        </div>
        <div className="grid grid-cols-2 gap-3 self-center">
          {stat(card.val_accuracy == null ? null : `${(card.val_accuracy * 100).toFixed(1)}%`, 'right on unseen doodles')}
          {stat(card.guess_ms == null ? null : `${card.guess_ms}ms`, 'per guess')}
          {stat(card.megabytes == null ? null : `${card.megabytes} MB`, 'whole model')}
          {stat('30', 'things it knows')}
        </div>
      </div>
    </section>
  );
}

function CTA() {
  return (
    <section className="px-6 pt-24 sm:pt-32">
      <div className="sketch mx-auto max-w-[1100px] bg-paper px-6 py-14 text-center">
        <Logo className="tilt-2 mx-auto h-16 w-16" />
        <h2 className="mx-auto mt-5 max-w-[18ch] text-[clamp(1.7rem,3.6vw,2.5rem)] font-extrabold leading-[1.1] tracking-tight text-ink">
          Your calendar, run by doodles.
        </h2>
        <div className="mt-7 flex justify-center">
          <a href="#draw" className={cta}>
            Draw something
          </a>
        </div>
        <p className="mt-5 font-mono text-[12px] text-faint">free, open source, MIT</p>
      </div>
    </section>
  );
}

export default function Page() {
  return (
    <main>
      <Hero />
      <HowItWorks />
      <WhatYouCanDraw />
      <TheModel />
      <CTA />
    </main>
  );
}
