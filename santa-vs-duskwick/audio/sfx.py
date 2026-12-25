"""Foley: every event exported by the film (events.json) becomes a synthesized sound. -> out/stems/sfx.npy"""
import os, sys, json; LIB = os.environ.get('LIB', os.path.expanduser('~/lemo-opuscar')); sys.path.insert(0, LIB)
import numpy as np
from core.audio.sfx import SR, add, lp, hp, bp, noise, brown, norm
HERE = os.path.dirname(os.path.abspath(__file__)); EV = json.load(open(HERE + '/../events.json'))['ev']
T = lambda d: np.arange(int(d * SR)) / SR; sin = lambda f, t: np.sin(2 * np.pi * f * t); N = lambda d: noise(d)[:len(T(d))]
def sweep(f0, f1, d, k=1.0): t = T(d); u = (t / d) ** k; f = f0 * (f1 / f0) ** u; return np.sin(2 * np.pi * np.cumsum(f) / SR)
def boom(f0=110, f1=32, d=1.2, tau=.35, dirt=2.2): t = T(d); return np.tanh(dirt * sweep(f0, f1, d, .35) * np.exp(-t / tau))
def nz(d, lo, hi, tau, a=.002): t = T(d); return norm(bp(N(d), lo, hi)) * np.exp(-t / tau) * np.minimum(1, t / a)
def metal(fs, d, tau, seed=0): t = T(d); r = np.random.default_rng(seed); return norm(sum(sin(f, t + r.uniform(0, .01)) * np.exp(-t / (tau * r.uniform(.5, 1.2))) for f in fs))
def pad(*xs):
    n = max(len(a) for a in xs); o = np.zeros(n)
    for a in xs: o[:len(a)] += a
    return o
