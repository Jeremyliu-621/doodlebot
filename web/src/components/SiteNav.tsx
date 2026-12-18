'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const LINKS = [
  { href: '/', label: 'Draw' },
  { href: '/dashboard', label: 'Dashboard' },
  { href: '/how', label: 'How it works' },
];

export function SiteNav() {
  const path = usePathname();
  return (
    <header className="border-b border-ink/15 bg-paper">
      <nav className="mx-auto flex h-14 max-w-6xl items-center gap-8 px-5">
        <Link href="/" className="font-hand text-3xl font-bold leading-none tracking-tight">
          doodlebot
        </Link>
        <ul className="flex gap-6 text-[15px]">
          {LINKS.map(({ href, label }) => {
            const active = href === '/' ? path === '/' : path.startsWith(href);
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={active ? 'page' : undefined}
                  className={active ? 'font-semibold text-ink' : 'text-pencil hover:text-ink'}
                >
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
        <a
          href="https://github.com/Jeremyliu-621/doodlebot"
          className="ml-auto text-[15px] text-pencil hover:text-ink"
        >
          Source on GitHub
        </a>
      </nav>
    </header>
  );
}
