# usage: python3 compose.py <rec> <cfg.json> out.mp4  -- composes the phone recording into a 1080x1920 captioned film
import sys, json, bisect, subprocess, math
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import numpy as np
REC, CFG, OUT = sys.argv[1], json.load(open(sys.argv[2])), sys.argv[3]
W, H, FPS = 1080, 1920, 30
D = f'rec/{REC}'; TL = json.load(open(f'{D}/timeline.json'))
frames, marks, RDUR = TL['frames'], TL['marks'], TL['dur']
starts = [f['t'] for f in frames]
BLUE, ORANGE, WHITE = (0, 90, 189), (255, 122, 0), (255, 255, 255)
def sora(sz, w='Bold'):
    import os
    if not os.path.exists('assets/sora.ttf'):  # Sora is the site's display font; PIL needs it as TTF
        from fontTools.ttLib import TTFont
        t = TTFont('../../public/fonts/sora-latin.woff2'); t.flavor = None; t.save('assets/sora.ttf')
    f = ImageFont.truetype('assets/sora.ttf', sz); f.set_variation_by_name(w); return f
def inter(sz, w='Medium'): return ImageFont.truetype(f'/usr/share/fonts/opentype/inter/Inter-{w}.otf', sz)
# ---------- static background
def background():
    y, x = np.mgrid[0:H, 0:W].astype(np.float32)
    img = np.zeros((H, W, 3), np.float32); img[:] = (6, 9, 17)
    g1 = np.exp(-(((x - 120) / 700) ** 2 + ((y - 200) / 650) ** 2))[..., None] * np.array([0, 60, 150]) * 0.55
    g2 = np.exp(-(((x - 1000) / 600) ** 2 + ((y - 1750) / 520) ** 2))[..., None] * np.array([150, 70, 0]) * 0.35
    img += g1 + g2
    rng = np.random.default_rng(3); img += rng.normal(0, 2.2, (H, W, 1))
    im = Image.fromarray(np.clip(img, 0, 255).astype(np.uint8))
    d = ImageDraw.Draw(im)
    for gx in range(0, W, 90): d.line([(gx, 0), (gx, H)], fill=(14, 19, 30), width=1)
    return im
BG = background()
LOGO = Image.open('assets/logo_color.png'); LOGO_S = LOGO.resize((150, int(150 * LOGO.height / LOGO.width)), Image.LANCZOS)
LOCK = Image.open('assets/lockup_white.png')
# ---------- phone geometry
SW, SH = 684, 1480; PX, PY = (W - SW) // 2, 400; BZ = 12; RAD = 54
mask = Image.new('L', (SW, SH), 0); ImageDraw.Draw(mask).rounded_rectangle([0, 0, SW - 1, SH - 1], RAD, fill=255)
def phone_base():
    im = BG.copy()
    sh = Image.new('RGBA', (W, H), (0, 0, 0, 0)); ImageDraw.Draw(sh).rounded_rectangle([PX - BZ, PY - BZ + 30, PX + SW + BZ, PY + SH + BZ + 30], RAD + BZ, fill=(0, 0, 0, 170))
    sh = sh.filter(ImageFilter.GaussianBlur(40)); im = Image.alpha_composite(im.convert('RGBA'), sh)
    d = ImageDraw.Draw(im)
    d.rounded_rectangle([PX - BZ, PY - BZ, PX + SW + BZ, PY + SH + BZ], RAD + BZ, fill=(22, 27, 38), outline=(52, 60, 78), width=2)
    return im.convert('RGB')
PBASE = phone_base()
# ---------- text helpers
def wrap(text, font, width):
    words, lines, cur = text.split(), [], ''
    for w in words:
        t = (cur + ' ' + w).strip()
        if font.getlength(t) <= width or not cur: cur = t
        else: lines.append(cur); cur = w
    lines.append(cur); return lines
def caption_img(text, sub):
    f, fs = sora(56, 'Bold'), inter(33, 'Regular')
    L = wrap(text, f, W - 144); S = wrap(sub, fs, W - 144) if sub else []
    h = len(L) * 70 + (14 + len(S) * 44 if S else 0) + 10
    im = Image.new('RGBA', (W, h), (0, 0, 0, 0)); d = ImageDraw.Draw(im); y = 0
    for l in L: d.text((72, y), l, font=f, fill=WHITE); y += 70
    y += 14
    for s in S: d.text((72, y), s, font=fs, fill=(170, 182, 202)); y += 44
    return im
