# Goal

Ship doodlebot: draw a bad doodle, a model trained on Quick, Draw! guesses it in the
browser, and Composio does something useful in your real apps.

It should be cute and stupid to use, and technically solid underneath.

## Done when

- [ ] A model trained here classifies 30 doodle classes at 85%+ validation accuracy
- [ ] The model runs in the browser in under 10ms per guess, with a hand-written forward pass
      that matches PyTorch (no ML library to download)
- [ ] It guesses live while you draw, not only after you finish
- [ ] Each class maps to an action. Google Calendar and Gmail actions run through Composio
- [ ] Destructive actions (delete, send, invite) ask before they run
- [ ] A first-time user can connect Google from the page (Composio connect link)
- [ ] Deployed on Vercel, with a one-click deploy button in the README
- [ ] README explains how it works, with the model's accuracy and speed
- [ ] Repo is public (only after Jeremy says so)

## Not doing (for now)

- iMessage or Discord. Web canvas first
- Training on raw pen strokes. Maybe later, if the bitmap model is not good enough

## Status

See the git log. Update the checklist above as items land.
