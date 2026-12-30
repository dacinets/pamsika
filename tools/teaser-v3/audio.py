# Original score + sound design for "Ask around" v3, synced to film.js (120 BPM, 60 fps frames). python3 audio.py out.wav
import sys, numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, fftconvolve
SR = 48000; DUR = 30.0; N = int(DUR * SR); rng = np.random.default_rng(3)
def lp(x, f): return sosfilt(butter(2, f, 'low', fs=SR, output='sos'), x)
def hp(x, f): return sosfilt(butter(2, f, 'high', fs=SR, output='sos'), x)
def bp(x, a, b): return sosfilt(butter(2, [a, b], 'band', fs=SR, output='sos'), x)
def T(d): return np.arange(int(d * SR)) / SR
def hz(n):
    names = {'C': 0, 'C#': 1, 'Db': 1, 'D': 2, 'D#': 3, 'Eb': 3, 'E': 4, 'F': 5, 'F#': 6, 'Gb': 6, 'G': 7, 'G#': 8, 'Ab': 8, 'A': 9, 'A#': 10, 'Bb': 10, 'B': 11}
    return 440 * 2 ** ((names[n[:-1]] + 12 * (int(n[-1]) + 1) - 69) / 12)
bus = {k: np.zeros((N, 2)) for k in ('music', 'sfx', 'verb')}
def add(k, at, sig, g=1.0, pan=0.0, verb=0.0):
    i = int(at * SR)
    if i < 0: sig = sig[-i:]; i = 0
    if i >= N: return
    sig = sig[:N - i] * g; l, r = np.sqrt((1 - pan) / 2), np.sqrt((1 + pan) / 2)
    bus[k][i:i + len(sig), 0] += sig * l; bus[k][i:i + len(sig), 1] += sig * r
    if verb: bus['verb'][i:i + len(sig), 0] += sig * l * verb; bus['verb'][i:i + len(sig), 1] += sig * r * verb
# ---------- instruments ----------
def kalimba(f, d=2.5):
    t = T(d); s = np.sin(2 * np.pi * f * t) * np.exp(-t * 2.2) + .35 * np.sin(2 * np.pi * f * 5.95 * t) * np.exp(-t * 14) + .2 * np.sin(2 * np.pi * f * 2.0 * t) * np.exp(-t * 5)
    return s * np.minimum(1, t / .002)
def marimba(f, d=1.2):
    t = T(d); return (np.sin(2 * np.pi * f * t) * np.exp(-t * 6) + .5 * np.sin(2 * np.pi * f * 3.93 * t) * np.exp(-t * 22) + .15 * np.sin(2 * np.pi * f * 9.2 * t) * np.exp(-t * 60)) * np.minimum(1, t / .001)
def pad(fs, d, cut=1600, a=1.0, r=1.5):
    t = T(d); s = sum(np.sin(2 * np.pi * f * t * (1 + dt)) for f in fs for dt in (-.003, 0, .003)) / (3 * len(fs))
    env = np.minimum(1, t / a) * np.minimum(1, np.maximum(0, d - t) / r); return lp(s * env, cut)
def bass(f, d=.5):
    t = T(d); s = np.tanh(2.2 * (np.sin(2 * np.pi * f * t) + .3 * np.sin(4 * np.pi * f * t))); return lp(s, 700) * np.exp(-t * 3) * np.minimum(1, t / .004) * np.minimum(1, np.maximum(0, d - t) / .03)
def kick(g=1.0):
    t = T(.45); return np.tanh(1.5 * np.sin(2 * np.pi * np.cumsum(42 + 110 * np.exp(-t * 28)) / SR)) * np.exp(-t * 7) * g
def clap():
    t = T(.25); n = rng.standard_normal(len(t)); env = sum(np.exp(-np.maximum(0, t - o) * 60) * (t >= o) for o in (0, .011, .022)) * .6 + np.exp(-t * 18) * .5
    return bp(n, 900, 5000) * env
def shaker(g=1.0):
    t = T(.07); return hp(rng.standard_normal(len(t)), 6500) * np.exp(-t * 60) * np.minimum(1, t / .01) * g
def hat():
    t = T(.05); return hp(rng.standard_normal(len(t)), 8000) * np.exp(-t * 90)
