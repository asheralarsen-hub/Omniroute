"""DON'T CALL HIM LIZARD: score + sound effects + voices -> out/mix.wav (48 kHz stereo, 40.000 s).
Run from the library: cd $LIB && .venv/bin/python <project>/audio/mix.py [--stems]
Everything is written in beats: 150 BPM, 1 beat = 0.4 s, the same grid as js/film.js. The three buses are built in parallel."""
import os, sys, zlib, numpy as np, soundfile as sf
from multiprocessing import get_context
from scipy.signal import butter, sosfilt, fftconvolve
from scipy.ndimage import maximum_filter1d, uniform_filter1d
sys.path.insert(0, os.environ.get('LIB') or os.path.expanduser('~/lemo-opuscar'))
from core.audio import sampler as S, pluck as P
from core.audio.sfx import SR, add
PROJ = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); BEAT = .4; DUR = 40.0; N = int(DUR * SR)
rng = np.random.default_rng(11)
E = lambda d, tau: np.exp(-np.arange(int(d * SR)) / SR / tau)
tt = lambda d: np.arange(int(d * SR)) / SR
tn = lambda x: np.arange(len(x)) / SR   # one time value per sample of x
ns = lambda d: rng.standard_normal(int(d * SR))
def fl(x, f, k='low', o=2): return sosfilt(butter(o, f, k, fs=SR, output='sos'), x)
lp = lambda x, f, o=2: fl(x, f, 'low', o); hp = lambda x, f, o=2: fl(x, f, 'high', o); bp = lambda x, a, b, o=2: fl(x, [a, b], 'band', o)
def nrm(x, p=1.): m = np.abs(x).max(); return x * (p / m) if m > 0 else x
def lay(*ls):   # (signal, gain[, delay s])
    n = max(len(l[0]) + int((l[2] if len(l) > 2 else 0) * SR) for l in ls); y = np.zeros(n)
    for l in ls: d = int((l[2] if len(l) > 2 else 0) * SR); y[d:d + len(l[0])] += l[0] * l[1]
    return y
def sat(x, k): return np.tanh(k * x) / np.tanh(k)
def sweep(d, f0, f1, curve=1.): t = tt(d) / d; f = f0 * (f1 / f0) ** (t ** curve); return np.sin(2 * np.pi * np.cumsum(f) / SR)
def swn(d, f0, f1, q=.45, curve=1.):   # noise through a moving band, in overlapping blocks
    n = int(d * SR); x = rng.standard_normal(n + 4096); out = np.zeros(n + 4096); h = 1024; w = np.hanning(2 * h)
    for i in range(0, n, h):
        f = f0 * (f1 / f0) ** ((i / n) ** curve); lo, hi = max(30, f * (1 - q)), min(22000, f * (1 + q)); s = max(0, i - 1500)
        seg = bp(x[s:i + 2 * h], lo, hi)[-2 * h:]; seg = seg * w[:len(seg)]; out[i:i + len(seg)] += seg / np.sqrt(np.log(hi / lo) + .1) / np.sqrt(f)
    return nrm(out[:n])
def fade(x, a=.005, r=.02): x = x.copy(); i, j = max(1, int(a * SR)), max(1, int(r * SR)); x[:i] *= np.linspace(0, 1, i); x[-j:] *= np.linspace(1, 0, j); return x
class Bus:
    def __init__(s): s.b = np.zeros((N, 2)); s.w = np.zeros((N, 2))
    def __call__(s, beat, x, g=1., pan=0., wet=0.): add(s.b, x, beat * BEAT, g, pan); (wet and add(s.w, x, beat * BEAT, g * wet, pan))
    def out(s, size=.6, damp=.5): w = S.room(s.w.astype(np.float32), size=size, mix=1., damp=damp); return s.b + np.stack([hp(w[:, c], 190) for c in (0, 1)], 1)   # no reverb on the low end
def cut(x, beats, r=.03):   # hard mutes: (from, to)
    for a, b in beats: i, j = int(a * BEAT * SR), int(b * BEAT * SR); k = int(r * SR); g = np.zeros(max(0, j - i)); g[:k] = np.linspace(1, 0, min(k, len(g))); x[i:j] *= g[:len(x[i:j]), None]
    return x

# ═══ effects ═══
def boom(d=1.6, f=62, dirt=1.): return nrm(lay((sat(sweep(d, f * 2.6, f * .55, .25) * E(d, d * .32), 2.2), 1), (lp(ns(d), 380) * E(d, d * .16) * 3, .8 * dirt), (bp(ns(.16), 700, 5000) * E(.16, .03), .35)))
def debris(d=1.2, n=26):
    y = np.zeros(int(d * SR))
    for _ in range(n): s = int(rng.random() ** 1.6 * (d - .12) * SR); q = .03 + .07 * rng.random(); f = 300 + 1500 * rng.random(); c = bp(ns(q), f, f * 2.2) * E(q, q * .3); y[s:s + len(c)] += nrm(c) * (.2 + rng.random() * .8) * (1 - s / len(y))
    return nrm(y)
def punch(w=1.):
    d = .34; return nrm(lay((sat(sweep(d, 210 * w, 48, .3) * E(d, .075), 3), 1), (sat(bp(ns(.12), 500, 3800) * E(.12, .02), 2), .75), (hp(ns(.03), 3500) * E(.03, .006), .3)))
def clang(f=820, d=1.6, v=1.):
    t = tt(d); r = [1, 1.483, 2.09, 2.756, 3.42, 4.31, 5.404, 6.71, 8.21]; y = sum(np.sin(2 * np.pi * f * k * (1 + rng.normal() * .003) * t + rng.random() * 6) * np.exp(-t / (d * .32 / (1 + i * .45))) / (1 + i * .22) for i, k in enumerate(r)); return nrm(nrm(y) * .75 + np.pad(hp(ns(.05), 2500) * E(.05, .008), (0, len(t) - int(.05 * SR))) * .4) * v
def shatter(d=1.7):
    y = np.zeros(int(d * SR))
    for i in range(70): s = int(rng.random() ** 2.2 * (d - .5) * SR); f = 1700 + 6500 * rng.random(); q = .08 + .32 * rng.random(); t = tt(q); c = (np.sin(2 * np.pi * f * t) + .6 * np.sin(2 * np.pi * f * 1.53 * t)) * np.exp(-t / (q * .25)); y[s:s + len(c)] += c * rng.random()
    return nrm(lay((nrm(y), .8), (hp(ns(.35), 2600) * E(.35, .06), .35), (clang(1150, 1.), .5)))
