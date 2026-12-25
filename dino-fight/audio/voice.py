"""Raw Kokoro takes (audio/raw) -> characters (audio/vox, 48 kHz mono). Run: $LIB/.venv/bin/python audio/voice.py"""
import subprocess, os, numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt
D = os.path.dirname(os.path.abspath(__file__)); SR = 48000; os.makedirs(f'{D}/vox', exist_ok=True)
def rb(name, a, b, pitch, tempo, formant='shifted'):   # cut a..b s, shift pitch by a ratio, change speed
    cut = f'atrim={a}:{b or 9},asetpts=PTS-STARTPTS,'
    o = subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{D}/raw/{name}.wav', '-af', f'{cut}aresample={SR},apad=pad_dur=0.15,rubberband=pitch={pitch:.4f}:tempo={tempo:.4f}:formant={formant}', '-f', 'f32le', '-ac', '1', '-'], capture_output=True, check=True).stdout
    x = np.frombuffer(o, np.float32).astype(np.float64); n = int(.012 * SR); x[:n] *= np.linspace(0, 1, n); return x
def lp(x, f): return sosfilt(butter(2, f, 'low', fs=SR, output='sos'), x)
def hp(x, f): return sosfilt(butter(2, f, 'high', fs=SR, output='sos'), x)
def nrm(x, p=.9): return x * p / np.abs(x).max()
def mixl(*ls):
    n = max(len(x) for x, _ in ls); y = np.zeros(n)
    for x, g in ls: y[:len(x)] += nrm(x) * g
    return y
def tail(x, d): return np.pad(x, (0, int(d * SR)))
def giant(name, a=0, b=None, tempo=.9, p=.70):
    x = mixl((rb(name, a, b, p, tempo, 'preserved'), 1), (rb(name, a, b, p * 1.12, tempo), .6), (lp(rb(name, a, b, p * .5, tempo), 500), .45)); x = nrm(x); x = np.tanh(1.8 * x) / np.tanh(1.8); return nrm(hp(x, 45) + .5 * hp(x, 2200))
def shout(name, a=0, b=None, tempo=.8, p=1.04, growl=.5, drive=3.2):
    x = mixl((rb(name, a, b, p, tempo), 1), (rb(name, a, b, p * 1.012, tempo * .985), .4), (rb(name, a, b, p * .5, tempo), growl)); x = nrm(x); x = np.tanh(drive * x) / np.tanh(drive)
    return nrm(hp(x, 90) + .35 * hp(x, 2600))
def small(name, a=0, b=None, tempo=1, p=1.2): return nrm(hp(rb(name, a, b, p, tempo), 120))
V = dict(kneel=giant('kneel', 0, .60, .95, .84), little=giant('kneel', .60, .88, .75, .84), lizard=giant('kneel', .84, None, .88, .82), what=giant('what', 0, None, .85, .86), extinct=giant('extinct', 0, None, .95, .84),
         hey=giant('hey2', 0, .58, .9, .80), lizard2=giant('hey2', .58, None, .9, .80),
         lizard_q=small('lizard_q', 0, None, .95), dino_soft=small('dino_soft', 0, None, .85),
         im=shout('im', 0, None, .8), a=shout('a', 0, None, .85), dinosaur=shout('dinosaur', 0, None, .62, 1.06, .7, 4), jurassic=shout('jurassic', 0, None, .78, .9, .6, 2.2), chomp=shout('chomp', 0, .38, .58, 1.0, .7, 3.6))
for k, x in V.items():
    i = np.nonzero(np.abs(x) > .02)[0]; x = x[max(0, i[0] - 300):i[-1] + 2000]; m = min(1500, len(x)); x[-m:] *= np.linspace(1, 0, m); sf.write(f'{D}/vox/{k}.wav', x.astype(np.float32), SR); print(k, round(len(x) / SR, 2))
