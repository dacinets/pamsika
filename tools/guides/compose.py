# usage: python3 compose.py <rec> <cfg.json> out.mp4  -- composes the phone recording into a 1080x1920 captioned film (brand v3: Night look, glass, Plus Jakarta Sans)
import sys, json, bisect, subprocess, math
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import numpy as np
REC, CFG, OUT = sys.argv[1], json.load(open(sys.argv[2])), sys.argv[3]
W, H, FPS = 1080, 1920, 30
D = f'rec/{REC}'; TL = json.load(open(f'{D}/timeline.json'))
frames, marks, RDUR = TL['frames'], TL['marks'], TL['dur']
starts = [f['t'] for f in frames]
BLUE, ORANGE, WHITE, DARK = (0, 90, 189), (255, 122, 0), (255, 255, 255), (17, 24, 39)
BLUE_DEEP, BLUE_60 = (9, 57, 114), (102, 156, 215)
def jakarta(sz, w='Bold'):  # brand v3 typeface; PIL needs the site's variable woff2 as TTF
    import os
    if not os.path.exists('assets/jakarta.ttf'):
        from fontTools.ttLib import TTFont
        t = TTFont('../../public/fonts/plus-jakarta-sans-latin.woff2'); t.flavor = None; t.save('assets/jakarta.ttf')
    f = ImageFont.truetype('assets/jakarta.ttf', sz); f.set_variation_by_name(w); return f
