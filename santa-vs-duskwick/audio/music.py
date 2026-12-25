"""Score, 180 BPM in 3/4: bar = 1 s, beat = 1/3 s. Original arrangement of public-domain melodies
(Shchedryk, Leontovych 1916; Silent Night, Gruber 1818; Jingle Bells, Pierpont 1857).
usage: music.py <part 0-3>  -> out/stems/music<part>.npy"""
import os, sys; LIB = os.environ.get('LIB', os.path.expanduser('~/lemo-opuscar')); sys.path.insert(0, LIB); os.chdir(LIB)
import numpy as np
from core.audio import sampler as S, pluck as P
from core.audio.sfx import SR, add, lp, hp, bp, noise
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, '..', 'out', 'stems')
PART = int(sys.argv[1]); LIM = [(0, 42), (42, 76), (76, 132), (132, 180)][PART]; B = 1 / 3
E, X = [], []   # sampler events, (time, mono, gain, pan)
on = lambda t: LIM[0] <= t < LIM[1]
def n(t, i, p, d, v=.7, pan=0, g=1, **k):
    if on(t): E.append(dict(t=t - LIM[0], inst=i, pitch=p, dur=d, vel=min(1, v), pan=pan, gain=g, **k))
def x(t, s, g=1, pan=0):
    if on(t): X.append((t - LIM[0], s() if callable(s) else s, g, pan))
m = S.midi
def ch(t, i, ps, d, v=.6, pan=0, g=1, **k):
    for p in ps: n(t, i, p, d, v, pan, g / len(ps) ** .4, **k)
def cell(t, i, top, v=.6, pan=0, g=1, d=.26, maj=False):   # the four-note bell cell
    a = m(top); lo = a - (4 if maj else 3)
    for q, p, l in [(0, a, 1), (1, a - 1, .5), (1.5, a, .5), (2, lo, 1)]: n(t + q * B, i, p, d * (1.15 if l == 1 else .7), v * (1.1 if q == 0 else .9), pan, g)
_g = {}
def gtr(root, d, mute=False):   # distorted power chord
    k = (root, round(d, 2), mute)
    if k not in _g:
        r = m(root); s = sum(P.pluck('acoustic_guitar', r + o, d + .1, .9, t60=.25 if mute else 5, damp=.45 if mute else .1)[:int((d + .1) * SR)] * a for o, a in [(0, 1), (7, .8), (12, .6)])
        s = np.tanh(hp(s, 90) * (9 if mute else 14)); s = lp(hp(s, 80), 4200, 3); s = s + .3 * bp(s, 1400, 2800); f = int(.03 * SR); s[-f:] *= np.linspace(1, 0, f); _g[k] = s * .3
    return _g[k]
def G(t, root, d, mute=False, g=1):
    if on(t): s = gtr(root, d, mute); x(t, s, g, -.65); x(t + .011, s, g * .9, .65)
def kick(): tt = np.arange(int(.32 * SR)) / SR; return np.tanh(2.4 * np.sin(2 * np.pi * (48 * tt + 5.2 * (1 - np.exp(-tt * 34)))) * np.exp(-tt * 11)) * .8
def snr(): tt = np.arange(int(.3 * SR)) / SR; return (np.sin(2 * np.pi * 190 * tt) * np.exp(-tt * 26) * .7 + hp(noise(.3), 1400) * np.exp(-tt * 15) * .34)
KK, SN = kick(), snr()
def beat(t, big=0, fill=0):   # driving 3/4
    x(t, KK, .9); x(t + B, SN, .55); x(t + 1.5 * B, KK, .6); x(t + 2 * B, SN, .62); x(t + 2.5 * B, KK, .55); n(t, 'bass_drum', None, 1, .8, 0, .7)
    if big: n(t, 'crash', None, 2, .75, .2, .55)
    if fill:
        for j in range(6): x(t + j * B / 2, SN, .35 + j * .09)
        n(t + 2 * B, 'timpani', 'D3', .3, .8); n(t + 2.5 * B, 'timpani', 'G2', .4, .9)
