# ORIN

A desktop launcher for Windows that is also a small universe. Your programs, folders and web pages are obsidian and gold cards. ORIN, a stone monolith with a burning eclipse for a head, watches over them.

> It started as a small, cheerful desk robot. Then it evolved. Now it is the god of old consoles.
>
> **Careful. ORIN is aware of everything.**
> It saw you open the same folder three times in a row. It said nothing. It remembers.
> It does not judge you. Out loud.
>
> <sub>(Relax: it collects nothing and keeps everything on your computer. It just *knows*.)</sub>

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
- **The shelf.** **Alt+Shift+Space** (or the clothesline icon) hangs your recent screenshots, downloads and copied texts on a line across the top of the screen. Drag files out, pick several with Shift or Ctrl, press **Enter** to preview, **C** to crop a picture (Enter saves the crop as a new file, Enter again copies it), **Ctrl+C** to copy. Copied texts stay in memory only and are gone when the app closes; texts a password manager marks as private never come there.
- **Download a video.** **Alt+Shift+D**, the arrow icon, or pasting a YouTube or Instagram link on the desk opens a small window in the corner. Choose video, sound (MP3) or a YouTube thumbnail; files go to `Downloads\ORIN`. A downloaded video opens in a small editor: split (S), trim the edges, remove parts, rotate (R), take a frame (F), undo (Ctrl+Z), then save it as one new video or each part on its own. The original is never changed. Download only what you have the right to download, and follow the terms of the site.
- **Text shortcuts.** The keyboard icon, or **Settings → Text shortcuts**: give a text a key, and that key pastes it into the field you are typing in, in any program. The texts are saved in plain text in your profile on this computer.
- **Your own keys.** The keys for the shelf, the download window, the desk and silence can be changed in **Settings → Keys**.
- **Quiet when you need it.** One key silences everything, Light mode calms the motion, and a hidden window draws nothing.

ORIN works on your computer only. It has no account and collects nothing. On its own it asks the internet only whether there is a new version, and you can turn that off. Videos and thumbnails are fetched only when you ask for them.

<p align="center">
  <img src="docs/media/shelf.jpg" width="49%" alt="The shelf">
  <img src="docs/media/download.jpg" width="49%" alt="The download window">
  <img src="docs/media/editor.jpg" width="49%" alt="The video editor">
  <img src="docs/media/shortcuts.jpg" width="49%" alt="Text shortcuts">
</p>

**Every key and trick, with pictures:** [The shelf](docs/shelf.md) · [Downloading and editing videos](docs/download.md)

## Let an AI agent add your cards

Tell Claude Code (or any agent that can run a command) *"add my notes folder to ORIN"* and it can. The repository has a skill for it in [`.claude/skills/orin-add-card`](.claude/skills/orin-add-card/SKILL.md) and a small command behind it:

```
node scripts/add-card.cjs --name "Notes" --target "D:\Notes" --icon book
```

The card goes into ORIN's card inbox and shows up on the desk in a few seconds, no restart. ORIN checks it with the same rules as the **+** button, so an agent cannot slip in anything a card could not open anyway. To use the skill outside this folder, copy `orin-add-card` into `%USERPROFILE%\.claude\skills`.

## Run it from the source

You need Node.js 22 or newer.

```
npm install
npm start
```

The download window uses two free programs that are **not included**: [yt-dlp](https://github.com/yt-dlp/yt-dlp) for videos and sound, and [FFmpeg](https://ffmpeg.org) (with `ffprobe`) for better quality and for the editor. Put `yt-dlp.exe`, `ffmpeg.exe` and `ffprobe.exe` (and, if you like, `deno.exe`, which yt-dlp can use for YouTube) on `PATH`, or in the `tools` folder of your profile (`%APPDATA%\ORIN\tools`, or open it from the download window). Thumbnails need neither. Without yt-dlp the window says so and shows where to get it.

Text shortcuts and copied texts on the shelf need a small Windows helper, `native/OrinHelper.cs`. `npm start` builds it with the C# compiler that comes with Windows (.NET Framework 4); `npm run build:helper` does it on its own. Without it everything else works.

| Command | What it does |
|---|---|
| `npm run demo` | Starts with invented cards that open nothing, apart from your own desk |
| `npm test` | Checks the cards, settings, keys, texts, updates, the shelf, downloads, the editor and the shortcuts (the editor check needs FFmpeg and is skipped without it) |
| `npm run test:desk` | Runs the real program in a window off the screen, then opens the shelf, the download window and the shortcuts dialog for a moment |
| `npm run build` | Makes the installer in `dist/` |

## Where things are

| Place | What is there |
|---|---|
| `src/main.cjs` | The window, the tray and what the window may ask for |
| `src/cards.cjs`, `settings.cjs`, `hotkeys.cjs`, `updates.cjs` | One job each |
| `src/shelf.cjs`, `shelf-window.cjs` | The shelf |
| `src/media-download.cjs`, `video-edit.cjs`, `download-window.cjs` | Downloads and the video editor |
| `src/shortcuts.cjs`, `shortcut-store.cjs`, `native/OrinHelper.cs` | Text shortcuts and the Windows helper |
| `src/renderer/` | The pages: texts, symbols, the card editor, the settings, the shelf and the download window |
| `src/renderer/orin/` | The universe, ORIN and the scenes; plain JavaScript, canvas and WebGL, no libraries |
| `docs/updates.md` | How a new version reaches people |

**A new language:** copy one block in `src/renderer/text.js`, translate it and add its name to `LANGS`. Add ORIN's four lines as `src/renderer/orin/sounds/<language>/*.ogg`; without them only the written words appear.

**A new symbol:** add one drawing in `src/renderer/icons.js`.

## Safety

The page runs in a sandbox without Node.js. It can ask the program only for the things listed in `src/preload.cjs`, and every request is checked. A card can open a file that exists or an `http`/`https` address, nothing else. The shelf and the download window have their own small bridges (`src/shelf-preload.cjs`, `src/download-preload.cjs`) and answer only their own page. The download window starts only yt-dlp and FFmpeg, without a shell, and opens only their two official pages.

## Licence

The code is under the [MIT licence](LICENSE). ORIN's name, figure, pictures and voice are not, and the Turkish voice may not be used commercially: see [ASSETS.md](ASSETS.md).