def whoosh(d=.4, f0=500, f1=2600, peak=.55): t = tt(d) / d; e = np.where(t < peak, (t / peak) ** 2.2, ((1 - t) / (1 - peak)) ** 1.5); return nrm(swn(d, f0, f1) * e)
def slash(d=.32): return nrm(lay((whoosh(d, 900, 6500, .35), 1), (sweep(d, 5200, 1900) * E(d, .05) * .25, 1)))
def zap(d=.3):
    n = int(d * SR); g = np.repeat(rng.random(n // 160 + 1) ** 3, 160)[:n]; saw = 2 * ((tt(d) * 95) % 1) - 1; return nrm(hp(saw * g + ns(d) * g * .8, 900) * E(d, d * .4))
def auraloop(d, f=70):   # roaring energy
    t = tt(d); fl_ = .6 + .4 * np.sin(2 * np.pi * 15 * t + 2 * np.sin(2 * np.pi * 2.3 * t)); saw = sum(2 * ((t * f * k) % 1) - 1 for k in (1, 1.006, 2.01)); return nrm(lay((nrm(lp(ns(d), 1100) * fl_), .8), (nrm(bp(saw, 90, 1400) * fl_), .45), (nrm(hp(ns(d), 5000) * fl_ ** 3), .12)))
def riser(d, f0=90, f1=1500): t = tt(d) / d; saw = sum(2 * ((np.cumsum(f0 * (f1 / f0) ** (t ** 1.5) * k) / SR) % 1) - 1 for k in (1, 1.007, .5)); return nrm(lay((nrm(lp(saw, 4500)), .5), (swn(d, 300, 7000), .8))) * t ** 2.2
def dinoroar(d=1.6, f=78, bright=1.):   # tiger-ish growl: rough saw through moving formants
    t = tt(d); u = t / d; jit = np.repeat(rng.normal(size=len(t) // 240 + 1), 240)[:len(t)]; ff = f * (1 + .9 * np.exp(-((u - .28) / .2) ** 2)) * (1 - .35 * u) * (1 + .05 * jit); ph = np.cumsum(ff) / SR; s = 2 * (ph % 1) - 1 + .7 * (2 * ((ph * .5) % 1) - 1); s *= 1 + .7 * np.sin(2 * np.pi * 31 * t + 3 * np.sin(2 * np.pi * 5 * t)); s += ns(d) * .5
    y = bp(s, 260, 620) * 1.2 + bp(s, 780, 1500) * (.9 * bright) + bp(s, 2200, 3900) * (.45 * bright) + lp(s, 170) * .9; e = np.minimum(1, u / .06) * np.minimum(1, (1 - u) / .45) ** 1.2; return nrm(sat(nrm(y), 3.5) * e)
def click(): return nrm(lay((nrm(bp(ns(.02), 1800, 7500)) * E(.02, .003), .9), (nrm(sweep(.09, 1500, 900)) * E(.09, .012), .5), (nrm(bp(ns(.03), 900, 4500)) * E(.03, .005), .8, .055), (sweep(.2, 260, 95) * E(.2, .045), .9, .055), (clang(2100, .35), .22, .055)))   # ka-CHK, like a rifle bolt
def blink(): return nrm(sweep(.05, 900, 1700) * np.hanning(int(.05 * SR)))
def gulp(): return nrm(lay((sweep(.09, 260, 620) * np.hanning(int(.09 * SR)), .8), (sweep(.13, 420, 130) * np.hanning(int(.13 * SR)), 1, .1)))
def chompfx(big=1.): return nrm(lay((punch(.8), 1), (clang(1480, .5), .3), (nrm(bp(ns(.07), 1200, 6000)) * E(.07, .012), .9), (nrm(bp(ns(.05), 700, 2600)) * E(.05, .01), .6, .03), (boom(.9, 50), .8 * big)))
def explosion(d=4.5):
    t = tt(d); cr = np.repeat((rng.random(len(t) // 90 + 1) > .93) * rng.random(len(t) // 90 + 1), 90)[:len(t)]; body = lp(ns(d), 900) * E(d, .55) * 3 + lp(ns(d), 220) * E(d, 1.5) * 7; return nrm(lay((sat(nrm(body), 2.2), 1), (sat(sweep(d, 130, 24, .3) * E(d, 1.1), 2.5), 1), (nrm(bp(ns(d) * cr, 700, 6000)) * E(d, 1.), .35), (nrm(hp(ns(.25), 1500)) * E(.25, .05), .5)))
def rumble(d): t = tt(d); return nrm(nrm(lp(ns(d), 90, 3)) + .5 * nrm(bp(ns(d), 90, 260)) * (.6 + .4 * np.sin(2 * np.pi * 7 * t)))
def wind(d): t = tt(d); return nrm(bp(ns(d), 260, 900) * (.6 + .4 * np.sin(2 * np.pi * .35 * t)) + .25 * bp(ns(d), 1200, 2400) * (.5 + .5 * np.sin(2 * np.pi * .22 * t + 1)))
def step_(w=1.): return nrm(lay((sweep(.22, 120 * w, 44) * E(.22, .05), 1), (bp(ns(.06), 300, 1500) * E(.06, .014) * .8, .5)))
def drip(): return nrm(sweep(.12, 700, 1900, .6) * E(.12, .03))

def sfx(_):
    f = Bus(); p = lambda: (rng.random() - .5) * .7
    # A the slam, and a very big shadow
    f(0, boom(2.2, 58), 1.15, 0, .25); f(0, clang(410, 2.2), .55, -.4, .4); f(.1, debris(1.5, 40), .5, .1, .2); f(0, nrm(hp(ns(.05), 1500)), .5); f(.02, whoosh(.7, 2400, 300, .1), .35)
    f(0, fade(rumble(4.2), .01, 1.5), .22); f(4, fade(rumble(2.6), .5, .8), .20); [f(b, step_(.7), .35, 0, .3) for b in (4.0, 6.0, 7.6)]; f(1.6, gulp(), .22, .1)
    # B nothing but wind. …Lizard?
    f(10, fade(wind(2.9), .25, .4), .16); f(11.35, blink(), .10); f(12.35, blink(), .10); f(14.3, blink(), .08); f(14.5, drip(), .10, .2)
    f(15.5, click(), .85, .35, .35); f(16.5, click(), .95, -.35, .35); f(17.2, lay((zap(.3), .6), (whoosh(.34, 300, 3400, .8), 1)), .6, 0, .3); f(16.9, riser(.44), .35)
    # C I'M. A. DINOSAUR.
    for b, g in ((18, .9), (20, .95), (22, 1.1)): f(b, boom(1.7, 60), g, 0, .2); f(b, zap(.5), .4, p(), .2); f(b, debris(1.2, 26), .35, p(), .2); f(b, whoosh(.6, 3500, 400, .06), .45)
    f(18, fade(auraloop(3.2), .05, .1), .24); f(22, fade(dinoroar(1.55), .01, .3), .26, 0, .3); f(24.3, fade(dinoroar(.72, 95), .01, .2), .50, 0, .3); f(22, fade(dinoroar(1.5, 52, .6), .01, .3), .22); [f(18.4 + i * .5 + .2 * rng.random(), zap(.12 + .15 * rng.random()), .16, p()) for i in range(15)]; f(24, riser(.8, 120, 2400), .45)
    # D dash, three swings, one bite
    f(26, boom(.9, 75), .7); f(26, whoosh(.8, 300, 3200, .25), .6, -.3); f(28, whoosh(.8, 500, 2600, .7), .5, .3); [f(26 + i / 3, step_(1.6), .34, p()) for i in range(12)]; f(26, fade(auraloop(3.4, 90), .05, .3), .10)
    for b, q in ((30, -.5), (31, .5), (32, .2)): f(b - .35, whoosh(.22, 500, 3200, .9), .4, q); f(b, slash(.36), .85, q, .2)
    f(30.2, whoosh(.4, 700, 1900), .3, .3); f(31.15, nrm(sweep(.12, 500, 160) * E(.12, .05)), .3); f(31.9, nrm(sweep(.15, 200, 640) * E(.15, .08)), .3); f(32.05, boom(1.2, 70), .8, .3, .2); f(32.1, debris(1.1, 26), .5, .3, .2); f(33, whoosh(.8, 300, 1400, .9), .4); f(34.2, whoosh(.33, 500, 5200, .95), .75, -.2)
    f(35, chompfx(1.2), 1.15, 0, .3); f(35, clang(690, 2.4), .75, .1, .5); f(35.05, debris(.9, 18), .3)
    cr = fade(bp((2 * ((np.cumsum(38 + 60 * tt(1.55) / 1.55 + 9 * np.sin(2 * np.pi * 6 * tt(1.55))) / SR) % 1) - 1), 600, 3200), .3, .02) * (tt(1.55) / 1.55); f(35.1, nrm(cr), .13, 0, .3)
    [f(b, lay((nrm(bp(ns(.05), 1500, 8000)) * E(.05, .007), 1), (clang(2400 + 500 * i, .35), .5)), .55, .3 * (-1) ** i, .3) for i, b in enumerate((37, 38, 38.25, 38.45, 38.6))]
    f(39, shatter(2.), .95, 0, .4); f(39, boom(1.3, 66), 1.0, 0, .2); f(39, punch(), .7); [f(39.6 + .35 * i, clang(1700 + 400 * rng.random(), .5), .12, p(), .5) for i in range(5)]
    f(40.35, nrm(sweep(.14, 320, 1500) * np.hanning(int(.14 * SR))), .22)
    # E tiny arms, sixteenth notes
    for i in range(20): b = 42 + i * .25; f(b, punch(.85 + .5 * rng.random()), .62 + .2 * (i % 4 == 0) + i * .008, p() * .8, .08); f(b - .06, whoosh(.09, 1200, 3500), .16, p())
    f(42, fade(dinoroar(2., 120, 1.2), .05, .4), .22); f(47, whoosh(.4, 250, 1500, .95), .7); f(47, riser(.4, 80, 700), .35)
    f(48, punch(.7), 1.1); f(48, boom(1.6, 55), 1.15, 0, .25); f(48.02, nrm(sat(sweep(.5, 95, 190, .5) * (1 + .5 * np.sin(2 * np.pi * 13 * tt(.5))) * E(.5, .16), 2)), .55); f(48.1, debris(1.2, 34), .45, .4, .2); f(48.4, fade(whoosh(.9, 1800, 300, .1), .01, .2), .5, .4); f(49.3, whoosh(.36, 400, 5200, .8), .75); f(49.3, boom(.7, 85), .6)
    # F the sky
    for i, b in enumerate((50, 51, 52, 53)): f(b, boom(1.0, 72), .85, p(), .3); f(b, punch(1.1), .8, p()); f(b, clang(560 + 90 * i, 1.), .35, p(), .4); f(b + .1, whoosh(.36, 900, 2800, .6), .42, (-1) ** i * .7)
    f(54, chompfx(1.3), 1.1, 0, .3); f(54, clang(330, 1.8), .5, 0, .4); f(54.15, fade(auraloop(.72, 120), .02, .05), .30); [f(q, boom(.8, 80), .5, 0, .2) for q in (54.5, 55, 55.5)]; [f(54.2 + i * .28, zap(.12), .24, p()) for i in range(6)]
    for i, b in enumerate((56, 56.5, 57, 57.5)): f(b, boom(.7, 80 + 6 * i), .8, p(), .2); f(b, punch(1.2), .8, p()); f(b + .05, whoosh(.18, 1000, 4000), .4, (-1) ** i * .7)
    # G the rock
    f(58, boom(3., 40), 1.0, 0, .4); f(58, whoosh(1.2, 2500, 150, .05), .4); g_ = fade(rumble(3.35), .3, .05) * np.linspace(.35, 1, int(3.35 * SR)) ** 1.5; f(58, g_, .62); fr = fade(auraloop(3.3, 44), .5, .05) * np.linspace(.2, 1, int(3.3 * SR)); f(58, fr, .3); [f(58.5 + i * .45 + .2 * rng.random(), zap(.1 + .2 * rng.random()), .15, p(), .3) for i in range(16)]
    f(63.6, whoosh(.9, 600, 120, .2), .7, 0, .2); f(63.8, fade(nrm(sweep(.88, 1500, 380) + .4 * sweep(.88, 1515, 383)) * np.linspace(.1, 1, int(.88 * SR)), .1, .02), .10, 0, .3); f(66, boom(.8, 60), .6)
    # H Jurassic…
    f(66, fade(auraloop(2., 60), .1, .02) * np.linspace(.4, 1, int(2. * SR)), .34); f(66, fade(rumble(2.), .1, .02), .3); r = riser(2., 60, 1900); f(66, r, .5); [f(68.8 + sum(.42 * .86 ** j for j in range(i)), whoosh(.16, 700, 1900 + 200 * i), .22 + .03 * i, (-1) ** i * .6) for i in range(9)]
    f(71, nrm(sweep(.05, 90, 60) * E(.05, .02)), .3); f(71.35, step_(.55), .34, 0, .3); f(71.6, step_(.55), .26, 0, .3); f(71.05, fade(bp(ns(.35), 2500, 7000) * (rng.random(int(.35 * SR)) > .97), .02, .02), .35)
    # I CHOMP
    f(72, boom(2., 56), 1.25, 0, .25); f(72, explosion(1.2), .45); f(73.2, fade(dinoroar(1.1, 60), .05, .3), .70, 0, .3); f(72, fade(dinoroar(.9, 60), .01, .3), .22); f(72, whoosh(1.6, 300, 4200, .3), .55); f(72, fade(auraloop(1.4, 95), .02, .1), .34); [f(72.2 + i * .33, zap(.2), .22, p()) for i in range(11)]
    f(74, fade(whoosh(.64, 300, 3600, .96), .01, .01), .75); f(75.6, chompfx(1.4), 1.3, 0, .35); f(75.6, boom(1.3, 46), 1.0, 0, .2); f(75.7, debris(.32, 22), .75); f(75.75, fade(auraloop(.26, 55), .02, .02), .4); [f(75.8 + .1 * i, nrm(bp(ns(.04), 900, 6000)) * E(.04, .008), .45, p()) for i in range(6)]
    f(76.4, explosion(1.6), 1.2, 0, .3); f(76.4, debris(1., 40), .5, 0, .2); f(77, fade(dinoroar(.46, 95), .1, .02) * np.linspace(.15, 1, int(.46 * SR)), .9); f(77, riser(.45, 200, 3400), .5); f(77, fade(rumble(.45), .1, .01), .4)
    f(78.12, fade(chompfx(.6), .001, .1)[:int(.2 * SR)], .95); head = f.out(.36, .4); head[int(78.25 * BEAT * SR):] = 0; f = Bus()   # everything so far stops dead here, reverb included
    f(78.25, slash(.28), 1.2, 0, .12); f(78.25, clang(980, .5), .5, .3, .06); f(78.8, fade(clang(3100, .9), .05, .4), .035, .2, .0)
    # J silence, then light
    f(79.05, blink(), .0); f(80, clang(1900, 1.4), .22, 0, .8); [f(80 + i * .19, lay((zap(.09), .5), (nrm(sweep(.25, 900 + 160 * i, 1500 + 240 * i)) * E(.25, .08), .6)), .14 + .016 * i, p(), .4) for i in range(13)]; f(80, riser(1., 70, 3800), .9); f(80.6, fade(rumble(.76), .3, .01), .4)
    f(82.5, fade(explosion(1.9), .0005, .9), 1.45, 0, .3); f(82.5, fade(boom(2.4, 44), .0005, 1.), 1.2); f(82.9, debris(2., 60), .5, 0, .3); [f(b, step_(), .42, (-1) ** i * .1) for i, b in enumerate((83, 84, 85, 85.8))]
    # K click. click.
    f(86, fade(wind(2.7), .3, .8), .10); f(88, click(), .62, .35, .3); f(89, click(), .62, -.35, .3); f(87.3, blink(), .06); f(91.3, blink(), .10); f(91.6, drip(), .08, .3)
    # L oh no
    f(93.4, boom(2.4, 40), 1.1, 0, .5); f(92.4, fade(rumble(3.), 1., .1) * 1., .34); f(94.3, gulp(), .42, 0, .1); f(95, step_(.6), .7, 0, .5); f(97.9, whoosh(.5, 300, 1500, .7), .35, -.4); f(98.4, lay((clang(1300, 1.), .5), (whoosh(.3, 1200, 5200, .4), .5)), .45, -.3, .4); f(98.4, blink(), .12); f(98.8, riser(.48, 90, 1100), .4); f(99.45, fade(whoosh(.22, 500, 5500, .97), .01, .002), .95, -.2)
    return head + f.out(.36, .4)

# ═══ score ═══
def cab(x): return lp(hp(x, 85), 4600, 3) + .5 * bp(x, 1700, 3300)
def gtr(notes, d, v=.9, mute=0., drive=26, seed=0):   # one distorted take of a power chord, from the clean DI samples
    S.seed(seed); y = np.zeros(int((d + .06) * SR))
    for i, n in enumerate(notes): x = S.note('electric_guitar', S.midi(n) + (.05 * (seed % 3 - 1)), d, vel=v, release=.05); m = min(len(x), len(y)); y[:m] += x[:m] * (1 if i == 0 else .8)
    y = nrm(hp(y, 110)); y *= np.exp(-tn(y) / mute) if mute else 1
    y = np.tanh(drive * y * (1 if mute else np.minimum(3.2, np.exp(tn(y) / 1.6)))); return fade(nrm(cab(y)) * (.95 if not mute else 1), .002, .03)
def power(n): m = S.midi(n); return [m, m + 7, m + 12]
SEEDN = [0]
def rg(bus, b, root, beats, v=.9, mute=0., g=.30):
    for k, pan in ((1, -.85), (2, .85)): SEEDN[0] += 1; bus(b + (.012 if k == 2 else 0), gtr(power(root), beats * BEAT * .98, v, mute, seed=SEEDN[0] * 2 + k), g, pan, .04)
def lead(bus, b, n, beats, g=.24, bend=None, vib=True, oct=False, pan=.1):   # singing lead: additive saw with vibrato through the same amp
    d = beats * BEAT + .04; t = tt(d); f = S.hz(n) * 2 ** ((.16 * np.sin(2 * np.pi * 6 * t) * np.clip((t - .14) / .15, 0, 1) if vib else 0 * t) / 12); f = f * 2 ** (-(bend or 0) * np.exp(-t / .035) / 12); ph = np.cumsum(f) / SR; y = (2 * (ph % 1) - 1) + .8 * (2 * ((ph * 1.004) % 1) - 1) + (.5 * (2 * ((ph * 2) % 1) - 1) if oct else 0)
    y = np.tanh(3 * lp(y, 3800)); y = lp(hp(y, 250), 5200) * np.minimum(1, t / .008); bus(b, fade(y, .003, .05), g, pan, .35); bus(b + .75, fade(y, .003, .05), g * .16, -.6, .2)
def bass(bus, b, n, beats, g=.42): x = S.note('electric_bass', n, beats * BEAT * .95, vel=.95, release=.04); t = tn(x); sub = np.sin(2 * np.pi * S.hz(n) * t) * np.minimum(1, t / .004) * np.exp(-t / 1.2); bus(b, fade(sat(nrm(x[:len(t)]), 4) * .7 + sub[:len(x)] * .6, .002, .02), g)
HC = {}
def dr(bus, b, k, v=.9, g=1., pan=0., wet=.06): x = S.hit('drum_kit', k, v); bus(b, x, g, pan, wet)
def kick(bus, b, v=.95, g=.75): dr(bus, b, 'kick_drum_left', v, g, 0, 0); bus(b, nrm(sweep(.16, 150, 46, .35) * E(.16, .05)), .42 * g)
def snare(bus, b, v=.95, g=.75): dr(bus, b, 'snare_1', v, g, .05, .16); bus(b, nrm(bp(ns(.13), 900, 7000)) * E(.13, .035), .22 * g, 0, .1)
def taiko(bus, b, v=.9, g=.8, pan=0.): x = lay((S.hit('gran_cassa', None, v), .9), (S.hit('toms', 0, v), .6), (nrm(sweep(.5, 110, 52, .4) * E(.5, .13)), .6)); bus(b, x, g, pan, .3)
def chord(bus, b, inst, ns_, beats, v=.8, g=.3, pan=0., wet=.3, attack=0., release=.15):
    for i, n in enumerate(ns_): bus(b, S.note(inst, n, beats * BEAT, vel=v, attack=attack, release=release), g, pan + (i - 1) * .22, wet)
def groove(bus, a, b, style):
    q = a
    while q < b - 1e-6:
        r = round((q - a) * 4)
        if style == 'gallop':   # driving 8ths, kick runs of 16ths, backbeat
            if r % 4 in (0, 2, 3): kick(bus, q, .95, .72)
            if r % 8 == 4: snare(bus, q)
            if r % 2 == 0: dr(bus, q, 'hi_hat_open' if r % 4 == 0 else 'hi_hat_closed', .8, .34, .3)
        if style == 'punk':   # snare on every offbeat
            if r % 4 == 0 or r % 8 == 3: kick(bus, q)
            if r % 4 == 2: snare(bus, q)
            if r % 2 == 0: dr(bus, q, 'ride_bell_right', .8, .30, -.3)
        if style == 'blast':
            kick(bus, q, .95, .66)
            if r % 2 == 1: snare(bus, q, .9, .6)
            if r % 2 == 0: dr(bus, q, 'china', .7, .26, -.35)
        q += .25
def crash(bus, b, g=.5): dr(bus, b, 'crash_left', .95, g, -.4, .1); dr(bus, b, 'crash_right', .9, g * .8, .45, .1)
def fill(bus, a, n, ks=('snare_1', 'tom_1', 'tom_2', 'tom_4'), step=.25):
    for i in range(n): dr(bus, a + i * step, ks[min(len(ks) - 1, i * len(ks) // n)], .8 + .15 * i / n, .62, .4 - .8 * i / n, .1)

def drums(_):
    m = Bus(); S.seed(5)
    taiko(m, 0, 1., 1.05); [taiko(m, b, v, .62, p) for b, v, p in ((3, .55, -.3), (3.5, .6, .3), (4, .85, 0), (6, .8, 0), (7, .5, -.3), (7.25, .55, .3), (7.5, .9, 0), (8.6, .4, .2))]
    [taiko(m, b, 1., .95) for b in (18, 20, 22)]; crash(m, 18, .45); crash(m, 20, .45); crash(m, 22, .6)
    for i in range(16): dr(m, 24 + i * .125, 'snare_1', .25 + .7 * i / 16, .5, 0, .08)
    taiko(m, 24, .7, .6); taiko(m, 25, .85, .7)
    crash(m, 26, .6); groove(m, 26, 30, 'gallop'); groove(m, 30, 33, 'punk'); crash(m, 30, .4); [snare(m, b) for b in (33, 33.25, 33.5)]; [kick(m, b) for b in (33, 33.25, 33.5, 33.75, 34, 34.25)]; fill(m, 33.75, 3, ('tom_2', 'tom_4'))
    crash(m, 35, .5); kick(m, 35); crash(m, 39, .6); kick(m, 39); snare(m, 39); fill(m, 41, 4); fill(m, 41.5, 4, ('snare_1', 'tom_4'), .125)
    crash(m, 42, .55); groove(m, 42, 47, 'blast'); crash(m, 45, .4); crash(m, 48, .65); kick(m, 48); taiko(m, 48, 1., .9); fill(m, 49, 4, ('tom_1', 'tom_3', 'snare_1'))
    for i, b in enumerate((50, 51, 52, 53)): crash(m, b, .42); kick(m, b); snare(m, b, .95, .5); [kick(m, b + q, .9, .55) for q in (.5, .75)]; snare(m, b + .5, .8, .55)
    crash(m, 54, .6); taiko(m, 54, 1., .9); [taiko(m, q, .8, .6) for q in (54.5, 55, 55.5)]; fill(m, 55.5, 4, ('snare_1',), .125)
    for b in (56, 56.5, 57, 57.5): crash(m, b, .34); kick(m, b); snare(m, b + .25, .9, .6); kick(m, b + .125, .9, .5)
    taiko(m, 58, 1., 1.1); m(58, S.hit('gong', None, .9), .5, 0, .3); [taiko(m, b, v, .7, p) for b, v, p in ((60, .9, 0), (61, .6, -.3), (61.5, .8, 0), (62, .95, 0), (63, .6, -.3), (63.25, .6, .3), (63.5, 1., 0), (64.5, .8, 0), (65, .85, -.2), (65.5, .9, .2), (65.75, .9, 0))]
    b = 66.; i = 0
    while b < 70.95: st = .5 if b < 68 else .25 if b < 70 else .125; taiko(m, b, .55 + .4 * (b - 66) / 5, .34 + .3 * (b - 66) / 5, .4 * (-1) ** i); (b >= 69) and dr(m, b, 'snare_1', .4 + .5 * (b - 69) / 2, .42); b += st; i += 1
    crash(m, 72, .7); taiko(m, 72, 1., 1.); groove(m, 72, 74, 'gallop'); crash(m, 74, .45); groove(m, 74, 75.5, 'blast'); crash(m, 75.6, .5); crash(m, 76.4, .6); [kick(m, 76.4 + i * .125, .9, .5) for i in range(5)]; [taiko(m, 77 + .25 * i, .7 + .06 * i, .6) for i in range(4)]
    crash(m, 82.5, .65); taiko(m, 82.5, 1., 1.); [kick(m, b) for b in (83, 84, 85)]; [snare(m, b, .9, .6) for b in (83.5, 84.5)]; fill(m, 85, 4, ('tom_1', 'tom_3', 'tom_4')); crash(m, 86, .22)
    taiko(m, 93.4, .9, .9); taiko(m, 95, .8, .7); taiko(m, 96.9, .9, .7); [taiko(m, 98.4 + i * .25, .5 + .07 * i, .5, .3 * (-1) ** i) for i in range(5)]
    y = m.out(.45, .5); y = cut(y, [(10, 15), (35.9, 38.9), (71, 71.95), (78.12, 80)], .15); y[int(75.95 * BEAT * SR):int(76.38 * BEAT * SR)] *= .3; return y

HOOK = [(0, 'E5', .75), (.75, 'G5', .75), (1.5, 'A5', .5), (2, 'B5', 1), (3, 'A5', .5), (3.5, 'F#5', .5), (4, 'F#5', .75), (4.75, 'D5', .75), (5.5, 'F#5', .5), (6, 'G5', 1), (7, 'F#5', .5), (7.5, 'D5', .5)]
def band(_):
    m = Bus(); S.seed(9); up = lambda n, k: S.name(S.midi(n) + k)
    # A opening: one low note and a slow shudder of strings
    rg(m, 0, 'E2', 3.6, 1., 0, .34); bass(m, 0, 'E1', 3.4, .5)
    chord(m, 1, 'contrabass', ['E1', 'E2'], 8.6, .8, 1.3, 0, .2, .5, .3); chord(m, 3, 'violins_trem', ['B3', 'C4'], 6.8, .6, 1.1, .3, .3, 1.2, .1); [chord(m, b, 'trombone', ['E2', 'B2', 'F3'], 1.3, 1., 1.0, -.1, .25) for b in (4.0, 7.5)]
    # C the words
    for b, r in ((18, 'E2'), (20, 'G2'), (22, 'C2')): rg(m, b, r, 1.9 if b < 22 else 1.95, 1., 0, .36); bass(m, b, up(r, -12 if r != 'C2' else 0), 1.8, .5); chord(m, b, 'trombone', [r, up(r, 7)], 1.7, 1., .26); chord(m, b, 'horn', [up(r, 12), up(r, 19)], 1.7, .95, .24)
    rg(m, 24, 'D2', 1.9, 1., 0, .36); bass(m, 24, 'D2', 1.9); chord(m, 22, 'violins_trem', ['E5', 'G5'], 2, .8, .2); chord(m, 24, 'violins_trem', ['F#5', 'A5', 'D6'], 1.95, .95, .24); chord(m, 24, 'trumpet', ['D5', 'A4'], 1.8, .95, .2); [lead(m, 24 + i * .25, n, .25, .15 + .01 * i, None, False) for i, n in enumerate(('A4', 'B4', 'D5', 'E5', 'F#5', 'A5', 'B5', 'D6'))]
    # D the band: VI – VII – v – i
    def ride(b0, prog, L=2, g=.30):
        for i, r in enumerate(prog):
            b = b0 + i * L; rg(m, b, r, .72, 1., 0, g); [rg(m, b + .75 + .25 * j, r, .24, .85, .06, g * .85) for j in range(int((L - .75) / .25 + .01))]; [bass(m, b + .5 * j, r if S.midi(r) < 41 else up(r, -12), .48, .34) for j in range(int(L * 2))]
    ride(26, ['C3', 'D3', 'B2', 'E2']); [lead(m, 26 + b, n, d, .25, 2 if b in (2, 6) else None) for b, n, d in HOOK]; chord(m, 26, 'violins', ['E5', 'G4'], 1.95, .8, .13); chord(m, 28, 'violins', ['F#5', 'A4'], 1.95, .8, .13); chord(m, 30, 'violins', ['F#5', 'B4'], 1.95, .8, .13); chord(m, 32, 'violins', ['G5', 'B4'], 1.9, .8, .13)
    [rg(m, 34 + .25 * i, 'E2', .24, 1., .05, .3) for i in range(4)]; rg(m, 35, 'E2', .8, 1., 0, .36); bass(m, 35, 'E1', .8); chord(m, 35.8, 'violins_trem', ['D#6', 'E6'], 3.0, .5, .10, 0, .4, .9, .02)
    rg(m, 39, 'E2', 1.5, 1., 0, .36); bass(m, 39, 'E1', 1.4); chord(m, 39, 'trumpet', ['B4', 'E5', 'G5'], 1.2, .95, .2); m(40.5, S.note('trombone', 'C#3', .5, vel=.7), .2, 0, .3)
    # E barrage: up the neck
    for i, r in enumerate(('E2', 'F2', 'G2', 'A2', 'B2')): [rg(m, 42 + i + .25 * j, r, .24, 1., .07, .27) for j in range(4)]; bass(m, 42 + i, up(r, -12) if i else 'E1', .95, .42); [lead(m, 42 + i + .25 * j, n, .25, .19, None, False) for j, n in enumerate([up(r, k) for k in (36, 31, 28, 31)])]; chord(m, 42 + i, 'trumpet_stac', [up(r, 31), up(r, 24)], .4, .95, .22)
    rg(m, 48, 'C2', 1.4, 1., 0, .38); bass(m, 48, 'C2', 1.4, .5); chord(m, 48, 'horn', ['C3', 'G3', 'E4'], 1.2, .95, .24); [lead(m, 49.25 + i * .125, n, .125, .2, None, False) for i, n in enumerate(('E5', 'G5', 'B5', 'D6', 'E6', 'G6'))]
    # F sky: one chord per clash
    for i, (r, n, hi) in enumerate((('C3', 'G5', 'E4'), ('D3', 'A5', 'F#4'), ('B2', 'B5', 'F#4'), ('E2', 'D6', 'G4'))): b = 50 + i; rg(m, b, r, .5, 1., 0, .33); rg(m, b + .5, r, .24, .9, .06, .28); rg(m, b + .75, r, .24, .9, .06, .28); bass(m, b, r if i == 3 else up(r, -12), .9, .42); lead(m, b, n, 1, .25, 2); chord(m, b, 'trumpet', [up(n, -12), hi], .8, .95, .17)
    rg(m, 54, 'E2', 1.9, 1., 0, .36); bass(m, 54, 'E1', 1.9, .5); lead(m, 54, 'E6', 1.9, .24, 3, True, True); chord(m, 54, 'violins_trem', ['B5', 'E6'], 1.9, .9, .18); chord(m, 54, 'trombone', ['E2', 'B2'], 1.7, 1., .24)
    for b, r, n in ((56, 'C3', 'G5'), (56.5, 'C3', 'A5'), (57, 'D3', 'B5'), (57.5, 'D3', 'D6')): rg(m, b, r, .42, 1., 0, .33); bass(m, b, up(r, -12), .45, .42); lead(m, b, n, .5, .25, 2)
    # G the rock: half time, a semitone that will not go away
    for b, r, L in ((58, 'E2', 2), (60, 'F2', 1.5), (61.5, 'E2', 2), (63.5, 'F2', 1.4), (64.9, 'D#2', 1.05)): rg(m, b, r, L * .97, 1., 0, .30); bass(m, b, up(r, -12) if S.midi(r) - 12 >= 28 else r, L * .95, .5); chord(m, b, 'trombone', [r, up(r, 6)], L * .9, 1., .24); chord(m, b, 'tuba', [r], L * .9, .95, .28)
    chord(m, 58, 'violins_trem', ['E4', 'F4'], 3.4, .6, .16, .2, .4, .8); chord(m, 61.5, 'violins_trem', ['B4', 'C5', 'F5'], 4.4, .85, .17, .2, .4, .5)
    # H build
    for i in range(20): b = 66 + i * .25; r = up('E2', i // 4); rg(m, b, r, .24, .7 + .015 * i, .05, .16 + .008 * i); (i % 2 == 0) and bass(m, b, up(r, 0), .48, .3)
    for i in range(5): chord(m, 66 + i, 'violins_trem', [up('E4', i), up('B4', i), up('E5', i)], 1., .5 + .1 * i, .13 + .02 * i); chord(m, 66 + i, 'horn', [up('E3', i), up('B3', i)], .95, .6 + .09 * i, .14 + .02 * i)
    # I last chorus, up a step, everybody
    K = 2
    def big(b0, prog, L):
        for i, r in enumerate(prog): b = b0 + i * L; rg(m, b, r, L * .55, 1., 0, .34); [rg(m, b + L * .55 + .25 * j, r, .24, .9, .06, .28) for j in range(int(L * .45 / .25))]; [bass(m, b + .5 * j, up(r, -12) if S.midi(r) - 12 >= 28 else r, .48, .40) for j in range(int(L * 2))]
    big(72, ['D3', 'E3'], 2); [lead(m, 72 + b, up(n, K), d, .26, 2 if b in (2,) else None, True, True) for b, n, d in HOOK if b < 3.5]; [chord(m, 72 + b, 'trumpet', [up(n, K - 12), up(n, K - 16 if b < 2 else K - 17)], d, .95, .16) for b, n, d in HOOK if b < 3.5]; chord(m, 72, 'violins', ['F#5', 'A5', 'D6'], 1.95, .95, .15); chord(m, 74, 'violins', ['G#5', 'B5', 'E6'], 1.5, .95, .15); chord(m, 72, 'horn', ['D4', 'A4'], 1.9, .95, .16); chord(m, 74, 'horn', ['E4', 'B4'], 1.5, .95, .16)
    rg(m, 75.6, 'C#3', .35, 1., 0, .3); rg(m, 76.4, 'F#2', 1.6, 1., 0, .36); bass(m, 76.4, 'F#1', 1.6, .5); lead(m, 76.4, 'C#6', .6, .22, 3); chord(m, 76.4, 'trombone', ['F#2', 'C#3', 'F#3'], 1.6, 1., .26); chord(m, 77, 'violins_trem', ['F#5', 'G5', 'C6'], 1.1, .95, .2)
    # J light
    chord(m, 80, 'violins_trem', ['A5', 'C#6', 'E6'], 2.4, .8, .16, 0, .5, .8, .05); [m(80 + i * .16, P.pluck('harp', up('D5', k), 1.2, vel=.6), .13, -.5 + i / 15, .5) for i, k in enumerate((0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26, 28, 31))]
    rg(m, 82.5, 'D3', 1.7, 1., 0, .30); rg(m, 84.25, 'E3', 1.7, 1., 0, .30); bass(m, 82.5, 'D2', 1.7, .42); bass(m, 84.25, 'E1', 1.7, .42); [lead(m, 82.5 + b, up(n, K), d, .22) for b, n, d in ((.5, 'E5', .75), (1.25, 'G5', .5), (1.75, 'B5', 1.), (2.75, 'A5', .4))]
    chord(m, 82.5, 'horn', ['D4', 'F#4', 'A4'], 1.7, .95, .2); chord(m, 84.25, 'horn', ['E4', 'G#4', 'B4'], 1.7, .95, .2); chord(m, 82.5, 'trumpet', ['A4', 'D5'], 1.7, .9, .14); chord(m, 84.25, 'trumpet', ['B4', 'E5'], 1.7, .9, .14)
    y = m.out(.5, .5); return cut(y, [(10, 17.95), (36.3, 36.31), (71, 71.95), (75.95, 76.38), (78.12, 79.98), (86.2, 91.9)], .08)

def toy(_):   # the quiet side: heartbeat, music box, dread
    m = Bus(); S.seed(3); up = lambda n, k: S.name(S.midi(n) + k)
    [m(b, S.note('cellos_pizz', 'E2', .6, vel=.4), .30, 0, .3) for b in (10.5, 13.6, 14.5)]; m(12.5, P.pluck('music_box', 'D#5', 1.5, vel=.4), .10, .2, .5)
    for b, n in ((86, 'A5'), (86.5, 'C#6'), (87, 'E6'), (87.5, 'C#6'), (88, 'F#6'), (89, 'E6'), (90, 'C#6'), (90.75, 'B5'), (91.5, 'A5')): m(b, P.pluck('music_box', n, 2., vel=.6), .30, .15, .4)
    for b, n in ((86, 'A3'), (87, 'E4'), (88, 'D3'), (89, 'A3'), (90, 'E3'), (91, 'E4')): m(b, S.note('cellos_pizz', n, .5, vel=.5), .30, -.2, .3)
    for i, (b, n) in enumerate(((92.3, 'C#6'), (92.9, 'B5'), (93.6, 'G#5'))): m(b, P.pluck('music_box', S.midi(n) - .25 * (i + 1), 1.6, vel=.5 - .1 * i), .22, .15, .5)   # running down
    chord(m, 93.4, 'contrabass', ['E1', 'E2'], 6.4, .8, .36, 0, .35, .5, .03); chord(m, 94.6, 'violins_trem', ['B3', 'C4'], 5.3, .5, .19, .3, .4, 1.4, .02); chord(m, 95, 'trombone', ['E2', 'B2', 'F3'], 1.4, .9, .26, -.1, .4); chord(m, 96.9, 'trombone', ['E2', 'B2', 'F3'], 1.4, 1., .28, -.1, .4); chord(m, 98.4, 'violins_trem', ['F5', 'E5', 'B5'], 1.55, .8, .14, 0, .4, .5, .01)
    return m.out(.7, .4)

VOX = [('kneel', 4.4, .95, .08), ('little', 6.4, .85, .08), ('lizard', 7.6, 1.0, .14), ('lizard_q', 12.7, .62, .12), ('im', 18.05, 1.05, .30), ('a', 20.05, 1.05, .30), ('dinosaur', 22.1, 1.15, .40), ('what', 40.6, .95, .2), ('extinct', 61.4, 1.2, .10), ('jurassic', 67, .95, .30), ('chomp', 72.05, 1.2, .40), ('dino_soft', 90, .60, .12), ('hey', 95.3, .95, .10), ('lizard2', 96.9, 1.0, .16)]
def voice(_):
    v = Bus()
    for n, b, g, w in VOX: x, _r = sf.read(f'{PROJ}/audio/vox/{n}.wav'); v(b, x, g, 0, w)
    return v.out(.3, .4)

def env(x, a=.004, r=.12):   # cheap peak follower: fast up, slow down
    e = maximum_filter1d(np.abs(x).max(1), int(2 * a * SR) + 1); k = 256; e = e[:len(e) // k * k].reshape(-1, k).max(1); c = np.exp(-k / SR / r); o = np.zeros(len(e)); y = 0.
    for i, q in enumerate(e): y = max(q, y * c); o[i] = y
    return np.interp(np.arange(len(x)), np.arange(len(o)) * k + k / 2, o)
def duck(x, key, thr, depth, r=.18): e = env(key, .01, r); return x * (1 - depth * np.clip((e - thr) / (thr * 3), 0, 1))[:, None]
def glue(x, thr, ratio=2.5): e = uniform_filter1d(env(x, .003, .1), 480); return x * np.where(e > thr, (thr * (e / thr) ** (1 / ratio)) / np.maximum(e, 1e-9), 1)[:, None]
def limit(x, c=.89): n = 240; p = maximum_filter1d(np.abs(x).max(1), 2 * n + 1); g = uniform_filter1d(np.minimum(1, c / np.maximum(p, 1e-9)), n); return x * g[:, None]

if __name__ == '__main__':
    S.ensure(['electric_guitar', 'electric_bass', 'drum_kit', 'gran_cassa', 'toms', 'gong', 'trombone', 'trumpet', 'trumpet_stac', 'horn', 'tuba', 'violins', 'violins_trem', 'contrabass', 'cellos_pizz']) if hasattr(S, 'ensure') else None
    jobs = dict(sfx=sfx, drums=drums, band=band, toy=toy, voice=voice)
    with get_context('fork').Pool(3) as p: R = {k: p.apply_async(f, (0,)) for k, f in jobs.items()}; T = {k: r.get() for k, r in R.items()}
    G = dict(sfx=.80, drums=1.55, band=.74, toy=2.9, voice=1.1); T = {k: x * G[k] for k, x in T.items()}
    T['band'] = duck(T['band'], T['drums'], .25, .18, .07); T['band'] = duck(T['band'], T['sfx'], .45, .30); T['drums'] = duck(T['drums'], T['sfx'], .55, .20)
    for k in ('band', 'drums', 'sfx', 'toy'): T[k] = duck(T[k], T['voice'], .10, dict(band=.60, drums=.55, sfx=.62, toy=.25)[k], .22)
    if '--stems' in sys.argv: [sf.write(f'{PROJ}/out/stem_{k}.wav', x.astype(np.float32), SR) for k, x in T.items()]
    y = sum(T.values()); y = np.stack([hp(y[:, c], 32) for c in (0, 1)], 1); eq = lambda v: v - .50 * lp(v, 115, 1) + .55 * bp(v, 900, 5200, 1) + .35 * hp(v, 7000, 1); y = glue(np.stack([eq(y[:, c]) for c in (0, 1)], 1), .40)   # tuned for phone speakers: less sub, more bite
    y = limit(sat(y * 1.05, .9) * .98)
    k = int(.004 * SR); y[-k:] *= np.linspace(1, 0, k)[:, None]; os.makedirs(f'{PROJ}/out', exist_ok=True); sf.write(f'{PROJ}/out/mix.wav', y.astype(np.float32), SR); print('mix.wav', y.shape, 'peak %.2f' % np.abs(y).max())
