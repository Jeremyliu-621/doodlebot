// Scrapbook bits: tape, stamps, red pen. All drawn here, no images.

type Pos = { className?: string; style?: React.CSSProperties };

/** A strip of masking tape. Position it with className (absolute + top/left + rotate). */
export function Tape({ className = '', style }: Pos) {
  return <span aria-hidden className={`tape ${className}`} style={style} />;
}

/** The filters the hand-drawn outlines use. Rendered once, in the root layout. */
export function PaperFilters() {
  return (
    <svg aria-hidden width="0" height="0" style={{ position: 'absolute' }}>
      <filter id="rough" x="-5%" y="-5%" width="110%" height="110%">
        <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="4" />
        <feDisplacementMap in="SourceGraphic" scale="3.2" xChannelSelector="R" yChannelSelector="G" />
      </filter>
      <filter id="rough-more" x="-5%" y="-5%" width="110%" height="110%">
        <feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="2" seed="11" />
        <feDisplacementMap in="SourceGraphic" scale="5" xChannelSelector="R" yChannelSelector="G" />
      </filter>
      {/* Rubber-stamp ink: knock random specks out of the shape. */}
      <filter id="stamp-ink">
        <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="1" seed="2" result="n" />
        <feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -2.4 1.55" result="specks" />
        <feComposite in="SourceGraphic" in2="specks" operator="in" result="inked" />
        <feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="2" seed="9" result="w" />
        <feDisplacementMap in="inked" in2="w" scale="2.5" xChannelSelector="R" yChannelSelector="G" />
      </filter>
    </svg>
  );
}

/** A round rubber stamp: a word in the middle, "doodlebot" around the ring. */
export function Stamp({ word, className = '' }: { word: string; className?: string }) {
  return (
    <svg viewBox="0 0 140 140" className={`stamp ${className}`} role="img" aria-label={`Stamped: ${word}`}>
      <g filter="url(#stamp-ink)" fill="none" stroke="currentColor">
        <circle cx="70" cy="70" r="62" strokeWidth="4.5" />
        <circle cx="70" cy="70" r="54" strokeWidth="1.6" />
        <circle cx="70" cy="70" r="33" strokeWidth="1.6" />
        <path id="stamp-ring" d="M70 70m-43.5 0a43.5 43.5 0 1 1 87 0a43.5 43.5 0 1 1 -87 0" stroke="none" />
        <text fill="currentColor" stroke="none" fontSize="12.5" fontWeight="800" letterSpacing="3.2">
          <textPath href="#stamp-ring">DOODLEBOT ✶ DOODLEBOT ✶ DOODLEBOT ✶</textPath>
        </text>
        <rect x="8" y="57" width="124" height="27" fill="var(--color-paper)" stroke="currentColor" strokeWidth="3.5" transform="rotate(-8 70 70)" />
        <text
          x="70" y="76" textAnchor="middle" fill="currentColor" stroke="none"
          fontSize={word.length > 7 ? 17 : 21} fontWeight="800" letterSpacing="1.5"
          transform="rotate(-8 70 70)"
        >
          {word.toUpperCase()}
        </text>
      </g>
    </svg>
  );
}

/** A red-pen loop around whatever it wraps, drawn on when it appears. */
export function RedCircle({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <span className={`relative inline-block ${className}`}>
      {children}
      <svg aria-hidden viewBox="0 0 200 80" preserveAspectRatio="none" className="red-circle pointer-events-none absolute -inset-x-4 -inset-y-3 h-[calc(100%+1.5rem)] w-[calc(100%+2rem)]">
        <path
          d="M30 14C70 2 165 4 190 26c14 14 2 36-40 44C95 80 22 76 9 54-2 34 20 18 62 10"
          fill="none" stroke="var(--color-err)" strokeWidth="2.6" strokeLinecap="round" pathLength={1}
          vectorEffect="non-scaling-stroke"
        />
      </svg>
    </span>
  );
}

/** A hand-drawn arrow, for pointing at things. */
export function Arrow({ className = '' }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 80 50" className={className} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 8c14 2 34 6 46 18 7 7 11 13 14 20" />
      <path d="M52 40l12 6 3-13" />
    </svg>
  );
}

/** A small red-pen dot: "asks before it changes anything". */
export function RedDot({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 12 12" className={`inline-block size-3 align-[-1px] text-err ${className}`} aria-label="asks first" role="img">
      <path d="M6 1.5c2.6-.2 4.6 1.8 4.4 4.4-.2 2.6-2.4 4.4-4.8 4.1C3.2 9.7 1.4 7.6 1.6 5.4 1.8 3.2 3.6 1.7 6 1.5z" fill="currentColor" />
    </svg>
  );
}
