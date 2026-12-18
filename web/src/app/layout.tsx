import type { Metadata } from 'next';
import { Geist_Mono, Shantell_Sans } from 'next/font/google';
import { Footer } from '@/components/Footer';
import { PaperFilters } from '@/components/paper';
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
  title: 'doodlebot',
  description: 'Doodle something for your day.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={`${hand.variable} ${mono.variable}`}>
      <body className="flex min-h-screen flex-col bg-bg font-hand text-text antialiased">
        <PaperFilters />
        <SiteNav />
        <div className="flex flex-1 flex-col pt-12">{children}</div>
        <Footer />
      </body>
    </html>
  );
}
