"""Voices: Duskwick slightly lowered with an octave-down shadow and a cold hall; Santa lowered, warm. -> out/stems/vo.npy"""
import os, sys, json; LIB = os.environ.get('LIB', os.path.expanduser('~/lemo-opuscar')); sys.path.insert(0, LIB); os.chdir(LIB)
import numpy as np, soundfile as sf, soxr
from core.audio import sampler as S
from core.audio.sfx import SR, add, lp, hp, bp, compress, norm
HERE = os.path.dirname(os.path.abspath(__file__)); V = HERE + '/../voice/'; EV = json.load(open(HERE + '/../events.json'))['ev']
def down(x, semi): return soxr.resample(x, SR, SR * 2 ** (semi / 12), 'HQ')
def octave(x):  # overlap-add octave down, same length
    w, h = int(.05 * SR), int(.0125 * SR); o = np.zeros(len(x) + 2 * w); win = np.hanning(w)
    for i in range(0, len(x) - w, h): g = x[i:i + w // 2]; g2 = np.interp(np.arange(w) / 2, np.arange(len(g)), g); o[i:i + w] += g2 * win
    return o[:len(x)] / 2
def load(i): x, sr = sf.read(V + i + '.wav'); return soxr.resample(x, sr, SR, 'HQ')
dry = np.zeros((int(181 * SR), 2)); hall = np.zeros_like(dry); cache = {}
def voice(i):
    if i in cache: return cache[i]
    x = load(i)
    if i[0] == 'd': y = down(x, 1.2); y = hp(y, 70) + lp(octave(y), 1400) * .75
    else: y = down(x, .9 if i != 'ho' else 2.2); y = hp(y, 70) + bp(y, 110, 320) * .5 + hp(y, 3000) * .25
    y = compress(norm(y, .9), .2, 4); a = np.abs(y) > .02; y = y / np.sqrt((y[a] ** 2).mean()) * .16; cache[i] = y; return y
for q in EV:
    if q['type'] != 'vo': continue
    i, t = q['id'], q['t']; y = voice(i); g = 1.0; p = {'d': .12, 's': -.12}.get(i[0], 0); h = .35 if i[0] == 'd' else .12
    if i == 'ho': g, h = 1.35, .6; add(dry, down(y, 5), t, .7, 0)
    if i[0] == 'r': g, h = 1.15, .4
    if i in ('d8', 's7'): g, h = 1.2, .4
    if i == 'd9': g, h = .8, .05
    add(dry, y, t, g, p); add(hall, y, t, h, p)
for k in range(9):  # the barrage
    y = soxr.resample(voice('ho'), SR, SR * .74, 'HQ'); add(dry, y, 126 + k * .44, .75, (-1) ** k * .35); add(hall, y, 126 + k * .44, .3, 0)
wet = np.asarray(S.room(hall.astype(np.float32), size=.8, mix=1.0), float)[:len(dry)]; out = dry + wet * .8
np.save(HERE + '/../out/stems/vo.npy', out.astype(np.float32)); print('vo', np.abs(out).max().round(2))
