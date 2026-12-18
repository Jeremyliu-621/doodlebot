// Checks the TypeScript forward pass against PyTorch, and times it.
// Run after `python export_weights.py`:  node scripts/check-net.ts
import { readFileSync } from 'node:fs';
import { forward, type Manifest } from '../src/lib/net.ts';

const manifest: Manifest = JSON.parse(readFileSync('public/model/doodle.json', 'utf8'));
const buf = readFileSync('public/model/doodle.bin');
const weights = new Float32Array(buf.buffer, buf.byteOffset, buf.byteLength / 4);
const net = { manifest, weights };
const tv = JSON.parse(readFileSync('../model/testvectors.json', 'utf8')) as {
  images: number[][]; labels: number[]; logits: number[][];
};

let worst = 0, agree = 0;
for (let n = 0; n < tv.images.length; n++) {
  const img = Float32Array.from(tv.images[n], (v) => v / 255);
  const out = forward(net, img);
  for (let i = 0; i < out.length; i++) worst = Math.max(worst, Math.abs(out[i] - tv.logits[n][i]));
  const argmax = (a: ArrayLike<number>) => Array.prototype.indexOf.call(a, Math.max(...Array.from(a)));
  if (argmax(out) === argmax(tv.logits[n])) agree++;
}
const img = Float32Array.from(tv.images[0], (v) => v / 255);
for (let i = 0; i < 50; i++) forward(net, img);
const t0 = performance.now();
const runs = 500;
for (let i = 0; i < runs; i++) forward(net, img);
const ms = (performance.now() - t0) / runs;

console.log(`max |logit diff| vs PyTorch: ${worst.toExponential(2)}`);
console.log(`same top guess: ${agree}/${tv.images.length}`);
console.log(`${ms.toFixed(2)} ms per guess`);
if (worst > 1e-3 || agree !== tv.images.length) process.exit(1);
