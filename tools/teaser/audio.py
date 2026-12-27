# Original score + sound design for "Ask around", synced to film.js. python3 audio.py out.wav
import sys, numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, fftconvolve
SR = 48000; DUR = 44.0; N = int(DUR * SR); rng = np.random.default_rng(3)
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
# ---------- A: the group chat (0 - 10.6) ----------
add('sfx', 0, lp(rng.standard_normal(int(10.6 * SR)), 400) * .05)  # room tone
ME = 'Anyone know a good videographer? Need one by Friday, please!'
for i in range(len(ME)):
    if ME[i] != ' ': add('sfx', .1 + 1.6 * i / len(ME) + rng.normal(0, .004), tick(3800 + rng.uniform(-400, 400)), .13, pan=.15)
add('sfx', 1.79, whoosh(.25, 800, 6000), .35); add('sfx', 1.85, ping(1568), .5, verb=.2)
for t0 in (2.30, 2.75, 3.20, 3.65, 4.10, 4.55, 5.00): add('sfx', t0, ping(1320 * rng.choice([1, 1.122, .89])), .3, pan=rng.uniform(-.3, .3), verb=.2)
NF = 34
for i in range(NF):
    t0 = 5.55 + 3.05 * np.sqrt(i / NF); add('sfx', t0, ping(1320 * rng.choice([.75, .84, 1, 1.12, 1.26, 1.5])), .18 + .1 * i / NF, pan=rng.uniform(-.8, .8), verb=.25)
    if i % 3 == 0: add('sfx', t0, whoosh(.18, 1200, 8000), .08, pan=rng.uniform(-.6, .6))
# light, curious music under the chat: kalimba ostinato in D, getting busier, then cut for the slab
BPM = 100; B = 60 / BPM
pat = ['D5', 'A4', 'F#5', 'A4', 'E5', 'A4', 'D5', 'B4']
for k in range(int(8.5 / (B / 2))):
    t0 = .2 + k * B / 2
    if t0 > 8.5: break
    add('music', t0, kalimba(hz(pat[k % 8]), 1.6), .16 * min(1, t0 / 2), pan=.25 if k % 2 else -.25, verb=.35)
    if t0 > 4.2: add('music', t0, shaker(.6 if k % 2 else 1), .05)
    if t0 > 5.6 and k % 2 == 0: add('music', t0, kick(.7), .26)
for k, ch in enumerate([['D3', 'F#3', 'A3'], ['B2', 'D3', 'F#3'], ['G2', 'B2', 'D3'], ['A2', 'C#3', 'E3']]):
    add('music', .2 + k * 4 * B, pad([hz(n) for n in ch], 4 * B + .6, 1100), .09, verb=.3)
add('music', 5.6, riser(2.95), .16)  # tension under the pile-up
add('sfx', 8.5, whoosh(.45, 200, 5000), .5)
add('sfx', 8.75, boom(46), .9, verb=.3); add('sfx', 8.75, kick(1.0), .8)
add('music', 8.8, pad([hz('D2'), hz('A2'), hz('F3')], 1.8, 600, .2, 1), .14)
add('sfx', 10.15, whoosh(.55, 150, 3000), .45)
# ---------- C: the creator at night (10.6 - 16.8) ----------
add('sfx', 10.6, crickets(6.4) * np.minimum(1, T(6.4) / .8) * np.minimum(1, (6.4 - T(6.4)) / .8), .07, pan=-.2)
add('sfx', 10.6, lp(rng.standard_normal(int(6.4 * SR)), 250) * .06)
mel = [(0, 'A4'), (1, 'D5'), (1.5, 'E5'), (2, 'F5'), (3.5, 'E5'), (4, 'D5'), (5, 'C5'), (5.5, 'A4')]
for b, n in mel: add('music', 10.9 + b * B * 1.2, kalimba(hz(n), 3), .2, pan=-.15, verb=.6)
for k, ch in enumerate([['D3', 'F3', 'A3'], ['Bb2', 'D3', 'F3'], ['C3', 'E3', 'G3']]):
    add('music', 10.75 + k * 2.1, pad([hz(n) for n in ch], 2.6, 900, .6, 1.0), .12, verb=.4)
