"""Train the doodle classifier on Quick, Draw! bitmaps and export it to ONNX.

Usage: python train.py [epochs]

Reads data/<class>.npy (28x28 uint8 bitmaps, white strokes on black) for each
line of classes.txt. Writes checkpoints/doodle.pt, ../web/public/model/doodle.onnx,
../web/public/model/labels.json and metrics.json.
"""
import json
import sys
import time
from pathlib import Path

import numpy as np
import torch
import torch.nn as nn
import torch.nn.functional as F

HERE = Path(__file__).parent
WEB_MODEL = HERE.parent / "web" / "public" / "model"
EPOCHS = int(sys.argv[1]) if len(sys.argv) > 1 else 8
VAL_PER_CLASS = 2000
BATCH = 256
SEED = 0

torch.manual_seed(SEED)
torch.set_num_threads(max(1, torch.get_num_threads()))

classes = [c.strip() for c in (HERE / "classes.txt").read_text().splitlines() if c.strip()]


def load():
    xs_train, ys_train, xs_val, ys_val = [], [], [], []
    rng = np.random.default_rng(SEED)
    for i, name in enumerate(classes):
        arr = np.load(HERE / "data" / f"{name.replace(' ', '_')}.npy")
        arr = arr[rng.permutation(len(arr))]
        xs_val.append(arr[:VAL_PER_CLASS])
        ys_val.append(np.full(VAL_PER_CLASS, i))
        xs_train.append(arr[VAL_PER_CLASS:])
        ys_train.append(np.full(len(arr) - VAL_PER_CLASS, i))

    def tensors(xs, ys):
        x = torch.from_numpy(np.concatenate(xs)).view(-1, 1, 28, 28)  # uint8; scaled per batch to save memory
        y = torch.from_numpy(np.concatenate(ys)).long()
        return x, y

    return tensors(xs_train, ys_train), tensors(xs_val, ys_val)


class DoodleNet(nn.Module):
    def __init__(self, n_classes):
        super().__init__()

        def block(cin, cout):
            return nn.Sequential(
                nn.Conv2d(cin, cout, 3, padding=1, bias=False),
                nn.BatchNorm2d(cout),
                nn.ReLU(inplace=True),
                nn.MaxPool2d(2),
            )

        self.features = nn.Sequential(block(1, 32), block(32, 64), block(64, 128))  # 28 -> 14 -> 7 -> 3
        self.head = nn.Sequential(
            nn.Flatten(),
            nn.Dropout(0.3),
            nn.Linear(128 * 3 * 3, 256),
            nn.ReLU(inplace=True),
            nn.Dropout(0.3),
            nn.Linear(256, n_classes),
        )

    def forward(self, x):
        return self.head(self.features(x))


def augment(x):
    """Small random scale, rotation and shift, so hand-drawn canvas input does not have to match exactly."""
    n = x.shape[0]
    angle = (torch.rand(n) - 0.5) * (2 * np.pi * 15 / 360)
    scale = 1 + (torch.rand(n) - 0.5) * 0.3
    shift = (torch.rand(n, 2) - 0.5) * 0.2
    cos, sin = torch.cos(angle) / scale, torch.sin(angle) / scale
    theta = torch.stack(
        [torch.stack([cos, -sin, shift[:, 0]], 1), torch.stack([sin, cos, shift[:, 1]], 1)], 1
    )
    grid = F.affine_grid(theta, x.shape, align_corners=False)
    return F.grid_sample(x, grid, align_corners=False, padding_mode="zeros")


def to_float(x):
    return x.float().div_(255)


@torch.no_grad()
def evaluate(model, x, y):
    model.eval()
    preds = torch.cat([model(to_float(x[i : i + 2048])).argmax(1) for i in range(0, len(x), 2048)])
    return preds, (preds == y).float().mean().item()


def main():
    (xt, yt), (xv, yv) = load()
    print(f"{len(classes)} classes, {len(xt)} train, {len(xv)} val")
    model = DoodleNet(len(classes))
    opt = torch.optim.AdamW(model.parameters(), lr=2e-3, weight_decay=1e-4)
    steps = EPOCHS * (len(xt) // BATCH)
    sched = torch.optim.lr_scheduler.OneCycleLR(opt, max_lr=3e-3, total_steps=steps)

    for epoch in range(EPOCHS):
        model.train()
        t0 = time.time()
        perm = torch.randperm(len(xt))
        total = 0.0
        for b in range(len(xt) // BATCH):
            idx = perm[b * BATCH : (b + 1) * BATCH]
            xb = augment(to_float(xt[idx]))
            loss = F.cross_entropy(model(xb), yt[idx], label_smoothing=0.05)
            opt.zero_grad(set_to_none=True)
            loss.backward()
            opt.step()
            sched.step()
            total += loss.item()
            if b % 500 == 0:
                print(f"  batch {b}/{len(xt) // BATCH}  loss {loss.item():.3f}  {time.time() - t0:.0f}s", flush=True)
        _, acc = evaluate(model, xv, yv)
        print(f"epoch {epoch + 1}/{EPOCHS}  loss {total / (b + 1):.3f}  val acc {acc:.4f}  {time.time() - t0:.0f}s", flush=True)

    preds, acc = evaluate(model, xv, yv)
    per_class = {
        c: round((preds[yv == i] == i).float().mean().item(), 4) for i, c in enumerate(classes)
    }
    confusion = {}
    for p, t in zip(preds.tolist(), yv.tolist()):
        if p != t:
            key = f"{classes[t]} -> {classes[p]}"
            confusion[key] = confusion.get(key, 0) + 1
    worst = dict(sorted(confusion.items(), key=lambda kv: -kv[1])[:10])

    (HERE / "checkpoints").mkdir(exist_ok=True)
    torch.save(model.state_dict(), HERE / "checkpoints" / "doodle.pt")

    WEB_MODEL.mkdir(parents=True, exist_ok=True)
    model.eval()
    torch.onnx.export(
        model,
        torch.zeros(1, 1, 28, 28),
        WEB_MODEL / "doodle.onnx",
        input_names=["image"],
        output_names=["logits"],
        dynamic_axes={"image": {0: "batch"}, "logits": {0: "batch"}},
        opset_version=17,
        dynamo=False,
    )
    (WEB_MODEL / "labels.json").write_text(json.dumps(classes, indent=2) + "\n")
    metrics = {"val_accuracy": round(acc, 4), "epochs": EPOCHS, "per_class": per_class, "top_confusions": worst}
    (HERE / "metrics.json").write_text(json.dumps(metrics, indent=2) + "\n")
    print(json.dumps({"val_accuracy": metrics["val_accuracy"], "top_confusions": worst}, indent=2))


if __name__ == "__main__":
    main()
