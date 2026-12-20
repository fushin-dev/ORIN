# Name, figure, pictures and sounds

The MIT licence covers the code only. The sounds are in `src/renderer/orin/sounds`.

| What | Where it comes from | Terms |
|---|---|---|
| The name ORIN, its figure and its icon | Made for this project | All rights reserved. You may use them to run, study and share this program unchanged in character; not for another product, and not to sell anything, without written permission. |
| Pictures and moving pictures in `docs/media` | Recorded from this program | Same as above |
| Pictures in `src/renderer/orin/parts` | Made for this project with image generation tools, then cut and painted over | Same as above |
| `sounds/*.ogg`: `tear`, `rising`, `death`, `waking` | Computed by code, no recordings | Same as above |
| `sounds/en/*.ogg`, `laugh`, `chuckle`, `roar`, `sigh` | Piper voice `en_US-norman-medium`, trained on public domain LibriVox recordings, then reshaped | Same as above |
| `sounds/tr/*.ogg` | Piper voice `tr_TR-dfki-medium`, trained on the Turkish voice data `dfki-ot-data` of MaryTTS, then reshaped | [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/): **no commercial use**. Changed from the original: pitch, timbre, pauses and reverberation. |

## Programs that are not included

The download window uses [yt-dlp](https://github.com/yt-dlp/yt-dlp) and [FFmpeg](https://ffmpeg.org) when you install them yourself. They are not part of this repository or of the installer, and each keeps its own licence (yt-dlp: The Unlicense; FFmpeg: LGPL or GPL, depending on how it was built). `deno`, which yt-dlp can use, keeps its MIT licence too. The Windows helper for text shortcuts (`native/OrinHelper.cs`) is part of this code and is built from it.

If you make your own version, please give it its own name and its own figure. If you sell something built on this code, leave out everything in this table; the Turkish voice in any case.
