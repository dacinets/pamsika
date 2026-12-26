# Generates one voice line per caption (cached by text) and writes tts/durations.json
import json, sys, os, hashlib, re
import soundfile as sf
from kokoro_onnx import Kokoro
os.chdir(os.path.dirname(os.path.abspath(__file__)))
k = Kokoro('kokoro-v1.0.onnx', 'voices-v1.0.bin')
VOICE, SPEED = 'af_heart', 1.0
def spoken(t):
    t = t.replace('“', '').replace('”', '').replace('’', "'").replace('…', ', ')
    t = t.replace('pamsika.com', 'pamsika dot com').replace('Pamsika', 'Pam-seeka').replace('6-digit', 'six-digit')
    return t
dur = json.load(open('durations.json')) if os.path.exists('durations.json') else {}
texts = []
for rec in sys.argv[1:]:
    tl = json.load(open(f'../rec/{rec}/timeline.json'))
    texts += [m.get('say') or m['text'] for m in tl['marks'] if m['type'] == 'cap']
for t in dict.fromkeys(texts):
    h = hashlib.md5((VOICE + t).encode()).hexdigest()[:10]
    if t in dur and os.path.exists(f'wav/{h}.wav'): continue
    os.makedirs('wav', exist_ok=True)
    s, sr = k.create(spoken(t), voice=VOICE, speed=SPEED, lang='en-us')
    sf.write(f'wav/{h}.wav', s, sr); dur[t] = {'f': f'wav/{h}.wav', 'd': round(len(s) / sr, 2)}
    print(round(len(s)/sr,2), t)
json.dump(dur, open('durations.json', 'w'), indent=0)
