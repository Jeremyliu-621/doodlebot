// Small slices of the real app, built rather than drawn, for the "How it works" cards.

const panel = 'flex h-full flex-col rounded-lg border border-line bg-bg p-3';

/** 1: a wobbly cake on graph paper. */
export function DrawGraphic() {
  return (
    <div className={`${panel} graph items-center justify-center`}>
      <svg viewBox="0 0 120 90" className="h-24 w-auto" fill="none" stroke="#2c2a28" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-label="A hand-drawn cake">
        <path d="M22 78c25 2 52 2 78-1" />
        <path d="M26 77c-1-11 0-21 1-31 21-3 45-3 67 1 1 10 2 20 0 30" />
        <path d="M27 58c8 5 15-4 23 1s15-4 23 1 14-4 21 0" />
        <path d="M45 45c0-7 1-12 0-17M61 45c1-7 0-13 1-18M77 46c0-6 1-11 0-17" />
        <path d="M45 25c-3-3 0-7 1-9 2 3 3 6-1 9zM62 24c-3-3 0-7 1-9 2 3 3 6-1 9zM77 25c-3-3 0-7 1-9 2 3 3 6-1 9z" strokeWidth="2.2" />
      </svg>
    </div>
  );
}

/** 2: the top-3 guesses, as the studio shows them. */
export function GuessGraphic() {
  const rows = [
    { l: 'birthday cake', p: 94, top: true },
    { l: 'hourglass', p: 3 },
    { l: 'house', p: 1 },
  ];
  return (
    <div className={panel}>
      <div className="mb-2 flex justify-between font-mono text-[10px] text-faint">
        <span>top guesses</span>
        <span>2.8ms</span>
      </div>
      <div className="space-y-2">
        {rows.map((r) => (
          <div key={r.l} className="grid grid-cols-[5.5rem_1fr_1.8rem] items-center gap-2 text-[11px]">
            <span className="truncate text-text">{r.l}</span>
            <span className="h-2 overflow-hidden rounded-full bg-paper-2">
              <span className={`block h-full rounded-full ${r.top ? 'bg-ink' : 'bg-line-strong'}`} style={{ width: `${r.p}%` }} />
            </span>
            <span className="text-right font-mono text-[10px] text-muted">{r.p}%</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/** 3: the calendar event Composio created. */
export function ActGraphic() {
  return (
    <div className={panel}>
      <div className="mb-2 font-mono text-[10px] text-faint">GOOGLECALENDAR_CREATE_EVENT</div>
      <div className="rounded-md border border-line bg-paper p-2.5">
        <div className="flex items-start gap-2">
          <span className="mt-0.5 h-8 w-1 rounded-full bg-ok" aria-hidden />
          <div className="text-[11px] leading-snug">
            <div className="font-bold text-ink">Mom&apos;s birthday 🎂</div>
            <div className="text-muted">Friday, all day</div>
          </div>
        </div>
      </div>
      <div className="mt-2 flex items-center gap-1.5 text-[11px] text-ok">
        <svg viewBox="0 0 12 12" className="size-3" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
          <path d="M2.5 6.5l2.2 2.2 4.8-5" />
        </svg>
        added to your calendar
      </div>
    </div>
  );
}

/** 4: the confirm step for a risky doodle. */
export function AskGraphic() {
  return (
    <div className={panel}>
      <div className="text-[11px] leading-snug text-ink">
        💀 Cancel <b>Weekly sync</b> at 3:00 PM today? Three people are invited.
      </div>
      <div className="mt-3 flex gap-2">
        <span className="sketch-soft bg-err px-2.5 py-1 text-[10px] font-bold text-bg" style={{ borderColor: 'var(--color-err)' }}>
          Yes, do it
        </span>
        <span className="sketch-soft bg-paper px-2.5 py-1 text-[10px] font-bold text-ink">No</span>
      </div>
    </div>
  );
}
