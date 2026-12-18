// Turns canvas strokes into the 28x28 image the model was trained on, and runs the model.
//
// Quick, Draw! bitmaps are white strokes on black, cropped to the drawing and scaled so the
// longer side spans about 25 of the 28 pixels, centered. We redraw the strokes the same way at
// 256px and downsample, so a doodle on any canvas size looks like the training data.

import type { InferenceSession } from 'onnxruntime-web';

export type Point = { x: number; y: number };
export type Stroke = Point[];

const SIZE = 28;
const BIG = 256;
const SPAN = 25 / SIZE; // fraction of the frame the longer side of the drawing fills
const LINE = 18; // stroke width at 256px, about 2px at 28px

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

let session: Promise<{ session: InferenceSession; labels: string[] }> | null = null;

export function loadModel() {
  session ??= (async () => {
    const ort = await import('onnxruntime-web');
    ort.env.wasm.wasmPaths = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.31.1/dist/';
    const [s, labels] = await Promise.all([
      ort.InferenceSession.create('/model/doodle.onnx', { executionProviders: ['wasm'] }),
      fetch('/model/labels.json').then((r) => r.json() as Promise<string[]>),
    ]);
    return { session: s, labels };
  })();
  return session;
}

export async function classify(image: Float32Array, top = 3): Promise<{ guesses: Guess[]; ms: number }> {
  const ort = await import('onnxruntime-web');
  const { session: s, labels } = await loadModel();
  const t0 = performance.now();
  const out = await s.run({ image: new ort.Tensor('float32', image, [1, 1, SIZE, SIZE]) });
  const ms = performance.now() - t0;
  const logits = out.logits.data as Float32Array;
  const max = Math.max(...logits);
  const exp = Array.from(logits, (v) => Math.exp(v - max));
  const sum = exp.reduce((a, b) => a + b, 0);
  const guesses = exp
    .map((e, i) => ({ label: labels[i], p: e / sum }))
    .sort((a, b) => b.p - a.p)
    .slice(0, top);
  return { guesses, ms };
}
