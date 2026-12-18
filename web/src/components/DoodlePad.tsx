'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { classify, loadModel, rasterize, type Guess, type Stroke } from '@/lib/doodle';

type Props = {
  onGuess: (guesses: Guess[], ms: number) => void;
  onClear: () => void;
};

// A canvas you draw on with mouse, pen or finger. It guesses after every stroke and,
// at most every 150ms, while you are still drawing.
export function DoodlePad({ onGuess, onClear }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const strokes = useRef<Stroke[]>([]);
  const drawing = useRef(false);
  const lastGuess = useRef(0);
  const [ready, setReady] = useState(false);
  const [empty, setEmpty] = useState(true);

  useEffect(() => {
    loadModel().then(() => setReady(true));
  }, []);

  const guess = useCallback(async () => {
    const image = rasterize(strokes.current);
    if (!image) return;
    const { guesses, ms } = await classify(image);
    onGuess(guesses, ms);
  }, [onGuess]);

  const point = (e: React.PointerEvent) => {
    const r = canvas.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  const ctx = () => {
    const c = canvas.current!;
    const g = c.getContext('2d')!;
    g.lineWidth = 6;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.strokeStyle = '#1f1d1a';
    return g;
  };

  const down = (e: React.PointerEvent) => {
    canvas.current!.setPointerCapture(e.pointerId);
    drawing.current = true;
    const p = point(e);
    strokes.current.push([p]);
    setEmpty(false);
    const g = ctx();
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
    const g = ctx();
    g.beginPath();
    g.moveTo(prev.x, prev.y);
    g.lineTo(p.x, p.y);
    g.stroke();
    const now = performance.now();
    if (ready && now - lastGuess.current > 150) {
      lastGuess.current = now;
      void guess();
    }
  };

  const up = () => {
    if (!drawing.current) return;
    drawing.current = false;
    if (ready) void guess();
  };

  const clear = () => {
    strokes.current = [];
    const c = canvas.current!;
    c.getContext('2d')!.clearRect(0, 0, c.width, c.height);
    setEmpty(true);
    onClear();
  };

  // Match the canvas buffer to its on-screen size so lines are not stretched.
  useEffect(() => {
    const c = canvas.current!;
    const fit = () => {
      const r = c.getBoundingClientRect();
      c.width = r.width;
      c.height = r.height;
      strokes.current = [];
      setEmpty(true);
    };
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, []);

  return (
    <div className="relative w-full">
      <canvas
        ref={canvas}
        className="paper aspect-square w-full touch-none cursor-crosshair rounded-2xl border-2 border-ink shadow-[4px_4px_0_#1f1d1a]"
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
      />
      {empty && (
        <p className="pointer-events-none absolute inset-0 flex items-center justify-center text-3xl text-ink/30">
          {ready ? 'draw something…' : 'waking up…'}
        </p>
      )}
      <button
        onClick={clear}
        className="absolute right-3 top-3 rounded-full border-2 border-ink bg-paper px-3 py-1 text-lg hover:bg-yellow-100"
      >
        clear
      </button>
    </div>
  );
}
