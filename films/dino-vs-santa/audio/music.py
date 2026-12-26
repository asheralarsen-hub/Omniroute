#!/usr/bin/env python3
"""Battle score. 180 BPM in 3/4, so one bar is one second and `bar` below is film time.
Themes: Leontovych's "Shchedryk" / Carol of the Bells (1916) and Gruber's "Silent Night" (1818), both public domain;
the dino's hero theme is original.   usage: music.py <outdir>   -> one dry wav per stem"""
import sys, os, subprocess, random, mido
from concurrent.futures import ThreadPoolExecutor
OUT = sys.argv[1] if len(sys.argv) > 1 else '../out/audio'; os.makedirs(OUT, exist_ok=True); R = random.Random(7)
SF = '/usr/share/sounds/sf3/MuseScore_General_Full.sf3'; SR = 48000
# name: (stem, program, volume, pan)
I = dict(mbox=('bells',10,110,54), cel=('bells',8,112,74), glock=('bells',9,92,84), harp=('bells',46,112,44), tub=('bells',14,108,64), xyl=('bells',13,96,88), pno=('bells',0,108,60),
 vln=('str',48,112,44), vl2=('str',48,104,80), low=('str',48,118,72), trem=('str',44,108,54), slow=('str',49,112,64), pizz=('str',45,120,70), cello=('str',42,120,70), cb=('str',43,120,76),
 tpt=('brass',56,104,74), tbn=('brass',57,116,82), tuba=('brass',58,118,70), hrn=('brass',60,120,46), brs=('brass',61,112,64),
 aah=('choir',52,122,64), ooh=('choir',53,112,64), org=('choir',19,92,64), bsn=('wood',70,118,56), obo=('wood',68,104,74), cla=('wood',71,108,52), flt=('wood',73,110,80), pic=('wood',72,84,84),
 gL=('band',30,96,8), gR=('band',30,96,120), bas=('band',34,120,64), saw=('band',81,84,64), timp=('perc',47,124,60), taiko=('perc',116,124,64), kit=('kit',16,122,64), okit=('okit',48,118,64))
EV = {}
def n(i, bar, beat, dur, p, v=90, hum=1):
    t = bar * 3 + beat; t = max(0, t + (R.gauss(0, .010) if hum else 0)); EV.setdefault(i, []).append((t, max(.06, dur), int(p), max(1, min(127, int(v + (R.gauss(0, 4) if hum else 0))))))
# ---------------------------------------------------------------- harmony (semitones above G)
CH = dict(i=(0,(0,3,7)), VI=(-4,(8,12,15)), VII=(-2,(10,14,17)), V=(-5,(7,11,14)), III=(3,(3,7,10)), iv=(5,(5,8,12)), bII=(1,(1,5,8)), I=(0,(0,4,7)), IV=(5,(5,9,12)), VIm=(-3,(9,12,16)), dim=(6,(6,9,12)), VM=(-5,(7,11,14)), bVI=(-4,(8,12,15)), bVII=(-2,(10,14,17)), i5=(0,(0,7,12)))
MO = dict(i=(3,2,3,0), VI=(3,2,3,0), VII=(2,0,2,-2), V=(2,0,2,-1), III=(7,5,7,3), iv=(5,3,5,0), bII=(5,3,5,1), I=(4,2,4,0), IV=(4,2,4,0), VIm=(4,2,4,0), dim=(6,3,6,0), VM=(2,0,2,-1), bVI=(3,2,3,0), bVII=(2,0,2,-2), i5=(3,2,3,0))
def voic(c, k, center, cnt=3):
    ps = sorted({p for s in CH[c][1] for o in range(-5, 6) for p in [55 + k + s + 12 * o]}, key=lambda p: (abs(p - center), p)); return sorted(ps[:cnt])
def ost(i, bar, c, k, octv=0, v=90, leg=.95):
    for (b, d), s in zip(((0, 1), (1, .5), (1.5, .5), (2, 1)), MO[c]): n(i, bar, b, d * leg, 67 + k + s + 12 * octv, v + (10 if b == 0 else 0))
def chord(i, bar, beat, dur, c, k, center, v, cnt=3):
    for p in voic(c, k, center, cnt): n(i, bar, beat, dur, p, v)
def root(i, bar, beat, dur, c, k, base, v): n(i, bar, beat, dur, base + k + CH[c][0], v)
HERO = [[(0,2,0+7),(2,1,12)], [(0,2,15),(2,1,14)], [(0,1.5,17),(1.5,.5,15),(2,1,14)], [(0,2,14),(2,1,11)], [(0,2,19),(2,1,17)], [(0,2,15),(2,1,12)], [(0,1,14),(1,1,15),(2,1,17)], [(0,3,19)]]
HP = ['i','VI','VII','V','i','VI','VII','V']
def hero(i, bar0, bars, k, octv=0, v=104, frm=0):
    for b in range(bars):
        for (s, d, p) in HERO[(b + frm) % 8]: n(i, bar0 + b, s, d * .95, 55 + k + p + 12 * octv, v)