def at(x, s): return np.pad(x, (int(s * SR), 0))
def whoosh(d=.34, lo=300, hi=3400): t = T(d); e = np.sin(np.pi * (t / d) ** .7) ** 2; n = N(d); return norm(bp(n, lo, hi) * .6 + lp(n, 700) * .7) * e
def punch(v=1): return pad(boom(150, 42, .45, .1, 3) * .95, nz(.16, 500, 5000, .03) * .75, nz(.3, 120, 900, .07) * .6)
def big(v=1): return pad(boom(130, 28, 1.6, .42, 3.4), nz(.35, 700, 7000, .06) * .8, nz(1.4, 60, 500, .4) * .6, at(nz(.9, 1500, 9000, .25), .03) * .22)
def clang(s=0): return pad(metal([523, 1187, 1731, 2466, 3310, 4712, 6033], 1.1, .22, s) * .6, nz(.06, 2500, 11000, .015) * .7, boom(200, 70, .2, .05) * .5)
def sleigh(d=.5, v=1): return norm(sum(at(metal([3100 + 370 * i, 5200 + 410 * i, 7400 + 230 * i], .25, .05, i) * (.9 ** i), i * .035) if False else pad(at(metal([3100 + 370 * i, 5200 + 410 * i, 7400 + 230 * i], .25, .05, i) * (.9 ** i), i * .035), np.zeros(int(.6 * SR)))[:int(.6 * SR)] for i in range(6)))
def crunch(): return pad(*[at(nz(.09, 900 + 400 * i, 5200, .022) * (.8 - .13 * i), .018 * i) for i in range(5)], boom(90, 45, .22, .06) * .7)
def ignite(): t = T(.9); return pad(whoosh(.5, 200, 2600) * .7, sweep(180, 900, .9) * np.exp(-t * 4) * .3, at(metal([1400, 2100, 2800], .7, .2), .06) * .3)
def zap(d=.5, f=90): t = T(d); return norm(np.tanh(4 * sin(f, t) * (1 + .8 * np.sign(sin(23, t)))) * .5 + bp(N(d), 1500, 7000) * (np.sin(2 * np.pi * 31 * t) > .2) * .5) * np.minimum(1, (d - t) / .1) * np.minimum(1, t / .01)
def crack(): r = np.random.default_rng(3); return pad(nz(.12, 1200, 9000, .03), *[at(nz(.07, 1800, 9000, .014) * r.uniform(.3, .8), r.uniform(.02, .5)) for _ in range(12)], boom(160, 50, .4, .1) * .7)
def riser(d): t = T(d); return norm(bp(N(d), 400, 6000) * (t / d) ** 2 + sweep(110, 880, d) * (t / d) ** 2 * .5)
def rumble(d, tau): t = T(d); return norm(lp(brown(d)[:len(t)], 130)) * np.exp(-t / tau) * np.minimum(1, t / .03)
def shatter(): r = np.random.default_rng(9); return pad(big(), *[at(metal([r.uniform(700, 4200) for _ in range(4)], .5, .09, i) * r.uniform(.08, .3), r.uniform(.02, 1.9)) for i in range(60)], rumble(3, 1) * .8)
G = {
 'creak': lambda: norm(bp(sweep(240, 190, .55) ** 3 + N(.55) * .3, 200, 1600)) * np.sin(np.pi * T(.55) / .55) * .3,
 'clank': lambda: pad(metal([196, 392, 611, 947, 1433, 2210], 2.6, .8) * .9, nz(.05, 1500, 9000, .012), boom(120, 50, .5, .12) * .8),
 'lightsout': lambda: pad(boom(100, 45, .6, .14) * .9, nz(.08, 900, 5000, .02) * .5, at(whoosh(.35, 150, 1200) * .35, .04)), 'treeout': lambda: pad(boom(90, 30, 1.6, .5), sweep(700, 60, 1.1) * np.exp(-T(1.1) * 3) * .3, whoosh(.8, 100, 1200) * .5),
 'wind': lambda: norm(bp(brown(5), 180, 700)) * np.sin(np.pi * T(5) / 5) * .35, 'staff': lambda: pad(metal([180, 402, 700, 1210], 1.3, .4) * .6, boom(110, 45, .5, .12)),
 'ignite': ignite, 'boot': lambda: pad(crunch() * .8, at(sleigh() * .22, .02)), 'sackdrop': lambda: pad(boom(95, 28, 1.3, .35, 3), nz(.4, 150, 1400, .1) * .6, at(sleigh() * .25, .05), rumble(1, .3) * .6),
 'card': lambda: pad(whoosh(.25, 700, 6000) * .6, at(nz(.1, 1500, 8000, .02) * .6, .14)), 'fistclench': lambda: pad(punch(), at(norm(bp(N(.3), 300, 1200) * (np.random.default_rng(2).random(len(T(.3))) > .7)) * np.exp(-T(.3) * 9) * .3, .06)),
 'slam': lambda: pad(big() * .9, metal([98, 196, 294], .8, .25) * .4), 'run': lambda: pad(boom(110, 50, .2, .05) * .8, nz(.1, 500, 4000, .025) * .5), 'whoosh': whoosh, 'riser': lambda: riser(.6) * .5,
 'bighit': big, 'hit': punch, 'clang': clang, 'block': lambda: pad(boom(170, 70, .2, .05) * .8, nz(.1, 300, 2400, .03) * .7), 'smash': lambda: pad(big(), at(crunch(), .03), rumble(1.2, .4) * .7), 'grind': lambda: norm(bp(N(.34), 2200, 8000) * (1 + np.sign(sin(47, T(.34))))) * np.sin(np.pi * T(.34) / .34) * .28,
 'launch': lambda: pad(big() * .8, sweep(200, 2400, 1.1, .6) * np.exp(-T(1.1) * 3.2) * .3, whoosh(1.2, 300, 5000) * .7), 'shout': lambda: whoosh(.4) * .5, 'burst': lambda: pad(whoosh(.7, 200, 2600), nz(.8, 200, 1800, .25) * .4),
 'zip': lambda: pad(punch() * .8, at(whoosh(.24, 900, 8000) * .7, .1), metal([880, 1320, 2217], .4, .1) * .25), 'conjure': lambda: pad(zap(1.1, 62) * .4, sweep(70, 260, 1.4) * np.minimum(1, T(1.4) * 2) * np.minimum(1, (1.4 - T(1.4)) * 4) * .4, metal([311, 466, 622], 1.5, .6) * .25),
 'pop': lambda: pad(boom(260, 70, .4, .08, 2.5), nz(.25, 800, 8000, .05) * .6, at(metal([1568, 2093, 2637, 3136], .5, .12) * .25, .03)), 'boom': lambda: pad(big(), at(metal([1568, 2093, 2637, 3136, 4186], 1.1, .3) * .3, .06), rumble(1.6, .5) * .6),
 'shing': lambda: metal([2093, 3136, 4186, 5274, 6271], 1.4, .45) * np.minimum(1, T(1.4) / .02) * .6, 'snap': lambda: pad(crack() * 1.1, metal([1800, 2900, 4300], .3, .05) * .4), 'fallwhistle': lambda: sweep(2100, 320, .95) * np.minimum(1, T(.95) * 5) * .22,
 'crater': lambda: pad(big() * 1.2, rumble(2.6, .9), at(crack() * .6, .05), at(nz(1.6, 150, 1500, .5) * .5, .05)), 'lampout': lambda: pad(nz(.35, 1500, 6000, .1) * .25, at(metal([900, 1400], .5, .1) * .2, .05)),
 'ironhorn': lambda: norm(np.tanh(3 * (sin(49, T(4)) + sin(73.5, T(4)) + .5 * sin(98.6, T(4))))) * np.minimum(1, T(4) / .8) * np.minimum(1, (4 - T(4)) / .4) * .4, 'domeslam': lambda: pad(boom(80, 20, 1.6, .5, 4) * 1.2, metal([61, 98, 147, 233, 311, 467, 740], 1.7, .55) * .9, rumble(1.6, .5)) * np.minimum(1, (len(T(1.7)) / SR - T(1.7)) / .5)[:len(T(1.7))],
 'dstep': lambda: pad(boom(80, 40, .3, .08) * .6, metal([700, 1100], .3, .05) * .15), 'match': lambda: pad(nz(.5, 2500, 9000, .13, .03) * .5, at(whoosh(.5, 200, 1800) * .35, .08)), 'candle': lambda: pad(nz(.22, 1800, 6000, .05, .01) * .25, at(metal([1318, 1976], .5, .16) * .12, .02)),
 'charge': lambda: pad(riser(2.8) * .4, sweep(60, 240, 2.8) * (T(2.8) / 2.8) * .4), 'power': lambda: pad(big() * 1.1, at(whoosh(1.1, 200, 3800) * .7, .05), metal([523, 784, 1046, 1568], 1.2, .4) * .35), 'flurry': lambda: pad(boom(170, 60, .16, .045, 3) * .85, nz(.08, 600, 6000, .02) * .6),
 'deer': lambda: pad(whoosh(.7, 400, 5000) * .7, metal([1568, 2349, 3136], .9, .3) * .3, *[at(boom(120, 60, .12, .035) * .5, .1 + k * .11 + (.03 if k % 2 else 0)) for k in range(6)]), 'beam': lambda: pad(big(), (zap(7.8, 55) * .22 + norm(bp(N(7.8), 300, 3000)) * .22) * np.minimum(1, (7.8 - T(7.8)) / .02) * (.6 + .4 * T(7.8) / 7.8)),
 'finale': lambda: pad(boom(140, 18, 3.6, 1.0, 5) * 1.2, nz(3, 100, 9000, .8) * .6, rumble(4, 1.4)), 'crack': crack, 'shatter': shatter, 'thud': lambda: pad(boom(110, 38, .6, .14), crunch() * .6),
 'rummage': lambda: pad(*[at(nz(.12, 400, 2600, .04) * .5, k * .13) for k in range(5)]), 'coal': lambda: pad(boom(240, 90, .2, .05) * .9, metal([410, 690], .2, .035) * .5, nz(.05, 900, 4000, .012) * .5), 'stamp': lambda: pad(boom(130, 50, .4, .09), nz(.1, 300, 3000, .03) * .7),
 'sleighbells': lambda: pad(*[at(sleigh() * (.25 + .5 * np.sin(np.pi * k / 30)), k * .2) for k in range(30)]) * .5, 'finalbells': lambda: pad(metal([466, 932, 1175, 1397, 1865], 4.5, 1.5) * .4, at(metal([587, 1175, 1480, 1760], 4, 1.4) * .3, .33)),
}
LEV = dict(vo=0, grind=.3, whoosh=.42, run=.55, flurry=.6, candle=.8, zip=.6, clang=.55, bighit=.95, hit=.8, deer=.5, beam=.7, wind=.5, conjure=.6, charge=.6, ironhorn=.7, shing=.6, pop=.7)
buf = np.zeros((int(181 * SR), 2)); miss = set(); cache = {}
for q in EV:
    k = q['type']
    if k == 'vo': continue
    if k not in G: miss.add(k); continue
    if k not in cache: s = np.asarray(G[k](), float); f = min(len(s), int(.02 * SR)); s[-f:] *= np.linspace(1, 0, f); cache[k] = s
    add(buf, cache[k], q['t'], q['v'] * LEV.get(k, .8) * .8, float(np.clip(q['pan'], -.8, .8)))
# the still at 148: everything stops
i, j = int(147.97 * SR), int(148.0 * SR); buf[i:j] *= np.linspace(1, 0, j - i)[:, None]; buf[j:int(148.99 * SR)] = 0
np.save(HERE + '/../out/stems/sfx.npy', buf.astype(np.float32)); print('sfx', len(EV), 'missing', miss, np.abs(buf).max().round(2))
