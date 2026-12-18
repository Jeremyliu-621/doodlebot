'use client';

import { useMemo, useState } from 'react';
import { PageTitle, Polaroid } from '@/components/dash';
import { Empty } from '../page';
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
            <span className="flex items-center gap-4 text-[16px]">
              Delete all {history.length} from this browser?
              <button onClick={() => { clearHistory(); setArmed(false); }} className="ink-btn danger h-10 px-5 text-[15px]">
                Delete
              </button>
              <button onClick={() => setArmed(false)} className="link-btn text-[15px]">Keep</button>
            </span>
          ) : (
            <button onClick={() => setArmed(true)} className="link-btn text-[15px] hover:text-err">
              Clear history
            </button>
          ))}
      </PageTitle>

      {history.length === 0 ? (
        <Empty />
      ) : (
        <>
          <div className="mb-8 flex flex-wrap items-end gap-x-6 gap-y-3">
            <div role="radiogroup" aria-label="Filter by outcome" className="flex flex-wrap gap-x-4 gap-y-1">
              {FILTERS.map((f) => (
                <button
                  key={f.value}
                  role="radio"
                  aria-checked={filter === f.value}
                  onClick={() => setFilter(f.value)}
                  className={`text-[16px] ${filter === f.value ? 'hand-underline font-bold text-ink' : 'text-muted hover:text-ink'}`}
                >
                  {f.label}
                </button>
              ))}
            </div>
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="find one, like cake"
              aria-label="Find a doodle"
              className="ml-auto w-56 border-b-[1.5px] border-ink bg-transparent px-0.5 pb-1 text-[16px] outline-none placeholder:text-faint"
            />
          </div>

          {rows.length === 0 ? (
            <p className="text-[17px] text-muted">None match. Try another filter.</p>
          ) : (
            <ul className="grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-3 lg:grid-cols-5">
              {rows.map((e) => (
                <li key={e.id}>
                  <Polaroid entry={e}>
                    <p className="mt-1 truncate text-[13px] text-muted" title={e.text}>{e.text}</p>
                    <p className="mt-1 flex justify-between font-mono text-[11.5px] text-faint">
                      <span>{Math.round(e.p * 100)}% sure</span>
                      <span>{new Date(e.at).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}</span>
                    </p>
                  </Polaroid>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </>
  );
}