# ---------------------------------------------------------------- drums
def D(bar, beat, p, v): n('kit', bar, beat, .2, p, v)
def groove(b0, bars, lvl=2, fill=True):
    for b in range(bars):
        bar = b0 + b; last = fill and b == bars - 1
        if b % 4 == 0: D(bar, 0, 49 if b % 8 == 0 else 57, 112)
        K = [(0,),(0,)]; K = ([0, 1.5, 2], [0, .5, 2])[b % 2] if lvl < 3 else [x * .5 for x in range(6)]
        for x in K: D(bar, x, 36, 112 if x == 0 else 100)
        if lvl >= 4:
            for x in range(12): D(bar, x * .25, 36, 88 + 14 * (x % 3 == 0))
        for x in ([1], [1, 2.5])[b % 2]: D(bar, x, 38, 118); D(bar, x, 40, 80)
        if lvl >= 2:
            for x in range(6): D(bar, x * .5, 46 if (lvl >= 3 and x % 2 == 0) else 42, 86 if x % 2 == 0 else 62)
        for x, v in ((0, 118), (1.5, 96), (2, 104)): n('taiko', bar, x, .5, 40 if x == 0 else 45, v)
        if last:
            for j in range(8): D(bar, 1 + j * .25, (38, 38, 48, 48, 45, 45, 41, 41)[j], 88 + j * 5)
def roll(t0, t1, p=38, v0=30, v1=120, inst='kit', div=.25):
    b = t0 * 3
    while b < t1 * 3 - .05: n(inst, 0, b, .2, p, v0 + (v1 - v0) * ((b - t0 * 3) / ((t1 - t0) * 3)) ** 1.5); b += div
def hit(t, c='i', k=0, v=120, dur=2.2, big=True):
    b = t * 3
    for i, ce, cnt in (('brs', 62, 4), ('tpt', 72, 3), ('vln', 79, 3), ('aah', 70, 4)): 
        for p in voic(c, k, ce, cnt): n(i, 0, b, dur, p, v)
    for i, ba in (('tbn', 43), ('tuba', 31), ('low', 43), ('cb', 31), ('bas', 31), ('gL', 43), ('gR', 43)): root(i, 0, b, dur, c, k, ba, v)
    root('tbn', 0, b, dur, c, k, 50 if c != 'dim' else 49, v - 8); root('timp', 0, b, 1, c, k, 43, v)
    n('kit', 0, b, .3, 49, v); n('kit', 0, b, .3, 36, v); n('okit', 0, b, .3, 36, v); n('taiko', 0, b, 1, 36, v)
    if big: n('kit', 0, b, .3, 52, v - 20); n('okit', 0, b, .3, 59, v - 10)
def braam(t, p, dur, v=118):
    b = t * 3
    for i, o in (('tuba', -12), ('tbn', 0), ('tbn', 7), ('hrn', 12), ('low', 0), ('cb', -12), ('gL', 0), ('gR', 0), ('org', -12)): n(i, 0, b, dur, p + o, v)
    n('taiko', 0, b, 1, 36, v); n('timp', 0, b, 1, p, v)
def battle(b0, prog, k, lvl=2, lead=None, oct2=1, choir=True, brass=True, fill=True, frm=0, v=0):
    L = len(prog); groove(b0, L, lvl, fill)
    for b, c in enumerate(prog):
        bar = b0 + b; ost('vln', bar, c, k, oct2, 100 + v); ost('vl2', bar, c, k, 0, 96 + v); 
        if lvl >= 3: ost('xyl', bar, c, k, oct2, 78); ost('pic', bar, c, k, 2, 70)
        for x in range(6): ac = x in (0, 3); root('low', bar, x * .5, .42, c, k, 43, 112 if ac else 88); root('cb', bar, x * .5, .42, c, k, 31, 108 if ac else 84); root('bas', bar, x * .5, .45, c, k, 31, 110 if ac else 92)
        for x in ((0, 1.5, 2) if b % 2 == 0 else (0, .5, 1.5, 2.5)):
            for g in ('gL', 'gR'): root(g, bar, x, .42, c, k, 43, 104); root(g, bar, x, .42, c, k, 50, 98)
        if brass:
            chord('hrn', bar, 0, 2.8, c, k, 60, 92 + v, 3); root('tbn', bar, 0, 1.3, c, k, 43, 104 + v); root('tbn', bar, 1.5, 1.3, c, k, 50, 98 + v); root('tuba', bar, 0, 2.8, c, k, 31, 100 + v)
        if choir: chord('aah', bar, 0, 2.95, c, k, 67, 88 + v, 3)
    if lead:
        for i, o in lead: hero(i, b0, L, k, o, 112 + v, frm)
