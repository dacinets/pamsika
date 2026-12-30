# "Ask around" launch teaser

The illustrated 44 s Pamsika launch teaser shown at `/work/pamsika-launch-teaser/`. Every frame is drawn by `film.js` from `render(t)`, so the film can be re-rendered after any change, for example a launch date on the end card.

- **End card text** is the `END` object at the top of `film.js` (eyebrow, "Coming soon", URL, footer line).
- Needs Node + Playwright with Chromium, ffmpeg, and Python 3 with numpy, scipy and soundfile.

1. `python3 audio.py score.wav` writes the original score and sound design (synced to the same timeline).
2. `node render.js 1920 1080 v169.mp4`, `node render.js 1080 1920 v916.mp4` and `node render.js 1080 1350 v45.mp4` (the 4:5 Facebook feed cut) film the page at 30 fps (about 3 minutes each).
3. Mux: `ffmpeg -i v169.mp4 -i score.wav -af loudnorm=I=-14:TP=-1.5 -c:v copy -c:a aac -b:a 256k -movflags +faststart master.mp4`.
4. Web copies in `public/media/work/pamsika-teaser/`: 16:9 at 1920x1080 and 9:16 at 720x1280, `-preset slow -crf 23`, AAC 128k.

`node stills.js 1920 1080 9.8,26 /tmp/s` writes stills to check a change before a full render. Fonts are Sora and Inter (SIL Open Font License, files in `assets/`).

`people.js` draws the two characters (Thoko and Tadala). `craft.js` is the "We know people who" section, rebuilt from the Creative Market hero; it uses the photos in `public/media/market/`, so render from inside the repo.

Looping preview (home and Work pages): a silent 1280x720 copy of the widescreen film, about a third of the size.
`ffmpeg -i film-16x9.mp4 -an -vf scale=1280:720:flags=lanczos -c:v libx264 -profile:v high -preset slow -crf 28 -maxrate 1500k -bufsize 3000k -pix_fmt yuv420p -movflags +faststart film-preview.mp4`
