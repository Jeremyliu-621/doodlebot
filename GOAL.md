# Goal

Ship doodlebot: draw a bad doodle, a model trained on Quick, Draw! guesses it in the
browser, and Composio does something useful in your real apps.

It should be cute and stupid to use, and technically solid underneath.

## Done when

- [x] A model trained here classifies 30 doodle classes at 85%+ validation accuracy (92.8%)
- [x] The model runs in the browser in under 10ms per guess (8.1ms in Node), with a hand-written forward pass
      that matches PyTorch (no ML library to download)
- [x] It guesses live while you draw, not only after you finish
- [ ] Each class maps to an action in Calendar, Gmail or Slack through Composio (wired; needs a real-account test)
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

## Hand-made UI (Dec 18)

The rule, from tldraw, Excalidraw and Quick, Draw!: the drawings are hand-made, the interface
around them stays quiet. No stock icons or emoji, and no fake props (tape, stamps, wobble filters
on everything). A first pass with all of those looked generated; the plain doodle cards did not.

- [x] Real doodles from Quick, Draw! for every class, picked by our own model as the clearest
- [x] The studio is one sheet of paper; the bot answers next to it, in the margin
- [x] Clear crumples the sheet; pencil cursor; the empty pad suggests a doodle and draws it faintly
- [x] Tap any of the thirty doodles to watch it drawn on the pad and guessed live
- [x] Dashboard history as polaroids of your own doodles
- [x] Connected apps and model pages in the same style
- [x] Looks right on a phone; keyboard works everywhere (the doodle cards are the keyboard way in); reduced motion respected