def swell(i, t0, t1, ps, v0=30, v1=110, steps=None):
    steps = steps or max(2, int((t1 - t0) * 3)); d = (t1 - t0) * 3 / steps
    for s in range(steps):
        for p in ps: n(i, 0, t0 * 3 + s * d, d * 1.05, p, v0 + (v1 - v0) * s / max(1, steps - 1))
def run_up(i, t0, t1, p0, p1, scale=(0,2,3,5,7,8,11), v=100):
    sc = [p for p in range(p0, p1 + 1) if (p - p0) % 12 in scale]; d = (t1 - t0) * 3 / len(sc)
    for j, p in enumerate(sc): n(i, 0, t0 * 3 + j * d, d * .95, p, v + j)

# ================================================================ ACT I
P4 = ['i','VII','VI','V']
for b in range(0, 6): ost('mbox', b, 'i', 0, 1, 62 + b * 4)
for b in range(2, 6): n('harp', b, 0, 3, (43, 41, 39, 38)[b - 2], 70); n('slow', b, 0, 3, (55, 53, 51, 50)[b - 2], 40 + b * 4)
for b in range(6, 11):
    c = ['i','VII','VI','VII','V'][b - 6]; ost('cel', b, c, 0, 1, 84); ost('pizz', b, c, 0, 0, 78); root('pizz', b, 0, .5, c, 0, 43, 92); root('pizz', b, 1.5, .5, c, 0, 50, 74); chord('flt', b, 0, 2.6, c, 0, 76, 56, 2)
    for x in (0, 1, 2): n('kit', b, x, .2, 83, 50 + 10 * (x == 0))
run_up('harp', 10.0, 11.0, 62, 91, (0,1,3,5,7,8,10), 80)
for b in range(11, 15):
    c = ['III','VII','i','V'][b - 11]; ost('vln', b, c, 0, 1, 92); ost('glock', b, c, 0, 1, 84); ost('cel', b, c, 0, 1, 80); chord('ooh', b, 0, 3, c, 0, 70, 92, 4); chord('hrn', b, 0, 3, c, 0, 58, 78); root('low', b, 0, 3, c, 0, 43, 92); root('cb', b, 0, 3, c, 0, 31, 84); chord('harp', b, 0, 1, c, 0, 62, 80, 4)
    for x in range(6): n('kit', b, x * .5, .2, 83, 78 if x % 2 == 0 else 52)
for b, p in ((11, 70), (12, 72), (13, 74), (14, 66)): n('hrn', b, 0, 2.9, p, 92)
# the milkshake: sneaky bassoon
SNK = [(0,43),(1,46),(1.5,45),(2,42)]
for b in range(15, 21):
    for (x, p) in SNK: n('bsn', b, x, .4, p + (0, 0, 1, 1, 2, 3)[b - 15], 92); n('pizz', b, x, .4, p + (0, 0, 1, 1, 2, 3)[b - 15], 88)
    n('cla', b, 0, 2.8, 58 + (b - 15), 48)
swell('trem', 17, 19.5, (55, 61), 24, 84); [n('trem', 0, 19.5 * 3, 3.6, p, 104) for p in (66, 67, 72, 73)]; n('tub', 0, 19.5 * 3, 4, 55, 92)
n('cello', 21, 0, 5.5, 38, 60); swell('trem', 22.8, 26.05, (50, 56, 57), 24, 112); swell('aah', 23.6, 26.05, (55, 56, 61, 62), 24, 104); swell('hrn', 23.6, 26.05, (49, 50), 24, 110); roll(24, 26.05, 41, 20, 112, 'kit'); run_up('low', 25, 26.05, 38, 62, range(12), 84)
hit(26.08, 'dim', 0, 122, 4.5); braam(26.08, 37, 5)
for b in range(28, 33):   # Grimace looms: the carol, slow and wrong
    p = (43, 44, 43, 41, 42)[b - 28]; braam(b, p - 0, 2.7, 98 if b > 28 else 116)
for j, (x, d, p) in enumerate(((0,2,70),(2,1,69),(3,1,70),(4,2,67),(6,2,71),(8,1,70),(9,1,71),(10,2,68),(12,3,73))): 
    for i, o in (('aah', 0), ('aah', -12), ('org', 0), ('tub', 0)): n(i, 28, x, d * 1.05, p + o, 104)