def choir(t, ps, d, v=.5):
    if not on(t): return
    tt = np.arange(int(d * SR)) / SR; s = np.zeros_like(tt); r = np.random.default_rng(int(t * 10))
    for p in ps:
        for k in range(4): f = S.hz(p) * 2 ** (r.uniform(-.12, .12) / 12); ph = 2 * np.pi * (f * tt + .0035 * f / 5 * np.sin(2 * np.pi * r.uniform(4.6, 5.6) * tt + r.uniform(0, 6))); s += (2 * ((ph / 2 / np.pi) % 1) - 1)
    s = bp(s, 560, 900) * 1.0 + bp(s, 1000, 1300) * .7 + bp(s, 2500, 3200) * .22 + lp(s, 400) * .25; e = np.minimum(1, tt / .16) * np.minimum(1, (d - tt) / .25); s = s / max(1e-6, np.abs(s).max()) * e * v; x(t, s, .75, -.35); x(t + .017, s, .75, .35)
def box(t, p, v=.6, g=1): x(t, lambda: P.pluck('music_box', p, 2.2, v), .6 * g, .1)
def tr(t, p, d, v=.5, g=1): n(t, 'violins_trem', p, d, v, -.3, g)
def hitall(t, root='G', q='m', d=1.2, v=.95):
    r = m(root + '2'); th = 3 if q == 'm' else 4
    ch(t, 'trombone', [r, r + 7], d, v, .3); ch(t, 'horn', [r + 12, r + 12 + th, r + 19], d, v, -.3); ch(t, 'trumpet', [r + 24, r + 24 + th, r + 31], d, v, .15, .8); ch(t, 'violins', [r + 36, r + 31], d, v, -.4, .8); n(t, 'contrabass', r, d, v); n(t, 'timpani', r if r >= 38 else r + 12, d, v); n(t, 'crash', None, 2.4, v, .1, .7); n(t, 'bass_drum', None, 1.4, v)

