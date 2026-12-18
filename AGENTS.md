# doodlebot

Draw a doodle; a small CNN guesses it in the browser (hand-written TypeScript, no ML library); Composio runs a matching action
(Google Calendar, Gmail, Slack; some doodles use two) for the user. See GOAL.md for what "done" means.

## Layout

- `model/` Python. Downloads Quick, Draw! bitmaps, trains the classifier, exports weights.
  - `classes.txt` is the single list of classes. Its order is the model's output order.
  - `fetch_data.py [N]` downloads the first N drawings per class into `model/data/` (ignored by git).
  - `train.py [epochs]` trains and writes `checkpoints/doodle.pt` and `metrics.json`.
  - `export_weights.py` folds batch norm into the convs and writes `web/public/model/doodle.{bin,json}`
    plus `testvectors.json` (PyTorch's outputs, used to check the TypeScript forward pass).
- `web/` Next.js app (App Router, TypeScript, Tailwind). Read `web/AGENTS.md` first: this
  Next.js version differs from older ones, and its docs ship in `web/node_modules/next/dist/docs/`.
  - `src/lib/doodle.ts` turns strokes into the 28x28 model input and runs the model.
  - `src/lib/net.ts` the forward pass. Must match the architecture in `model/train.py`.
  - `scripts/check-net.ts` compares `net.ts` with PyTorch on the test vectors and times it.
  - `src/lib/actions.ts` maps each class to an action, its Composio tools, and the apps they need.
  - `src/app/api/` server routes that call Composio and Claude. Secrets stay server-side.

## Commands

```bash
# model (Python 3.12, CPU is enough)
cd model
python -m venv .venv && .venv/Scripts/pip install torch --index-url https://download.pytorch.org/whl/cpu
.venv/Scripts/pip install numpy
.venv/Scripts/python fetch_data.py 20000
.venv/Scripts/python -u train.py 6
.venv/Scripts/python export_weights.py

# web
cd web
npm install
npm run dev
node scripts/check-net.ts   # after exporting weights
npx tsc --noEmit
npm run lint
```

## Rules

- The canvas preprocessing in `web/src/lib/doodle.ts` must match the training data:
  white strokes on black, cropped to the drawing, longer side about 25 of 28 pixels, centered.
  If you change one side, change the other and retrain.
- Changing the network in `model/train.py` means changing `web/src/lib/net.ts` to match, then
  re-exporting and running `scripts/check-net.ts`.
- Adding or reordering a class means editing `model/classes.txt` and `web/src/lib/actions.ts`,
  then retraining. The model's output order comes from `classes.txt`.
- Any action that deletes, sends or invites must set `ask: true` and wait for the user to confirm.
- Never commit `.env*` files, API keys, or `model/data/`. Use `.env.example` for new variables.
- Composio tool slugs must exist. Check with `composio tools info <SLUG>` before adding one.
- Keep commits small and focused, with a short imperative subject.

## Machine notes

The dev machine has little free RAM. Keep training data as uint8 and convert per batch.