for x in range(0, 15): n('timp', 28, x, .6, 43 if x % 3 == 0 else 38, 96 if x % 3 == 0 else 62)
swell('trem', 33.05, 35.0, (62, 63, 68), 26, 104); swell('vln', 33.8, 35.0, (74, 75), 26, 104); n('cello', 33, 0, 5.8, 43, 74); roll(34.3, 35.05, 38, 24, 118)
hit(35.08, 'i', 0, 120, 3); swell('trem', 35.7, 37, (67, 70, 74), 60, 114); roll(36, 37, 45, 40, 118); run_up('vln', 36.3, 37, 67, 91, (0,2,3,5,7,8,11), 96)
# title
hit(37.0, 'i', 0, 112, .8, False); hit(37.33, 'i', 0, 116, .7, False); hit(37.62, 'VI', 0, 118, .9, False); hit(38.0, 'i', 0, 127, 2.6)
battle(38, ['i','VI','V'], 0, 3, [('tpt', 1), ('hrn', 0)], fill=True)
# ================================================================ ACT II
hit(41, 'i5', 0, 96, 1.4, False)
for b in range(41, 45): n('trem', b, 0, 3, 79, 52 + 6 * (b - 41)); n('trem', b, 0, 3, 74 if b < 43 else 75, 48 + 8 * (b - 41)); [n('timp', b, x, .5, 43, v) for x, v in ((0, 86), (.5, 60))]
for x, p in ((1, 70), (2, 69), (2.5, 70), (3, 67)): n('obo', 41, x + 1, 1.6, p, 78)
for t in (43.33, 44.17): n('okit', 0, t * 3, .2, 37, 104); n('pizz', 0, t * 3, .3, 31, 112)
roll(44.1, 45, 41, 24, 118); swell('low', 44, 45, (43, 44), 40, 112)
battle(45, ['i','bII','V'], 0, 3, None, choir=False, brass=False); swell('hrn', 46, 48, (55, 62), 54, 118); run_up('vln', 47, 48, 67, 98, (0,2,3,5,7,8,11), 100)
hit(48, 'i', 0, 127, 2); battle(48, ['i','VI','VII','V','i','VI'], 0, 3, [('tpt', 1), ('hrn', 0)])
for t in (53.04,): hit(t, 'dim', 0, 124, 2.4)
battle(54, ['bII','i','bII','i'], 0, 3, None, choir=True); hit(55.12, 'bII', 0, 116, 1.2, False); hit(56, 'dim', 0, 124, 1.4)
for j in range(12): n('tbn', 0, 57 * 3 + j * .35, .4, 62 - j, 104 - j * 3); n('low', 0, 57 * 3 + j * .35, .4, 62 - j, 98 - j * 2)
n('kit', 0, 58.46 * 3, .3, 41, 104); n('tuba', 0, 58.46 * 3, 1.6, 31, 104)
# "my turn": bass, clicks, attitude
for b in range(60, 63):
    for x, p in ((0, 33), (.5, 33), (1.5, 36), (2, 33), (2.5, 31)): n('bas', b, x, .45, p, 108); n('pizz', b, x, .35, p + 12, 92)
    for x in (1, 2.5): n('okit', b, x, .2, 37, 98)
    if b > 60: [n('gL', b, x, .35, 45, 96) or n('gR', b, x, .35, 52, 96) for x in (0, 1.5, 2)]
swell('trem', 61, 63, (69, 72, 76), 30, 116); roll(62, 63, 38, 30, 120); run_up('brs', 62.3, 63, 57, 81, (0,2,3,5,7,8,11), 96)
hit(63, 'i', 2, 126, 1.6); battle(63, ['i','VI','III','VII','i','V'], 2, 4, [('tpt', 1), ('hrn', 0), ('saw', 1)], v=4); hit(66.12, 'III', 2, 120, 1.4, False); hit(68.0, 'I', 2, 124, 2.4)
battle(69, ['i','bII','i','bII','VI','V'], 2, 3, None, choir=True); 
for b in range(69, 75):
    for x, p in ((0, 57), (.5, 58), (1, 57), (1.5, 63), (2, 62), (2.5, 58)): n('brs', b, x, .45, p + (0 if b < 73 else 3), 100)
    for x in range(6): n('kit', b, x * .5, .2, 83, 96)
hit(74.0, 'dim', 2, 124, 2.5)
for b in (75, 76): 
    for (x, p) in ((0, 45), (1, 48), (1.5, 47), (2, 44)): n('bsn', b, x, .5, p, 96); n('low', b, x, .5, p, 88); n('tuba', b, x, .5, p - 12, 84)
