#!/usr/bin/env python3
"""Mix: music stems + cue-sheet SFX + voices -> 48 kHz stereo master.   usage: mix.py <audio dir> <cues.json> <out.wav>"""
import sys, json, glob, os, numpy as np, soundfile as sf
from concurrent.futures import ThreadPoolExecutor
from scipy.signal import fftconvolve, butter, sosfilt
from pedalboard import Pedalboard, Compressor, HighShelfFilter, LowShelfFilter, HighpassFilter, LowpassFilter, PeakFilter, Distortion, Limiter, Gain
A, CUES, OUT = sys.argv[1:4]; SR = 48000; J = json.load(open(CUES)); DUR = max(s + d for _, d, s in J['shots']); N = int(DUR * SR)
db = lambda x: 10 ** (x / 20); fx = lambda x, *p: Pedalboard(list(p))(x.T.astype('f4'), SR).T
# extra calls that the picture shows as attack cards
VO = {'a1': (54.12, .95), 'a2': (75.78, .95), 'a3': (85.78, 1), 'a4': (139.62, 1)}
STEM = dict(str=3.0, brass=1.5, choir=1.0, bells=1.0, wood=1.5, band=-5.0, perc=1.0, kit=-1.5, okit=0.0)
SEND = dict(str=.30, brass=.26, choir=.42, bells=.34, wood=.30, band=.06, perc=.22, kit=.10, okit=.22)
# music rides: (time, gain dB); hard stops where the film goes quiet
RIDE = [(0, 8), (5.5, 7), (6, 3), (10.8, 3), (11.2, 0), (14.8, 0), (15, 4), (20.9, 4), (21.5, 1), (26, 0), (37.8, 0), (41, 3), (44.5, 3), (45, 2), (48, 0), (59, 0), (59.6, 9), (61.5, 8), (62.9, 2), (63, 0), (77.9, 0), (77.96, 4), (79.7, 4), (79.8, 0), (80.2, 2), (83, 1), (88, 0), (104, 0), (104.05, 2), (104.8, 2), (104.9, 0), (108.3, 1), (111.93, 2), (111.96, -60), (116.4, -60), (116.6, 9), (124, 9), (125.6, 5), (128.7, 0), (146.88, 0), (146.95, -1), (150.6, 1), (152.6, 4), (153, 0), (158.4, 0), (158.6, 4), (160, 0), (162, 1), (162.6, 6), (164.3, 6), (165, 0), (169.95, 1), (170.6, 2), (172.3, 2), (172.42, 0), (174.9, 1), (175.3, 6), (179, 6), (180, 4), (187, 4), (192, 1), (200, 2), (205, 2)]
HUSH = [(111.96, .20), (145.0, .12), (170.0, .16)]
def impulse(d=3.2, seed=5):   # synthetic scoring stage
    r = np.random.default_rng(seed); n = int(d * SR); t = np.arange(n) / SR; out = np.zeros((n, 2))
    for c in (0, 1):
        x = np.zeros(n)
        for lo, hi, tau in ((80, 400, .62), (400, 1600, .55), (1600, 5000, .38), (5000, 11000, .20)): x += sosfilt(butter(2, (lo, hi), 'band', fs=SR, output='sos'), r.standard_normal(n)) * np.exp(-t / tau)
        pre = int(.018 * SR); x[pre:] = x[:-pre]; x[:pre] = 0
        for tt in r.uniform(.006, .07, 9): x[int(tt * SR)] += r.uniform(-3, 3)
        out[:, c] = x / np.sqrt((x ** 2).sum())
    return out
IR = impulse(); conv = lambda x: np.stack([fftconvolve(x[:, c], IR[:, c])[:len(x)] for c in (0, 1)], 1)
ride = np.interp(np.arange(N) / SR, [t for t, _ in RIDE], [g for _, g in RIDE]); ride = db(ride)[:, None]
def stem(k):
    x, sr = sf.read(f'{A}/m_{k}.wav', dtype='float32'); assert sr == SR; y = np.zeros((N, 2), 'f4'); m = min(N, len(x)); y[:m] = x[:m]; return k, y
