"""Stems -> out/mix.wav: music ducks under dialogue, one bar of true silence at 148."""
import os, sys; LIB = os.environ.get('LIB', os.path.expanduser('~/lemo-opuscar')); sys.path.insert(0, LIB)
import numpy as np, soundfile as sf
from scipy.ndimage import uniform_filter1d, maximum_filter1d
from core.audio.sfx import SR, limit, hp
S = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'out'); n = int(180 * SR); ld = lambda k: np.load(f'{S}/stems/{k}.npy').astype(np.float64)
mus = np.zeros((n + 6 * SR, 2))
for i, a in enumerate([0, 42, 76, 132]): x = ld(f'music{i}'); s = int(a * SR); e = min(len(mus), s + len(x)); mus[s:e] += x[:e - s]
mus = mus[:n]; vo, fx = ld('vo')[:n], ld('sfx')[:n]
def gate(a, b, x, f=.015): i, j, k = int(a * SR), int((a + f) * SR), int(b * SR); x[i:j] *= np.linspace(1, 0, j - i)[:, None]; x[j:k] = 0
gate(96.1, 102.6, mus, .5); gate(147.97, 148.99, mus); gate(147.97, 148.99, vo)
env = maximum_filter1d(np.abs(vo).max(1), int(.12 * SR)); duck = uniform_filter1d(np.clip(env / .12, 0, 1), int(.18 * SR))
t = np.arange(n) / SR; DB = [(0, 13), (9, 13), (10, 5), (16.5, 5), (17.5, 1), (24, 4), (33, 4), (35, 1), (42, 2.5), (65, 2.5), (67, 2.5), (76, 3), (82, 2), (88, 3), (101, 3), (103, 8.5), (115, 8.5), (117, 3), (122, 3.5), (131.5, 3.5), (133, 6.5), (139, 6.5), (141, 2.5), (148, 2), (149, 0), (152, 3), (157, 3), (159, 7), (165, 7), (167, 2), (180, 2)]
g = np.interp(t, [d[0] for d in DB], [10 ** (d[1] / 20) for d in DB]) * np.interp(t, [0, 34, 38, 76, 82, 102, 116, 122, 150, 158, 166, 180], [1.5, 1.3, 1.0, .95, 1.2, 1.7, 1.6, 1.0, 1.0, 1.3, 1.3, 1.2])
mus = mus * (.42 * g * (1 - .6 * duck))[:, None]; fx = fx * (np.interp(t, [0, 41, 43, 148, 149, 151, 153, 180], [.5, .5, .43, .43, .36, .36, .43, .5]) * (1 - .4 * duck))[:, None]; vo = vo * 1.15
m = hp(mus.T, 28).T + fx + vo; m = np.tanh(m * .95) / .95; f = int(.7 * SR); m[-f:] *= np.linspace(1, 0, f)[:, None]
m = np.stack([limit(m[:, 0], .92), limit(m[:, 1], .92)], 1); sf.write(f'{S}/mix.wav', m.astype(np.float32), SR)
r = lambda x, a, b: 20 * np.log10(np.sqrt((x[int(a * SR):int(b * SR)] ** 2).mean()) + 1e-9)
for a, b in [(0, 9), (9, 17), (17, 24), (24, 34), (34, 42), (42, 55), (55, 66), (66, 76), (76, 82), (82, 88), (88, 96), (96, 102), (102, 116), (116, 122), (122, 132), (132, 140), (140, 148), (148.05, 148.95), (149, 152), (152, 158), (158, 166), (166, 180)]: print(f'{a:6}-{b:<6} mix {r(m, a, b):6.1f}  mus {r(mus, a, b):6.1f}  fx {r(fx, a, b):6.1f}  vo {r(vo, a, b):6.1f}')