caps = [m for m in marks if m['type'] == 'cap']; CIMG = [caption_img(c['text'], c.get('sub')) for c in caps]; ctimes = [c['t'] for c in caps]
chaps = [m for m in marks if m['type'] == 'chapter']; chtimes = [c['t'] for c in chaps]; NCH = CFG['chapters']
taps = [m for m in marks if m['type'] == 'tap']
SC = SW / 780
def header(img, T):
    d = ImageDraw.Draw(img)
    i = bisect.bisect_right(chtimes, T) - 1
    seg = (W - 144 - (NCH - 1) * 10) / NCH
    for k in range(NCH):
        x0 = 72 + k * (seg + 10); d.rounded_rectangle([x0, 70, x0 + seg, 76], 3, fill=(38, 46, 62))
        if i >= 0 and k < chaps[i]['n'] - 1: d.rounded_rectangle([x0, 70, x0 + seg, 76], 3, fill=ORANGE)
        if i >= 0 and k == chaps[i]['n'] - 1:
            nxt = chtimes[i + 1] if i + 1 < len(chtimes) else RDUR
            p = min(1, (T - chtimes[i]) / max(0.1, nxt - chtimes[i]))
            d.rounded_rectangle([x0, 70, x0 + max(6, seg * p), 76], 3, fill=ORANGE)
    if i >= 0:
        lab = f"STEP {chaps[i]['n']} OF {NCH}  ·  {chaps[i]['title'].upper()}"
        ft = inter(27, 'SemiBold'); x = 72
        for ch in lab: d.text((x, 106), ch, font=ft, fill=ORANGE); x += ft.getlength(ch) + 2.2
    img.paste(LOGO_S, (W - 72 - LOGO_S.width, 98), LOGO_S)
def ease(t): return 1 - (1 - t) ** 3
def caption(img, T):
    i = bisect.bisect_right(ctimes, T) - 1
    if i < 0: return
    a = min(1, (T - ctimes[i]) / 0.3); e = ease(a)
    c = CIMG[i]
    if a < 1:
        c = c.copy(); c.putalpha(c.getchannel('A').point(lambda v: int(v * e)))
    img.paste(c, (0, int(168 + 18 * (1 - e))), c)
def tapfx(img, T):
    d = ImageDraw.Draw(img, 'RGBA')
    for tp in taps:
        dt = T - tp['t']
        if 0 <= dt < 0.7:
            cx, cy = PX + tp['x'] * SC, PY + tp['y'] * SC
            if cy < PY or cy > PY + SH: continue
            r = 22 + 50 * ease(dt / 0.7); al = int(230 * (1 - dt / 0.7))
            d.ellipse([cx - r, cy - r, cx + r, cy + r], outline=ORANGE + (al,), width=5)
            if dt < 0.35: d.ellipse([cx - 17, cy - 17, cx + 17, cy + 17], fill=(255, 255, 255, int(150 * (1 - dt / 0.35))))
# ---------- title cards
def card(lines, sub, lock=True):
    im = BG.copy().convert('RGBA'); d = ImageDraw.Draw(im)
    f = sora(96, 'ExtraBold'); y = 640
    for k, (txt, col) in enumerate(lines):
        for l in wrap(txt.upper(), f, W - 144): d.text((72, y), l, font=f, fill=col); y += 118
    y += 30
    d.rectangle([72, y, 72 + 64, y + 5], fill=ORANGE); y += 44
    for s in wrap(sub, inter(40, 'Regular'), W - 144): d.text((72, y), s, font=inter(40, 'Regular'), fill=(190, 200, 216)); y += 56
    lk = (LOGO if not lock else LOGO).resize((360, int(360 * LOGO.height / LOGO.width)), Image.LANCZOS)
    im.paste(lk, (72, 300), lk)
    return im.convert('RGB')
INTRO = card([(l, WHITE if i == 0 else ORANGE) for i, l in enumerate(CFG['intro'])], CFG['intro_sub'])
OUTRO = card([(l, WHITE if i == 0 else ORANGE) for i, l in enumerate(CFG['outro'])], CFG['outro_sub'])
TI, TO, XF = CFG.get('intro_s', 3.6), CFG.get('outro_s', 4.2), 0.5
TOTAL = TI + RDUR + TO
ff = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
                       '-c:v', 'libx264', '-preset', 'medium', '-crf', '19', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', OUT], stdin=subprocess.PIPE)
cache = {}
def screen(T):
    k = max(0, bisect.bisect_right(starts, T) - 1); fn = frames[k]['f']
    if fn not in cache:
        cache.clear(); cache[fn] = Image.open(f'{D}/{fn}').convert('RGB').resize((SW, SH), Image.LANCZOS)
    return cache[fn]
def main(T):
    img = PBASE.copy(); img.paste(screen(T), (PX, PY), mask)
    header(img, T); caption(img, T); tapfx(img, T); return img
import os
if os.environ.get('STILLS'):
    for t in map(float, os.environ['STILLS'].split(',')):
        (INTRO if t < TI else main(t - TI) if t < TI + RDUR else OUTRO).save(f'/tmp/still_{t:.1f}.jpg', quality=88)
    sys.exit()
N = int(TOTAL * FPS)
for n in range(N):
    t = n / FPS
    if t < TI - XF: im = INTRO
    elif t < TI: im = Image.blend(INTRO, main(0), (t - (TI - XF)) / XF)
    elif t < TI + RDUR: im = main(t - TI)
    elif t < TI + RDUR + XF: im = Image.blend(main(RDUR - 0.01), OUTRO, (t - TI - RDUR) / XF)
    else: im = OUTRO
    ff.stdin.write(im.tobytes())
ff.stdin.close(); ff.wait(); print('wrote', OUT, round(TOTAL, 1), 's')
