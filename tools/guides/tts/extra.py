import json, sys, os, hashlib
import soundfile as sf
from kokoro_onnx import Kokoro
os.chdir(os.path.dirname(os.path.abspath(__file__)))
k = Kokoro('kokoro-v1.0.onnx', 'voices-v1.0.bin'); dur = json.load(open('durations.json'))
for t in sys.argv[1:]:
    if t in dur: continue
    h = hashlib.md5(('af_heart' + t).encode()).hexdigest()[:10]
    s, sr = k.create(t.replace('Pamsika', 'Pam-seeka').replace('pamsika.com', 'pam-seeka dot com'), voice='af_heart', speed=1.0, lang='en-us')
    sf.write(f'wav/{h}.wav', s, sr); dur[t] = {'f': f'wav/{h}.wav', 'd': round(len(s) / sr, 2)}; print(dur[t]['d'], t)
json.dump(dur, open('durations.json', 'w'), indent=0)
