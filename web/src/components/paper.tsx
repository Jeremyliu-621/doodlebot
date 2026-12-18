// Small hand-made bits used across the site.

/** The filters the hand-drawn bits use. Rendered once, in the root layout. */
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
    </svg>
  );
}

/** A small red dot: "asks before it changes anything". */
export function RedDot({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 12 12" className={`inline-block size-3 align-[-1px] text-err ${className}`} aria-label="asks first" role="img">
      <path d="M6 1.5c2.6-.2 4.6 1.8 4.4 4.4-.2 2.6-2.4 4.4-4.8 4.1C3.2 9.7 1.4 7.6 1.6 5.4 1.8 3.2 3.6 1.7 6 1.5z" fill="currentColor" />
    </svg>
  );
}
