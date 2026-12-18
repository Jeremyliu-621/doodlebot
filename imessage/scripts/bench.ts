// How much accuracy does the PNG path lose? Draws each class's sample doodle (web/src/lib/doodles.json)
// as an iMessage-like PNG (thin black lines on white, big canvas), guesses it with see.ts, and compares
// with guessing the same strokes rasterized straight from vectors, like the website does.
import { readFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import { guess, guessInput } from '../src/see.ts';

const doodles = JSON.parse(readFileSync(new URL('../../web/src/lib/doodles.json', import.meta.url), 'utf8')) as Record<string, [number[], number[]][]>;

function line(set: (x: number, y: number) => void, x0: number, y0: number, x1: number, y1: number, r: number) {
  const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0)));
  for (let i = 0; i <= n; i++) {
    const x = x0 + ((x1 - x0) * i) / n, y = y0 + ((y1 - y0) * i) / n;
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (dx * dx + dy * dy <= r * r) set(Math.round(x + dx), Math.round(y + dy));
  }
}

function png(strokes: [number[], number[]][], W = 1100, H = 960, width = 5): Buffer {
  const img = new PNG({ width: W, height: H });
  img.data.fill(255);
  const set = (x: number, y: number) => {
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    const i = (y * W + x) * 4;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = 0;
  };
  // dataset coords are 0..255; place in the middle ~75% like a phone sketch
  const s = (Math.min(W, H) * 0.75) / 256, ox = (W - 256 * s) / 2, oy = (H - 256 * s) / 2;
  for (const [xs, ys] of strokes) for (let i = 1; i < xs.length; i++) line(set, xs[i - 1] * s + ox, ys[i - 1] * s + oy, xs[i] * s + ox, ys[i] * s + oy, width / 2);
  return PNG.sync.write(img);
}

// Reference: the strokes rasterized from vectors the way the training data was (width 18 at 252, 9x9 mean).
function vector(strokes: [number[], number[]][]): Float32Array {
  const B = 252, big = new Uint8Array(B * B);
  const xs = strokes.flatMap((s) => s[0]), ys = strokes.flatMap((s) => s[1]);
  const minX = Math.min(...xs), minY = Math.min(...ys);
  const w = Math.max(Math.max(...xs) - minX, 1), h = Math.max(Math.max(...ys) - minY, 1);
  const sc = ((B - 18) * 25) / 28 / Math.max(w, h), ox = (B - w * sc) / 2, oy = (B - h * sc) / 2;
  const set = (x: number, y: number) => { if (x >= 0 && y >= 0 && x < B && y < B) big[y * B + x] = 1; };
  for (const [sx, sy] of strokes) for (let i = 0; i < sx.length; i++) {
    const j = Math.max(0, i - 1);
    line(set, (sx[j] - minX) * sc + ox, (sy[j] - minY) * sc + oy, (sx[i] - minX) * sc + ox, (sy[i] - minY) * sc + oy, Number(process.env.VEC_R ?? 9));
  }
  const out = new Float32Array(28 * 28);
  for (let y = 0; y < 28; y++) for (let x = 0; x < 28; x++) {
    let t = 0;
    for (let j = 0; j < 9; j++) for (let k = 0; k < 9; k++) t += big[(y * 9 + j) * B + x * 9 + k];
    out[y * 28 + x] = t / 81;
  }
  return out;
}

const file = process.argv[2];
const sets: Record<string, [number[], number[]][][]> = file
  ? JSON.parse(readFileSync(file, 'utf8'))
  : Object.fromEntries(Object.entries(doodles).map(([k, v]) => [k, [v]]));
const srcWidth = Number(process.env.SRC_W ?? 5);
let n = 0, okP = 0, okV = 0, sumP = 0, sumV = 0;
for (const [label, list] of Object.entries(sets)) for (const strokes of list) {
  n++;
  const gp = guess(png(strokes, 1100, 960, srcWidth), 30), gv = guessInput(vector(strokes), 30);
  if (gp[0].label === label) okP++;
  if (gv[0].label === label) okV++;
  sumP += gp.find((x) => x.label === label)?.p ?? 0;
  sumV += gv.find((x) => x.label === label)?.p ?? 0;
}
console.log(`n=${n}  vector: top-1 ${(okV / n * 100).toFixed(1)}% p ${(sumV / n * 100).toFixed(1)}%   png: top-1 ${(okP / n * 100).toFixed(1)}% p ${(sumP / n * 100).toFixed(1)}%`);
