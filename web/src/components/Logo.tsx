// The cat from LeetMeow (github.com/Jeremyliu-621/leetlock-site), drawn by hand.
export function Logo({ className = '' }: { className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element -- a small static PNG
  return <img src="/brand/leetmeow.png" alt="" className={className} />;
}
