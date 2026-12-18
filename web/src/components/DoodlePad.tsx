'use client';

import { useCallback, useEffect, useImperativeHandle, useRef, useState, type Ref } from 'react';
import { classify, loadModel, rasterize, type Guess, type Stroke } from '@/lib/doodle';

export type PadHandle = {
  clear: () => void;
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

  const clear = useCallback(() => {
    strokes.current = [];
    const c = canvas.current!;
    c.getContext('2d')!.clearRect(0, 0, c.width, c.height);
    setEmpty(true);
    onClear();
  }, [onClear]);

  useImperativeHandle(ref, () => ({
    clear,
    thumb: () => {
      const t = document.createElement('canvas');
      t.width = t.height = 96;
      const g = t.getContext('2d')!;
      g.fillStyle = '#ffffff';
      g.fillRect(0, 0, 96, 96);
      g.drawImage(canvas.current!, 0, 0, 96, 96);
      return t.toDataURL('image/png');
    },
  }), [clear]);

  // Match the canvas buffer to its on-screen size so lines are not stretched.
  useEffect(() => {
    const c = canvas.current!;
    const fit = () => {
      const r = c.getBoundingClientRect();
      if (c.width === Math.round(r.width) && c.height === Math.round(r.height)) return;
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
    <div className="relative">
      <canvas
        ref={canvas}
        aria-label="Drawing pad. Draw with your mouse, pen or finger."
        className="graph block aspect-square w-full touch-none cursor-crosshair"
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
      />
      {empty && (
        <p className="pointer-events-none absolute inset-0 flex items-center justify-center px-6 text-center text-[19px] text-faint">
          {ready ? 'draw a cake, a skull, a coffee cup…' : 'loading the model…'}
        </p>
      )}
      <button
        onClick={clear}
        disabled={empty}
        className="sketch-soft absolute right-3 top-3 bg-paper px-3 py-1 text-[14px] font-semibold text-ink transition-transform hover:-translate-y-px disabled:opacity-0"
      >
        Clear
      </button>
    </div>
  );
}