def ping(f=1320, g=1.0):  # message notification
    t = T(.35); s = (np.sin(2 * np.pi * f * t) * (t < .07) + np.sin(2 * np.pi * f * 1.335 * t) * (t >= .06)) * np.exp(-np.maximum(0, t - .06) * 14)
    return s * np.minimum(1, t / .003) * g
def tick(f=4200):
    t = T(.02); return (np.sin(2 * np.pi * f * t) * .3 + hp(rng.standard_normal(len(t)), 3000) * .7) * np.exp(-t * 300)
def whoosh(d=.6, f0=300, f1=4000, rev=False):
    t = T(d); n = rng.standard_normal(len(t)); out = np.zeros_like(n); seg = 256
    for i in range(0, len(t), seg):
        fc = f0 * (f1 / f0) ** (i / len(t)); out[i:i + seg] = n[i:i + seg]
    s = bp(n, f0, min(f1, 18000)) * .5 + hp(n, 1500) * .3
    env = np.sin(np.pi * t / d) ** 2 if not rev else (t / d) ** 3
    return s * env
def boom(f=48, d=2.2):
    t = T(d); return (np.sin(2 * np.pi * np.cumsum(f + 40 * np.exp(-t * 8)) / SR) * np.exp(-t * 2.2) + lp(rng.standard_normal(len(t)), 300) * np.exp(-t * 6) * .4)
def riser(d):
    t = T(d); n = rng.standard_normal(len(t)); s = np.zeros_like(n); seg = 2048
    for i in range(0, len(t), seg):
        fc = 400 * (9000 / 400) ** (i / len(t)); s[i:i + seg] = bp(n[max(0, i - 4096):i + seg], fc * .7, min(fc * 1.3, 20000))[-len(n[i:i + seg]):]
    tone = np.sin(2 * np.pi * np.cumsum(110 * 2 ** (3 * t / d)) / SR) * .3
    return (s * .6 + tone) * (t / d) ** 2
def crickets(d):
    t = T(d); s = np.zeros_like(t)
    for c in range(3):
        f = 4300 + c * 380; rate = 2.6 + c * .7; ph = rng.uniform(0, 6)
        chirp = (np.sin(2 * np.pi * rate * t + ph) > .6) * (np.sin(2 * np.pi * 34 * t) > 0)
        s += np.sin(2 * np.pi * f * t) * lp(chirp.astype(float), 300)
    return s * .3
def beep(f, d=.06):
    t = T(d); return np.sin(2 * np.pi * f * t) * np.minimum(1, t / .002) * np.minimum(1, (d - t) / .01)
def shutter():
    t = T(.12); n = hp(rng.standard_normal(len(t)), 1800)
    return n * (np.exp(-t * 90) + .7 * np.exp(-np.maximum(0, t - .055) * 110) * (t > .055))
def boing(d=.45):
    t = T(d); f = 180 + 260 * np.exp(-t * 6) * (1 + .25 * np.sin(2 * np.pi * 14 * t))
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 5) * np.minimum(1, t / .004)
def pop(f=900):
    t = T(.08); return np.sin(2 * np.pi * np.cumsum(f * (1 + 1.5 * np.exp(-t * 60))) / SR) * np.exp(-t * 45)
def glass(f=2600):  # soft glass tap for a card
    t = T(.4); return (np.sin(2 * np.pi * f * t) + .4 * np.sin(2 * np.pi * f * 2.76 * t)) * np.exp(-t * 16) * np.minimum(1, t / .002)
def swell(d, f0=60, f1=220):
    t = T(d); s = sum(np.sin(2 * np.pi * np.cumsum(np.full(len(t), f0 * m) * (f1 / f0) ** (t / d)) / SR) for m in (1, 1.5, 2)) / 3
    return lp(s, 900) * (t / d) ** 2
F = lambda f: f / 60.0                     # film frame -> seconds
B = .5                                       # 120 BPM
# ---------- 1-2: the group chat (0 - 6.5 s) ----------
add('sfx', 0, lp(rng.standard_normal(int(6.5 * SR)), 400) * .05)
ME = 'Anyone know a good videographer? Need one by Friday, please!'
for i in range(len(ME)):
    if ME[i] != ' ': add('sfx', F(18) + F(66) * i / len(ME) + rng.normal(0, .004), tick(3800 + rng.uniform(-400, 400)), .13, pan=.15)
