// Turns an iMessage drawing (a PNG of strokes on white, black or transparent) into the
// 28x28 white-on-black image the model was trained on, and guesses it with the same forward
// pass the website uses (web/src/lib/net.ts).
//
// The strokes in a phone drawing are thin, so we redraw every ink pixel as a disk (12px wide at
// 252), then average 9x9 blocks down to 28x28, as
// model/fetch_strokes.py does.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { PNG } from 'pngjs';
import { forward, softmax, type Manifest, type Net } from '../../web/src/lib/net.ts';

const SIZE = 28;
const BIG = 252; // 28 * 9
// 12, not the 18 the training strokes used: on 750 unselected Quick, Draw! drawings sent as
// phone-style PNGs (scripts/bench.ts) it guessed 93.7% right against 92.7% at 14 and fewer at 18.
const LINE = Number(process.env.SEE_LINE ?? 12);
const SPAN = 25 / SIZE;

const modelDir = fileURLToPath(new URL('../../web/public/model/', import.meta.url));
const net: Net = {
  manifest: JSON.parse(readFileSync(modelDir + 'doodle.json', 'utf8')) as Manifest,
  weights: new Float32Array(new Uint8Array(readFileSync(modelDir + 'doodle.bin')).buffer),
};

export function toInput(png: Buffer): Float32Array | null {
  const img = PNG.sync.read(png);
  const { width: W, height: H, data } = img;
  // Ink is whatever differs from the background. Phones in light mode send dark ink on white, in dark
  // mode white ink on black, and some drawings come on a transparent background. The background is
  // what most of the border is.
  const lum = (i: number) => (data[i * 4]! + data[i * 4 + 1]! + data[i * 4 + 2]!) / 3;
  const opaque = (i: number) => data[i * 4 + 3]! > 128;
  const border: number[] = [];
  for (let x = 0; x < W; x += 4) border.push(x, (H - 1) * W + x);
  for (let y = 0; y < H; y += 4) border.push(y * W, y * W + W - 1);
  const clear = border.filter((i) => !opaque(i)).length > border.length / 2;
  const bgLum = clear ? 0 : border.map(lum).sort((a, b) => a - b)[border.length >> 1]!;
  const isInk = (i: number) => (clear ? opaque(i) : opaque(i) && Math.abs(lum(i) - bgLum) > 90);

  const ink = new Uint8Array(W * H);
  let minX = W, minY = H, maxX = -1, maxY = -1;
  for (let i = 0; i < W * H; i++) {
    if (isInk(i)) {
      ink[i] = 1;
      const x = i % W, y = (i / W) | 0;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  }
  if (maxX < 0) return null;
  const w = Math.max(maxX - minX, 1), h = Math.max(maxY - minY, 1);
  const scale = ((BIG - LINE) * SPAN) / Math.max(w, h);
  const offX = (BIG - w * scale) / 2, offY = (BIG - h * scale) / 2;

  // Stamp a disk at every ink pixel's spot on the big canvas (each spot once).
  const big = new Uint8Array(BIG * BIG);
  const seen = new Uint8Array(BIG * BIG);
  const r = LINE / 2;
  for (let i = 0; i < W * H; i++) {
    if (!ink[i]) continue;
    const cx = Math.round(((i % W) - minX) * scale + offX);
    const cy = Math.round((((i / W) | 0) - minY) * scale + offY);
    if (cx < 0 || cy < 0 || cx >= BIG || cy >= BIG || seen[cy * BIG + cx]) continue;
    seen[cy * BIG + cx] = 1;
    for (let dy = -r; dy <= r; dy++)
      for (let dx = -r; dx <= r; dx++) {
        if (dx * dx + dy * dy > r * r) continue;
        const x = cx + dx, y = cy + dy;
        if (x >= 0 && y >= 0 && x < BIG && y < BIG) big[y * BIG + x] = 1;
      }
  }

  const out = new Float32Array(SIZE * SIZE);
  for (let y = 0; y < SIZE; y++)
    for (let x = 0; x < SIZE; x++) {
      let s = 0;
      for (let j = 0; j < 9; j++) for (let k = 0; k < 9; k++) s += big[(y * 9 + j) * BIG + x * 9 + k]!;
      out[y * SIZE + x] = s / 81;
    }
  return out;
}

export type Guess = { label: string; p: number };

export function guess(png: Buffer, top = 3): Guess[] {
  const input = toInput(png);
  return input ? guessInput(input, top) : [];
}

export function guessInput(input: Float32Array, top = 3): Guess[] {
  const p = softmax(forward(net, input));
  return p
    .map((v, i) => ({ label: net.manifest.labels[i]!, p: v }))
    .sort((a, b) => b.p - a.p)
    .slice(0, top);
}

// `npx tsx src/see.ts some.png` prints the guesses.
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  for (const f of process.argv.slice(2)) console.log(f, guess(readFileSync(f)));
}
