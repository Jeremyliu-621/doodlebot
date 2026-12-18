# Goal

Ship doodlebot: draw a bad doodle, a model trained on Quick, Draw! guesses it in the
browser, and Composio does something useful in your real apps.

It should be cute and stupid to use, and technically solid underneath.

## Done when

- [x] A model trained here classifies 30 doodle classes at 85%+ validation accuracy (92.8%)
- [x] The model runs in the browser in under 10ms per guess (8.1ms in Node), with a hand-written forward pass
      that matches PyTorch (no ML library to download)
- [x] It guesses live while you draw, not only after you finish
- [ ] Each class maps to a Google Calendar action through Composio (wired; needs a real-account test)
- [x] Destructive actions (delete, move) ask before they run
- [x] A first-time user can connect Google from the page (Composio connect link)
- [ ] Deployed on Vercel, with a one-click deploy button in the README
- [ ] README explains how it works, with the model's accuracy and speed
- [ ] Repo is public (only after Jeremy says so)

## Not doing (for now)

- iMessage or Discord. Web canvas first
- Training on raw pen strokes. Maybe later, if the bitmap model is not good enough

## Status

See the git log. Update the checklist above as items land.
