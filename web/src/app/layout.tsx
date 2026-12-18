import type { Metadata } from 'next';
import { Geist_Mono, Shantell_Sans } from 'next/font/google';
import { Footer } from '@/components/Footer';
import { SiteNav } from '@/components/SiteNav';
import './globals.css';

const hand = Shantell_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-shantell',
  display: 'swap',
});
const mono = Geist_Mono({ subsets: ['latin'], variable: '--font-geist-mono', display: 'swap' });

export const metadata: Metadata = {
  title: 'doodlebot: draw something bad, it does something useful',
  description: 'Draw a doodle. A tiny model guesses it in your browser, and Composio does the matching thing in your calendar or inbox.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={`${hand.variable} ${mono.variable}`}>
      <body className="flex min-h-screen flex-col bg-bg font-hand text-text antialiased">
        <SiteNav />
        <div className="flex flex-1 flex-col pt-12">{children}</div>
        <Footer />
      </body>
    </html>
  );
}