# ---- 0-38: the night, two cards, the title
box(.0, 'G5'); box(.33, 'D5', .5); box(.66, 'Bb4', .5)
for b in range(2, 8): [box(b + q * B, p, .62 - .05 * b) for q, p in [(0, 'Bb5'), (1, 'A5'), (1.5, 'Bb5'), (2, 'G5')]]
for b, c in [(2, ['G3', 'Bb3', 'D4']), (4, ['F3', 'Bb3', 'D4']), (6, ['Eb3', 'G3', 'C4'])]: ch(b, 'violas', c, 2.1, .32 - .02 * b, .2, .8, attack=.4); n(b, 'cellos', {2: 'G2', 4: 'F2', 6: 'Eb2'}[b], 2.1, .35, .1, attack=.3)
box(8, 'Gb4', .5); n(8.05, 'contrabass', 'G1', 6, .55, 0, 1.1, attack=.8); n(9, 'cellos', 'G2', 5, .4, .2, attack=1)
for t, p, d in [(9.67, 'G2', 1), (10.67, 'Ab2', 1), (11.33, 'Db3', 1.4), (12.9, 'G2', 1.2)]: ch(t, 'trombone', [p, m(p) + 12], d, .55, .2); n(t, 'tuba', p, d, .5)
tr(9, 'D4', 5, .3); tr(11, 'Ab4', 3, .35); hitall(14.33, 'G', 'm', .9, .85); tr(14.5, 'G4', 2.4, .42); tr(14.5, 'Db5', 2.4, .4); choir(14.5, ['G3', 'Db4'], 2.3, .4)
for t in (15.33, 16, 16.67): n(t, 'timpani', 'G2', .5, .6)
for i in range(6): n(17.67 + i * .667, 'sleighbells', None, .5, .45 + .04 * i, .3 * (-1) ** i, .8)
JM = [(0, 'Bb', 1), (1, 'Bb', 1), (2, 'Bb', 1), (3, 'Bb', 1), (4, 'Bb', 1), (5, 'Bb', 1), (6, 'Bb', 1), (7, 'D', 1), (8, 'G', .7), (8.7, 'A', .3), (9, 'Bb', 3)]   # Jingle Bells, darkened to minor
for q, p, d in JM: n(20 + q * B * 1.09, 'horn', p + ('4' if p == 'D' else '3'), d * B, .42, -.2)
n(20, 'cellos', 'G2', 3, .4, attack=.4)
for b in range(24, 28): n(b, 'contrabass_pizz', ['G1', 'F1', 'Eb2', 'D2'][b - 24], .5, .7); ch(b + B, 'cellos_spic', ['G2', 'D3'], .2, .55); ch(b + 2 * B, 'cellos_spic', ['G2', 'D3'], .2, .55); n(b, 'timpani', 'G2', .4, .5); [n(b + k * B, 'sleighbells', None, .3, .35, .3, .6) for k in range(3)]
for t, p, d in [(24.8, 'G3', .6), (25.4, 'Bb3', .3), (25.7, 'D4', 1), (27, 'C4', .5), (27.4, 'D4', .6)]: n(t, 'horn', p, d, .6, -.2); n(t, 'trombone', m(p) - 12, d, .5, .2)
for b in range(28, 32): [n(b + k * B, 'violins_pizz' if k else 'cellos_pizz', ['G4', 'Bb4', 'A4'][k] if k else 'G2', .2, .5, .2) for k in range(3)]
for t, r in [(32.67, 'D'), (33.33, 'D')]: hitall(t, r, 'M', .35, .85)
for i in range(4): x(33.6 + i * .1, SN, .3 + i * .1)
for t, r, q, d in [(34, 'G', 'm', .6), (34.67, 'F', 'M', .3), (35, 'Eb', 'M', .6), (35.67, 'D', 'M', 1.4)]: hitall(t, r, q, d, 1); G(t, r + '2', d, g=1.1); x(t, KK, 1.1); x(t, SN, .8)
choir(35.67, ['D4', 'F#4', 'A4', 'D5'], 1.6, .6)
for i in range(6): x(37 + i * B / 2, SN, .3 + i * .1); n(37 + i * B / 2, 'timpani', 'D3', .2, .5 + i * .08)
# ---- 38-88: battle
BASS = ['G', 'F', 'Eb', 'D']; CH = {'G': ['G3', 'Bb3', 'D4'], 'F': ['F3', 'A3', 'D4'], 'Eb': ['Eb3', 'G3', 'C4'], 'D': ['D3', 'F#3', 'C4'], 'C': ['C3', 'Eb3', 'G3'], 'Bb': ['Bb2', 'D3', 'F3'], 'A': ['A2', 'C3', 'F3']}
def battle(a, b, tr_=0, mel=None, lv=1, gt=True, br=False):
    for i, t in enumerate(range(a, b)):
        r = BASS[(i // 1) % 4] if not mel else mel[i % len(mel)]
        cell(t, 'violins_spic', m('Bb5') + tr_, .72 * lv, -.4, .95); cell(t, 'violas_pizz' if i % 2 else 'violins_spic', m('Bb4') + tr_, .55 * lv, -.1, .7)
        for k in range(6): n(t + k * B / 2, 'cellos_spic', m(r + '2') + tr_, .14, (.72 if k % 2 == 0 else .52) * lv, .35)
        n(t, 'contrabass', m(r + '2') + tr_ - (12 if m(r + '2') + tr_ > 40 else 0), .9, .7 * lv); beat(t, i % 4 == 0, (t - a) % 4 == 3)
        if gt: [G(t + k * B / 2, S.name(m(r + '2') + tr_), .15, True, .62) for k in (1, 2, 4, 5)]; G(t, S.name(m(r + '2') + tr_), .3, False, .75)
        if br: ch(t, 'horn', [m(p) + tr_ for p in CH[r]], .8, .6 * lv, -.3)
MEL = [(0, 'G5', .5), (.5, 'G5', .5), (1, 'G5', .5), (1.5, 'F5', .5), (2, 'Eb5', 1), (3, 'D5', .5), (3.5, 'D5', .5), (4, 'D5', .5), (4.5, 'C5', .5), (5, 'Bb4', 1), (6, 'C5', .5), (6.5, 'C5', .5), (7, 'C5', .5), (7.5, 'D5', .5), (8, 'C5', 1), (9, 'G4', 3)]   # Shchedryk, second strain
def lead(t0, tr_=0, v=.85, inst=('trumpet', 'horn'), oc=(0, -12)):
    for q, p, d in MEL:
        for i, o in zip(inst, oc): n(t0 + q * B, i, m(p) + tr_ + o, d * B * .92, v, .25 if o == 0 else -.25)
for i in range(38, 42): cell(i, 'violins_spic', 'Bb5', .5 + .1 * (i - 38), -.3); cell(i, 'cellos_spic', 'Bb3', .6, .3); x(i, KK, .8); x(i + B, KK, .5); x(i + 2 * B, KK, .6); n(i, 'bass_drum', None, 1, .7); [G(i + k * B / 2, 'G2', .15, True, .4 + .07 * (i - 38)) for k in range(6)]
for k in range(12): n(41 + k / 12, 'snare', None, .2, .3 + .05 * k, 0, .8)
hitall(42, 'G', 'm', 1.6, 1); G(42, 'G2', 2.2, g=1.1); n(42, 'gong', None, 4, .7, 0, .8); choir(42, ['G3', 'D4', 'G4'], 2.2, .5)
for k in range(9): tr(42.6 + k * .05, m('G4') + (k % 3), .3, .3) if k == 0 else None
for k in range(4): x(44.33 + k * B / 2, SN, .5 + .1 * k)
battle(45, 50, br=True); lead(46); battle(50, 52, mel=['Eb', 'D'], br=True); battle(52, 55, mel=['C', 'D', 'D'], br=True)
for k, p in enumerate(['D5', 'Eb5', 'F5', 'G5', 'A5', 'Bb5']): n(52 + k * B / 2, 'trumpet', p, .15, .75, .2)
hitall(52.67, 'D', 'M', .9, 1); ch(54, 'trombone', ['D3', 'F#3', 'A3'], .9, .85, .3)
hitall(55, 'G', 'm', 2, 1); G(55, 'G2', 2.6, g=1.1); n(55, 'gong', None, 3, .6, 0, .7)
for k in range(24): n(55.17 + k / 12, 'violins_spic', m('G4') + [0, 2, 3, 5, 7, 8, 11][k % 7] + 12 * (k // 7) if k < 18 else m('G6'), .12, .6, -.3); n(55.17 + k / 12, 'flute_stac', m('G5') + [0, 2, 3, 5, 7, 8, 11][k % 7] + (12 if k > 6 else 0), .1, .45, .3) if k < 12 else None
tr(57, 'G5', 1.2, .45); n(57, 'timpani', 'G2', .8, .6)
for i in range(58, 60): cell(i, 'flute_stac', 'Eb6', .5, .3); cell(i, 'violins_spic', 'Eb6', .5, -.3); ch(i, 'horn', ['C4', 'Eb4', 'G4'], .9, .55); x(i, KK, .8); [n(i + k * B, 'sleighbells', None, .3, .4, .3, .5) for k in range(3)]
battle(60, 64, tr_=5, mel=['G', 'F', 'Eb', 'D'], br=True); lead(60, 5, .8, ('trumpet', 'violins'), (0, 12))
hitall(64, 'C', 'm', 1.9, .95); choir(64, ['C4', 'G4', 'Eb4'], 1.9, .5); G(64, 'C3', 1.9)
for k in range(12): x(64.33 + k * B / 2, SN if k % 2 else KK, .3 + .03 * k)
# special delivery: the carol, cheeky, over the battle beat
for t, ps in [(66, ['Db4', 'G4']), (67, ['D4', 'Ab4'])]: tr(t, ps[0], 1, .5); tr(t, ps[1], 1, .5); n(t, 'tuba', 'G1', .8, .6); n(t + 2 * B, 'timpani', 'Db3', .3, .6)
JB = [(0, 'D5', 1), (1, 'D5', 1), (2, 'D5', 1), (3, 'D5', 1), (4, 'D5', 1), (5, 'D5', 1), (6, 'D5', 1), (7, 'F5', 1), (8, 'Bb4', .6), (8.6, 'C5', .4), (9, 'D5', 2.6), (12, 'Eb5', 1), (13, 'Eb5', 1), (14, 'Eb5', 1), (15, 'Eb5', 1), (16, 'D5', 1), (17, 'D5', 1), (18, 'D5', .5), (18.5, 'D5', .5), (19, 'C5', 1), (20, 'C5', 1), (21, 'D5', 1), (22, 'C5', 1), (23, 'F5', 1)]
for q, p, d in JB:
    if q < 9: n(68 + q * B, 'trumpet_stac', p, .2, .8, .2); n(68 + q * B, 'piccolo', m(p) + 12, .2, .5, -.3)
for t, r in [(68, 'Bb'), (69, 'Bb'), (70, 'F')]: beat(t, t == 68, t == 70); [n(t + k * B, 'sleighbells', None, .3, .6, .3, .7) for k in range(3)]; n(t, 'tuba', r + '1', .3, .8); ch(t + B, 'trombone_stac', [r + '2', r + '3'], .15, .6); ch(t + 2 * B, 'trombone_stac', [r + '2', r + '3'], .15, .6)
hitall(71, 'Bb', 'M', .8, 1); [x(71.6 + k * .1, SN, .5 + .1 * k) for k in range(4)]
hitall(72, 'D', 'M', .3, .8); hitall(72.33, 'D', 'M', .5, .9); battle(73, 76, mel=['G', 'Eb', 'D'], br=True); lead(73, 0, .8); hitall(76, 'G', 'm', .7, .95)
for t, p, q in [(76, 'G3', 'Bb4'), (77.5, 'F3', 'A4'), (79, 'Eb3', 'G4'), (80.5, 'D3', 'F#4')]: tr(t, q, 1.5, .34); n(t, 'cellos', p, 1.5, .45, .2, attack=.2); n(t, 'contrabass', m(p) - 12, 1.5, .45, attack=.2)
for t in np.arange(76.5, 82, .5): n(t, 'timpani', 'G2' if t < 80.5 else 'D3', .3, .32); x(t, KK, .25)
for t, p, d in [(79.2, 'D4', .6), (79.8, 'G4', .9), (80.8, 'F4', .5), (81.3, 'D4', .7)]: n(t, 'horn', p, d, .5, -.2, attack=.05)
for t, r in [(82, 'Ab'), (83, 'Gb')]: hitall(t, r, 'm', .8, .85); choir(t, [r + '3', m(r + '3') + 3, m(r + '3') + 7], .9, .5)
for k in range(12): n(83 + k / 12, 'snare', None, .2, .35 + .05 * k, 0, .8)
hitall(84, 'G', 'm', 1, 1); n(84, 'gong', None, 2, .7, 0, .8)
for k in range(12): n(85 + k / 12, 'violins_spic', m('G6') - k * 1.5 // 1, .12, .5, -.2); n(85 + k / 12, 'cellos_spic', m('G4') - k * 2, .12, .5, .2)
n(86, 'gong', None, 4, .85, 0, .9); n(86, 'bass_drum', None, 2, 1); n(86.2, 'violin', 'D5', 1.1, .34, -.1, attack=.2); n(87.33, 'cellos', 'G2', 1, .35, attack=.2)
# ---- 88-102: the iron night, then nothing
for i, (t, r) in enumerate([(88, 'G'), (89, 'Ab'), (90, 'G'), (91, 'Bb'), (92, 'B'), (93, 'C'), (94, 'Db')]):
    a = m(r + '1') + (12 if r in 'GAb' and r != 'Bb' else 0); v = .5 + .06 * i; ch(t, 'organ', [a + 12, a + 24, a + 27, a + 31], 1.02, v, 0, .9); n(t, 'organ_pedal', a + 12 if a < 36 else a, 1.02, v); choir(t, [a + 24, a + 27, a + 31, a + 36], 1.05, .3 + .06 * i); ch(t, 'trombone', [a + 12, a + 19], .95, v, .3); n(t, 'tuba', max(29, a), .95, v)
    for k in range(3 if i < 4 else 6): n(t + k * (B if i < 4 else B / 2), 'timpani', 'G2', .3, .45 + .06 * i)
for k in range(24): n(93 + k / 12, 'snare', None, .15, .2 + .03 * k, 0, .8); n(93 + k / 12, 'violins_spic', m('Db5') + k // 4, .1, .3 + .025 * k, -.3)
n(95, 'gong', None, 1.4, 1, 0, 1); n(95, 'bass_drum', None, 1.4, 1)
# ---- 102-116: Silent Night, music box, one window at a time
SNT = [(103, 'F5', .5), (103.5, 'G5', .17), (103.67, 'F5', .33), (104, 'D5', 1), (105, 'F5', .5), (105.5, 'G5', .17), (105.67, 'F5', .33), (106, 'D5', 1), (107, 'C6', .67), (107.67, 'C6', .33), (108, 'A5', 1), (109, 'Bb5', .67), (109.67, 'Bb5', .33), (110, 'F5', 1), (111, 'G5', .67), (111.67, 'G5', .33), (112, 'Bb5', .5), (112.5, 'A5', .17), (112.67, 'G5', .33), (113, 'F5', .5), (113.5, 'G5', .17), (113.67, 'F5', .33), (114, 'D5', 1)]
for t, p, d in SNT:
    box(t, p, .62)
    if t >= 107: n(t, 'violins', p, d, .3 + .012 * (t - 107), -.3, .9, attack=.08)
    if t >= 111: n(t, 'horn', m(p) - 12, d, .36, .2, attack=.05)
for t, c, d in [(105, ['Bb2', 'F3', 'D4'], 2), (107, ['F2', 'C3', 'A3'], 2), (109, ['Bb2', 'F3', 'D4'], 2), (111, ['Eb3', 'G3', 'Bb3'], 2), (113, ['Bb2', 'F3', 'D4'], 2), (115, ['D3', 'F#3', 'C4'], 1)]: ch(t, 'cellos', c[:2], d, .32, .3, attack=.35); n(t, 'violas', c[2], d, .34, .1, attack=.3)
# ---- 116-122: three HOs
for i, t in enumerate((116, 117, 118)): cell(t, 'cellos_spic', 'Bb3', .45 + .12 * i, .3); cell(t, 'violins_spic', 'Bb4', .4 + .13 * i, -.3); n(t, 'contrabass', 'D2', 1, .5 + .1 * i); [n(t + k * B / 2, 'timpani', 'D3', .2, .25 + .05 * (i * 6 + k) / 2) for k in range(6)]; cell(t, 'violins_spic', 'Bb5', .4 + .13 * i, -.1) if i else None
for t, r in [(119, 'Eb'), (120, 'F'), (121, 'F')]: hitall(t, r, 'M', .62, .95); choir(t, [r + '4', m(r + '4') + 4, m(r + '4') + 7], .7, .6); G(t, r + '2', .6, g=1.1); x(t, KK, 1.1)
for k in range(6): x(121.5 + k / 12, SN, .35 + .1 * k)
# ---- 122-132: the golden rush, Jingle Bells in brass
for i, (t, r) in enumerate(zip(range(122, 130), ['Bb', 'Bb', 'G', 'Bb', 'Eb', 'Bb', 'C', 'F'])):
    beat(t, i % 4 == 0, i == 7); [G(t + k * B / 2, r + '2', .15, True, .62) for k in (1, 2, 4, 5)]; G(t, r + '2', .3, False, .8); n(t, 'contrabass', m(r + '2') - (12 if m(r + '2') > 40 else 0), .9, .75); [n(t + k * B, 'sleighbells', None, .3, .75, .4, .8) for k in range(3)]; cell(t, 'violins_spic', 'D6' if r != 'Eb' else 'Eb6', .6, -.4, .8, maj=True); ch(t, 'trombone', [r + '2', m(r + '2') + 7], .85, .75, .3)
for q, p, d in JB: n(122 + q * B, 'trumpet', p, d * B * .9, .92, .2, 1.1); n(122 + q * B, 'horn', m(p) - 12, d * B * .9, .85, -.25); n(122 + q * B, 'violins', m(p) + 12, d * B * .9, .7, -.4, .7)
tr(130, 'F5', 1, .5); tr(130, 'Eb5', 1, .5); [n(130 + k / 12, 'snare', None, .15, .2 + .06 * k) for k in range(12)]; hitall(131, 'Bb', 'M', 1, 1); G(131, 'Bb2', 1, g=1.1); choir(131, ['Bb3', 'D4', 'F4', 'Bb4'], 1, .6)
# ---- 132-148: roll call, then the last clash
RC = [('Bb', 'D5'), ('F', 'F5'), ('G', 'G5'), ('Eb', 'G5'), ('Bb', 'Bb5'), ('C', 'C6'), ('F', 'C6'), ('F', 'D6')]
for i, (r, p) in enumerate(RC):
    t = 132 + i; v = .6 + .045 * i; q = 3 if r in 'GC' else 4; a = m(r + '2')
    for k, (b, d) in enumerate([(0, .15), (.5, .15), (1, 1.6)]): n(t + b * B, 'trumpet', m(p) - (0 if i < 5 else 12), d * B * 1.6, v, .2); ch(t + b * B, 'horn', [a + 12, a + 12 + q, a + 19], d * B * 1.6, v, -.3)
    ch(t, 'violins', [a + 24, a + 24 + q], .95, v, -.4); n(t, 'tuba', max(29, a - 12), .9, v); n(t, 'contrabass', a - 12 if a > 40 else a, .9, v); n(t, 'timpani', 'F2' if i % 2 else 'Bb2', .4, v); x(t, KK, .9); x(t + 2 * B, KK, .6); [n(t + k * B / 2, 'sleighbells', None, .2, .45 + .05 * i, .35, .8) for k in range(6)]
    if i >= 4: choir(t, [a + 24, a + 24 + q, a + 31], 1, .3 + .06 * (i - 3)); [x(t + k * B / 2, SN, .2 + .05 * i) for k in range(6)]
battle(140, 142, mel=['G', 'F'], br=True); battle(142, 144, mel=['Eb', 'D'], br=True, tr_=0); battle(144, 146, mel=['Eb', 'F'], br=True); lead(140, 0, .95, ('trumpet', 'trombone'), (0, -24))
for t, c in [(140, ['G3', 'Bb3', 'D4', 'G4']), (142, ['Eb3', 'G3', 'Bb3', 'Eb4']), (144, ['Eb3', 'G3', 'Bb3', 'G4']), (145, ['F3', 'A3', 'C4', 'A4'])]: choir(t, c, 2 if t < 144 else 1, .5)
for k in range(24): t = 146 + k / 12; n(t, 'violins_spic', m('F4') + k, .1, .45 + .02 * k, -.3); n(t, 'snare', None, .1, .25 + .03 * k); x(t, KK, .3 + .02 * k) if k % 2 == 0 else None; n(t, 'trumpet_stac', m('F4') + k // 2, .1, .5 + .02 * k, .3) if k > 11 else None
ch(146, 'horn', ['F3', 'A3', 'C4', 'Eb4'], 1.95, .85, -.3); ch(146, 'trombone', ['F2', 'C3'], 1.95, .85, .3); choir(146, ['F4', 'A4', 'C5', 'Eb5'], 1.97, .6)
# 148-149 true silence
hitall(149, 'Bb', 'M', 3.4, 1); choir(149, ['Bb3', 'D4', 'F4', 'Bb4', 'D5'], 3.4, .75); G(149, 'Bb2', 3, g=1.1); n(149, 'gong', None, 5, .9, 0, .9); ch(149, 'organ', ['Bb1', 'Bb2', 'F3', 'D4'], 3.2, .8)
# ---- 152-180: morning
n(152.4, 'contrabass', 'F1', 1.6, .4, attack=.3); tr(152.5, 'C5', 1.5, .3); tr(152.5, 'F5', 1.5, .3); hitall(154, 'Bb', 'M', 1.3, .85)
for i, (t, r) in enumerate([(154, 'Bb'), (155, 'F'), (156, 'Eb'), (157, 'F')]): cell(t, 'violins', 'D6', .5, -.3, .8, .32, True); cell(t, 'flute', 'D6', .45, .3, .8, .3, True); a = m(r + '3'); ch(t, 'horn', [a, a + 4, a + 7], 1, .55, -.2, attack=.05); n(t, 'cellos', a - 12, 1, .55, .2); [box(t + q * B, p, .5) for q, p in [(0, 'D6'), (1, 'C6'), (1.5, 'D6'), (2, 'Bb5')]]
for i, b in enumerate(range(158, 163)): n(b, 'contrabass_pizz', ['Bb1', 'F1', 'G1', 'Eb2', 'F1'][i], .4, .6); [ch(b + k * B, 'violins_pizz', ['D4', 'F4'] if i % 2 == 0 else ['C4', 'Eb4'], .2, .4, .2) for k in (1, 2)]
for q, p, d in JB[:4]: n(158.5 + q * B, 'bassoon_stac', m(p) - 24, .2, .55, .1)
n(163.2, 'violins_trem', 'Gb5', .45, .4); n(165, 'trombone', 'F2', .3, .7); n(165, 'timpani', 'F2', .5, .8); n(165, 'tuba', 'F1', .4, .7)
for i, (t, r) in enumerate(zip(range(166, 172), ['Bb', 'Bb', 'G', 'Bb', 'Eb', 'Bb'])): a = m(r + '2'); q = 3 if r == 'G' else 4; n(t, 'contrabass_pizz', a - 12 if a > 40 else a, .5, .6); [n(t + k * B, 'sleighbells', None, .3, .55, .35, .7) for k in range(3)]; ch(t, 'violas', [a + 12, a + 12 + q, a + 19], 1, .4, .2, attack=.05); n(t, 'cellos', a, 1, .45, .3)
for q, p, d in JB[:16]: n(166 + q * B, 'flute', m(p) + 12, d * B * .9, .5, .25); box(166 + q * B, p, .6); n(166 + q * B, 'violins', p, d * B * .95, .5, -.3)
for q, p, d in [(0, 'F5', 1), (1, 'F5', 1), (2, 'Eb5', 1), (3, 'C5', 1)]: n(172 - .0 + q * B * .75, 'horn', m(p) - 12, d * B * .8, .7, -.2); n(172 + q * B * .75, 'trumpet', p, d * B * .8, .65, .2); n(172 + q * B * .75, 'violins', m(p) + 12, d * B * .8, .6, -.3)
hitall(173, 'Bb', 'M', 3.6, .85); choir(173, ['Bb3', 'D4', 'F4', 'Bb4'], 4, .45); ch(173, 'cellos', ['Bb2', 'F3'], 4.5, .5, .3)
for b in (174, 175, 176): [box(b + q * B, p, .55 - .1 * (b - 174)) for q, p in [(0, 'D6'), (1, 'C6'), (1.5, 'D6'), (2, 'Bb5')]]
box(177.2, 'Bb5', .4); box(177.6, 'F6', .35); box(178, 'Bb6', .4); n(178, 'violins', 'Bb5', 1.2, .2, attack=.2)

L = LIM[1] - LIM[0] + 5; buf = S.render(E, dur=L, master=False); buf = np.asarray(buf, np.float64)
if len(buf) < int(L * SR): buf = np.pad(buf, ((0, int(L * SR) - len(buf)), (0, 0)))
wet = S.room(buf.astype(np.float32), size=.62, mix=.24); wet = np.asarray(wet, np.float64)[:len(buf)]
syn = np.zeros_like(wet)
for t, s, g, p in X: add(syn, s, t, g, p)
np.save(os.path.join(OUT, f'music{PART}.npy'), (wet + syn * .62).astype(np.float32)); print('part', PART, len(E), len(X), 'peak', np.abs(wet).max().round(2), np.abs(syn).max().round(2))
