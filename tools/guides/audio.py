# usage: python3 audio.py <rec> <cfg.json> out.wav  -- music bed + tap clicks + voice-over, ducked under the voice
import sys, json
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, lfilter, resample_poly
REC, CFG, OUT = sys.argv[1], json.load(open(sys.argv[2])), sys.argv[3]
TL = json.load(open(f'rec/{REC}/timeline.json')); VO = json.load(open('tts/durations.json'))
TI, TO = CFG['intro_s'], CFG['outro_s']; DUR = TI + TL['dur'] + TO
SR = 44100; N = int(DUR * SR); rng = np.random.default_rng(5)
def lp(x, f): return sosfilt(butter(2, f, 'low', fs=SR, output='sos'), x)
def hp(x, f): return sosfilt(butter(2, f, 'high', fs=SR, output='sos'), x)
def hz(n):
    names = {'C': 0, 'C#': 1, 'D': 2, 'D#': 3, 'E': 4, 'F': 5, 'F#': 6, 'G': 7, 'G#': 8, 'A': 9, 'A#': 10, 'B': 11}
    return 440 * 2 ** ((names[n[:-1]] + 12 * (int(n[-1]) + 1) - 69) / 12)
music = np.zeros((N, 2)); sfx = np.zeros((N, 2)); vo = np.zeros(N)
def add(buf, at, sig, g=1.0, pan=0.0):
    i = int(at * SR)
    if i < 0: sig = sig[-i:]; i = 0
    if i >= N: return
    sig = sig[:N - i]
    if buf.ndim == 2: buf[i:i + len(sig), 0] += sig * g * (1 - pan) ** .5; buf[i:i + len(sig), 1] += sig * g * (1 + pan) ** .5
    else: buf[i:i + len(sig)] += sig * g
def ks(f, d=2.2, bright=0.5):
    n = int(d * SR); L = int(SR / f); x = np.zeros(n); b = lfilter([bright, 1 - bright], [1], rng.uniform(-1, 1, L)); x[:L] = b
    a = np.zeros(L + 2); a[0] = 1; a[L] = -0.498; a[L + 1] = -0.498
    return hp(lfilter([1], a, x), 110)
def pad(fs, d):
    t = np.arange(int(d * SR)) / SR; s = sum(np.sin(2 * np.pi * f * t + k) + 0.3 * np.sin(2 * np.pi * 2.003 * f * t) for k, f in enumerate(fs))
    env = np.minimum(1, t / 1.2) * np.minimum(1, (d - t) / 1.2); return lp(s * env, 1400) / len(fs)
def shaker():
    n = int(0.06 * SR); t = np.arange(n) / SR; return hp(rng.standard_normal(n), 7000) * np.exp(-t * 70)
def kick():
    n = int(0.4 * SR); t = np.arange(n) / SR; return np.sin(2 * np.pi * np.cumsum(45 + 70 * np.exp(-t * 30)) / SR) * np.exp(-t * 9)
BPM = 96; BEAT = 60 / BPM; BAR = 4 * BEAT
PROG = [['D3', 'A3', 'D4', 'F#4', 'A4'], ['B2', 'F#3', 'B3', 'D4', 'F#4'], ['G2', 'D3', 'G3', 'B3', 'D4'], ['A2', 'E3', 'A3', 'C#4', 'E4']]
PAT = [0, 2, 3, 1, 4, 2, 3, 2]
b = 0; t = 0.0
while t < DUR:
    ch = PROG[b % 4]
    add(music, t, pad([hz(n) for n in ch[1:4]], BAR + 1.0), 0.10)
    for i, idx in enumerate(PAT):
        add(music, t + i * BEAT / 2 + rng.normal(0, 0.006), ks(hz(ch[idx])), 0.16 * (1.0 if i % 2 == 0 else 0.75), pan=-0.3 + 0.6 * (idx / 4))
    if b >= 1:
        for q in range(4): add(music, t + q * BEAT, kick(), 0.22)
        for s in range(8): add(music, t + s * BEAT / 2 + BEAT / 4, shaker(), 0.05 if s % 2 else 0.08, pan=0.4)
    b += 1; t += BAR
# taps: soft click
def click():
    n = int(0.05 * SR); t = np.arange(n) / SR; return (np.sin(2 * np.pi * 1500 * t) * 0.5 + hp(rng.standard_normal(n), 3000) * 0.3) * np.exp(-t * 90)
for m in TL['marks']:
    if m['type'] == 'tap': add(sfx, TI + m['t'], click(), 0.18)
    if m['type'] == 'chapter':  # gentle rise
        n = int(0.5 * SR); tt = np.arange(n) / SR; add(sfx, TI + m['t'] - 0.25, hp(rng.standard_normal(n), 2500) * np.sin(np.pi * tt / 0.5) ** 2 * 0.12, 1.0)
def load(t):
    s, sr = sf.read('tts/' + VO[t]['f']); s = s if s.ndim == 1 else s.mean(1)
    return resample_poly(s, SR, sr) if sr != SR else s
add(vo, 0.4, load(CFG['intro_vo']))
for m in TL['marks']:
    if m['type'] == 'cap': add(vo, TI + m['t'] + 0.12, load(m.get('say') or m['text']))
add(vo, TI + TL['dur'] + 0.5, load(CFG['outro_vo']))
# duck music under voice
env = np.abs(vo); win = int(0.25 * SR); env = np.convolve(env, np.ones(win) / win, 'same'); env = env / (env.max() + 1e-9)
duck = 1 - 0.55 * np.clip(env * 6, 0, 1); duck = np.convolve(duck, np.ones(int(.15 * SR)) / int(.15 * SR), 'same')
fade = np.minimum(1, np.arange(N) / (0.8 * SR)) * np.minimum(1, (N - np.arange(N)) / (2.0 * SR))
mix = music * (duck * fade)[:, None] + sfx + np.stack([vo, vo], 1) * 0.9
mix = mix / (np.abs(mix).max() + 1e-9) * 0.9
sf.write(OUT, mix.astype(np.float32), SR); print('audio', round(DUR, 1))
