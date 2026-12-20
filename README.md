# ORIN

A desktop launcher for Windows that is also a small universe. Your programs, folders and web pages are obsidian and gold cards. ORIN, a stone monolith with a burning eclipse for a head, watches over them.

[Türkçe](README.tr.md)

![The ORIN desk](docs/media/desk.jpg)

<p align="center">
  <img src="docs/media/cards.gif" width="49%" alt="A card cracks open">
  <img src="docs/media/planet.gif" width="49%" alt="ORIN crushes a planet">
  <img src="docs/media/black-hole.gif" width="49%" alt="The black hole">
  <img src="docs/media/tear.gif" width="49%" alt="The sky tears open">
</p>

## What it does

- **Cards.** Add a program, file, folder or web address with **+**. Double-click to open it: the card cracks and its pieces stream into ORIN's head. Pull a card up to place it anywhere; right-click to change or remove it. In **Settings → Cards** you can hide a card from the desk without losing it, or remove it.
- **A living sky.** Click a planet and ORIN crushes it into threads of light; it is born again in other colours. Click a far light and he puts it out with a snap.
- **Four other universes** are printed on the torn papers in the corners. Double-click one to raise it.
- **The black hole.** Click it, and think before you click it twice. Afterwards, click ORIN.
- **Two languages.** English and Turkish, for the words and for ORIN's voice. Change it in Settings.
- **Quiet when you need it.** One key silences everything, Light mode calms the motion, and a hidden window draws nothing.

ORIN works on your computer only. It has no account and collects nothing. The single thing it asks the internet for is whether there is a new version, and you can turn that off.

## Run it from the source

You need Node.js 22 or newer.

```
npm install
npm start
```

| Command | What it does |
|---|---|
| `npm run demo` | Starts with invented cards that open nothing, apart from your own desk |
| `npm test` | Checks the cards, settings, keys, texts and updates |
| `npm run test:desk` | Runs the real program in a window off the screen |
| `npm run build` | Makes the installer in `dist/` |

## Where things are

| Place | What is there |
|---|---|
| `src/main.cjs` | The window, the tray and what the window may ask for |
| `src/cards.cjs`, `settings.cjs`, `hotkeys.cjs`, `updates.cjs` | One job each |
| `src/renderer/` | The page: texts, symbols, the card editor and the settings |
| `src/renderer/orin/` | The universe, ORIN and the scenes; plain JavaScript, canvas and WebGL, no libraries |
| `docs/updates.md` | How a new version reaches people |

**A new language:** copy one block in `src/renderer/text.js`, translate it and add its name to `LANGS`. Add ORIN's four lines as `src/renderer/orin/sounds/<language>/*.ogg`; without them only the written words appear.

**A new symbol:** add one drawing in `src/renderer/icons.js`.

## Safety

The page runs in a sandbox without Node.js. It can ask the program only for the things listed in `src/preload.cjs`, and every request is checked. A card can open a file that exists or an `http`/`https` address, nothing else.

## Licence

The code is under the [MIT licence](LICENSE). ORIN's name, figure, pictures and voice are not, and the Turkish voice may not be used commercially: see [ASSETS.md](ASSETS.md).