for i in range(6): add('sfx', 12.0 + i * .55, whoosh(.7, 400, 2500), .12, pan=.3 + .1 * i, verb=.3)
add('sfx', 16.6, whoosh(1.1, 120, 1800, rev=False), .4)
# ---------- D: the map, the search (16.8 - 23.2) ----------
for k in range(int((23.1 - 17.0) / (B / 2))):
    t0 = 17.0 + k * B / 2; add('music', t0, bass(hz('D2') if (k // 8) % 2 == 0 else hz('Bb1'), B / 2 * .9), .22 * min(1, (t0 - 16.9) / 1.5))
    add('music', t0, hat(), .04 + .03 * (k % 2))
for k in range(int((23.1 - 17.0) / B)):
    t0 = 17.0 + k * B; add('music', t0, marimba(hz(['D4', 'F4', 'A4', 'C5', 'A4', 'F4'][k % 6]), 1), .1, pan=-.3 if k % 2 else .3, verb=.4)
add('music', 17.0, pad([hz('D3'), hz('F3'), hz('A3'), hz('C4')], 6.3, 1200, 1.5, .4), .1, verb=.3)
for i in range(11): add('sfx', 17.5 + i * .32 + (0 if i == 0 else .3), tick(2400), .2, pan=rng.uniform(-.6, .6), verb=.4)
# ---------- E: "Not for much longer" (23.2 - 25.0) ----------
add('sfx', 23.15, boom(40, 1.6), .35)
add('music', 23.2, riser(1.78), .5)
add('music', 23.2, pad([hz('D2'), hz('A2')], 1.8, 400, .3, .1), .2)
# ---------- F: the snap (25.0) ----------
add('sfx', 24.98, whoosh(.3, 2000, 12000), .4)
for i in range(11): add('sfx', 25.0 + i * .025 + .05, tick(6000 + i * 200), .15, pan=rng.uniform(-.8, .8))
add('sfx', 25.55, boom(44, 2.5), 1.0, verb=.4); add('sfx', 25.55, kick(1.2), .9)
t = T(3.5); shimmer = sum(np.sin(2 * np.pi * hz(n) * t) for n in ('D6', 'F#6', 'A6')) * np.exp(-t * 1.2) / 3
add('sfx', 25.55, shimmer, .12, verb=.8)
# ---------- G: the groove (25.55 - 36.35) ----------
G0 = 25.55; prog = [('D', ['D3', 'F#3', 'A3', 'D4']), ('B', ['B2', 'D3', 'F#3', 'B3']), ('G', ['G2', 'B2', 'D3', 'G3']), ('A', ['A2', 'C#3', 'E3', 'A3'])]
bassn = {'D': 'D2', 'B': 'B1', 'G': 'G1', 'A': 'A1'}
riff = ['A5', 'F#5', 'D5', 'E5', 'F#5', 'A5', 'B5', 'A5']
nb = int(round((36.35 - G0) / B))
for k in range(nb):
    t0 = G0 + k * B; bar = (k // 4) % 4; root, ch = prog[bar]
    add('music', t0, kick(1.0), .55)
    if k % 2 == 1: add('music', t0, clap(), .22, verb=.25)
    add('music', t0 + B / 2, hat(), .09); add('music', t0 + B / 4, shaker(.7), .06); add('music', t0 + 3 * B / 4, shaker(), .07)
    add('music', t0 + B / 2, bass(hz(bassn[root]), B * .45), .3); add('music', t0, bass(hz(bassn[root]), B * .3), .2)
    if k % 4 == 0: add('music', t0, pad([hz(n) for n in ch], 4 * B + .3, 2200, .05, .3), .11, verb=.25)
    for h in range(2):
        add('music', t0 + h * B / 2, marimba(hz(riff[(k * 2 + h) % 8]) * (1 if bar < 2 else 1), .9), .13, pan=.35 if h else -.2, verb=.3)
# craft sounds: each verb holds two beats from 26.75 and gets its own sound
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
CR0, VD = 26.75, 1.2
for i in range(6): add('sfx', CR0 + i * VD - .08, whoosh(.22, 2000, 10000), .1)
c = CR0                                     # FILM: projector flutter
for k in range(26): add('sfx', c + .05 + k / 24, tick(1400 + 200 * (k % 2)), .09, pan=-.2)
add('sfx', c, lp(rng.standard_normal(int(1.15 * SR)), 900) * np.minimum(1, T(1.15) / .1), .06)
c = CR0 + VD                                # SHOOT: focus beeps, shutter
add('sfx', c + .5, beep(2700), .1); add('sfx', c + .6, beep(2700), .1); add('sfx', c + .74, shutter(), .5, verb=.2)
c = CR0 + 2 * VD                            # DESIGN: box pops, mouse click
add('sfx', c + .38, pop(1100), .12); add('sfx', c + .64, tick(3200), .35); add('sfx', c + .7, tick(2600), .25); add('sfx', c + .72, pop(700), .08)
c = CR0 + 3 * VD                            # WRITE: keys
for k in range(7): add('sfx', c + .06 + k * .075, tick(3800 + 300 * (k % 3)), .3, pan=rng.uniform(-.3, .3))
add('sfx', c + .56, whoosh(.35, 1200, 6000), .08)
c = CR0 + 4 * VD                            # RECORD: rec beep, low hum
add('sfx', c, beep(1000, .12), .1)
add('sfx', c + .1, lp(np.sin(2 * np.pi * 60 * T(1.0)) + .3 * rng.standard_normal(int(SR)), 500) * np.sin(np.pi * T(1.0)) ** 2, .05)
c = CR0 + 5 * VD                            # ANIMATE: swing, boing, hops
add('sfx', c, whoosh(.5, 300, 3000), .15); add('sfx', c + .55, boing(), .16, verb=.3)
for k in range(8): add('sfx', c + .64 + k * .045, pop(600 + 60 * k), .06)
add('sfx', 33.95, whoosh(.4, 300, 6000), .2)
# ---------- H: end card (36.35 - 44) ----------
add('sfx', 36.4, boom(40, 3), .7, verb=.4); add('music', 36.4, kick(1.2), .6)
add('music', 36.4, pad([hz('D3'), hz('F#3'), hz('A3'), hz('E4'), hz('D4')], 7.4, 2000, .05, 3.5), .2, verb=.5)
for i, n in enumerate(['D5', 'F#5', 'A5', 'D6']): add('music', 36.45 + i * .25, kalimba(hz(n), 4), .2, pan=-.3 + .2 * i, verb=.7)
for i, n in enumerate(['A4', 'D5']): add('music', 37.55 + i * .2, marimba(hz(n), 1.5), .14, verb=.6)
add('sfx', 37.2, whoosh(.5, 1500, 9000), .18)  # wordmark wipe
# ---------- mix ----------
ir_t = T(2.4); ir = rng.standard_normal((len(ir_t), 2)) * np.exp(-ir_t * 2.6)[:, None]; ir[:int(.01 * SR)] = 0
wet = np.stack([fftconvolve(bus['verb'][:, c], ir[:, c])[:N] for c in range(2)], 1) * .06
mus = bus['music'] + wet
mus = np.stack([lp(hp(mus[:, c], 35), 16000) for c in range(2)], 1)
mix = mus + bus['sfx']
fade = np.minimum(1, np.arange(N) / (.05 * SR)) * np.minimum(1, (N - np.arange(N)) / (1.2 * SR))
mix *= fade[:, None]
mix = np.tanh(mix * 1.1) / np.tanh(1.1)
mix = mix / (np.abs(mix).max() + 1e-9) * .95
sf.write(sys.argv[1], mix.astype(np.float32), SR); print('ok', DUR)