hit(75.7, 'bII', 2, 108, 1.6, False); swell('aah', 76.4, 77.55, (64, 65, 70, 71), 34, 112); swell('trem', 76.4, 77.55, (76, 77), 34, 116); roll(76.6, 77.55, 41, 24, 122)
hit(77.6, 'V', 2, 122, .35)                       # the slash: everything stops
n('vln', 0, 77.95 * 3, 3.6, 100, 58); n('glock', 0, 78.1 * 3, 2, 100, 60); n('trem', 0, 78.0 * 3, 3.2, 88, 46)
run_up('vln', 79.15, 79.76, 64, 95, (0,2,3,5,7,8,11), 96); hit(79.79, 'i', 2, 112, 1.2, False)
n('low', 0, 80.3 * 3, 6, 33, 74); n('bsn', 0, 81.05 * 3, .5, 45, 90); n('bsn', 0, 81.4 * 3, .5, 44, 88); n('bsn', 0, 81.75 * 3, 1.4, 38, 92); swell('trem', 81.6, 83, (57, 58), 26, 84); n('pizz', 0, 82.2 * 3, .4, 33, 104)
# ================================================================ ACT III
k = 5
for b, c in zip(range(83, 88), ['i','bII','i','dim','V']):
    chord('aah', b, 0, 3.05, c, k, 64 + (b - 83) * 2, 84 + (b - 83) * 8, 5); chord('org', b, 0, 3.05, c, k, 60, 82, 4); root('tuba', b, 0, 3, c, k, 31, 96); root('low', b, 0, 3, c, k, 43, 96); root('cb', b, 0, 3, c, k, 31, 96); ost('tub', b, c, k, -1, 88); ost('trem', b, c, k, 1, 84 + 6 * (b - 83))
    for x in (0, 1.5, 2): n('taiko', b, x, .5, 38, 90 + 5 * (b - 83)); n('timp', b, x, .5, 48, 84 + 6 * (b - 83))
hit(85.7, 'i', k, 124, 2); roll(86.6, 87.42, 41, 30, 124); hit(87.42, 'bII', k, 122, 1.6)
for b in range(88, 92): braam(b, (36, 37, 36, 35)[b - 88], 2.6, 118); chord('aah', b, 0, 3, ('i','bII','i','dim')[b - 88], k, 72, 104, 4); [n('trem', b, 0, 3, p, 96) for p in (72, 73)]
roll(91, 92, 38, 30, 122)
hit(92, 'i', k, 126, 1); battle(92, ['i','bII','i','V','VI','bII'], k, 4, [('brs', 0)], v=4, frm=0)
for b in range(92, 98): run_up('vln' if b % 2 else 'vl2', b + .5, b + 1, 72 + (b - 92), 90 + (b - 92), (0,2,3,5,7,8,11), 92)
for b, (c, kk) in zip(range(98, 104), (('i', 5), ('i', 6), ('i', 7), ('i', 8), ('i', 9), ('V', 9))): battle(b, [c], kk, 3, [('tpt', 1), ('hrn', 0)], frm=(b - 98) % 4, fill=(b == 103), v=4)
run_up('vln', 103, 104, 72, 104, (0,2,4,5,7,9,11), 104); swell('aah', 103, 104, (76, 80, 83), 74, 118)
n('vln', 0, 104 * 3, 2.6, 88, 92); n('aah', 0, 104 * 3, 2.6, 76, 92); n('ooh', 0, 104 * 3, 2.6, 71, 88); hit(104.88, 'VI', 9, 122, 1.0)
swell('trem', 105.3, 107.8, (52, 53), 44, 84); n('org', 0, 105.3 * 3, 7.5, 40, 84); n('ooh', 0, 105.2 * 3, 7.6, 64, 78); n('ooh', 0, 105.2 * 3, 7.6, 67, 72); hit(106.58, 'dim', 9, 116, 1, False); hit(107.83, 'V', 9, 120, 1.2, False)
for (x, d, p) in ((0, .9, 71), (.9, .35, 72), (1.25, .7, 71), (2.0, 2.6, 67)):   # Silent Night, in the wrong key
    for i, o, v in (('aah', 0, 116), ('aah', -12, 108), ('aah', -7, 90), ('org', 0, 96), ('tub', 0, 84), ('brs', -12, 92)): n(i, 0, 108.4 * 3 + x * 1.15, d * 1.15, p + o, v)
