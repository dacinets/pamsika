# Guide films

Phone-screen guides shown on Creative Market and the FAQ (`lib/guides.ts`, `components/guides/`). They are filmed on the real site with made-up people, so re-film them when the sign-up, profile, brief or proposal screens change.

Needs: Node + Playwright with Chromium, PHP 8 with pdo_sqlite, ffmpeg, Python 3 with Pillow, numpy, scipy, soundfile, fonttools, brotli and kokoro-onnx, and the Inter font installed (only the fake authenticator and inbox screens use it; the film itself uses Plus Jakarta Sans from public/fonts).

1. From the repo root: `npm run build`, then `PAMSIKA_CONFIG="$PWD/tools/dev-data/config.php" php -S 127.0.0.1:8080 -t out tools/php-router.php` (each script resets tools/dev-data itself).
2. In this folder: `node brand.js` once, to rasterise the production logos from public/brand/on-dark into assets/. Then `node creator.js`, `node business.js`, `node proposal.js`. Each writes `rec/<name>/` (frames + timeline). They run one at a time because they share the dev database.
3. Voice-over (Kokoro, voice af_heart): download `kokoro-v1.0.onnx` and `voices-v1.0.bin` from the kokoro-onnx GitHub release into `tts/`, then `python3 tts/make.py creator business proposal`. If a caption's words changed, film again afterwards so the screens wait for the new line.
4. `python3 audio.py creator creator.json creator.wav` and `python3 compose.py creator creator.json creator.mp4`, then mux with `ffmpeg -i creator.mp4 -i creator.wav -af loudnorm=I=-14:TP=-1.5 -c:v copy -c:a aac out.mp4`.
5. Web copies are 720x1280, CRF 27, AAC 96k, in `public/media/guides/`, with a poster taken at 2 s.

`STILLS=10,40 python3 compose.py ...` writes a few stills to /tmp to check a change before a full render. `python3 sheet.py creator` makes a contact sheet of the end of every caption.

Look (brand v3): Night gradient background, one glass panel for progress, step and caption, Plus Jakarta Sans Bold captions with button names in Orange, ExtraLight 200 sub-lines, ALL CAPS title cards, and an end card on solid Pamsika Dark with the reversed tagline lockup and an Orange button. `audio.py` is slow (about 30 minutes for the long films); it is deterministic, so if the timeline length and captions did not change you can reuse the audio track from the current web copy (`-map 0:v -map 1:a`).
