'use client';

import { useMemo, useState } from 'react';
import { OutcomeText, PageTitle, Thumb } from '@/components/dash';
import { clearHistory, useHistory, type Outcome } from '@/lib/history';

const FILTERS: { value: 'all' | Outcome; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'done', label: 'Done' },
  { value: 'confirmed', label: 'Done after yes' },
  { value: 'declined', label: 'Said no' },
  { value: 'error', label: 'Failed' },
];

export default function HistoryPage() {
  const history = useHistory();
  const [filter, setFilter] = useState<(typeof FILTERS)[number]['value']>('all');
  const [query, setQuery] = useState('');
  const [armed, setArmed] = useState(false);

  const rows = useMemo(
    () =>
      history.filter(
        (e) => (filter === 'all' || e.outcome === filter) && (!query || e.label.includes(query.toLowerCase())),
      ),
    [history, filter, query],
  );

  return (
    <>
      <PageTitle title="History">
        {history.length > 0 &&
          (armed ? (
            <span className="flex items-center gap-2 text-[15px]">
              Delete all {history.length} doodles from this browser?
              <button onClick={() => { clearHistory(); setArmed(false); }} className="border border-err bg-err px-3 py-1 text-bg">
                Delete
              </button>
              <button onClick={() => setArmed(false)} className="border border-line-strong px-3 py-1 hover:border-ink">
                Keep
              </button>
            </span>
          ) : (
            <button onClick={() => setArmed(true)} className="text-[15px] text-muted hover:text-err">
              Clear history
            </button>
          ))}
      </PageTitle>

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div role="radiogroup" aria-label="Filter by outcome" className="flex border border-line-strong">
          {FILTERS.map((f) => (
            <button
              key={f.value}
              role="radio"
              aria-checked={filter === f.value}
              onClick={() => setFilter(f.value)}
              className={`px-3 py-1.5 text-sm ${filter === f.value ? 'bg-ink text-bg' : 'hover:bg-paper-2'}`}
            >
              {f.label}
            </button>
          ))}
        </div>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Find a doodle, like cake"
          aria-label="Find a doodle"
          className="min-w-0 flex-1 border border-line-strong bg-paper px-3 py-1.5 text-sm focus:border-ink"
        />
      </div>

      {rows.length === 0 ? (
        <p className="border border-dashed border-line-strong p-8 text-muted">
          {history.length ? 'No doodles match. Try another filter.' : 'No doodles yet. Draw one on the front page.'}
        </p>
      ) : (
        <div className="overflow-x-auto border border-line">
          <table className="w-full text-left text-[15px]">
            <thead className="border-b border-line bg-paper text-sm text-muted">
              <tr>
                <th className="px-4 py-2 font-normal">Doodle</th>
                <th className="px-4 py-2 font-normal">Guess</th>
                <th className="px-4 py-2 text-right font-normal">Sure</th>
                <th className="px-4 py-2 text-right font-normal">Guess time</th>
                <th className="px-4 py-2 font-normal">What happened</th>
                <th className="px-4 py-2 font-normal">When</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.map((e) => (
                <tr key={e.id} className="align-middle hover:bg-paper">
                  <td className="px-4 py-2"><Thumb entry={e} size={40} /></td>
                  <td className="px-4 py-2 font-medium">{e.label}</td>
                  <td className="px-4 py-2 text-right tabular-nums">{Math.round(e.p * 100)}%</td>
                  <td className="px-4 py-2 text-right tabular-nums">{e.ms.toFixed(1)} ms</td>
                  <td className="max-w-80 px-4 py-2">
                    <OutcomeText outcome={e.outcome} />
                    <p className="truncate text-sm text-muted" title={e.text}>{e.text}</p>
                  </td>
                  <td className="whitespace-nowrap px-4 py-2 text-muted">
                    {new Date(e.at).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
