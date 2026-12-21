# Changes

## Next

- Cards can be handed in from outside: `scripts/add-card.cjs` leaves a checked card in `<profile>\card-inbox`, and ORIN takes it in within seconds. A skill in `.claude/skills/orin-add-card` lets an AI agent do it for you.

## 0.2.0

- Settings → Cards: show or hide each card on the desk, show all hidden cards at once, remove a card.
- The shelf (Alt+Shift+Space): recent screenshots, downloads and copied texts on a line at the top of the screen; preview, crop with C, copy, drag out, filters. Copied texts stay in memory only.
- The download window (Alt+Shift+D, or paste a link on the desk): YouTube and Instagram video or sound, YouTube thumbnails, into Downloads\ORIN. yt-dlp and FFmpeg are found on PATH or in the tools folder of the profile and are not included.
- A small video editor for downloaded videos: split, trim, remove parts, rotate, take a frame, undo; saves new files only.
- Text shortcuts: a key pastes a saved text in any program, through a small Windows helper built from `native/OrinHelper.cs`. Saved in plain text in the profile.
- The keys of the shelf and the download window can be changed in Settings → Keys.

## 0.1.0

The first version: the desk with its cards, the living sky, the four papers, the black hole and what follows it; English and Turkish for the words and the voice; settings, keys, quiet mode and updates from GitHub releases.
