"""Pick one real doodle per class, as pen strokes, for the site's drawings.

Reads the first ~256 KB of each class's simplified .ndjson from the Quick, Draw! dataset
(an HTTP range request, not the whole file). Among the doodles the game recognized, with a
handful of strokes, it keeps the one our own trained model is most sure about: the clearest
example of the class. Writes ../web/src/lib/doodles.json: { label: [[xs, ys], ...] } in a
0-255 box.
"""
import json
import urllib.parse
import urllib.request
from pathlib import Path

import numpy as np
import torch

from train import DoodleNet, classes

HERE = Path(__file__).parent
BASE = "https://storage.googleapis.com/quickdraw_dataset/full/simplified/"
OUT = HERE.parent / "web" / "src" / "lib" / "doodles.json"


def candidates(name):
    url = BASE + urllib.parse.quote(name) + ".ndjson"
    req = urllib.request.Request(url, headers={"Range": "bytes=0-262143"})
    with urllib.request.urlopen(req, timeout=60) as r:
        text = r.read().decode("utf-8", "replace")
    for line in text.split("\n")[:-1]:  # the last line is cut off by the range
        d = json.loads(line)
        points = sum(len(s[0]) for s in d["drawing"])
        if d.get("recognized") and 2 <= len(d["drawing"]) <= 7 and 18 <= points <= 90:
            yield d["drawing"]


def rasterize(strokes, size=256, width=18):
    """Same idea as web/src/lib/doodle.ts: crop, scale the long side to 25/28, center, thick lines."""
    xs = np.concatenate([np.array(s[0], float) for s in strokes])
    ys = np.concatenate([np.array(s[1], float) for s in strokes])
    x0, y0 = xs.min(), ys.min()
    span = max(xs.max() - x0, ys.max() - y0, 1)
    k = (size - width) * 25 / 28 / span
    ox = (size - (xs.max() - x0) * k) / 2
    oy = (size - (ys.max() - y0) * k) / 2
    img = np.zeros((size, size), np.float32)
    yy, xx = np.mgrid[0:size, 0:size]
    for sx, sy in strokes:
        px = (np.array(sx, float) - x0) * k + ox
        py = (np.array(sy, float) - y0) * k + oy
        for i in range(max(1, len(px) - 1)):
            a = np.array([px[i], py[i]])
            b = np.array([px[min(i + 1, len(px) - 1)], py[min(i + 1, len(py) - 1)]])
            lo = np.floor(np.minimum(a, b) - width).astype(int).clip(0, size)
            hi = np.ceil(np.maximum(a, b) + width).astype(int).clip(0, size)
            sub_x = xx[lo[1]:hi[1], lo[0]:hi[0]]
            sub_y = yy[lo[1]:hi[1], lo[0]:hi[0]]
            ab = b - a
            t = np.clip(((sub_x - a[0]) * ab[0] + (sub_y - a[1]) * ab[1]) / max(ab @ ab, 1e-6), 0, 1)
            d2 = (sub_x - a[0] - t * ab[0]) ** 2 + (sub_y - a[1] - t * ab[1]) ** 2
            img[lo[1]:hi[1], lo[0]:hi[0]] = np.maximum(img[lo[1]:hi[1], lo[0]:hi[0]], d2 <= (width / 2) ** 2)
    # Average down to 28x28 (256 is not a multiple of 28, so crop the 252 middle first).
    img = img[2:254, 2:254].reshape(28, 9, 28, 9).mean(axis=(1, 3))
    return img


def main():
    model = DoodleNet(len(classes))
    model.load_state_dict(torch.load(HERE / "checkpoints" / "doodle.pt", map_location="cpu"))
    model.eval()
    out = {}
    for ci, name in enumerate(classes):
        cands = list(candidates(name))[:120]
        batch = torch.tensor(np.stack([rasterize(c) for c in cands]))[:, None]
        with torch.no_grad():
            p = torch.softmax(model(batch), 1)[:, ci].numpy()
        # Sure, and drawn with some care: not a three-line scribble, not a thousand points.
        pts = np.array([sum(len(s[0]) for s in c) for c in cands])
        strokes = np.array([len(c) for c in cands])
        score = p - np.abs(pts - 60) / 1500 - (strokes < 3) * 0.01
        best = int(score.argmax())
        out[name] = cands[best]
        print(f"{name}: p={p[best]:.3f} of {len(cands)} candidates")
    OUT.write_text(json.dumps(out, separators=(",", ":")) + "\n")
    print(f"wrote {OUT} ({OUT.stat().st_size // 1024} KB)")


if __name__ == "__main__":
    main()
