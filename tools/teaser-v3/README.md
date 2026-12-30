# "Ask around." teaser, v3.0 design system

The 30 s studio teaser shown at `/work/pamsika-launch-teaser/`, rebuilt in the Pamsika v3.0 brand and motion system (Night, Daylight, solid Dark end card, glass panels, Plus Jakarta Sans). It replaces the 44 s film in `tools/teaser`, which is kept for reference.

- 1,800 frames at 60 fps, six beats: hook 0-240, tension 240-480, turn 480-720, proof 720-1260, payoff 1260-1500, invitation 1500-1800. Storyboard: "Ask around teaser v3 storyboard" (Claude Doc in the Pamsika Ads project).
- Every frame is a pure function of the frame number: `render(f)` in `film.js`. Copy, chat lines and timings are in `CFG`; layouts per format (16:9, 9:16, 4:5) are in `LAYOUTS`.
- Needs Node + Playwright with Chromium, ffmpeg, and Python 3 with numpy, scipy and soundfile. Render from inside the repo: the craft cards use the photos in `public/media/market/`.

1. `python3 audio.py score.wav` writes the original 120 BPM score and sound design (a few seconds).
2. `node render.js 1920 1080 v169.mp4`, `node render.js 1080 1920 v916.mp4`, `node render.js 1080 1350 v45.mp4` (60 fps; add a fourth argument `30` for a quick low-res pass).
3. Mux: `ffmpeg -i v169.mp4 -i score.wav -af loudnorm=I=-14:TP=-1.5 -c:v copy -c:a aac -b:a 256k -movflags +faststart master.mp4`.
4. Web copies in `public/media/work/pamsika-teaser/`: `film-16x9.mp4` 1920x1080 and `film-9x16.mp4` 720x1280, 30 fps, `-preset slow -crf 23`, AAC 128k. Looping preview: see `tools/teaser/README.md`.

`node stills.js 1920 1080 236,384,520,700,1010,1480,1790 /tmp/s` writes stills (frame numbers) to check a change before a full render. The end card uses `public/brand/on-dark/pamsika-B-tagline-lockup-reversed.svg` (copied to `assets/`). Plus Jakarta Sans is under the SIL Open Font License (`assets/PlusJakartaSans-LICENSE.txt`).

## Signature end card ("the rise")

`ident.js` is the Pamsika signature end card, built to be reused at the end of every Pamsika ad. Mount it once with
`IDENT.mount(el)` and call `IDENT.render(L)` every frame, where `L` counts frames since the ident starts (60 fps; this film
starts it at frame 1524). `lockup.js` holds the reversed B tagline lockup paths, generated from `assets/lockup-rev.svg`.
Beats: a point of Blue light rises from below (L 0-24), lands as the arrow with a bloom and two rings (L 24), the wordmark
opens outward from the arrow (L 26-66), a glint crosses it (L 66-116), the tagline steps in, "business." last (L 72-112).
The logo is never distorted. Sound (audio.py, "the end card"): a riser, an upward zip, a sub hit on the landing and a
rising D major arpeggio D5 F#5 A5 D6 on bell and kalimba, one note per eighth, blooming into a Dadd9 chord; a sparkle on
the glint, soft taps on the tagline. Standalone clips: /mnt/project-files/brand-system/signature-end-card/.

Signature rules (Andrew, 2026-12-30): every Pamsika ad ends on this card and its four-note sound logo. "Coming soon" is an
optional line for pre-launch ads only; after launch, render with `SOON=0` (e.g. `SOON=0 node render.js 1920 1080 out.mp4 60 1500 1800`)
and the pamsika.com button moves up into its place.