add('sfx', F(88), whoosh(.25, 800, 6000), .35); add('sfx', F(92), ping(1568), .5, verb=.2)
for f0 in (168, 204, 240, 255, 270, 285): add('sfx', F(f0), ping(1320 * rng.choice([1, 1.122, .89])), .3, pan=rng.uniform(-.3, .3), verb=.2)
for i, f0 in enumerate((300, 318, 333, 345, 355, 363, 370, 376)):
    add('sfx', F(f0), ping(1320 * rng.choice([.75, .84, 1, 1.12, 1.26, 1.5])), .22 + .03 * i, pan=rng.uniform(-.8, .8), verb=.25)
    add('sfx', F(f0), whoosh(.18, 1200, 8000), .08, pan=rng.uniform(-.6, .6))
for f0 in (330, 360, 390): add('sfx', F(f0), tick(1800), .3, verb=.3)          # the counter that stays at zero
pat = ['D5', 'A4', 'F#5', 'A4', 'E5', 'A4', 'D5', 'B4']
for k in range(int(6.5 / (B / 2))):
    t0 = k * B / 2
    add('music', t0, kalimba(hz(pat[k % 8]), 1.6), .16 * min(1, .4 + t0 / 3), pan=.25 if k % 2 else -.25, verb=.35)
    if t0 >= 4.0: add('music', t0, shaker(.6 if k % 2 else 1), .05)
    if t0 >= 5.0 and k % 2 == 0: add('music', t0, kick(.7), .24)
for k, ch in enumerate([['D3', 'F#3', 'A3'], ['B2', 'D3', 'F#3'], ['G2', 'B2', 'D3']]):
    add('music', k * 4 * B, pad([hz(n) for n in ch], 4 * B + .5, 1100), .09, verb=.3)
