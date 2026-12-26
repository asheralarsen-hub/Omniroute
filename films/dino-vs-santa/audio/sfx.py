#!/usr/bin/env python3
"""Every sound effect, synthesised from noise and oscillators.   usage: sfx.py <outdir>  -> s_<name>_<variant>.wav (stereo)"""
import sys, os, numpy as np, soundfile as sf
from numba import njit
from scipy.signal import butter, sosfilt, fftconvolve
SR = 48000; TAU = 2 * np.pi
@njit(cache=True)
def svf(x, f, q, mode):      # state-variable filter with a per-sample cutoff
    y = np.empty_like(x); a = b = 0.0
    for i in range(len(x)):
        g = np.tan(np.pi * min(f[i], 20000.) / 48000.); k = 1 / q; d = 1 / (1 + g * (g + k)); h = (x[i] - (g + k) * a - b) * d; bp = g * h + a; a = g * h + bp; lp = g * bp + b; b = g * bp + lp; y[i] = lp if mode == 0 else (bp if mode == 1 else h)
    return y
class S:
    def __init__(s, seed): s.r = np.random.default_rng(seed)
    def T(s, d): return np.arange(int(d * SR)) / SR
    def nz(s, d): return s.r.standard_normal(int(d * SR)) * .35
    def env(s, d, *pts):        # piecewise-linear (t, v)
        t = s.T(d); return np.interp(t, [p[0] for p in pts], [p[1] for p in pts])
    def dec(s, d, tau, a=.002): t = s.T(d); return np.minimum(1, t / a) * np.exp(-t / tau)
    def osc(s, f, kind='sin'): p = np.cumsum(f) / SR; return np.sin(TAU * p) if kind == 'sin' else (2 * (p % 1) - 1 if kind == 'saw' else np.sign(np.sin(TAU * p)) if kind == 'sq' else 2 * np.abs(2 * (p % 1) - 1) - 1)
    def swp(s, d, f0, f1, c=6): t = s.T(d); return f1 + (f0 - f1) * np.exp(-t * c)
    def f(s, x, fc, q=.8, m='lp'): fc = np.full(len(x), float(fc)) if np.isscalar(fc) else fc; return svf(x, fc, q, dict(lp=0, bp=1, hp=2)[m])
    def cr(s, d, dens, tau=.004): # crackle: random grains
        n = int(d * SR); y = np.zeros(n); k = s.r.random(n) < dens / SR; y[k] = s.r.uniform(-1, 1, k.sum()); return np.convolve(y, np.exp(-np.arange(int(tau * 6 * SR)) / SR / tau) * s.r.standard_normal(int(tau * 6 * SR)), 'same')
    # ---- building blocks
    def boom(s, d, f0=110, f1=32, tau=.5, dirt=3., deb=.5, bright=2600):
        t = s.T(d); sub = np.sin(TAU * np.cumsum(s.swp(d, f0, f1, 9)) / SR) * s.dec(d, tau); body = s.f(s.nz(d), 80 + bright * np.exp(-t * 5 / max(tau, .1)), .9) * s.dec(d, tau * .9) * 2.4; clk = s.f(s.nz(d), 1800, .7, 'hp') * s.dec(d, .018) * 1.2
        y = np.tanh((sub * 1.3 + body + clk) * dirt) * s.dec(d, tau * 1.8); return y + deb * s.f(s.cr(d, 90), 2600, .7) * s.dec(d, tau * 1.4, .08) * .8
    def whoosh(s, d, lo, hi, pk=.45, q=1.4, m='bp'): e = np.interp(s.T(d) / d, [0, pk, 1], [0, 1, 0]) ; fc = lo * (hi / lo) ** e; return s.f(s.nz(d), fc, q, m) * e ** 1.6 * 2.6
    def punch(s, d=.35, f0=190, f1=48, tau=.09, sn=1., dirt=3.): return np.tanh((np.sin(TAU * np.cumsum(s.swp(d, f0, f1, 26)) / SR) * s.dec(d, tau) * 1.5 + s.f(s.nz(d), 1500 + 3000 * np.exp(-s.T(d) * 60), 1.) * s.dec(d, tau * .5) * 1.8 * sn + s.f(s.nz(d), 3200, .8, 'hp') * s.dec(d, .008) * sn) * dirt)
    def bell(s, d, f, tau, ps=((1, 1), (2.0, .6), (2.76, .5), (4.07, .3), (5.4, .25))): t = s.T(d); return sum(a * np.sin(TAU * f * p * t + p) * np.exp(-t / (tau / p ** .7)) for p, a in ps) * np.minimum(1, t / .001)
    def form(s, x, fs, q=6): return sum(s.f(x, f, q, 'bp') * a for f, a in fs)
    def roar(s, d, f0, f1, fs, grit=.5): t = s.T(d); f = np.interp(t / d, [0, .18, .7, 1], [f0 * .8, f1, f1 * .96, f0 * .7]) * (1 + .03 * np.sin(TAU * 27 * t) + .02 * s.f(s.nz(d), 30, .7)); src = s.osc(f, 'saw') * .7 + s.osc(f * .5, 'saw') * .5 + s.nz(d) * grit * 2; return np.tanh(s.form(src, fs, 3.5) * 3.2 * (1 + .4 * np.sin(TAU * 31 * t))) * np.interp(t / d, [0, .06, .7, 1], [0, 1, .85, 0])
