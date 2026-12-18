'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Logo } from './Logo';

export const GITHUB_URL = 'https://github.com/Jeremyliu-621/doodlebot';

export function SiteNav() {
  const path = usePathname();
  const [scrolled, setScrolled] = useState(false);
  // null until the first time it moves, so nothing animates on page load.
  const [away, setAway] = useState<boolean | null>(null);

  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 6);
      // Leave when scrolling down past the top, come back on any scroll up.
      if (y > 120 && y > last + 4) setAway(true);
      else if (y < last - 4 || y < 40) setAway((a) => (a === null ? null : false));
      last = y;
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const inDashboard = path.startsWith('/dashboard');

  return (
    <>
      {away && (
        <span key="whoosh" aria-hidden className="nav-whoosh pointer-events-none fixed left-1/2 top-2 z-50 text-[22px] font-extrabold text-ink">
          zoop!
        </span>
      )}
    <header
      data-away={away === null ? undefined : away}
      className={`nav-comic fixed inset-x-0 top-0 z-50 bg-bg/85 px-6 backdrop-blur-md transition-colors ${
        scrolled || inDashboard ? 'border-b border-line' : 'border-b border-transparent'
      }`}
    >
      <div className="mx-auto flex h-12 max-w-[1300px] items-center justify-between">
        <Link href="/" className="flex items-center gap-2">
          <Logo className="h-[26px] w-[26px]" />
          <span className="text-[17px] font-bold leading-none tracking-tight text-ink">doodlebot</span>
        </Link>

        <div className="flex items-center gap-5">
          <Link
            href="/dashboard"
            aria-current={inDashboard ? 'page' : undefined}
            className={`text-[15px] transition-colors hover:text-ink ${inDashboard ? 'font-semibold text-ink' : 'text-muted'}`}
          >
            Dashboard
          </Link>
          <a href={GITHUB_URL} target="_blank" rel="noopener noreferrer" className="hidden text-[15px] text-muted transition-colors hover:text-ink sm:inline">
            GitHub
          </a>
          <Link
            href="/#draw"
            className="sketch-soft inline-flex h-8 items-center bg-ink px-4 text-[14px] font-semibold text-bg transition-transform hover:-translate-y-px"
          >
            Draw
          </Link>
        </div>
      </div>
      <span aria-hidden className="nav-speedlines" />
    </header>
    </>
  );
}