# ---------- 2-3: pull back to the night map (6.5 - 9.0 s) ----------
add('sfx', F(386), whoosh(.9, 150, 3000), .45)
add('sfx', F(390), crickets(2.3) * np.minimum(1, T(2.3) / .4) * np.minimum(1, (2.3 - T(2.3)) / .3), .08, pan=-.2)
for k in range(int((F(528) - F(390)) / (B / 2))):
    t0 = F(390) + k * B / 2; add('music', t0, bass(hz('D2') if (k // 4) % 2 == 0 else hz('Bb1'), B / 2 * .9), .22 * min(1, (t0 - F(390)) / .8))
    add('music', t0, hat(), .04 + .03 * (k % 2))
for k in range(int((F(528) - F(390)) / B)): add('sfx', F(390) + k * B, tick(2400), .18, pan=rng.uniform(-.6, .6), verb=.4)
add('music', F(390), pad([hz('D3'), hz('F3'), hz('A3'), hz('C4')], F(528) - F(390), 1000, .8, .2), .1, verb=.3)
add('sfx', F(480), glass(2200), .12, verb=.4)                                  # Tadala's chip
# ---------- 3: the snap (9.0 s) ----------
add('sfx', F(536), whoosh(.25, 2000, 12000), .4)
add('sfx', F(540), boom(44, 2.5), 1.0, verb=.4); add('sfx', F(540), kick(1.2), .9)
t = T(3.0); add('sfx', F(540), sum(np.sin(2 * np.pi * hz(n) * t) for n in ('D6', 'F#6', 'A6')) * np.exp(-t * 1.3) / 3, .12, verb=.8)
add('music', F(540), swell(1.0), .3, verb=.3)
add('sfx', F(576), glass(1900), .14, verb=.4)                                  # hub pill
# ---------- 4-5: the groove (10.0 - 25.0 s), drop at 1326-1344 ----------
G0 = F(600); prog = [('D', ['D3', 'F#3', 'A3', 'D4']), ('B', ['B2', 'D3', 'F#3', 'B3']), ('G', ['G2', 'B2', 'D3', 'G3']), ('A', ['A2', 'C#3', 'E3', 'A3'])]
bassn = {'D': 'D2', 'B': 'B1', 'G': 'G1', 'A': 'A1'}
riff = ['A5', 'F#5', 'D5', 'E5', 'F#5', 'A5', 'B5', 'A5']
for k in range(int(round((F(1500) - G0) / B))):
    t0 = G0 + k * B
    if F(1326) - .01 <= t0 < F(1344) - .01: continue
    bar = (k // 4) % 4; root, ch = prog[bar]; g = .8 if t0 < F(720) else 1.0
    add('music', t0, kick(1.0), .5 * g)
    if k % 2 == 1: add('music', t0, clap(), .2 * g, verb=.25)
    add('music', t0 + B / 2, hat(), .09); add('music', t0 + B / 4, shaker(.7), .05); add('music', t0 + 3 * B / 4, shaker(), .06)
    add('music', t0 + B / 2, bass(hz(bassn[root]), B * .45), .3); add('music', t0, bass(hz(bassn[root]), B * .3), .2)
    if k % 4 == 0: add('music', t0, pad([hz(n) for n in ch], 4 * B + .3, 2200, .05, .3), .1, verb=.25)
    if t0 >= F(720):
        for h in range(2): add('music', t0 + h * B / 2, marimba(hz(riff[(k * 2 + h) % 8]), .9), .12, pan=.35 if h else -.2, verb=.3)
for i in range(6): add('sfx', F(744 + 4 * i), glass(2400 + 120 * i), .06, pan=-.6 + .24 * i)  # cards enter
S0, SL = 786, 66
for i in range(6):
    s = S0 + i * SL; add('sfx', F(s), glass(2600), .12, verb=.3); add('sfx', F(s + 48), tick(5200), .4); add('sfx', F(s + 48), beep(1760, .05), .06)
c = F(S0 + 12)                                                                    # FILM: projector flutter, rec beep
for k in range(14): add('sfx', c + k / 24, tick(1400 + 200 * (k % 2)), .08, pan=-.2)
add('sfx', F(S0 + 18), beep(1000, .1), .08)
c = F(S0 + SL + 12)                                                               # SHOOT: focus beeps, shutter
add('sfx', c + .1, beep(2700), .1); add('sfx', c + .2, beep(2700), .1); add('sfx', F(S0 + SL + 40), shutter(), .5, verb=.2)
c = F(S0 + 2 * SL + 12)                                                           # DESIGN: clicks and pops
add('sfx', c + .1, pop(1100), .12); add('sfx', c + .45, tick(3200), .35); add('sfx', c + .5, tick(2600), .25)
c = F(S0 + 3 * SL + 12)                                                           # WRITE: keys
for k in range(12): add('sfx', c + k * .042, tick(3800 + 300 * (k % 3)), .28, pan=rng.uniform(-.3, .3))
c = F(S0 + 4 * SL + 12)                                                           # RECORD: rec beep, hum
add('sfx', c, beep(1000, .12), .1); add('sfx', c + .1, lp(np.sin(2 * np.pi * 60 * T(.6)) + .3 * rng.standard_normal(int(.6 * SR)), 500) * np.sin(np.pi * T(.6)) ** 2, .05)
c = F(S0 + 5 * SL + 12)                                                           # ANIMATE: boing and hops
add('sfx', c, whoosh(.3, 300, 3000), .12); add('sfx', c + .3, boing(), .16, verb=.3)
add('sfx', F(1272), whoosh(1.1, 200, 3000), .2)                                   # cards gather
add('sfx', F(1312), glass(2100), .1, verb=.3)
add('sfx', F(1344), boom(46, 1.6), .6, verb=.3); add('sfx', F(1344), kick(1.2), .7)
# ---------- 6: end card (25.0 - 30.0 s): the Pamsika signature ident ("the rise", ident.js, L = f - 1524) ----------
# Sonic logo: a rising D major arpeggio D5 F#5 A5 -> D6 on a bell + kalimba layer, one note per eighth (15 frames),
# answering the arrow's rise; the landing carries a sub hit, and the last note blooms into a Dadd9 chord.
def bell(f, d=3.0, idx=2.2):  # FM bell: bright attack, long clean tail
    t = T(d); m = np.sin(2 * np.pi * f * 3.5 * t) * idx * np.exp(-t * 3.5)
    return np.sin(2 * np.pi * f * t + m) * np.exp(-t * 1.6) * np.minimum(1, t / .002)
def zip_up(d=.42):  # the rise: filtered noise sweeping up with a tonal glide underneath
    t = T(d); n = rng.standard_normal(len(t)); out = np.zeros_like(n); seg = 1024
    for i in range(0, len(t), seg):
        fc = 500 * (7000 / 500) ** ((i / len(t)) ** 1.6); out[i:i + seg] = bp(n[max(0, i - 4096):i + seg], fc * .75, min(fc * 1.25, 20000))[-len(n[i:i + seg]):]
    tone = np.sin(2 * np.pi * np.cumsum(220 * 2 ** (2.5 * (t / d) ** 1.4)) / SR) * .25
    return (out * .7 + tone) * (t / d) ** 1.5 * np.minimum(1, (d - t) / .015 + 1e-9).clip(0, 1)
def sparkle(d=.8):  # the glint: a quick run of tiny high partials, panned by the caller
    out = np.zeros(int(d * SR))
    for k, fq in enumerate([3520, 4186, 4699, 5274, 6272]):
        t = T(d - k * .06); s = np.sin(2 * np.pi * fq * t) * np.exp(-t * 9) * np.minimum(1, t / .002); i = int(k * .06 * SR); out[i:i + len(s)] += s
    return out
L0 = 1524
add('sfx', F(1500), whoosh(.8, 200, 1500), .14)                                   # day folds into night
add('music', F(1500), pad([hz('D2'), hz('A2'), hz('D3')], F(1800) - F(1500), 900, .6, 1.2), .16, verb=.3)   # low bed under the ident
add('sfx', F(L0) - .35, riser(.8), .10)                                           # breath in before the rise
add('sfx', F(L0) + .02, zip_up(.40), .34, pan=.15)                                # the point of light rises
land = F(L0 + 24)
add('sfx', land, boom(44, 2.6), .42, verb=.35); add('sfx', land, kick(1.0), .36); add('sfx', land, tick(5200), .28)
add('sfx', land, glass(3100), .16, verb=.8)                                       # the arrow seats
add('sfx', land + .02, whoosh(.9, 1200, 9000), .07, verb=.5)                      # the ring going out
for i, n in enumerate(['D5', 'F#5', 'A5', 'D6']):
    at = land + i * .25; pn = -.25 + .17 * i
    add('music', at, bell(hz(n), 3.2 if i == 3 else 2.0, 2.4 - .3 * i), .12 if i < 3 else .14, pan=pn, verb=.7)
    add('music', at, kalimba(hz(n), 2.2), .09, pan=pn, verb=.5)
bloom = land + .75
add('music', bloom, pad([hz('D3'), hz('A3'), hz('E4'), hz('F#4'), hz('A4'), hz('D5')], F(1800) - bloom + .2, 2600, .25, 1.8), .2, verb=.6)
add('music', bloom, bass(hz('D2'), 1.6), .25)
add('sfx', F(L0 + 66) + .1, sparkle(.9), .05, pan=-.4); add('sfx', F(L0 + 66) + .35, sparkle(.7), .04, pan=.4)   # glint crosses
for k, fr in enumerate([L0 + 72, L0 + 80, L0 + 88]): add('sfx', F(fr) + .05, glass(2400 + 300 * k), .04, verb=.4)  # tagline steps
add('sfx', F(1650) + .05, pop(820), .08)                                         # button arrives
add('sfx', F(1716), tick(3400), .22); add('sfx', F(1716), pop(600), .1)           # button press
# ---------- mix ----------
ir_t = T(2.4); ir = rng.standard_normal((len(ir_t), 2)) * np.exp(-ir_t * 2.6)[:, None]; ir[:int(.01 * SR)] = 0
wet = np.stack([fftconvolve(bus['verb'][:, c], ir[:, c])[:N] for c in range(2)], 1) * .06
mus = bus['music'] + wet
mus = np.stack([lp(hp(mus[:, c], 35), 16000) for c in range(2)], 1)
mix = mus + bus['sfx']
fade = np.minimum(1, np.arange(N) / (.03 * SR)) * np.minimum(1, (N - np.arange(N)) / (.8 * SR))
mix *= fade[:, None]
mix = np.tanh(mix * 1.1) / np.tanh(1.1)
mix = mix / (np.abs(mix).max() + 1e-9) * .95
sf.write(sys.argv[1], mix.astype(np.float32), SR); print('ok', DUR)
