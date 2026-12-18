// Turns canvas strokes into the 28x28 image the model was trained on, and runs the model.
//
// Quick, Draw! bitmaps are white strokes on black, cropped to the drawing and scaled so the
// longer side spans about 25 of the 28 pixels, centered. We redraw the strokes the same way at
// 256px and downsample, so a doodle on any canvas size looks like the training data.

import { forward, softmax, type Manifest, type Net } from './net';

export type Point = { x: number; y: number };
export type Stroke = Point[];

const SIZE = 28;
const BIG = 256;
const SPAN = 25 / SIZE; // fraction of the frame the longer side of the drawing fills
// Stroke width at 256px. Thinner than the training data's 18: on 240 unselected Quick, Draw!
// drawings it guessed 93.8% right at 12 against 92.1% at 18 (imessage/scripts/bench.ts).
const LINE = 12;

export function rasterize(strokes: Stroke[]): Float32Array | null {
  const points = strokes.flat();
  if (points.length < 2) return null;
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  const minX = Math.min(...xs), maxX = Math.max(...xs);
  const minY = Math.min(...ys), maxY = Math.max(...ys);
  const w = Math.max(maxX - minX, 1), h = Math.max(maxY - minY, 1);
  const scale = ((BIG - LINE) * SPAN) / Math.max(w, h);
  const offX = (BIG - w * scale) / 2, offY = (BIG - h * scale) / 2;

  const big = document.createElement('canvas');
  big.width = big.height = BIG;
  const ctx = big.getContext('2d')!;
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, BIG, BIG);
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = LINE;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const s of strokes) {
    if (!s.length) continue;
    ctx.beginPath();
    ctx.moveTo((s[0].x - minX) * scale + offX, (s[0].y - minY) * scale + offY);
    for (const p of s.slice(1)) ctx.lineTo((p.x - minX) * scale + offX, (p.y - minY) * scale + offY);
    if (s.length === 1) ctx.lineTo((s[0].x - minX) * scale + offX + 0.1, (s[0].y - minY) * scale + offY);
    ctx.stroke();
  }

  // Downsample in halves (256 -> 128 -> 64 -> 28) so thin lines blur instead of vanishing.
  let src: HTMLCanvasElement = big;
  for (const size of [128, 64, SIZE]) {
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const cx = c.getContext('2d')!;
    cx.imageSmoothingEnabled = true;
    cx.imageSmoothingQuality = 'high';
    cx.drawImage(src, 0, 0, size, size);
    src = c;
  }
  const data = src.getContext('2d')!.getImageData(0, 0, SIZE, SIZE).data;
  const out = new Float32Array(SIZE * SIZE);
  for (let i = 0; i < out.length; i++) out[i] = data[i * 4] / 255;
  return out;
}

export type Guess = { label: string; p: number };

let net: Promise<Net> | null = null;

/** Downloads the weights once (about 1.6 MB). */
export function loadModel() {
  net ??= (async () => {
    const [manifest, bin] = await Promise.all([
      fetch('/model/doodle.json').then((r) => r.json() as Promise<Manifest>),
      fetch('/model/doodle.bin').then((r) => r.arrayBuffer()),
    ]);
    return { manifest, weights: new Float32Array(bin) };
  })();
  return net;
}

export async function classify(image: Float32Array, top = 3): Promise<{ guesses: Guess[]; ms: number }> {
  const n = await loadModel();
  const t0 = performance.now();
  const probs = softmax(forward(n, image));
  const ms = performance.now() - t0;
  const guesses = probs
    .map((p, i) => ({ label: n.manifest.labels[i], p }))
    .sort((a, b) => b.p - a.p)
    .slice(0, top);
  return { guesses, ms };
}
