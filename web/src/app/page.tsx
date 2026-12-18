'use client';

import { useCallback, useState } from 'react';
import { DoodlePad } from '@/components/DoodlePad';
import { ACTIONS } from '@/lib/actions';
import type { Guess } from '@/lib/doodle';

const SURE = 0.6; // below this the bot asks instead of acting

export default function Home() {
  const [guesses, setGuesses] = useState<Guess[]>([]);
  const [ms, setMs] = useState(0);

  const onGuess = useCallback((g: Guess[], t: number) => {
    setGuesses(g);
    setMs(t);
  }, []);
  const onClear = useCallback(() => setGuesses([]), []);

  const top = guesses[0];
  const action = top ? ACTIONS[top.label] : undefined;

  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-6 px-5 py-10">
      <header>
        <h1 className="text-6xl">doodlebot</h1>
        <p className="text-2xl text-ink/70">draw something bad. it does something useful.</p>
      </header>

      <DoodlePad onGuess={onGuess} onClear={onClear} />

      <section className="min-h-32 rounded-2xl border-2 border-ink bg-white p-5 text-2xl shadow-[4px_4px_0_#1f1d1a]">
        {!top && <p className="text-ink/50">i&apos;ll guess while you draw.</p>}
        {top && action && (
          <>
            <p>
              <span className="wobble mr-2 inline-block">{action.emoji}</span>
              {top.p >= SURE ? (
                <>
                  that&apos;s a <b>{top.label}</b>. i&apos;ll {action.says}.
                </>
              ) : (
                <>
                  is that a <b>{top.label}</b>? keep going…
                </>
              )}
            </p>
            <p className="mt-3 font-mono text-sm text-ink/50">
              {guesses.map((g) => `${g.label} ${(g.p * 100).toFixed(0)}%`).join(' · ')} · {ms.toFixed(1)}ms on your device
            </p>
          </>
        )}
      </section>
    </main>
  );
}
