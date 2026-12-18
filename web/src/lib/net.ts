// The doodle classifier's forward pass in plain TypeScript. No ML library.
//
// The network (see model/train.py) is three blocks of conv3x3 -> ReLU -> maxpool2, then
// two dense layers. Batch norm is folded into each conv's weights at export time
// (model/export_weights.py), so inference is only convolutions, ReLUs, pools and matmuls.
//
// Weights come as one little-endian float32 file plus a JSON manifest of layer shapes.

export type Layer =
  | { type: 'conv'; cin: number; cout: number; offset: number } // weights [cout][cin][3][3], then bias [cout]
  | { type: 'dense'; nin: number; nout: number; offset: number }; // weights [nout][nin], then bias [nout]

export type Manifest = { input: [number, number, number]; layers: Layer[]; labels: string[] };

export type Net = { manifest: Manifest; weights: Float32Array };

// 3x3 convolution with padding 1, then ReLU, then 2x2 max pool (floor).
function convBlock(x: Float32Array, c: number, h: number, w: number, layer: Extract<Layer, { type: 'conv' }>, W: Float32Array) {
  const { cout } = layer;
  const k = layer.offset;
  const b = k + cout * c * 9;
  // Copy the input into a zero border once, so the inner loop needs no bounds checks.
  const pw2 = w + 2, ph2 = h + 2;
  const pad = new Float32Array(c * ph2 * pw2);
  for (let i = 0; i < c; i++) {
    for (let y = 0; y < h; y++) pad.set(x.subarray(i * h * w + y * w, i * h * w + y * w + w), i * ph2 * pw2 + (y + 1) * pw2 + 1);
  }
  // Only rows and columns that the 2x2 pool reads (it drops an odd last one).
  const hh = h & ~1, ww = w & ~1;
  const conv = new Float32Array(cout * h * w);
  for (let o = 0; o < cout; o++) {
    const out = o * h * w;
    const bias = W[b + o];
    for (let y = 0; y < hh; y++) for (let xx = 0; xx < ww; xx++) conv[out + y * w + xx] = bias;
    for (let i = 0; i < c; i++) {
      const kw = k + (o * c + i) * 9;
      const w0 = W[kw], w1 = W[kw + 1], w2 = W[kw + 2];
      const w3 = W[kw + 3], w4 = W[kw + 4], w5 = W[kw + 5];
      const w6 = W[kw + 6], w7 = W[kw + 7], w8 = W[kw + 8];
      const base = i * ph2 * pw2;
      for (let y = 0; y < hh; y++) {
        const r0 = base + y * pw2, r1 = r0 + pw2, r2 = r1 + pw2;
        const row = out + y * w;
        for (let xx = 0; xx < ww; xx++) {
          conv[row + xx] +=
            w0 * pad[r0 + xx] + w1 * pad[r0 + xx + 1] + w2 * pad[r0 + xx + 2] +
            w3 * pad[r1 + xx] + w4 * pad[r1 + xx + 1] + w5 * pad[r1 + xx + 2] +
            w6 * pad[r2 + xx] + w7 * pad[r2 + xx + 1] + w8 * pad[r2 + xx + 2];
        }
      }
    }
  }
  const ph = h >> 1, pw = w >> 1;
  const pooled = new Float32Array(cout * ph * pw);
  for (let o = 0; o < cout; o++) {
    for (let y = 0; y < ph; y++) {
      for (let xx = 0; xx < pw; xx++) {
        const s = o * h * w + 2 * y * w + 2 * xx;
        const m = Math.max(conv[s], conv[s + 1], conv[s + w], conv[s + w + 1]);
        pooled[o * ph * pw + y * pw + xx] = m > 0 ? m : 0; // ReLU then max == max then ReLU
      }
    }
  }
  return { x: pooled, c: cout, h: ph, w: pw };
}

function dense(x: Float32Array, layer: Extract<Layer, { type: 'dense' }>, W: Float32Array, relu: boolean) {
  const { nin, nout, offset } = layer;
  const b = offset + nin * nout;
  const out = new Float32Array(nout);
  for (let o = 0; o < nout; o++) {
    let s = W[b + o];
    const row = offset + o * nin;
    for (let i = 0; i < nin; i++) s += W[row + i] * x[i];
    out[o] = relu && s < 0 ? 0 : s;
  }
  return out;
}

/** Returns the logits for one 28x28 image (values 0..1, row-major). */
export function forward(net: Net, image: Float32Array): Float32Array {
  const { layers, input } = net.manifest;
  let x = image, [c, h, w] = input;
  for (const layer of layers) {
    if (layer.type !== 'conv') break;
    ({ x, c, h, w } = convBlock(x, c, h, w, layer, net.weights));
  }
  const denses = layers.filter((l): l is Extract<Layer, { type: 'dense' }> => l.type === 'dense');
  denses.forEach((layer, i) => {
    x = dense(x, layer, net.weights, i < denses.length - 1);
  });
  return x;
}

export function softmax(logits: Float32Array): number[] {
  const max = Math.max(...logits);
  const exp = Array.from(logits, (v) => Math.exp(v - max));
  const sum = exp.reduce((a, b) => a + b, 0);
  return exp.map((e) => e / sum);
}
