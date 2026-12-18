# doodlebot

Draw a doodle; a small CNN guesses it in the browser; Composio runs a matching action
(Google Calendar, Gmail, GitHub) for the user. See GOAL.md for what "done" means.

## Layout

- `model/` Python. Downloads Quick, Draw! bitmaps, trains the classifier, exports ONNX.
  - `classes.txt` is the single list of classes. Its order is the model's output order.
  - `fetch_data.py [N]` downloads the first N drawings per class into `model/data/` (ignored by git).
  - `train.py [epochs]` trains, writes `metrics.json` and exports to `web/public/model/`.
- `web/` Next.js app (App Router, TypeScript, Tailwind). Read `web/AGENTS.md` first: this
  Next.js version differs from older ones, and its docs ship in `web/node_modules/next/dist/docs/`.
  - `src/lib/doodle.ts` turns strokes into the 28x28 model input and runs the model.
  - `src/lib/actions.ts` maps each class to an action and a Composio tool.
  - `src/app/api/` server routes that call Composio and Claude. Secrets stay server-side.

## Commands

```bash
# model (Python 3.12, CPU is enough)
cd model
python -m venv .venv && .venv/Scripts/pip install torch --index-url https://download.pytorch.org/whl/cpu
.venv/Scripts/pip install numpy onnx onnxscript onnxruntime
.venv/Scripts/python fetch_data.py 20000
.venv/Scripts/python -u train.py 6

# web
cd web
npm install
npm run dev
npx tsc --noEmit
npm run lint
```

## Rules

- The canvas preprocessing in `web/src/lib/doodle.ts` must match the training data:
  white strokes on black, cropped to the drawing, longer side about 25 of 28 pixels, centered.
  If you change one side, change the other and retrain.
- Adding or reordering a class means editing `model/classes.txt` and `web/src/lib/actions.ts`,
  then retraining. The model's output order comes from `classes.txt`.
- Any action that deletes, sends or invites must set `ask: true` and wait for the user to confirm.
- Never commit `.env*` files, API keys, or `model/data/`. Use `.env.example` for new variables.
- Composio tool slugs must exist. Check with `composio tools info <SLUG>` before adding one.
- Keep commits small and focused, with a short imperative subject.

## Machine notes

The dev machine has little free RAM. Keep training data as uint8 and convert per batch.
