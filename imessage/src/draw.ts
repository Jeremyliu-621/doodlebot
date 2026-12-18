// The bot answers in drawings. Renders a row of doodles as a PNG: real Quick, Draw! strokes for the
// 30 things the model knows (web/src/lib/doodles.json), plus a few marks drawn by hand here
// (check, cross, question mark, arrow, plus, heart), in dark pencil on white.

import { readFileSync } from 'node:fs';
import { PNG } from 'pngjs';

type Strokes = [number[], number[]][];

const DOODLES = JSON.parse(readFileSync(new URL('../../web/src/lib/doodles.json', import.meta.url), 'utf8')) as Record<string, Strokes>;

// Hand-drawn marks, in the same 0..255 space as the dataset. A little uneven on purpose.
const MARKS: Record<string, Strokes> = {
  check: [[[30, 70, 96, 140, 190, 226], [140, 182, 214, 150, 84, 40]]],
  cross: [[[50, 120, 206], [52, 128, 204]], [[204, 130, 54], [48, 126, 210]]],
  question: [[[74, 84, 112, 150, 178, 182, 160, 132, 126, 127], [82, 46, 26, 26, 48, 84, 114, 136, 162, 186]], [[126, 128], [222, 230]]],
  arrow: [[[20, 90, 160, 228], [132, 126, 130, 126]], [[176, 228, 180], [82, 127, 176]]],
  plus: [[[128, 126, 129], [40, 130, 218]], [[40, 130, 216], [130, 127, 129]]],
  heart: [[[128, 112, 84, 50, 30, 36, 70, 128], [78, 46, 30, 36, 70, 116, 166, 226]], [[128, 146, 174, 208, 228, 222, 188, 128], [78, 44, 30, 36, 72, 118, 166, 226]]],
};

export const VOCAB = [...Object.keys(DOODLES), ...Object.keys(MARKS)];
// Chaikin's corner cutting: rounds the polylines into curves, the way a pencil would go.
function smooth([xs, ys]: [number[], number[]], rounds = 3): [number[], number[]] {
  let px = xs, py = ys;
  for (let r = 0; r < rounds && px.length > 2; r++) {
    const nx = [px[0]], ny = [py[0]];
    for (let i = 0; i < px.length - 1; i++) {
      nx.push(0.75 * px[i] + 0.25 * px[i + 1], 0.25 * px[i] + 0.75 * px[i + 1]);
      ny.push(0.75 * py[i] + 0.25 * py[i + 1], 0.25 * py[i] + 0.75 * py[i + 1]);
    }
    nx.push(px[px.length - 1]);
    ny.push(py[py.length - 1]);
    px = nx;
    py = ny;
  }
  return [px, py];
}
const SHARP = new Set(['check', 'cross', 'arrow', 'plus']); // corners that should stay corners
const strokesOf = (w: string): Strokes | undefined => (SHARP.has(w) ? MARKS[w] : (DOODLES[w] ?? MARKS[w])?.map((s) => smooth(s)));

const CELL = 320, PAD = 40, WIDTH = 9, INK = [61, 61, 61];

/** Draws the words that exist (unknown ones are skipped). Returns null if none do. */
export function drawRow(words: string[]): Buffer | null {
  const items = words.map(strokesOf).filter((s): s is Strokes => !!s).slice(0, 4);
  if (!items.length) return null;
  const W = items.length * CELL + PAD * 2, H = CELL + PAD * 2;
  const img = new PNG({ width: W, height: H });
  img.data.fill(255);
  const cover = new Float32Array(W * H);

  items.forEach((strokes, n) => {
    const xs = strokes.flatMap((s) => s[0]), ys = strokes.flatMap((s) => s[1]);
    const minX = Math.min(...xs), minY = Math.min(...ys);
    const w = Math.max(Math.max(...xs) - minX, 1), h = Math.max(Math.max(...ys) - minY, 1);
    const box = CELL - 60, sc = box / Math.max(w, h);
    const ox = PAD + n * CELL + (CELL - w * sc) / 2, oy = PAD + (CELL - h * sc) / 2;
    for (const [sx, sy] of strokes)
      for (let i = 0; i < sx.length; i++) {
        const j = Math.max(0, i - 1);
        seg(cover, W, H, (sx[j] - minX) * sc + ox, (sy[j] - minY) * sc + oy, (sx[i] - minX) * sc + ox, (sy[i] - minY) * sc + oy);
      }
  });

  for (let i = 0; i < W * H; i++) {
    const a = cover[i];
    if (!a) continue;
    for (let c = 0; c < 3; c++) img.data[i * 4 + c] = Math.round(255 + (INK[c] - 255) * a);
  }
  return PNG.sync.write(img);
}

// A round-capped line with soft edges: coverage falls off over one pixel at the edge.
function seg(cover: Float32Array, W: number, H: number, x0: number, y0: number, x1: number, y1: number) {
  const r = WIDTH / 2;
  const minX = Math.max(0, Math.floor(Math.min(x0, x1) - r - 1)), maxX = Math.min(W - 1, Math.ceil(Math.max(x0, x1) + r + 1));
  const minY = Math.max(0, Math.floor(Math.min(y0, y1) - r - 1)), maxY = Math.min(H - 1, Math.ceil(Math.max(y0, y1) + r + 1));
  const dx = x1 - x0, dy = y1 - y0, len2 = dx * dx + dy * dy || 1;
  for (let y = minY; y <= maxY; y++)
    for (let x = minX; x <= maxX; x++) {
      const t = Math.max(0, Math.min(1, ((x - x0) * dx + (y - y0) * dy) / len2));
      const d = Math.hypot(x - (x0 + t * dx), y - (y0 + t * dy));
      const a = Math.max(0, Math.min(1, r + 0.5 - d));
      const k = y * W + x;
      if (a > cover[k]) cover[k] = a;
    }
}