# ---------- Night look (brand v3): radial Pamsika Blue -> blue-deep -> Dark, soft blue light, fine grain. No blue-orange blends.
def night():
    y, x = np.mgrid[0:H, 0:W].astype(np.float32)
    r = np.sqrt(((x - W * .5) / (W * .9)) ** 2 + ((y - H * .30) / (H * .80)) ** 2)
    stops = [(0, BLUE), (.55, BLUE_DEEP), (1, DARK)]
    img = np.zeros((H, W, 3), np.float32)
    for c in range(3): img[..., c] = np.interp(r, [p for p, _ in stops], [col[c] for _, col in stops])
    img *= 0.82; img += np.array(DARK) * 0.18  # keep it calm behind the phone
    for cx, cy, rx, ry, col, a in [(260, 1250, 420, 300, BLUE_60, .22), (860, 1500, 460, 320, BLUE, .35)]:
        g = np.exp(-(((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2))[..., None]
        img = img * (1 - g * a) + np.array(col) * g * a
    rng = np.random.default_rng(3); img += rng.normal(0, 2.0, (H, W, 1))
    return Image.fromarray(np.clip(img, 0, 255).astype(np.uint8))
BG = night()
DARKBG = Image.new('RGB', (W, H), DARK)
def logo(fn, w):
    im = Image.open(fn); im = im.crop(im.getbbox()); return im.resize((w, int(w * im.height / im.width)), Image.LANCZOS)
LOGO_S = logo('assets/v3-wordmark.png', 150); LOGO_L = logo('assets/v3-wordmark.png', 340); LOCK = logo('assets/v3-lockup.png', 560)
def glass(im, box, rad, fill=(255, 255, 255, 26), edge=(255, 255, 255, 64), blur=28):
    """v3 glass panel: blurred backdrop, light tint, hairline edge and a top highlight."""
    x0, y0, x1, y1 = [int(v) for v in box]
    base = im.convert('RGBA'); region = base.crop((x0, y0, x1, y1)).filter(ImageFilter.GaussianBlur(blur))
    m = Image.new('L', (x1 - x0, y1 - y0), 0); ImageDraw.Draw(m).rounded_rectangle([0, 0, x1 - x0 - 1, y1 - y0 - 1], rad, fill=255)
    base.paste(region, (x0, y0), m)
    ov = Image.new('RGBA', base.size, (0, 0, 0, 0)); d = ImageDraw.Draw(ov)
    d.rounded_rectangle([x0, y0, x1, y1], rad, fill=fill, outline=edge, width=2)
    d.rounded_rectangle([x0 + 3, y0 + 3, x1 - 3, y0 + rad], rad - 3, outline=(255, 255, 255, 40), width=1)
    return Image.alpha_composite(base, ov)
# ---------- phone geometry
SW, SH = 684, 1480; PX, PY = (W - SW) // 2, 410; BZ = 12; RAD = 54
mask = Image.new('L', (SW, SH), 0); ImageDraw.Draw(mask).rounded_rectangle([0, 0, SW - 1, SH - 1], RAD, fill=255)
TOP = (36, 36, W - 36, 384)  # glass panel holding progress, step and caption
def phone_base():
    im = glass(BG, TOP, 36)
    sh = Image.new('RGBA', (W, H), (0, 0, 0, 0)); ImageDraw.Draw(sh).rounded_rectangle([PX - BZ, PY - BZ + 30, PX + SW + BZ, PY + SH + BZ + 30], RAD + BZ, fill=(0, 0, 0, 150))
    sh = sh.filter(ImageFilter.GaussianBlur(40)); im = Image.alpha_composite(im, sh)
    d = ImageDraw.Draw(im)
    d.rounded_rectangle([PX - BZ, PY - BZ, PX + SW + BZ, PY + SH + BZ], RAD + BZ, fill=DARK, outline=(255, 255, 255, 60), width=2)
    return im.convert('RGB')
PBASE = phone_base()
# ---------- text helpers
def words(text):
    """Split into (word, highlighted) pairs: words inside “” are the button names and go Orange."""
    out, on = [], False
    for w in text.split():
        start = on or w.startswith('“'); on = start and not (w.endswith('”') or w.rstrip('.,…').endswith('”'))
        out.append((w, start))
    return out
def wrap(text, font, width):
    ws, lines, cur = words(text), [], []
    for w in ws:
        t = ' '.join(x for x, _ in cur + [w])
        if font.getlength(t) <= width or not cur: cur.append(w)
        else: lines.append(cur); cur = [w]
    lines.append(cur); return lines
def draw_line(d, x, y, line, font, col, hl=ORANGE):
    for w, h in line:
        d.text((x, y), w, font=font, fill=hl if h else col); x += font.getlength(w + ' ')
CW = W - 2 * 76
def caption_img(text, sub):
    f, fs = jakarta(54, 'Bold'), jakarta(36, 'ExtraLight')
    L = wrap(text, f, CW); S = wrap(sub, fs, CW) if sub else []
    h = len(L) * 66 + (14 + len(S) * 56 if S else 0) + 10
    im = Image.new('RGBA', (W, h), (0, 0, 0, 0)); d = ImageDraw.Draw(im); y = 0
    for l in L: draw_line(d, 76, y, l, f, WHITE); y += 66
    y += 14
    for l in S: draw_line(d, 76, y, l, fs, WHITE); y += 56
    return im
caps = [m for m in marks if m['type'] == 'cap']; CIMG = [caption_img(c['text'], c.get('sub')) for c in caps]; ctimes = [c['t'] for c in caps]
assert max(c.height for c in CIMG) <= TOP[3] - 160, 'caption too tall for the panel'
chaps = [m for m in marks if m['type'] == 'chapter']; chtimes = [c['t'] for c in chaps]; NCH = CFG['chapters']
taps = [m for m in marks if m['type'] == 'tap']
SC = SW / 780
FT = jakarta(26, 'SemiBold')
def header(img, T):
    d = ImageDraw.Draw(img, 'RGBA')
    i = bisect.bisect_right(chtimes, T) - 1
    seg = (CW - (NCH - 1) * 10) / NCH
    for k in range(NCH):
        x0 = 76 + k * (seg + 10); d.rounded_rectangle([x0, 72, x0 + seg, 78], 3, fill=(255, 255, 255, 46))
        if i >= 0 and k < chaps[i]['n'] - 1: d.rounded_rectangle([x0, 72, x0 + seg, 78], 3, fill=ORANGE)
        if i >= 0 and k == chaps[i]['n'] - 1:
            nxt = chtimes[i + 1] if i + 1 < len(chtimes) else RDUR
            p = min(1, (T - chtimes[i]) / max(0.1, nxt - chtimes[i]))
            d.rounded_rectangle([x0, 72, x0 + max(6, seg * p), 78], 3, fill=ORANGE)
    if i >= 0:
        lab = f"STEP {chaps[i]['n']} OF {NCH}  ·  {chaps[i]['title'].upper()}"; x = 76
        for ch in lab: d.text((x, 104), ch, font=FT, fill=ORANGE); x += FT.getlength(ch) + 1.6
    img.paste(LOGO_S, (W - 76 - LOGO_S.width, 100), LOGO_S)
def ease(t): return 1 - (1 - t) ** 3
def caption(img, T):
    i = bisect.bisect_right(ctimes, T) - 1
    if i < 0: return
    a = min(1, (T - ctimes[i]) / 0.3); e = ease(a)
    c = CIMG[i]
    if a < 1:
        c = c.copy(); c.putalpha(c.getchannel('A').point(lambda v: int(v * e)))
    img.paste(c, (0, int(170 + 16 * (1 - e))), c)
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
# ---------- title cards: intro on Night, outro end card on solid Pamsika Dark. Pieces animate in (rise + fade, logo fade + scale).
FTI, FSUB = jakarta(100, 'Bold'), jakarta(40, 'ExtraLight')
def layer(w, h): im = Image.new('RGBA', (w, h), (0, 0, 0, 0)); return im, ImageDraw.Draw(im)
def title_layers(lines, y):
    out = []
    for k, txt in enumerate(lines):
        for l in wrap(txt.upper(), FTI, W - 144):
            im, d = layer(W, 124); draw_line(d, 72, 0, [(w, False) for w, _ in l], FTI, WHITE if k == 0 else ORANGE); out.append((im, y)); y += 120
    return out, y
def text_layer(text, y):
    L = wrap(text, FSUB, W - 144); im, d = layer(W, len(L) * 62 + 12)
    for j, l in enumerate(L): draw_line(d, 72, j * 62, l, FSUB, WHITE)
    return im, y
def rule_layer(y): im, d = layer(W, 6); d.rectangle([72, 0, 136, 5], fill=ORANGE); return im, y
def intro_card():
    t, y = title_layers(CFG['intro'], 660); y += 34
    r = rule_layer(y); y += 50
    return BG, (LOGO_L, (72, 300)), t + [r, text_layer(CFG['intro_sub'], y)]
def outro_card():
    t, y = title_layers(CFG['outro'], 660); y += 34
    r = rule_layer(y); y += 58
    f = jakarta(40, 'Bold'); txt = CFG['outro_sub']; pw = int(f.getlength(txt)) + 112
    pill, d = layer(W, 104); d.rounded_rectangle([72, 0, 72 + pw, 103], 52, fill=ORANGE); d.text((72 + 56, 52), txt, font=f, fill=DARK, anchor='lm')
    return DARKBG, (LOCK, (72, 300)), t + [r, (pill, y)]
def render_card(spec, t):
    """t = seconds since the card started; everything has settled by about 1.3 s."""
    bg, (lg, (lx, ly)), parts = spec
    im = bg.copy().convert('RGBA')
    a = ease(min(1, t / 0.6)); s = 0.94 + 0.06 * a
    if a > 0:
        l = lg.resize((int(lg.width * s), int(lg.height * s)), Image.LANCZOS)
        l.putalpha(l.getchannel('A').point(lambda v: int(v * a)))
        im.alpha_composite(l, (lx, ly + (lg.height - l.height) // 2))
    for k, (p, py) in enumerate(parts):
        e = ease(max(0, min(1, (t - 0.25 - 0.1 * k) / 0.5)))
        if e <= 0: continue
        q = p if e >= 1 else p.copy()
        if e < 1: q.putalpha(q.getchannel('A').point(lambda v: int(v * e)))
        im.alpha_composite(q, (0, int(py + 28 * (1 - e))))
    return im.convert('RGB')
INTRO, OUTRO = intro_card(), outro_card()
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
        (render_card(INTRO, t) if t < TI else main(t - TI) if t < TI + RDUR else render_card(OUTRO, t - TI - RDUR)).save(f'/tmp/still_{t:.1f}.jpg', quality=88)
    sys.exit()
N = int(TOTAL * FPS)
for n in range(N):
    t = n / FPS
    if t < TI - XF: im = render_card(INTRO, t)
    elif t < TI: im = Image.blend(render_card(INTRO, t), main(0), (t - (TI - XF)) / XF)
    elif t < TI + RDUR: im = main(t - TI)
    elif t < TI + RDUR + XF: im = Image.blend(main(RDUR - 0.01), render_card(OUTRO, t - TI - RDUR), (t - TI - RDUR) / XF)
    else: im = render_card(OUTRO, t - TI - RDUR)
    ff.stdin.write(im.tobytes())
ff.stdin.close(); ff.wait(); print('wrote', OUT, round(TOTAL, 1), 's')
