# doodlebot

Draw something bad. It does something useful.

Draw a cake and it adds a birthday to your calendar. Draw an envelope and it drafts an email. Draw a skull and it offers to cancel your next meeting.

A small model trained on Google's [Quick, Draw!](https://quickdraw.withgoogle.com/data) dataset guesses the doodle in your browser. [Composio](https://composio.dev) runs the action in your real apps.

Work in progress.

## Layout

- `model/`: training the doodle classifier and exporting it to ONNX
- `web/`: the canvas app (Next.js)

## Credits

Doodle data: [Quick, Draw! dataset](https://github.com/googlecreativelab/quickdraw-dataset) by Google, CC BY 4.0.
