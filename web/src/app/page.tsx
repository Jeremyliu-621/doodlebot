import Link from 'next/link';
import { Studio } from '@/components/Studio';
import { ACTIONS } from '@/lib/actions';
import card from '@/lib/model-card.json';

const STEPS = [
  { title: 'You draw', body: 'Badly is fine. The pad records your strokes.' },
  { title: 'Your browser guesses', body: 'A small network trained on 540,000 doodles runs right on the page. Nothing is uploaded.' },
  { title: 'Composio does it', body: 'Each doodle is one action in Google Calendar, Gmail or GitHub. Gemini fills in the time and the title.' },
  { title: 'Risky ones ask first', body: 'Anything that deletes, sends or invites shows you exactly what it will do and waits for a yes.' },
];

const pct = (v: number | null) => (v == null ? '…' : `${(v * 100).toFixed(1)}%`);

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-5">
      <section className="pb-16 pt-12">
        <h1 className="max-w-3xl text-5xl font-semibold leading-[1.05] tracking-tight md:text-6xl">
          Draw something bad.
          <br />
          It does something useful.
        </h1>
        <p className="mt-4 max-w-xl text-lg text-pencil">
          Draw a cake and it adds a birthday to your calendar. Draw a skull and it offers to cancel your next meeting.
        </p>
        <div className="mt-10">
          <Studio />
        </div>
      </section>

      <section className="border-t border-ink/15 py-14" aria-labelledby="how">
        <h2 id="how" className="text-2xl font-semibold">How a doodle becomes an action</h2>
        <ol className="mt-8 grid gap-px border border-ink/15 bg-ink/15 md:grid-cols-4">
          {STEPS.map((s, i) => (
            <li key={s.title} className="bg-paper p-5">
              <span className="font-hand text-4xl font-bold text-pencil">{i + 1}</span>
              <h3 className="mt-2 font-semibold">{s.title}</h3>
              <p className="mt-1 text-[15px] leading-relaxed text-pencil">{s.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="border-t border-ink/15 py-14" aria-labelledby="draw">
        <h2 id="draw" className="text-2xl font-semibold">What you can draw</h2>
        <p className="mt-2 max-w-xl text-pencil">Thirty things. The ones marked with a red dot ask before they run.</p>
        <ul className="mt-8 grid grid-cols-2 gap-x-8 gap-y-3 sm:grid-cols-3 lg:grid-cols-5">
          {Object.entries(ACTIONS).map(([label, a]) => (
            <li key={label} className="flex items-start gap-2 text-[15px]">
              <span aria-hidden className="text-xl leading-6">{a.emoji}</span>
              <span>
                <span className="font-medium">{label}</span>
                {a.ask && <span className="ml-1.5 inline-block size-1.5 translate-y-[-2px] rounded-full bg-redpen" aria-label="asks first" />}
                <span className="block text-pencil">{a.says}</span>
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section className="border-t border-ink/15 py-14" aria-labelledby="model">
        <div className="graph grid gap-8 border border-ink/25 p-8 md:grid-cols-[1fr_1.3fr]">
          <div>
            <h2 id="model" className="text-2xl font-semibold">The model</h2>
            <p className="mt-2 max-w-md text-pencil">
              A small convolutional network trained here, then run in about 100 lines of TypeScript. No ML library, no
              server round trip.
            </p>
            <Link href="/dashboard/model" className="mt-5 inline-block border-b border-ink font-medium">
              See per-class accuracy
            </Link>
          </div>
          <dl className="grid grid-cols-2 gap-px self-start border border-ink/15 bg-ink/15">
            <Stat label="Accuracy on doodles it never saw" value={pct(card.val_accuracy)} />
            <Stat label="Time per guess" value={card.guess_ms == null ? '…' : `${card.guess_ms} ms`} />
            <Stat label="Download size" value={card.megabytes == null ? '…' : `${card.megabytes} MB`} />
            <Stat label="Training doodles" value={(card.classes * card.train_per_class).toLocaleString('en-US')} />
          </dl>
        </div>
      </section>

      <footer className="border-t border-ink/15 py-8 text-sm text-pencil">
        Doodles from Google&apos;s{' '}
        <a className="underline" href="https://github.com/googlecreativelab/quickdraw-dataset">
          Quick, Draw! dataset
        </a>{' '}
        (CC BY 4.0). Actions run through{' '}
        <a className="underline" href="https://composio.dev">
          Composio
        </a>
        .
      </footer>
    </main>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-sheet p-5">
      <dt className="text-sm text-pencil">{label}</dt>
      <dd className="mt-1 text-3xl font-semibold">{value}</dd>
    </div>
  );
}
