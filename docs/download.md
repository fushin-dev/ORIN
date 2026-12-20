# Downloading and editing videos

[Türkçe](download.tr.md) · [Back to ORIN](../README.md)

Copy a link, come back to the desk, press **Ctrl+V**. That is it. The download window opens with the link already in it. ORIN noticed what you copied before you did.

![The download window](media/download.jpg)

## Downloading

- **Opens three ways:** paste a link on the desk, press **Alt+Shift+D** anywhere in Windows, or use the button on the desk.
- **YouTube and Instagram:** YouTube videos and Shorts; Instagram posts and Reels. Only public ones: nothing that needs a sign-in.
- **Video**: up to 1080p, as one MP4 with its sound.
- **Sound (MP3)**: only the audio, ready for your phone or your next edit.
- **Thumbnail**: the cover picture of a YouTube video in the biggest size YouTube has (it tries the largest one first and steps down only if it must).
- **Progress you can trust:** a real progress bar that never says 100% before the file is saved, and **Cancel** at any moment.
- **A note when it is done**, even if the window is closed: *Download finished*, with the file name.
- **Where it goes:** always Downloads\ORIN. **Open folder** and **Show in folder** take you there. The file also hangs on [the shelf](shelf.md) right away.
- **Clear errors:** private video, removed video, no internet, too many requests: each one gets one short sentence instead of a wall of text.
- **Esc** closes the window.

### What it needs

Downloading uses two free tools that do not come with ORIN: **yt-dlp** (from github.com/yt-dlp/yt-dlp) and **FFmpeg** with ffprobe (from ffmpeg.org). Put their .exe files on PATH or in the tools folder of your profile; the window has a **Tools folder** button and tells you what is missing. Thumbnails work even without them.

Download only what you have the right to download, and follow the terms of the site.

## The editor

Press **Edit** after a download, or **Choose a video to edit** to pick one of your 12 latest videos.

![The editor](media/editor.jpg)

- **Cut a piece out of the middle:** move the line, press **S** to split, select the part, press **Delete**. Gone.
- **Shorten the start or the end:** drag the edge of a part. The window tells you how long the result will be.
- **Split into many parts** and **Save parts separately**: one video goes in, several clean clips come out.
- **Rotate** with **R**: 90° to the right each time, for the videos your phone filmed sideways.
- **Take a frame** with **F**: the exact picture you see is saved as a PNG. A screenshot, but without the play button in it.
- **Undo** with **Ctrl+Z**, up to 100 steps back.
- **Space** plays and pauses, **← / →** step 1/30 of a second, **Home / End** jump to the start and the end, **+ / −** buttons zoom the timeline.
- **The original stays as it is.** Every save is a new file next to it.

## Change the key

Settings → Keys. Pick another key for the download window by pressing it.