def shape(k, x):
    if k == 'band': return fx(x, HighpassFilter(38), PeakFilter(900, -3, .8), LowpassFilter(6200), Compressor(-18, 3, 5, 90))
    if k == 'kit': return fx(x, LowShelfFilter(80, 3), PeakFilter(380, -3, 1), HighShelfFilter(7000, 2), Compressor(-16, 3, 8, 90))
    if k == 'str': return fx(x, PeakFilter(3000, 1.5, .8), HighShelfFilter(9000, 2.5))
    if k == 'brass': return fx(x, PeakFilter(1500, 2, .7), Distortion(1.5))
    if k == 'choir': return fx(x, HighpassFilter(110), HighShelfFilter(6000, 3))
    return x
def pan(y, p, g): a = (np.clip(p, -1, 1) + 1) * np.pi / 4; return y * np.array([np.cos(a), np.sin(a)]) * 1.414 * g
SG = dict(stepS=.20, step=.30, hitS=.34, hitM=.46, hitL=.62, boomS=.42, boom=.62, boomBig=.92, nuke=1.35, rumble=.50, wind=.32, ashwind=.42, gatling=.42, clang=.42, charge=.42, riser=.46, meteors=.55, meteorBig=.8, whoosh=.36, whooshBig=.52, jump=.18, land=.30, landBig=.62, roar=.44, choirhit=.42, tick=.38, bells=.34, sparkle=.30, chime=.34, birds=.16, paper=.34, slurp=.55, heart=.85, space=.34, beam=.42, corrupt=.55, titan=.85, slash=.80, crack=.62, slowmo=.70, inflate=.55, jet=.60, inhale=.40, steam=.24, sting=.42, creep=.42, gulp=.55, pop=.32, twinkle=.45, zap=.34, skid=.34, spin=.34, stop=.42, wood=.55, bat=.80, stretch=.34, ripwind=.44)
VG = dict(d=.62, s=.66, g=.72, a=.68)
def lufs(x):   # ITU-R BS.1770 integrated loudness
    from scipy.signal import lfilter
    y = lfilter([1.53512485958697, -2.69169618940638, 1.19839281085285], [1, -1.69065929318241, .73248077421585], x, axis=0); y = lfilter([1, -2, 1], [1, -1.99004745483398, .99007225036621], y, axis=0); h = SR // 10; e = (y ** 2).sum(1); c = np.concatenate([[0], np.cumsum(e)]); i = np.arange(0, len(e) - 4 * h, h); p = (c[i + 4 * h] - c[i]) / (4 * h)
    q = -.691 + 10 * np.log10(p + 1e-12); p = p[q > -70]; r = -.691 + 10 * np.log10(p.mean()) - 10; return -.691 + 10 * np.log10(p[-.691 + 10 * np.log10(p + 1e-12) > r].mean())