root('tuba', 0, 108.4 * 3, 5, 'i', 9, 31, 112); [n('timp', 0, 108.4 * 3 + x * .5, .3, 40, 60 + x * 6) for x in range(10)]
chord('aah', 110, 0, 5.8, 'i', 9, 76, 120, 6); chord('org', 110, 0, 5.8, 'i', 9, 64, 104, 5); braam(110, 40, 5.6, 122); swell('trem', 110, 111.95, (76, 77, 88), 60, 122); roll(110, 111.95, 41, 40, 126); roll(110, 111.95, 49, 20, 110, 'okit', .5); swell('vln', 110, 111.95, (88, 89), 60, 122)
# ================================================================ ash: a broken music box
for (t, p) in ((117.0, 82), (117.75, 81), (118.12, 82), (118.6, 79), (120.0, 82), (120.9, 81), (121.35, 82), (122.1, 78)): n('mbox', 0, t * 3, 3, p, 58); n('pno', 0, t * 3, 4, p - 12, 40)
n('cello', 0, 116.5 * 3, 9, 43, 56); n('cello', 0, 119.5 * 3, 8.5, 39, 58); n('cello', 0, 122.2 * 3, 6, 38, 66)
for (x, d, p) in ((0, 3, 62), (3, 3, 67), (6, 2, 70), (8, 1.5, 69)): n('cello', 124, x * .75, d * .8, p, 84)
swell('slow', 125.4, 128.7, (55, 62, 67), 30, 100); swell('trem', 125.4, 128.7, (67, 70, 74), 26, 118); swell('hrn', 126.2, 128.7, (55, 62), 34, 116); roll(126.6, 128.7, 38, 18, 124); roll(125.6, 128.7, 43, 20, 112, 'timp', .5); swell('aah', 126.6, 128.7, (67, 74), 40, 116); run_up('vln', 127.9, 128.72, 67, 98, (0,2,3,5,7,8,10), 100)
for b in (125, 126, 127, 128): ost('low', b, 'i', 0, -1, 74 + 9 * (b - 125))
hit(128.75, 'III', 0, 127, 2.4); battle(129, ['III','VII'], 0, 3, None, v=4); hero('tpt', 129, 2, 0, 1, 116, 4); hero('hrn', 129, 2, 0, 0, 118, 4)
# ================================================================ ACT IV
n('trem', 131, 0, 3, 81, 96); n('trem', 131, 0, 3, 76, 90); roll(131.2, 132, 41, 30, 100)
for j, t in enumerate((132.0, 132.42, 132.83, 133.21)): hit(t, ('i','VII','VI','V')[j], (2, 4, 6, 8)[j], 100 + j * 6, .9, False)
roll(133.2, 133.6, 38, 80, 124); hit(133.62, 'i', 2, 127, 1.4); battle(134, ['i','VI','III'], 2, 4, [('tpt', 1), ('hrn', 0), ('saw', 1), ('tbn', 0)], v=6); hit(134.17, 'i', 2, 126, 1.6)
for b, c in zip(range(137, 142), ('i','bII','i','bII','V')):
    braam(b, 45 + (0, 1, 0, 1, -5)[b - 137] - 12, 2.8, 116); chord('aah', b, 0, 3, c, 2, 66, 112, 5); chord('org', b, 0, 3, c, 2, 62, 98, 4); ost('brs', b, c, 2, -1, 112); ost('tub', b, c, 2, 0, 90); ost('trem', b, c, 2, 1, 96)
    for x in (0, .5, 1.5, 2): n('taiko', b, x, .5, 38, 112); D(b, x, 36, 110)
    D(b, 1, 38, 116)
