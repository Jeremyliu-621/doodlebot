'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const ITEMS = [
  { href: '/dashboard', label: 'Overview' },
  { href: '/dashboard/history', label: 'History' },
  { href: '/dashboard/connections', label: 'Connected apps' },
  { href: '/dashboard/model', label: 'Model' },
];

export function DashNav() {
  const path = usePathname();
  return (
    <nav aria-label="Dashboard" className="border-b border-line px-5 py-3 md:w-52 md:shrink-0 md:border-b-0 md:border-r md:py-8">
      <ul className="no-scrollbar flex gap-1 overflow-x-auto md:flex-col">
        {ITEMS.map(({ href, label }) => {
          const active = path === href;
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? 'page' : undefined}
                className={`block whitespace-nowrap border-l-2 px-3 py-1.5 text-[15px] ${
                  active ? 'border-ink font-semibold' : 'border-transparent text-muted hover:text-ink'
                }`}
              >
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