def mixl(*a):
    n = max(int(o * SR) + len(x) for o, x in a); y = np.zeros(n)
    for o, x in a: i = int(o * SR); y[i:i + len(x)] += x
    return y
def room(s, x, d, tau, lp=5000, wet=.3):  # stereo tail
    n = int(d * SR); t = np.arange(n) / SR; o = np.zeros((len(x) + n, 2))
    for c in (0, 1): ir = s.r.standard_normal(n) * np.exp(-t / tau); ir = s.f(ir, 400 + lp * np.exp(-t / tau), .7); ir /= np.sqrt((ir ** 2).sum()); o[:len(x) + n - 1, c] = fftconvolve(x, ir) * wet
    o[:len(x)] += x[:, None]; return o
DF = ((700, 1), (1250, .8), (2600, .5)); 
def bank(s, name):
    r = s.r; u = r.uniform
    if name == 'wind': d = 6.5; return np.stack([s.f(s.nz(d), 420 + 260 * np.sin(TAU * .22 * s.T(d) + p) + 90 * np.sin(TAU * .7 * s.T(d) + 2 * p), 2.2, 'bp') * (1 + .4 * np.sin(TAU * .3 * s.T(d) + p)) for p in (0, 1.3)], 1) * s.env(d, (0, 0), (1.2, 1), (4.8, 1), (6.5, 0))[:, None]
    if name == 'ashwind': d = 9; return np.stack([(s.f(s.nz(d), 260 + 130 * np.sin(TAU * .17 * s.T(d) + p), 3, 'bp') + .25 * s.f(s.nz(d), 1100 + 300 * np.sin(TAU * .31 * s.T(d) + p), 8, 'bp')) * (1 + .5 * np.sin(TAU * .21 * s.T(d) + p)) for p in (0, 1.7)], 1) * s.env(d, (0, 0), (1, 1), (7.4, 1), (9, 0))[:, None]
    if name == 'ripwind': d = 3; return room(s, s.f(s.nz(d), 500 + 1600 * np.abs(np.sin(TAU * 1.3 * s.T(d))), 2, 'bp') * s.env(d, (0, 0), (.3, 1), (2.4, .9), (3, 0)), 1, .4)
    if name == 'sparkle': return room(s, mixl(*[(j * .055 + u(0, .02), s.bell(.9, 2100 * 2 ** (r.integers(0, 15) / 12), .25) * u(.4, 1)) for j in range(13)]), 1.4, .5, 9000, .5)
    if name == 'twinkle': return room(s, mixl((0, s.bell(1.8, 3520, .7)), (.09, s.bell(1.8, 5274, .6) * .6), (0, s.f(s.nz(.5), 8000, 1, 'hp') * s.dec(.5, .08) * .4)), 2, .8, 9000, .6)
    if name == 'chime': return room(s, mixl(*[(j * .085, s.bell(1.6, 784 * 2 ** (p / 12), .7)) for j, p in enumerate((0, 4, 7, 12, 16))]), 1.6, .6, 8000, .5)
    if name == 'bells': return room(s, mixl(*[(j / 6 + u(0, .012), sum(s.f(s.nz(.12), f, 22, 'bp') for f in (5200, 6900, 8300)) * s.dec(.12, .035) * (1.6 if j % 2 == 0 else .9)) for j in range(18)]), .6, .2, 9000, .3)
    if name == 'jump': d = .28; return s.osc(s.env(d, (0, 210), (.2, 620), (.28, 660)), 'tri') * s.dec(d, .10) * .7 + s.whoosh(d, 500, 1900) * .5
    if name == 'land': return s.f(s.nz(.22), 900, .8) * s.dec(.22, .045) * 2.2 + s.punch(.22, 120, 55, .05, .2, 1.4) * .7
    if name == 'landBig': return room(s, s.boom(.9, 120, 38, .2, 2, .35, 1500), .6, .2, 2000, .3)
    if name == 'step': return s.f(s.nz(.14), 1300 * u(.8, 1.2), .9) * s.dec(.14, .026) * 1.8 + np.sin(TAU * 90 * s.T(.14)) * s.dec(.14, .03) * .8
    if name == 'stepS': return s.f(s.nz(.10), 2200 * u(.8, 1.25), 1.1, 'bp') * s.dec(.10, .018) * 2.4
    if name == 'skid': d = .9; return s.f(s.nz(d), s.env(d, (0, 3200), (.9, 700)), 2.2, 'bp') * s.env(d, (0, 0), (.04, 1), (.9, 0)) * 2
    if name == 'whoosh': return s.whoosh(.36, 350, 2600 * u(.85, 1.2))
    if name == 'whooshBig': return room(s, s.whoosh(.95, 120, 1700) + s.whoosh(.95, 60, 380, .5, .9) * 1.4, .6, .2, 3000, .25)
    if name == 'creep': return room(s, mixl(*[(j * .27, s.f(s.osc(s.swp(.2, 330, 190 + 20 * j, 14), 'tri') * s.dec(.2, .05), 1600)) for j in range(4)]), .5, .15, 3000, .3)
    if name == 'pop': return s.osc(s.swp(.12, 380, 1250, -8)[:int(.12 * SR)] if False else s.env(.12, (0, 420), (.05, 1300), (.12, 1400))) * s.dec(.12, .028)
    if name == 'sting': d = 1.5; t = s.T(d); return room(s, sum(s.osc(np.full(len(t), f) * (1 + .006 * np.sin(TAU * 6.5 * t)), 'saw') for f in (311, 330, 466, 494)) * .22 * s.dec(d, .42, .008), 1.2, .5, 5000, .5)
    if name == 'gulp': return np.sin(TAU * np.cumsum(s.env(.24, (0, 230), (.07, 120), (.16, 330), (.24, 300))) / SR) * s.env(.24, (0, 0), (.02, 1), (.09, .5), (.15, 1), (.24, 0)) + s.f(s.nz(.24), 700, 4, 'bp') * s.dec(.24, .06) * .5
    if name == 'heart': b = lambda f, a: np.tanh(np.sin(TAU * np.cumsum(s.swp(.3, f * 1.7, f, 22)) / SR) * s.dec(.3, .09, .004) * 2.2) * a; return room(s, mixl((0, b(52, 1)), (.2, b(46, .72))), .6, .2, 400, .35)
    if name == 'corrupt': d = 2.5; t = s.T(d); x = s.f(s.osc(s.env(d, (0, 48), (2.1, 130), (2.5, 34)), 'saw') + s.osc(s.env(d, (0, 51), (2.1, 139), (2.5, 35)), 'saw') + s.nz(d) * 1.4, 260 + 2000 * (t / d) ** 2 * (1 + .6 * np.sin(TAU * (3 + 9 * t / d) * t)), 4.5); bub = mixl(*[(u(0, 2.1), s.osc(s.env(.09, (0, u(180, 500)), (.09, u(600, 1300)))) * s.dec(.09, .03) * .7) for _ in range(34)]); return room(s, np.tanh(mixl((0, x * s.env(d, (0, .1), (2.1, 1), (2.5, 0))), (0, bub)) * 1.5), 1.2, .4, 3000, .35)
    if name in ('boom', 'boomBig', 'boomS', 'nuke'):
        a = dict(boomS=(.7, 170, 46, .16, 2.6, .5, 3400), boom=(1.5, 130, 36, .36, 3, .8, 2800), boomBig=(2.6, 115, 29, .62, 3.4, 1, 3000), nuke=(6.5, 95, 24, 1.7, 4, 1.2, 3600))[name]; x = s.boom(*a); L = dict(boomS=(.5, .15), boom=(1.2, .4), boomBig=(2.2, .7), nuke=(3.5, 1.2))[name]
        if name == 'nuke': d = 6.5; x += np.tanh(s.f(s.nz(d), 70 + 900 * np.exp(-s.T(d) * .8), .9) * 5) * s.env(d, (0, 0), (.25, .9), (2.5, .55), (6.5, 0)) * .8
        return room(s, x, *L, 2600, .45)
    if name == 'zap': d = .5; t = s.T(d); return s.f((s.osc(np.interp(t, np.linspace(0, d, 40), u(90, 1600, 40)), 'saw') * .6 + s.nz(d) * 2) * (s.r.random(len(t) // 240 + 1)[np.arange(len(t)) // 240] > .35), 2600, 1.2, 'bp') * s.dec(d, .2) * 2.4
    if name == 'rumble': d = 3.6; return np.stack([np.tanh(s.f(s.nz(d), 95 + 30 * np.sin(TAU * 1.7 * s.T(d) + p), 1.1) * 9 + s.f(s.cr(d, 26, .012), 500) * 1.2) * s.env(d, (0, 0), (.4, 1), (2.4, .8), (3.6, 0)) for p in (0, 1)], 1)
    if name == 'choirhit': d = 2.2; t = s.T(d); return room(s, sum(s.form(s.osc(np.full(len(t), 98 * 2 ** (p / 12) * (1 + e)) * (1 + .005 * np.sin(TAU * (4.6 + e * 40) * t)), 'saw'), ((650, 1), (1080, .7), (2700, .25)), 5) for p in (0, 7, 12, 15, 24) for e in (-.004, .005)) * s.dec(d, .7, .015) * .7 + s.boom(d, 90, 36, .3, 2, 0, 900) * .5, 2, .8, 4000, .7)
    if name == 'tick': return s.bell(.12, 2300, .03) + s.f(s.nz(.12), 4000, 1, 'hp') * s.dec(.12, .004)
    if name == 'roar': d = 1.9; return room(s, s.roar(d, 150, 262, ((620, 1.2), (1180, 1), (2500, .6), (3500, .3))), .9, .3, 4000, .35)
    if name == 'hitS': return s.punch(.2, 230 * u(.85, 1.2), 70, .05, 1, 2.6) * .8
    if name == 'hitM': return s.punch(.32, 200 * u(.85, 1.15), 52, .085, 1.1, 3.2)
    if name == 'hitL': return room(s, s.punch(.55, 190 * u(.9, 1.1), 40, .16, 1.3, 4) + s.f(s.cr(.55, 160), 3500, .8) * s.dec(.55, .12) * .5, .6, .16, 3500, .3)
    if name == 'clang': return room(s, s.bell(1.6, 620, .5, ((1, 1), (1.51, .8), (2.31, .8), (3.17, .7), (4.33, .5), (5.9, .4))) * .8 + s.punch(1.6, 300, 80, .04, 1, 2) * .6, 1, .35, 7000, .35)
    if name == 'charge': d = 1.3; t = s.T(d); x = s.osc(s.env(d, (0, 110), (1.25, 940), (1.3, 960)), 'saw') * .4 + s.osc(s.env(d, (0, 111), (1.25, 951), (1.3, 970)), 'saw') * .4; return room(s, s.f(x + s.nz(d), 300 + 5200 * (t / d) ** 2, 2.6) * (1 + .5 * np.sin(TAU * (8 + 22 * t / d) * t)) * s.env(d, (0, 0), (1.1, 1), (1.3, 0)), .5, .2, 5000, .3)
    if name == 'wood': return room(s, s.punch(.4, 420, 130, .05, 1.2, 3) + s.f(s.cr(.6, 220, .003), 2800, .9)[:int(.4 * SR)] * s.dec(.4, .12) * 1.2, .5, .14, 4000, .25)
    if name == 'bat': return room(s, s.bell(.7, 880, .12, ((1, 1), (1.9, .6), (3.3, .5))) + s.punch(.7, 260, 60, .08, 1.2, 4), .7, .2, 5000, .3)
    if name == 'spin': d = .95; t = s.T(d); return s.f(s.nz(d), 900 + 700 * np.sin(TAU * 11 * t), 2, 'bp') * (1 + .8 * np.sin(TAU * 11 * t)) * s.env(d, (0, .2), (.8, 1), (.95, 0)) * 1.6
    if name == 'gatling': d = 3.1; return room(s, mixl(*[(tt, s.punch(.16, 230 * u(.8, 1.3), 75, .035, 1, 2.6) * u(.5, .85)) for tt in np.arange(.05, 2.95, 1 / 22)], (0, s.f(s.nz(d), 1500, 1.2, 'bp') * (1 + np.sin(TAU * 22 * s.T(d))) * .55 * s.env(d, (0, 0), (.2, 1), (2.9, 1), (3.1, 0)))), .5, .14, 4000, .25)
    if name == 'stop': return s.f(s.nz(.4), s.env(.4, (0, 5200), (.4, 160)), 1.6, 'bp') * s.dec(.4, .13) * 2.4
    if name == 'slash': d = .8; return room(s, s.f(s.nz(d), s.env(d, (0, 9000), (.12, 6000), (.8, 1800)), 1.4, 'bp') * s.dec(d, .14, .001) * 2.6 + s.bell(d, 3300, .22, ((1, .6), (1.47, .5), (2.09, .4))) * .5 + s.punch(d, 240, 60, .06, .6, 2) * .6, 1, .35, 8000, .4)
    if name == 'slowmo': d = 1.6; t = s.T(d); return room(s, np.sin(TAU * np.cumsum(s.env(d, (0, 190), (.5, 48), (1.6, 34))) / SR) * s.dec(d, .7, .01) * 1.1 + s.f(s.nz(d), s.env(d, (0, 2600), (.6, 200), (1.6, 120)), 1.6, 'bp') * s.dec(d, .5) * 1.4, 1.5, .6, 1500, .5)
    if name == 'crack': return room(s, np.tanh(mixl((0, s.f(s.nz(.5), 2600, .9) * s.dec(.5, .05) * 3), (.05, s.cr(1.1, 170, .005) * s.dec(1.1, .35) * 1.6), (0, s.punch(.5, 160, 40, .12, .5, 3)))), 1, .35, 4000, .35)
    if name == 'riser': d = 2.4; t = s.T(d); return np.stack([s.f(s.nz(d) * 1.4 + s.osc(s.env(d, (0, 90 + p), (d, 720 + 8 * p)), 'saw') * .4, 240 * (34 ** (t / d)), 2, 'bp') * (t / d) ** 2 * np.where(t > d - .03, (d - t) / .03, 1) * 2.4 for p in (0, 2)], 1)
    if name == 'meteors': d = 4.2; x = mixl(*[(u(0, 3), (lambda q: s.osc(s.env(q, (0, u(900, 1500)), (q, u(180, 320))), 'sin') * s.env(q, (0, 0), (q * .7, 1), (q, 0)) * .25 + s.whoosh(q, 160, 1100, .75, 1.1) * .7)(u(.9, 1.3))) for _ in range(9)]); return room(s, x, 1.4, .5, 3000, .5)
    if name == 'meteorBig': d = 2.4; t = s.T(d); return room(s, np.tanh(s.f(s.nz(d), 90 + 900 * (t / d) ** 2, 1) * 5) * s.env(d, (0, 0), (1.9, 1), (2.4, 0)) + s.osc(s.env(d, (0, 620), (2.4, 120))) * s.env(d, (0, 0), (1.6, .3), (2.4, 0)), 1, .4, 2500, .4)
    if name == 'steam': return s.f(s.nz(1.3), 3600, .8, 'hp') * s.env(1.3, (0, 0), (.05, 1), (.4, .6), (1.3, 0)) * .9
    if name == 'inhale': d = .85; return s.form(s.nz(d) * 2, ((900, 1), (2100, .8), (3600, .5)), 2.5) * s.env(d, (0, .1), (.72, 1), (.85, 0)) * 1.3
    if name == 'inflate': d = .55; t = s.T(d); return room(s, np.tanh(s.osc(s.env(d, (0, 75), (.4, 210), (.55, 190)) * (1 + .1 * np.sin(TAU * 34 * t)), 'saw') * .5 * s.env(d, (0, 0), (.05, 1), (.4, .9), (.55, 0)) + s.whoosh(d, 160, 900, .6, 1) * .8 + s.punch(d, 90, 40, .12, .1, 1.5) * .7), .6, .2, 2500, .3)
    if name == 'jet': d = 1.6; t = s.T(d); return room(s, np.tanh(s.f(s.nz(d), 260 + 2600 * np.minimum(1, t * 3), .9, 'bp') * 4) * s.env(d, (0, 0), (.08, 1), (1.0, .8), (1.6, 0)) + s.boom(d, 100, 30, .3, 2, 0, 1200) * .6, .8, .3, 4000, .35)
    if name == 'beam': d = 2.0; t = s.T(d); return room(s, np.tanh((s.osc(np.full(len(t), 55.) * (1 + .02 * np.sin(TAU * 13 * t)), 'saw') + s.osc(np.full(len(t), 82.9), 'saw') * .7 + s.f(s.nz(d), 2300, 1.5, 'bp') * 2.4 * (1 + .6 * np.sin(TAU * 29 * t))) * 1.1) * s.env(d, (0, 0), (.06, 1), (1.6, .85), (2, 0)) * .8, .9, .3, 4000, .3)
    if name == 'space': d = 2.9; t = s.T(d); return np.stack([(np.sin(TAU * 41 * t) * .8 + np.sin(TAU * (61.5 + p) * t) * .5 + s.f(s.nz(d), 180, 2) * .8) * s.env(d, (0, 0), (.3, 1), (2.3, .8), (2.9, 0)) for p in (0, .7)], 1)
    if name == 'stretch': d = 1.1; t = s.T(d); return s.f(s.osc(s.env(d, (0, 140), (1.1, 330)) * (1 + .06 * np.sin(TAU * 19 * t)), 'saw'), 900, 5, 'bp') * s.env(d, (0, 0), (.1, 1), (.9, 1), (1.1, 0)) * .8
    if name == 'titan': d = 3.8; return room(s, s.roar(d, 38, 56, ((210, 1.4), (420, 1), (900, .6), (1700, .3)), .8) + s.boom(d, 70, 24, 1.1, 3, .8, 900) * .7, 2.4, .9, 1500, .5)
    if name == 'birds': return room(s, mixl(*[(b + j * .13, s.osc(s.env(.09, (0, u(3100, 4200)), (.045, u(4300, 5600)), (.09, u(3000, 4000)))) * s.env(.09, (0, 0), (.02, 1), (.09, 0)) * a) for b, k, a in ((.3, 4, .5), (1.4, 3, .35), (2.2, 6, .5), (3.5, 4, .3)) for j in range(k)]), 1, .35, 7000, .4)
    if name == 'paper': return mixl(*[(j * .1 + u(0, .05), s.f(s.nz(.22), u(2600, 5600), 1.3, 'bp') * s.env(.22, (0, 0), (.03, 1), (.22, 0)) * u(.7, 1.4)) for j in range(7)])
    if name == 'slurp': d = 1.7; t = s.T(d); return s.f(s.nz(d) * 1.6 + s.cr(d, 420, .003) * .8, s.env(d, (0, 700), (1.2, 1700), (1.7, 2500)) * (1 + .25 * np.sin(TAU * 17 * t)), 5, 'bp') * s.env(d, (0, 0), (.1, 1), (1.3, .9), (1.7, 0)) * (1 + .6 * np.sin(TAU * 23 * t))
    raise KeyError(name)
VAR = dict(hitS=8, hitM=8, hitL=6, stepS=6, step=4, whoosh=4, boom=5, boomS=5, land=3, jump=3, boomBig=3, rumble=2)
NAMES = 'wind sparkle bells jump land landBig whoosh whooshBig creep pop sting gulp heart corrupt boom boomS boomBig nuke zap rumble choirhit tick roar hitS hitM hitL clang charge step stepS wood bat skid spin gatling stop slash slowmo crack riser meteors meteorBig ashwind steam inhale inflate jet beam space ripwind stretch titan twinkle birds paper chime slurp'.split()
if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else '../out/audio'; os.makedirs(out, exist_ok=True); bad = []
    for name in (sys.argv[2].split(',') if len(sys.argv) > 2 else NAMES):
        for v in range(VAR.get(name, 1)):
            s = S(sum(map(ord, name)) * 31 + v); y = np.asarray(bank(s, name), float); y = np.stack([y, y], 1) if y.ndim == 1 else y; pk = np.abs(y).max()
            if not np.isfinite(pk) or pk < 1e-4: bad.append(name); continue
            y = y / pk * .9; k = min(240, len(y)); y[-k:] *= np.linspace(1, 0, k)[:, None]; sf.write(f'{out}/s_{name}_{v}.wav', y.astype('f4'), SR, subtype='FLOAT')
        if v == 0 or v == VAR.get(name, 1) - 1: print(f'{name}:{len(y) / SR:.2f}s/{20 * np.log10(np.sqrt((y ** 2).mean()) + 1e-9):.0f}dB', end='  ')
    print('\nBAD', bad)