def main():
    rng = np.random.default_rng(3)
    with ThreadPoolExecutor(2) as ex: st = dict(ex.map(stem, STEM))
    mus = np.zeros((N, 2)); wet = np.zeros((N, 2))
    for k, x in st.items(): x = shape(k, x) * db(STEM[k]); mus += x; wet += x * SEND[k]
    mus *= ride; wet *= ride
    mus = mus + conv(wet) * 1.5; mus *= .140 / np.sqrt((mus[int(48 * SR):int(75 * SR)] ** 2).mean())
    sfx = np.zeros((N + SR * 12, 2)); vo = np.zeros((N + SR * 12, 2)); bank = {}; last = {}; rows = []
    for c in J['cues']:
        nm, t = c['name'], c['t']
        if nm.startswith('vo:'): rows.append((nm[3:], t, c.get('gain', 1))); continue
        fs = bank.get(nm) or bank.setdefault(nm, [sf.read(f, dtype='float32')[0] for f in sorted(glob.glob(f'{A}/s_{nm}_*.wav'))]); assert fs, nm
        v = rng.integers(len(fs)); v = (v + 1) % len(fs) if last.get(nm) == v else v; last[nm] = v; y = fs[v]; lead = dict(riser=0, meteorBig=0).get(nm, 0); i = int((t - lead) * SR); sfx[i:i + len(y)] += pan(y, c.get('pan', 0) * .8, SG[nm] * c['gain'])[:len(sfx) - i]
    rows += [(k, t, g) for k, (t, g) in VO.items()]; spans = []
    sos = butter(4, (300, 5000), 'band', fs=SR, output='sos'); bed = sosfilt(sos, mus * .62 + sfx[:N] * .62, axis=0); lift = {}
    for k, t, g in sorted(rows, key=lambda r: r[1]):
        y = sf.read(f'{A}/v_{k}.wav', dtype='float32')[0]; r = np.sqrt((y[np.abs(y) > .02] ** 2).mean()); i = int(t * SR); y = y * VG[k[0]] * g * .24 / r; j = min(len(y), 3 * SR); sn = 10 * np.log10((sosfilt(sos, y[:j]) ** 2).mean() + 1e-12) - 10 * np.log10((bed[i:i + j] ** 2).mean() + 1e-12)
        a = np.clip(5 - sn, 0, 4) if sn < 5 else -np.clip((sn - 13) * .5, 0, 4); lift[k] = round(float(a), 1); vo[i:i + len(y)] += (y * db(a))[:, None]; spans.append((k, round(t, 2), round(t + len(y) / SR, 2)))
    sfx, vo = sfx[:N], vo[:N]; sfx = fx(sfx, HighpassFilter(26), Compressor(-9, 3, 4, 120)); vw = conv(vo) * .16; vo = vo + vw
    def follow(x, a, r): # envelope
        e = np.abs(x).max(1); h = SR // 200; e = e[:len(e) // h * h].reshape(-1, h).max(1); o = np.zeros_like(e); s = 0; ka, kr = np.exp(-1 / (a * 200)), np.exp(-1 / (r * 200))
        for i, v in enumerate(e): s = v + (s - v) * (ka if v > s else kr); o[i] = s
        return np.interp(np.arange(len(x)), np.arange(len(o)) * h, o)[:, None]
    ev, es = follow(vo, .02, .25), follow(sfx, .004, .30); duck = 1 / (1 + 2.4 * np.clip(ev, 0, .5)) / (1 + .85 * np.clip(es - .25, 0, 1.2)); sfxd = 1 / (1 + 1.5 * np.clip(ev, 0, .5))
    mix = mus * duck + sfx * sfxd * .80 + vo * 1.0
    t = np.arange(N) / SR; mix *= np.interp(t, [0, .5, DUR - .8, DUR], [0, 1, 1, 0])[:, None]
    for h, w in HUSH: mix *= (1 - .97 * np.interp(t, [h - w - .05, h - w, h - .012, h - .004], [0, 1, 1, 0]))[:, None]   # the breath before impact
    mix = fx(mix, HighpassFilter(24)); g = 0.0
    for _ in range(3):   # settle on -14 LUFS after the limiter
        y = fx(mix, Gain(g), Compressor(-10, 1.5, 15, 200), Limiter(-2.4, 150)); y = np.clip(y, -.77, .77); L = lufs(y); g += -14 - L
        if abs(L + 14) < .3: break
    print('master', round(L, 1), 'LUFS'); mix = y; sf.write(OUT, mix.astype('f4'), SR, subtype='PCM_24')
    for n, x in (('music', mus * duck), ('sfx', sfx * sfxd * .8), ('voice', vo)): sf.write(OUT.replace('.wav', f'_{n}.wav'), x.astype('f4'), SR, subtype='FLOAT')
    ov = [(a, b) for a, b in zip(spans, spans[1:]) if b[1] < a[2] - .75 and not {a[0], b[0]} & {'s15', 's16'}]; print('voice overlaps', ov, 'line rides', lift); json.dump(spans, open(OUT.replace('.wav', '_voices.json'), 'w'))
main()
