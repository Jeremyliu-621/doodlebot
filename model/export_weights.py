"""Export the trained model for the hand-written TypeScript forward pass (web/src/lib/net.ts).

Folds each batch norm into the conv before it, then writes:
  ../web/public/model/doodle.bin   all weights, float32 little-endian
  ../web/public/model/doodle.json  layer shapes and offsets, plus labels
  ../web/src/lib/model-card.json   accuracy and size, for the site
  testvectors.json                 a few validation images and PyTorch's logits for them,
                                   so the TypeScript version can be checked against PyTorch
"""
import json
from pathlib import Path

import numpy as np
import torch
import torch.nn as nn

from train import DoodleNet, classes, load

HERE = Path(__file__).parent
WEB_MODEL = HERE.parent / "web" / "public" / "model"


def main():
    model = DoodleNet(len(classes))
    model.load_state_dict(torch.load(HERE / "checkpoints" / "doodle.pt"))
    model.eval()

    chunks, layers, offset = [], [], 0

    def put(*arrays):
        nonlocal offset
        start = offset
        for a in arrays:
            a = np.ascontiguousarray(a, dtype="<f4").ravel()
            chunks.append(a)
            offset += a.size
        return start

    for block in model.features:
        conv, bn = block[0], block[1]
        assert isinstance(conv, nn.Conv2d) and isinstance(bn, nn.BatchNorm2d)
        scale = (bn.weight / torch.sqrt(bn.running_var + bn.eps)).detach()
        w = conv.weight.detach() * scale[:, None, None, None]
        b = (bn.bias - bn.running_mean * scale).detach()
        layers.append({"type": "conv", "cin": conv.in_channels, "cout": conv.out_channels, "offset": put(w.numpy(), b.numpy())})

    for m in model.head:
        if isinstance(m, nn.Linear):
            layers.append({"type": "dense", "nin": m.in_features, "nout": m.out_features,
                           "offset": put(m.weight.detach().numpy(), m.bias.detach().numpy())})

    WEB_MODEL.mkdir(parents=True, exist_ok=True)
    np.concatenate(chunks).astype("<f4").tofile(WEB_MODEL / "doodle.bin")
    manifest = {"input": [1, 28, 28], "layers": layers, "labels": classes}
    (WEB_MODEL / "doodle.json").write_text(json.dumps(manifest, indent=1) + "\n")

    # Test vectors: the first validation image of each class.
    _, (xv, yv) = load()
    idx = [int((yv == i).nonzero()[0]) for i in range(len(classes))]
    images = xv[idx]
    with torch.no_grad():
        logits = model(images.float() / 255)
    (HERE / "testvectors.json").write_text(json.dumps({
        "images": images.view(len(idx), -1).tolist(),
        "labels": yv[idx].tolist(),
        "logits": [[round(v, 5) for v in row] for row in logits.tolist()],
    }) + "\n")
    # Numbers for the site (web/src/lib/model-card.json). guess_ms is filled in by web/scripts/check-net.ts.
    metrics = json.loads((HERE / "metrics.json").read_text())
    card_path = HERE.parent / "web" / "src" / "lib" / "model-card.json"
    old = json.loads(card_path.read_text()) if card_path.exists() else {}
    card = {
        "val_accuracy": metrics["val_accuracy"],
        "classes": len(classes),
        "train_per_class": int(len(xv) and (20000 - len(xv) // len(classes))),
        "weights": offset,
        "megabytes": round(offset * 4 / 1e6, 1),
        "guess_ms": old.get("guess_ms"),
        "per_class": metrics["per_class"],
        "top_confusions": metrics["top_confusions"],
    }
    card_path.write_text(json.dumps(card, indent=2) + "\n")
    print(f"{offset} weights ({offset * 4 / 1e6:.2f} MB), {len(layers)} layers, {len(idx)} test vectors")


if __name__ == "__main__":
    main()
