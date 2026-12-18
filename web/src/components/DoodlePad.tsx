'use client';

import { useCallback, useEffect, useImperativeHandle, useRef, useState, type Ref } from 'react';
import { classify, loadModel, rasterize, type Guess, type Stroke } from '@/lib/doodle';
import { Doodle, type Strokes } from './Doodle';

// Doodles the empty pad suggests, one after another, drawn faintly like a tracing.
const PROMPTS = ['birthday cake', 'coffee cup', 'skull', 'dumbbell', 'headphones', 'pizza', 'alarm clock', 'dog'];

export type PadHandle = {
  clear: () => void;
  /** Draw someone's doodle onto the pad, stroke by stroke, guessing as it goes. */
  play: (strokes: Strokes) => void;
  /** A small PNG of the current doodle, for the history. */
  thumb: () => string;
};

type Props = {
  ref?: Ref<PadHandle>;
  onGuess: (guesses: Guess[], ms: number) => void;
  onClear: () => void;
};

const INK = '#2c2a28';

// A sheet of graph paper you draw on with mouse, pen or finger. It guesses after every
// stroke and, at most every 120ms, while you are still drawing.
export function DoodlePad({ ref, onGuess, onClear }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const strokes = useRef<Stroke[]>([]);
  const drawing = useRef(false);
  const lastGuess = useRef(0);
  const [ready, setReady] = useState(false);
  const [empty, setEmpty] = useState(true);
  const [sheet, setSheet] = useState<'idle' | 'crumple' | 'fresh'>('idle');
  const [prompt, setPrompt] = useState(0);
  const playing = useRef(0); // id of the replay in progress; 0 when none

  // Cycle the suggestion while the pad is empty.
  useEffect(() => {
    if (!empty || !ready) return;
    const t = setInterval(() => setPrompt((i) => (i + 1) % PROMPTS.length), 3800);
    return () => clearInterval(t);
  }, [empty, ready]);

  useEffect(() => {
    loadModel().then(() => setReady(true));
  }, []);

  const guess = useCallback(async () => {
    const image = rasterize(strokes.current);
    if (!image) return;
    const { guesses, ms } = await classify(image);
    onGuess(guesses, ms);
  }, [onGuess]);

  const pen = () => {
    const g = canvas.current!.getContext('2d')!;
    g.lineWidth = 5;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.strokeStyle = INK;
    return g;
  };

  const point = (e: React.PointerEvent) => {
    const r = canvas.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  const down = (e: React.PointerEvent) => {
    if (sheet === 'crumple') return;
    playing.current = 0; // your pen wins over a replay
    canvas.current!.setPointerCapture(e.pointerId);
    drawing.current = true;
    const p = point(e);
    strokes.current.push([p]);
    setEmpty(false);
    const g = pen();
    g.beginPath();
    g.moveTo(p.x, p.y);
    g.lineTo(p.x + 0.1, p.y);
    g.stroke();
  };

  const move = (e: React.PointerEvent) => {
    if (!drawing.current) return;
    const s = strokes.current[strokes.current.length - 1];
    const prev = s[s.length - 1];
    const p = point(e);
    s.push(p);
    const g = pen();
    g.beginPath();
    g.moveTo(prev.x, prev.y);
    g.lineTo(p.x, p.y);
    g.stroke();
    const now = performance.now();
    if (ready && now - lastGuess.current > 120) {
      lastGuess.current = now;
      void guess();
    }
  };

  const up = () => {
    if (!drawing.current) return;
    drawing.current = false;
    if (ready) void guess();
  };

  const wipe = useCallback(() => {
    strokes.current = [];
    const c = canvas.current!;
    c.getContext('2d')!.clearRect(0, 0, c.width, c.height);
    setEmpty(true);
    onClear();
  }, [onClear]);

  // Crumple the sheet; the real wipe happens when the ball is gone (see onAnimationEnd).
  const clear = useCallback(() => {
    playing.current = 0;
    if (!strokes.current.length) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) wipe();
    else setSheet('crumple');
  }, [wipe]);

  const play = useCallback(
    (doodle: Strokes) => {
      const c = canvas.current!;
      wipe();
      setSheet('fresh');
      const id = Date.now();
      playing.current = id;
      setEmpty(false);
      // Fit the 0-255 drawing into the middle 70% of the pad.
      const k = (Math.min(c.width, c.height) * 0.7) / 255;
      const ox = (c.width - 255 * k) / 2, oy = (c.height - 255 * k) / 2;
      const queue = doodle.map(([xs, ys]) => xs.map((x, i) => ({ x: ox + x * k, y: oy + ys[i] * k })));
      let si = 0, pi = 0, last = 0;
      const step = (t: number) => {
        if (playing.current !== id) return;
        if (t - last < 16) return void requestAnimationFrame(step);
        last = t;
        const g = pen();
        const s = queue[si];
        if (pi === 0) strokes.current.push([s[0]]);
        const cur = strokes.current[strokes.current.length - 1];
        const from = s[Math.max(0, pi - 1)], to = s[pi];
        g.beginPath(); g.moveTo(from.x, from.y); g.lineTo(to.x + (pi ? 0 : 0.1), to.y); g.stroke();
        if (pi) cur.push(to);
        pi++;
        if (pi >= s.length) { si++; pi = 0; if (ready) void guess(); }
        else if (pi % 4 === 0 && ready) void guess();
        if (si < queue.length) requestAnimationFrame(step);
        else playing.current = 0;
      };
      requestAnimationFrame(step);
    },
    [wipe, guess, ready],
  );

  useImperativeHandle(ref, () => ({
    clear,
    play,
    thumb: () => {
      const t = document.createElement('canvas');
      t.width = t.height = 96;
      const g = t.getContext('2d')!;
      g.fillStyle = '#ffffff';
      g.fillRect(0, 0, 96, 96);
      g.drawImage(canvas.current!, 0, 0, 96, 96);
      return t.toDataURL('image/png');
    },
  }), [clear, play]);

  // Match the canvas buffer to its on-screen size so lines are not stretched.
  useEffect(() => {
    const c = canvas.current!;
    // On resize, scale what's drawn to the new size instead of losing it.
    const fit = () => {
      const r = c.getBoundingClientRect();
      const w = Math.round(r.width), h = Math.round(r.height);
      if (!w || (c.width === w && c.height === h)) return;
      const k = c.width ? w / c.width : 1;
      c.width = w;
      c.height = h;
      strokes.current = strokes.current.map((st) => st.map((q) => ({ x: q.x * k, y: q.y * k })));
      const g = pen();
      for (const st of strokes.current) {
        g.beginPath();
        g.moveTo(st[0].x, st[0].y);
        for (const q of st) g.lineTo(q.x, q.y);
        if (st.length === 1) g.lineTo(st[0].x + 0.1, st[0].y);
        g.stroke();
      }
    };
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, []);

  return (
    <div className="relative">
      <div
        className={`relative overflow-hidden ${sheet === 'crumple' ? 'crumple' : sheet === 'fresh' ? 'fresh-sheet' : ''}`}
        onAnimationEnd={(e) => {
          if (e.target !== e.currentTarget) return;
          if (sheet === 'crumple') { wipe(); setSheet('fresh'); }
          else if (sheet === 'fresh') setSheet('idle');
        }}
      >
        <canvas
          ref={canvas}
          aria-label="Drawing pad. Draw with your mouse, pen or finger."
          className="graph pencil-cursor block aspect-square w-full touch-none"
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={up}
        />
        {empty && (
          <div aria-hidden className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-faint">
            {ready ? (
              <>
                <Doodle key={prompt} label={PROMPTS[prompt]} draw pace={0.35} weight={1.1} className="size-[38%] text-line-strong" />
                <p className="mt-3 text-[18px]">try {/^[aeiou]/.test(PROMPTS[prompt]) ? 'an' : 'a'} {PROMPTS[prompt]}</p>
              </>
            ) : (
              <p className="text-[18px]">sharpening pencils…</p>
            )}
          </div>
        )}
      </div>
      <button
        onClick={clear}
        disabled={empty}
        aria-label="Clear the pad"
        title="Crumple it up"
        className="ink-btn ghost absolute right-4 top-4 z-10 h-9 px-3.5 text-[14px] disabled:pointer-events-none disabled:opacity-0"
      >
        <svg aria-hidden viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M6 9c-1 3 0 7 3 9 3 2 7 1 9-2 2-3 1-7-1-9-3-2-6-2-8-1" />
          <path d="M9 11c2-1 4 0 5 2M8 15c2 0 3-1 4-3" />
        </svg>
        Crumple
      </button>
    </div>
  );
}
