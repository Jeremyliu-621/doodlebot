import type { Metadata } from 'next';
import { Patrick_Hand } from 'next/font/google';
import './globals.css';

const hand = Patrick_Hand({ weight: '400', subsets: ['latin'], variable: '--font-hand' });

export const metadata: Metadata = {
  title: 'doodlebot',
  description: 'Draw something bad. It does something useful.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${hand.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
