import type { Metadata } from 'next';
import { Gaegu, Schibsted_Grotesk } from 'next/font/google';
import { SiteNav } from '@/components/SiteNav';
import './globals.css';

const ui = Schibsted_Grotesk({ subsets: ['latin'], variable: '--font-ui' });
const hand = Gaegu({ weight: ['400', '700'], subsets: ['latin'], variable: '--font-handwriting' });

export const metadata: Metadata = {
  title: 'doodlebot',
  description: 'Draw something bad. It does something useful.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={`${ui.variable} ${hand.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <SiteNav />
        {children}
      </body>
    </html>
  );
}
