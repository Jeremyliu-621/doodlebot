# doodlebot

**Doodle something for your day.**

Draw a cake and it adds a birthday. Draw a coffee cup and it blocks 15 minutes for coffee.
Draw a skull and it offers to cancel your next meeting.

## How it works

1. **You draw.** The page records your strokes on a canvas.
2. **A tiny model guesses, on your device.** A small convolutional network, trained here on
   600,000 doodles from Google's [Quick, Draw!](https://quickdraw.withgoogle.com/data) dataset,
   guesses as you draw. It runs in about 100 lines of plain TypeScript with no ML library.
   The whole model is a 1.6 MB download.
3. **Composio does the thing.** Each doodle maps to an action in Google Calendar, Gmail
   or Slack, through [Composio](https://composio.dev). Some reach two apps at once:
   headphones pause Slack and block an hour on your calendar. Gemini or Claude fills in the
   details: what time, which meeting, what title.
4. **Risky doodles ask first.** Anything that deletes or moves an event shows you exactly what
   it will do and waits for a yes.

The first time an action needs an app, doodlebot gives you a Composio link to connect it.

## The model

| | |
|---|---|
| Classes | 30 (cake, envelope, skull, bed, coffee cup, star, …) |
| Training data | 18,000 Quick, Draw! bitmaps per class, 28×28 |
| Network | 3 × (conv 3×3 → ReLU → max pool), then 2 dense layers, about 400k weights |
| Accuracy on unseen doodles | 92.8% (2,000 per class) |
| Guess time | about 8 ms, plain TypeScript, one CPU thread |
| Download | 1.6 MB |

The network is trained in PyTorch (`model/train.py`). For the browser, batch norm is folded
into the convolutions (`model/export_weights.py`) and the forward pass is written by hand
(`web/src/lib/net.ts`). `web/scripts/check-net.ts` checks it against PyTorch's outputs.

The canvas has to look like the training data: white strokes on black, cropped to the drawing,
scaled so the longer side fills about 25 of 28 pixels, centered (`web/src/lib/doodle.ts`).

## Run it

```bash
# 1. train (optional: the trained weights are checked in)
cd model
python -m venv .venv
.venv/Scripts/pip install torch --index-url https://download.pytorch.org/whl/cpu
.venv/Scripts/pip install numpy
.venv/Scripts/python fetch_data.py 20000
.venv/Scripts/python -u train.py 6
.venv/Scripts/python export_weights.py

# 2. the app
cd ../web
cp ../.env.example .env.local   # add your Composio key and a Gemini or Anthropic key
npm install
npm run dev
```

## Credits

Doodle data: [Quick, Draw! dataset](https://github.com/googlecreativelab/quickdraw-dataset) by
Google, CC BY 4.0.

MIT license.