hit(139.12, 'bII', 2, 122, 1.2); hit(139.58, 'i', 2, 126, 2); roll(141, 142, 41, 40, 124)
battle(142, ['i','VI','V'], 2, 4, None, brass=False, v=6); run_up('vln', 142.7, 145, 57, 105, range(12), 96); run_up('brs', 143.5, 145, 57, 84, range(12), 96); swell('aah', 143, 145, (69, 72, 76, 81), 60, 124); roll(144, 145, 38, 50, 127)
hit(145, 'i', 2, 127, 5); battle(145, ['i','VI'], 2, 4, [('tpt', 1), ('hrn', 0)], v=6, fill=False)
n('vln', 0, 146.95 * 3, 7.4, 93, 52); n('ooh', 0, 146.95 * 3, 7.4, 69, 74); n('ooh', 0, 146.95 * 3, 7.4, 76, 70); n('cel', 0, 147.4 * 3, 3, 84, 62); n('cel', 0, 147.75 * 3, 3, 83, 58); n('cel', 0, 147.9 * 3, 3, 84, 58); n('cel', 0, 148.2 * 3, 4, 81, 62)
hit(149.42, 'i', 2, 122, 1); swell('trem', 149.5, 150.7, (69, 72, 76), 90, 112); [ost('low', b, 'i', 2, -1, 108) for b in (149, 150)]; swell('brs', 149.5, 150.7, (57, 64), 80, 104)
for (x, d, p) in ((0, 2.2, 76), (2.1, .8, 74), (2.9, 1.8, 72), (4.6, 1.4, 71)): n('pno', 0, 150.8 * 3 + x, d + 1, p, 82); n('cello', 0, 150.8 * 3 + x, d, p - 12, 80)
for t, ps in ((150.8, (45, 52, 60)), (151.8, (41, 48, 57))): [n('slow', 0, t * 3, 3.1, p, 66) or n('pno', 0, t * 3, 3, p, 62) for p in ps]
for b, c in zip((153, 154), ('VI', 'V')): battle(b, [c], 2 + (b - 153), 4, None, fill=(b == 154), v=2 + 5 * (b - 153)); 
swell('trem', 152.6, 155, (69, 76, 81), 50, 124); swell('aah', 152.6, 155, (64, 69, 72), 50, 124); run_up('vln', 153.6, 155, 64, 100, range(12), 96)
hit(155, 'i', 4, 127, 2)
for b, c in zip(range(155, 158), ('i', 'bII', 'dim')): ost('vln', b, c, 4, 1, 108); ost('vl2', b, c, 4, 0, 104); chord('aah', b, 0, 3, c, 4, 74, 112, 4); braam(b, 47 + (0, 1, 6)[b - 155] - 12, 2.8, 108); [n('taiko', b, x, .5, 40, 108) for x in (0, 1, 2, 2.5)]
run_up('trem', 157, 158.3, 59, 95, range(12), 90)
hit(158.42, 'III', 4, 88, .5, False); [n('slow', 0, 158.5 * 3, 4.6, p, 74) for p in (50, 57, 62, 66)]; [n('cel', 0, 158.7 * 3 + x, 2, p, 72) for x, p in ((0, 78), (.6, 76), (.9, 78), (1.4, 74))]
for b in range(160, 164): braam(b, (35, 36, 35, 34)[b - 160], 2.9, 120 if b < 162 else 92); chord('aah', b, 0, 3, ('i','bII','i','dim')[b - 160], 4, 62, 112 if b < 162 else 82, 5)
for x, d, p in ((0, 2, 74), (2, .5, 73), (2.5, .5, 74), (3, 3, 71)): n('org', 160, x, d, p, 100); n('tbn', 160, x, d, p - 24, 112)
n('hrn', 0, 162.8 * 3, 2, 59, 86); n('hrn', 0, 163.45 * 3, 1.6, 62, 90); n('hrn', 0, 164.0 * 3, 1.5, 66, 98); roll(164.35, 165, 38, 30, 124)
# finale: the carol, everybody
k = 4; hit(165, 'i', k, 127, 1.2); battle(165, ['i','VI','VII','V','i'], k, 4, [('tpt', 1), ('hrn', 0), ('saw', 1), ('tbn', 0)], v=8, fill=True)
for b, c in zip(range(165, 170), ('i','VI','VII','V','i')): ost('glock', b, c, k, 1, 100); ost('tub', b, c, k, 0, 104); ost('tpt', b, c, k, 1, 96)
hit(165.92, 'VI', k, 118, 1, False); hit(166.75, 'VII', k, 126, 1.6); hit(168.42, 'V', k, 122, 1.4); run_up('vln', 169, 170, 71, 107, (0,2,3,5,7,8,11), 110)
hit(170, 'bVI', 7, 127, 1.2)
chord('aah', 0, 170.7 * 3, 4.9, 'bVI', 7, 74, 104, 5); chord('slow', 0, 170.7 * 3, 4.9, 'bVI', 7, 62, 88, 4); swell('trem', 171, 172.4, (74, 77, 81), 34, 118); roll(171.4, 172.4, 41, 26, 122)
hit(172.42, 'I', 7, 127, 5); [ost('vln', b, 'I', 7, 1, 104) or ost('glock', b, 'I', 7, 1, 92) or chord('aah', b, 0, 3, ('IV' if b == 173 else 'I'), 7, 74, 108, 5) or chord('hrn', b, 0, 3, ('IV' if b == 173 else 'I'), 7, 62, 104, 3) for b in (173, 174)]; n('cel', 0, 174 * 3, 4, 98, 84)
# ================================================================ ACT V, G major
for b, c in zip(range(175, 180), ('I','IV','I','VIm','VM')): ost('harp', b, c, 0, 0, 72); ost('cel', b, c, 0, 1, 66); chord('slow', b, 0, 3.1, c, 0, 62, 72, 4); root('low', b, 0, 3, c, 0, 43, 66)
n('flt', 175, 0, 5, 86, 62); n('flt', 177, 0, 3, 83, 62); n('obo', 178, 0, 5.8, 81, 66)
SN = [(0,3,74),(3,1,76),(4,2,74),(6,5.5,71),(12,3,74),(15,1,76),(16,2,74),(18,3,71)]   # Silent Night, the right way
for x, d, p in SN: n('hrn', 180, x, d, p - 12, 88); n('cel', 180, x, d, p + 12, 64); n('vln', 180, x, d, p, 60)
for b, c in zip((180, 182, 184, 186), ('I','I','IV','VM')):
    chord('slow', b, 0, 6, c, 0, 60, 66, 4); L = 6 if b < 186 else 3
    for x in range(L): n('harp', b, x, 1.6, voic(c, 0, 64, 4)[(0, 1, 2, 3, 2, 1)[x]], 64)
