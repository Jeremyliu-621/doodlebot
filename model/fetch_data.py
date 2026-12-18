"""Download the first N drawings of each class from the Quick, Draw! numpy bitmaps.

The .npy files are stored row by row, so an HTTP range request gets the first
N drawings without downloading the whole file (about 100 MB per class).
"""
import ast
import sys
import urllib.parse
import urllib.request
from pathlib import Path

import numpy as np

BASE = "https://storage.googleapis.com/quickdraw_dataset/full/numpy_bitmap/"
N = int(sys.argv[1]) if len(sys.argv) > 1 else 20000
HERE = Path(__file__).parent
OUT = HERE / "data"
OUT.mkdir(exist_ok=True)


def get(url, start, end):
    req = urllib.request.Request(url, headers={"Range": f"bytes={start}-{end}"})
    with urllib.request.urlopen(req, timeout=120) as r:
        return r.read()


for name in (HERE / "classes.txt").read_text().split("\n"):
    name = name.strip()
    if not name:
        continue
    dest = OUT / f"{name.replace(' ', '_')}.npy"
    if dest.exists():
        print("have", name)
        continue
    url = BASE + urllib.parse.quote(name) + ".npy"
    head = get(url, 0, 255)
    assert head[:6] == b"\x93NUMPY", name
    hlen = int.from_bytes(head[8:10], "little")
    header = ast.literal_eval(head[10 : 10 + hlen].decode("latin1"))
    total, width = header["shape"]
    n = min(N, total)
    body = get(url, 10 + hlen, 10 + hlen + n * width - 1)
    arr = np.frombuffer(body, dtype=np.uint8).reshape(n, width)
    np.save(dest, arr)
    print(f"{name}: {n} of {total}")
