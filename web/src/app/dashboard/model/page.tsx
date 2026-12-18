import { PageTitle } from '@/components/dash';
import { Doodle } from '@/components/Doodle';
import { card } from '@/lib/modelCard';

// What the network looks like, layer by layer, with the shape of the data after each step.
const LAYERS = [
  { name: 'Your doodle', shape: '28 × 28 × 1', note: 'cropped, scaled and centered like the training data' },
  { name: 'Conv 3×3, ReLU, pool', shape: '14 × 14 × 32', note: 'strokes and corners' },
  { name: 'Conv 3×3, ReLU, pool', shape: '7 × 7 × 64', note: 'curves and simple shapes' },
  { name: 'Conv 3×3, ReLU, pool', shape: '3 × 3 × 128', note: 'parts: a handle, a flame, a wing' },
  { name: 'Dense, ReLU', shape: '256', note: '' },
  { name: 'Dense', shape: '30', note: 'one score per thing you can draw' },
];

export default function ModelPage() {
  const perClass = Object.entries(card.per_class as Record<string, number>).sort((a, b) => b[1] - a[1]);
  const confusions = Object.entries(card.top_confusions as Record<string, number>).slice(0, 6);
  const trained = card.val_accuracy != null;

  return (
    <>
      <PageTitle title="Model" />

      {!trained && (
        <p className="mb-8 border border-dashed border-line-strong p-5 text-muted">
          The model is still training. Its numbers show up here when it&apos;s done.
        </p>
      )}

      <dl className="grid grid-cols-2 gap-px border border-line bg-line lg:grid-cols-4">
        <Stat label="Accuracy on unseen doodles" value={trained ? `${(card.val_accuracy! * 100).toFixed(1)}%` : '–'} />
        <Stat label="Time per guess" value={card.guess_ms == null ? '–' : `${card.guess_ms} ms`} />
        <Stat label="Weights" value={card.weights == null ? '–' : card.weights.toLocaleString('en-US')} />
        <Stat label="Download size" value={card.megabytes == null ? '–' : `${card.megabytes} MB`} />
      </dl>

      <section className="mt-12" aria-labelledby="layers">
        <h2 id="layers" className="text-xl font-extrabold text-ink">Layers</h2>
        <ol className="mt-4 border-l-2 border-line">
          {LAYERS.map((l) => (
            <li key={l.shape} className="relative py-2 pl-6">
              <span className="absolute -left-[5px] top-[15px] size-2 rounded-full bg-ink" aria-hidden />
              <span className="font-medium">{l.name}</span>
              <span className="ml-3 tabular-nums text-muted">{l.shape}</span>
              {l.note && <span className="block text-[15px] text-muted">{l.note}</span>}
            </li>
          ))}
        </ol>
      </section>

      {trained && (
        <div className="mt-12 grid gap-12 lg:grid-cols-[1.4fr_1fr]">
          <section aria-labelledby="per-class">
            <h2 id="per-class" className="text-xl font-extrabold text-ink">Accuracy by doodle</h2>
            <p className="mt-1 text-[15px] text-muted">On 2,000 doodles of each kind that the model never trained on.</p>
            <ul className="mt-4 space-y-1">
              {perClass.map(([label, acc]) => (
                <li key={label} className="grid grid-cols-[9rem_1fr_3.5rem] items-center gap-3 text-[15px]">
                  <span className="flex min-w-0 items-center gap-2"><Doodle label={label} className="size-6 shrink-0" weight={1.5} /><span className="truncate">{label}</span></span>
                  <span className="h-2.5 bg-paper-2">
                    <span className={`block h-full ${acc < 0.85 ? 'bg-err' : 'bg-ink'}`} style={{ width: `${acc * 100}%` }} />
                  </span>
                  <span className="text-right tabular-nums">{(acc * 100).toFixed(1)}%</span>
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="mixups">
            <h2 id="mixups" className="text-xl font-extrabold text-ink">What it mixes up</h2>
            <p className="mt-1 text-[15px] text-muted">The most common wrong guesses, out of 2,000 doodles each.</p>
            <ul className="mt-4 divide-y divide-line border-y border-line">
              {confusions.map(([pair, n]) => {
                const [truth, guess] = pair.split(' -> ');
                return (
                  <li key={pair} className="flex items-baseline justify-between gap-3 py-2.5 text-[15px]">
                    <span>
                      a <b className="font-medium">{truth}</b> read as <b className="font-medium">{guess}</b>
                    </span>
                    <span className="tabular-nums text-muted">{n}×</span>
                  </li>
                );
              })}
            </ul>
          </section>
        </div>
      )}
    </>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-paper p-5">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="mt-1 text-2xl font-semibold">{value}</dd>
    </div>
  );
}