run_up('harp', 183.6, 184.2, 67, 103, (0,2,4,7,9,11), 86); chord('ooh', 184, 0.6, 5, 'I', 0, 74, 88, 4); chord('glock', 184, .6, 2, 'I', 0, 91, 80, 3)
for b, c in zip(range(187, 192), ('I','IV','I','IV','VM')):
    ost('pizz', b, c, 0, 0, 90); ost('glock', b, c, 0, 1, 82); root('pizz', b, 0, .5, c, 0, 43, 98); root('pizz', b, 1.5, .5, c, 0, 50, 80); chord('cla', b, 0, 2.7, c, 0, 70, 60, 2)
    if b > 188: ost('vln', b, c, 0, 1, 88); chord('hrn', b, 0, 3, c, 0, 60, 80); [n('kit', b, x * .5, .2, 83, 86 if x % 2 == 0 else 58) for x in range(6)]; root('low', b, 0, 2.8, c, 0, 43, 86)
run_up('harp', 191.3, 192, 62, 98, (0,2,4,5,7,9,11), 88); roll(191.2, 192, 38, 20, 92)
FIN = ['I','IV','VIm','VM','I','IV','I']
for b, c in zip(range(192, 199), FIN):
    vv = 96 if b < 196 else 84; ost('vln', b, c, 0, 1, vv); ost('glock', b, c, 0, 1, 88); ost('tub', b, c, 0, 0, 72); chord('aah', b, 0, 3.05, c, 0, 72, vv, 5); chord('hrn', b, 0, 3, c, 0, 60, vv, 3); root('low', b, 0, 3, c, 0, 43, vv + 6); root('cb', b, 0, 3, c, 0, 31, vv); root('tuba', b, 0, 3, c, 0, 31, vv - 8); root('timp', b, 0, 1, c, 0, 43, vv - 8)
    for x in range(6): n('kit', b, x * .5, .2, 83, 80 if x % 2 == 0 else 54)
for x, d, p in ((0,2,74),(2,1,79),(3,2,83),(5,1,81),(6,2,79),(8,1,76),(9,3,78),(12,2,79),(14,1,81),(15,2,84),(17,1,83),(18,6,83)): n('tpt', 192, x, d * .97, p, 88); n('hrn', 192, x, d * .97, p - 12, 92)
n('kit', 192, 0, .3, 49, 96); n('kit', 196, 0, .3, 49, 86); n('tub', 198.9, 0, 4, 67, 86); chord('cel', 199, 0, 3, 'I', 0, 90, 74, 4)
# stinger
for (x, p) in ((0, 43), (1, 46), (1.5, 45), (2, 42)): n('bsn', 201.6, x, .4, p, 88); n('pizz', 201.6, x, .4, p, 88)
n('trem', 0, 202.5 * 3, 3.2, 66, 62); n('trem', 0, 202.5 * 3, 3.2, 67, 62); hit(204.0, 'dim', 0, 92, .5, False)

stems = {}
for i, ev in EV.items(): stems.setdefault(I[i][0], {})[i] = ev
def render(stem):
    mid = mido.MidiFile(ticks_per_beat=480); tr = mido.MidiTrack(); mid.tracks.append(tr); tr.append(mido.MetaMessage('set_tempo', tempo=333333)); ms = []; ch = 0
    for i, ev in stems[stem].items():
        c = 9 if 'kit' in i else ch; ch += 0 if 'kit' in i else 1; ch += ch == 9; _, prog, vol, pan = I[i]; ms += [(0, 0, mido.Message('program_change', channel=c, program=prog)), (0, 1, mido.Message('control_change', channel=c, control=7, value=vol)), (0, 1, mido.Message('control_change', channel=c, control=10, value=pan))]
        for t, d, p, v in ev:
            if 0 < p < 128: ms += [(round(t * 480), 3, mido.Message('note_on', channel=c, note=p, velocity=v)), (round((t + d) * 480), 2, mido.Message('note_off', channel=c, note=p))]
    ms.sort(key=lambda m: (m[0], m[1])); last = 0
    for t, _, m in ms: tr.append(m.copy(time=t - last)); last = t
    tr.append(mido.MetaMessage('end_of_track', time=480 * 6)); f = f'{OUT}/m_{stem}.mid'; old = open(f, 'rb').read() if os.path.exists(f) and os.path.exists(f[:-3] + 'wav') else b''; mid.save(f)
    if open(f, 'rb').read() == old: return stem, 'unchanged'
    subprocess.run(['fluidsynth', '-ni', '-q', '-g', '.35', '-R', '0', '-C', '0', '-r', str(SR), '-O', 'float', '-T', 'wav', '-o', 'synth.polyphony=512', '-F', f'{OUT}/m_{stem}.wav', SF, f], check=True); return stem, sum(map(len, stems[stem].values()))
with ThreadPoolExecutor(2) as ex:
    for r in ex.map(render, stems): print(*r)
