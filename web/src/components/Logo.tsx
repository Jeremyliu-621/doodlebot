// The doodlebot mark: a little robot head, drawn with one wobbly pen.
export function Logo({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} fill="none" stroke="#3d3d3d" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M16 3.5v3.2" />
      <circle cx="16" cy="3" r="1.2" fill="#3d3d3d" />
      <path d="M6.5 9.5c5.8-1.4 13.2-1.2 19 .3.9 4.6 1 10.2-.2 14.6-6 1.6-12.6 1.5-18.7-.1-1.2-4.7-1.1-10.3-.1-14.8z" fill="#fbfaf6" />
      <path d="M11.4 15.2c.1.9.2 1.8.1 2.6M20.6 15c.1 1 .2 1.9 0 2.8" strokeWidth="2.6" />
      <path d="M11.8 21.2c2.6 1.4 5.8 1.4 8.4-.1" />
    </svg>
  );
}
