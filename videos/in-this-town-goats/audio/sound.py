"""Synthesized instruments, effects and music styles. No samples, no licences."""
import numpy as np
from scipy.signal import butter, sosfilt
SR = 48000; rs = np.random.default_rng(7)
tt = lambda d: np.arange(int(round(d*SR)))/SR
def filt(x, f, kind="low", o=2): return sosfilt(butter(o, f, kind, fs=SR, output="sos"), x)
noise = lambda d: rs.standard_normal(len(tt(d)))
def env(d, a=.005, k=6.): t = tt(d); return np.minimum(1, t/a)*np.exp(-t*k)
def hump(d, p=1.): return np.sin(np.pi*tt(d)/d)**p
def sweep(d, f0, f1, c=1.): return np.sin(2*np.pi*np.cumsum(f0*(f1/f0)**((tt(d)/d)**c))/SR)
def fm(f): return np.cumsum(f)/SR
mtof = lambda m: 440*2**((m-69)/12)
norm = lambda x, p=.9: x*p/max(1e-9, np.max(np.abs(x)))
sq = lambda ph: np.sign(np.sin(2*np.pi*ph)); saw = lambda ph: 2*(ph % 1)-1
def cat(*parts):
    n = max(int(o*SR)+len(x) for o, x in parts); y = np.zeros(n)
    for o, x in parts: k = int(o*SR); y[k:k+len(x)] += x
    return y
def fade(x, a=.01, b=.05): n = len(x); i = np.arange(n)/SR; return x*np.minimum(1, i/a)*np.minimum(1, i[::-1]/b)

# ---------------- effects ----------------
def thud(f=70, d=.35, n=.5): return sweep(d, f*2.2, f, .35)*env(d, .002, 11)+n*filt(noise(d), 900)*env(d, .001, 28)
def clack(f=900, d=.09): return (np.sin(2*np.pi*f*tt(d))+.6*np.sin(2*np.pi*f*2.71*tt(d)))*env(d, .001, 55)+.5*filt(noise(d), [600, 5000], "band")*env(d, .001, 70)
def bell(ms, d=1.4, k=4, gap=.05): return cat(*[(i*gap, (np.sin(2*np.pi*mtof(m)*tt(d))+.35*np.sin(4*np.pi*mtof(m)*tt(d))+.18*np.sin(6.02*np.pi*mtof(m)*tt(d))*np.exp(-tt(d)*9))*env(d, .003, k)) for i, m in enumerate(ms)])
def whoosh(d=.55, lo=300, hi=3800):
    x = noise(d); t = tt(d)/d; y = np.zeros_like(x)
    for f, c in ((lo, .15), (lo*3, .4), (hi, .62), (hi*1.6, .75)): y += filt(x, [f*.7, min(f*1.5, 20000)], "band")*np.exp(-((t-c)/.2)**2)
    return y*np.sin(np.pi*t)**.7
def quack(d=.2, f0=330):
    t = tt(d); ph = fm(f0*(1+.18*np.exp(-t*22)-.25*t/d)); x = sq(ph)*.5+saw(ph)*.6
    return (filt(x, [780, 1500], "band")*1.6+filt(x, [2300, 3200], "band"))*np.minimum(1, t/.012)*np.minimum(1, (d-t)/.05)
def scream(d, f0, f1, vib=9): t = tt(d); f = (f0+(f1-f0)*hump(d, .6))*(1+.035*np.sin(2*np.pi*vib*t)); x = saw(fm(f)); return fade((filt(x, [700, 1300], "band")*1.3+filt(x, [2200, 3400], "band")+.3*filt(noise(d), [1500, 5000], "band")), .03, .12)
def crowd(d, f=(500, 2200), dens=26):
    y = filt(noise(d), list(f), "band")*.25
    for _ in range(dens): p = rs.random()*max(.05, d-.5); k = int(p*SR); q = .35+rs.random()*.5; f0 = 180+rs.random()*320; v = filt(saw(fm(f0*(1+.18*hump(q)))), [600+rs.random()*500, 1900+rs.random()*800], "band")*hump(q); v = v[:len(y)-k]; y[k:k+len(v)] += v*.16
    return fade(y, .08, .4)
_n = {"tick": 0, "pop": 0}
def pops(): _n["pop"] = (_n["pop"]+1) % 10; m = 60+_n["pop"]*2; return sweep(.1, mtof(m), mtof(m+9), .6)*env(.1, .003, 24)
def pad_loop(d, f): return fade(f(d), .15, .3)
FX = {
 "icecrack": lambda d: cat((0, .9*thud(55, .6, .8)), *[(q*q*.42, (1-q*.6)*(filt(noise(.05), [900, 9000], "band")*env(.05, .0008, 85)+.4*sweep(.05, 2400, 900, .4)*env(.05, .001, 50))) for q in (0, .12, .2, .37, .45, .6, .72, .85, 1)]),
 "shiphorn": lambda d: fade(filt(sum(saw(fm(np.full(len(tt(1.5)), f)))*a for f, a in ((73.4, 1), (110.2, .8), (146.6, .6))), [60, 1100], "band"), .09, .45),
 "trapdoor": lambda d: cat((0, clack(420, .12)), (.03, thud(95, .3)), (.06, .5*filt(noise(.35), [250, 900], "band")*env(.35, .01, 9))),
 "fall": lambda d: sweep(d or .8, 1150, 210, 1.2)*fade(np.ones(len(tt(d or .8))), .05, .05)*(1+.25*np.sin(2*np.pi*9*tt(d or .8))),
 "rise": lambda d: sweep(d or .8, 220, 1200, .8)*fade(np.ones(len(tt(d or .8))), .05, .05)*(1+.2*np.sin(2*np.pi*8*tt(d or .8))),
 "poof": lambda d: cat((0, 1.2*thud(58, .5, .3)), (0, 1.3*filt(noise(.6), 1100)*env(.6, .01, 8))),
 "shine": lambda d: bell([72, 76, 79, 84, 88], 1.6, 3.2, .055), "chime": lambda d: bell([79, 84], 1.2, 4, .09), "ding": lambda d: bell([84, 79], 1.5, 3, .28), "star": lambda d: bell([91, 96], .8, 6, .05),
 "clonk": lambda d: cat((0, clack(620, .16)), (0, .6*bell([84], .4, 14)), (.09, .35*clack(740, .1))), "clack": lambda d: clack(500, .12), "click": lambda d: clack(1900, .04), "tick": lambda d: clack(1500, .05), "tock": lambda d: clack(1050, .06), "beep": lambda d: fade(np.sin(2*np.pi*1180*tt(.07)), .003, .02),
 "whoosh": lambda d: whoosh(d or .5), "swish": lambda d: whoosh(.28, 900, 5200), "slam": lambda d: cat((0, 1.1*thud(72, .4, .7)), (0, .6*clack(310, .16))), "thud": lambda d: thud(80, .35, .6), "step": lambda d: thud(130, .12, .8), "bigstep": lambda d: cat((0, thud(42, .8, .6)), (0, .7*filt(noise(.6), 220)*env(.6, .01, 6))),
 "quack": lambda d: cat((0, quack()), (.21, .85*quack(.16))), "quack1": lambda d: quack(.24, 350), "honk": lambda d: quack(.45, 210), "squeak": lambda d: sweep(.12, 900, 1700, .5)*env(.12, .004, 12),
 "pop": lambda d: pops(), "pillow": lambda d: filt(noise(.22), 700)*env(.22, .004, 18)*1.4+.5*sweep(.22, 200, 110, .4)*env(.22, .003, 18), "boing": lambda d: np.sin(2*np.pi*fm(260+220*np.exp(-tt(.5)*3)*np.sin(2*np.pi*13*tt(.5))))*env(.5, .004, 5),
 "crunch": lambda d: cat(*[(i*.022, filt(noise(.03), [1200, 7000], "band")*env(.03, .001, 90)) for i in range(5)]), "chomp": lambda d: cat((0, .8*thud(140, .1, .9)), (.03, FX["crunch"](0)), (.17, .8*FX["crunch"](0))),
 "alarm": lambda d: fade(filt(sq(fm(np.where((tt(d or 2)*2.6) % 1 < .5, 880., 640.))), 2600), .01, .08), "hum": lambda d: pad_loop(d or 2, lambda d: filt(saw(fm(np.full(len(tt(d)), 110.)))+saw(fm(np.full(len(tt(d)), 110.8))), 520)), "zap": lambda d: sweep(.16, 2600, 380, .6)*env(.16, .002, 9)+.5*filt(noise(.16), 3000, "high")*env(.16, .001, 20),
 "snore": lambda d: cat((0, filt(saw(fm(np.full(len(tt(.75)), 62.)))*(.5+.5*sq(27*tt(.75))), [150, 900], "band")*hump(.75)), (.85, .35*filt(noise(.6), [700, 2200], "band")*hump(.6))),
 "splash": lambda d: cat((0, filt(noise(.9), [500, 6000], "band")*env(.9, .01, 5)), (.02, .7*thud(80, .3)), *[(.12+i*.06+rs.random()*.04, .3*sweep(.07, 500+rs.random()*500, 1100, .6)*env(.07, .003, 30)) for i in range(8)]), "drip": lambda d: sweep(.09, 620, 1300, .6)*env(.09, .003, 26), "bubble": lambda d: cat(*[(i*.09+rs.random()*.05, sweep(.08, 260+rs.random()*300, 900, .7)*env(.08, .004, 24)) for i in range(7)]),
 "ocean": lambda d: pad_loop(d, lambda d: filt(noise(d), 700)*(.45+.55*(.5+.5*np.sin(2*np.pi*.22*tt(d)-1))**2)+.18*filt(noise(d), [1800, 6000], "band")*(.5+.5*np.sin(2*np.pi*.22*tt(d)-.4))**3), "wind": lambda d: pad_loop(d, lambda d: filt(noise(d), [260, 900], "band")*(.55+.45*np.sin(2*np.pi*.31*tt(d)+1))), "crickets": lambda d: pad_loop(d, lambda d: np.sin(2*np.pi*4300*tt(d))*(sq(21*tt(d)) > 0)*((tt(d)*1.7) % 1 < .38)*.5), "city": lambda d: pad_loop(d, lambda d: filt(noise(d), 260)+.06*filt(noise(d), [600, 2000], "band")), "underwater": lambda d: pad_loop(d, lambda d: filt(noise(d), 240)*(.7+.3*np.sin(2*np.pi*.5*tt(d)))),
 "rumble": lambda d: fade(filt(noise(d or 1), 150)*1.3+.3*filt(noise(d or 1), [200, 700], "band"), .05, .35), "whale": lambda d: fade(np.sin(2*np.pi*fm(170+110*np.sin(2*np.pi*.45*tt(1.9)+.5)))+.4*np.sin(4*np.pi*fm(170+110*np.sin(2*np.pi*.45*tt(1.9)+.5))), .3, .6),
 "coin": lambda d: cat((0, bell([95], .3, 14)), (.07, bell([100], .5, 9)), (.2, .4*clack(800, .08))), "can": lambda d: cat((0, clack(380, .14)), (.12, thud(120, .16, .8)), (.2, .8*clack(520, .12)), (.3, .5*clack(610, .1))), "cash": lambda d: cat((0, clack(900, .06)), (.06, bell([88, 95], .9, 5, .03))),
 "piano": lambda d: cat((0, 1.2*thud(48, .9, .8)), (0, .8*filt(noise(.5), [300, 4000], "band")*env(.5, .001, 9)), *[(rs.random()*.12, .5*np.sin(2*np.pi*mtof(m)*tt(1.6))*env(1.6, .002, 2.6)) for m in (33, 40, 46, 51, 57, 61, 66, 70, 75, 78)]),
 "vacuum": lambda d: pad_loop(d, lambda d: .7*filt(saw(fm(138+6*np.sin(2*np.pi*3*tt(d))))+saw(fm(207+6*np.sin(2*np.pi*3*tt(d)))), 1300)+.5*filt(noise(d), [900, 4200], "band")), "powerup": lambda d: fade(filt(saw(fm(40+300*(tt(.8)/.8)**2)), 1600), .02, .1), "powerdown": lambda d: fade(filt(saw(fm(300*(1-tt(1.)/1.02)**1.6+25)), 1500), .01, .15), "tangle": lambda d: cat(*[(i*.05, clack(300+i*40, .06)) for i in range(9)]),
 "stink": lambda d: fade(filt(saw(fm(110+25*np.sin(2*np.pi*5*tt(.6)))), 500), .02, .2), "grow": lambda d: cat((0, fade(sweep(d or 1., 120, 520, 1.4)*(1+.4*np.sin(2*np.pi*14*tt(d or 1.))), .05, .1)), (0, .5*FX["rumble"](d or 1.))), "smash": lambda d: cat((0, 1.2*thud(55, .7, .9)), (0, filt(noise(.7), [400, 5000], "band")*env(.7, .002, 7)), *[(.1+rs.random()*.4, .5*clack(300+rs.random()*900, .08)) for _ in range(9)]),
 "knock": lambda d: cat(*[(i*.2, thud(150, .13, .5)+.5*clack(300, .13)) for i in range(3)]), "creak": lambda d: (lambda d: filt(sq(fm(68+50*tt(d)/d+16*np.sin(2*np.pi*3.3*tt(d))+6*np.sin(2*np.pi*11*tt(d)))), [500, 1800], "band")*hump(d, .5))(d or 1.3), "scratch": lambda d: cat(*[(i*.17, filt(noise(.12), [1800, 6000], "band")*hump(.12)) for i in range(3)]), "scream1": lambda d: scream(.9, 330, 620), "scream2": lambda d: scream(.9, 620, 1050, 11), "gasp": lambda d: filt(noise(.35), [900, 3200], "band")*hump(.35, .6)*np.linspace(.3, 1, len(tt(.35))),
 "card": lambda d: filt(noise(.07), [2200, 8000], "band")*env(.07, .002, 40), "slurp": lambda d: filt(noise(.34), [1400, 4200], "band")*hump(.34)*(.5+.5*np.sin(2*np.pi*31*tt(.34))), "sob": lambda d: cat(*[(i*.28, fade(np.sin(2*np.pi*fm(620*(1-.22*tt(.2)/.2)))*(1+.3*np.sin(2*np.pi*19*tt(.2))), .02, .08)) for i in range(3)]), "lights": lambda d: cat((0, clack(700, .06)), (.02, .6*thud(110, .12))),
 "launch": lambda d: cat((0, whoosh(1.2, 200, 2600)), (0, .6*fade(sweep(1.2, 180, 760, .8), .1, .5))), "heart": lambda d: cat((0, thud(52, .22, .1)), (.18, .8*thud(46, .22, .1))), "whip": lambda d: cat((0, whoosh(.16, 900, 5000)), (.13, filt(noise(.08), 2500, "high")*env(.08, .001, 40))),
 "tear": lambda d: filt(noise(.5), [1100, 6000], "band")*hump(.5, .6)*(.6+.4*sq(38*tt(.5))), "car": lambda d: fade(filt(saw(fm((d and 95 or 95)+55*np.minimum(1, tt(d or 1.2)*1.4))), 700)+.3*filt(noise(d or 1.2), 500), .04, .3), "skid": lambda d: fade(filt(saw(fm(1150+90*np.sin(2*np.pi*17*tt(.5)))), [900, 3200], "band"), .02, .15), "zoom": lambda d: fade(filt(saw(fm(300*(1.6-1.0*tt(.8)/.8))), 1800), .1, .35)*np.exp(-((tt(.8)-.3)/.22)**2), "float": lambda d: fade(np.sin(2*np.pi*fm(520+120*np.sin(2*np.pi*5.5*tt(d or 1.2))+260*tt(d or 1.2))), .1, .4),
 "elevator": lambda d: pad_loop(d, lambda d: filt(saw(fm(np.full(len(tt(d)), 55.)))+.5*saw(fm(np.full(len(tt(d)), 82.6))), 260)+.15*filt(noise(d), 500)), "doors": lambda d: cat((0, .8*filt(noise(.55), [250, 1300], "band")*hump(.55, .6)), (.52, .6*thud(100, .14))), "roar": lambda d: fade(filt(saw(fm((88+34*hump(1.3))*(1+.08*np.sin(2*np.pi*23*tt(1.3))))), [160, 1500], "band")+.6*filt(noise(1.3), [250, 1600], "band"), .05, .4), "drone": lambda d: pad_loop(d or 2, lambda d: filt(saw(fm(np.full(len(tt(d)), 49.)))+saw(fm(np.full(len(tt(d)), 51.9))), 360)), "blip": lambda d: bell([86], .5, 9),
 "gun": lambda d: cat((0, filt(noise(.35), 3500)*env(.35, .001, 14)), (0, thud(90, .25))), "cheer": lambda d: crowd(d or 1.8), "laugh": lambda d: cat(*[(i*.14+rs.random()*.05, crowd(.55, (400, 1800), 8)) for i in range(6)]), "aww": lambda d: fade(filt(sum(saw(fm(f*(1-.12*tt(1.)))) for f in (190, 238, 286, 330)), [350, 1300], "band"), .12, .4), "shutter": lambda d: cat((0, clack(1800, .04)), (.07, clack(1300, .05))), "horn": lambda d: fade(filt(sq(fm(np.full(len(tt(.7)), 392.)))+sq(fm(np.full(len(tt(.7)), 523.)))+sq(fm(np.full(len(tt(.7)), 659.))), 2800), .01, .12), "bigbell": lambda d: bell([48, 60, 67.3, 72], 3.0, 1.3, 0),
}
DEFAULT_GAIN = dict(poof=.75, slam=.62, thud=.5, step=.2, bigstep=.75, whoosh=.36, swish=.28, fall=.2, rise=.2, shine=.3, chime=.3, ding=.42, star=.22, clonk=.46, clack=.42, click=.35, tick=.24, tock=.24, beep=.2, quack=.42, quack1=.42, honk=.4, squeak=.22, pop=.3, pillow=.42, boing=.34, crunch=.3, chomp=.5, alarm=.16, hum=.1, zap=.34, snore=.34, splash=.5, drip=.24, bubble=.26, ocean=.16, wind=.16, crickets=.03, city=.1, underwater=.22, rumble=.42, whale=.22, coin=.34, can=.5, cash=.34, piano=.85, vacuum=.14, powerup=.34, powerdown=.34, tangle=.34, stink=.3, grow=.4, smash=.85, knock=.62, creak=.4, scratch=.3, scream1=.44, scream2=.4, gasp=.3, card=.26, slurp=.24, sob=.2, lights=.4, launch=.45, heart=.6, whip=.42, tear=.4, car=.24, skid=.2, zoom=.3, float=.14, elevator=.14, doors=.4, roar=.62, drone=.2, blip=.3, gun=.5, cheer=.34, laugh=.3, aww=.26, shutter=.5, horn=.22, bigbell=.6, trapdoor=.7)

# this film's own effects
def jet(d, lo=.35, hi=1.): t = tt(d); k = hump(d, .7); return fade((filt(noise(d), 480)*1.6+filt(noise(d), [700, 3600], "band")*.5+.18*filt(saw(fm(340*(1.25-.5*t/d))), 1600))*(lo+(hi-lo)*k), .05, .35)
FX.update({
 "jetpass": lambda d: jet(1.9), "jetroar": lambda d: jet(d or 2, .8, 1.), "hiss": lambda d: filt(noise(1.1), 3200, "high")*env(1.1, .03, 3.4),
 "radar": lambda d: cat((0, bell([79], 1.0, 4.2)), (.42, .55*bell([79], .8, 5))), "ping": lambda d: bell([86], .55, 8), "tweet": lambda d: cat(*[(i*.13, sweep(.1, 2500+i*250, 3900, .6)*hump(.1)) for i in (0, 1, 3, 4)]),
 "burp": lambda d: fade(filt(saw(fm(92+26*np.sin(2*np.pi*17*tt(.38))-60*tt(.38)))*(.6+.4*sq(31*tt(.38))), [140, 1100], "band"), .02, .1),
 "riser": lambda d: filt(noise(d or .4), [900, 7000], "band")*(tt(d or .4)/(d or .4))**2+.4*sweep(d or .4, 260, 1700)*(tt(d or .4)/(d or .4))**2, "boom": lambda d: cat((0, 1.3*sweep(1.1, 130, 34, .3)*env(1.1, .002, 4)), (0, .8*filt(noise(.7), 1500)*env(.7, .002, 8))),
 "scan": lambda d: cat((0, fade(sweep(.75, 320, 1500, 1.2)*(1+.5*np.sin(2*np.pi*46*tt(.75))), .05, .1)), (0, .5*fade(filt(saw(fm(np.full(len(tt(.75)), 96.))), 900), .05, .2)), (.72, .8*bell([88], .5, 8))),
 "fan": lambda d: fade(filt(saw(fm(np.full(len(tt(d or 1.5)), 210.)))*(.55+.45*np.sin(2*np.pi*27*tt(d or 1.5))), [300, 2600], "band"), .08, .15), "deflate": lambda d: sweep(.5, 980, 150, .7)*fade(np.ones(len(tt(.5))), .01, .15)*(1+.4*np.sin(2*np.pi*22*tt(.5))),
 "flush": lambda d: fade(filt(noise(1.5), [260, 2400], "band")*(.4+hump(1.5, .5))*(1+.3*np.sin(2*np.pi*(6+9*tt(1.5))*tt(1.5))), .04, .5), "recscratch": lambda d: cat((0, filt(noise(.16), [900, 5200], "band")*hump(.16)), (.0, .8*sweep(.16, 420, 1700)*hump(.16)), (.16, .9*sweep(.3, 1900, 180, .6)*hump(.3)), (.16, filt(noise(.3), [700, 4200], "band")*hump(.3))),
 "beepbeep": lambda d: cat(*[(o, fade(sum(np.sin(2*np.pi*f*tt(.12)) for f in (1960, 2490)), .004, .03)) for o in (0, .22)]),
})
DEFAULT_GAIN.update(jetpass=.5, jetroar=.32, hiss=.2, radar=.3, ping=.24, tweet=.26, burp=.42, riser=.3, boom=.8, scan=.26, fan=.16, deflate=.28, flush=.34, recscratch=.42, beepbeep=.26)

# submarine, race car, tank and bullet train
def rev(d, f0, f1, c=1.): t = tt(d); f = f0*(f1/f0)**((t/d)**c); x = saw(fm(f))+.7*saw(fm(f*2.01))+.5*sq(fm(f*.5)); return fade(np.tanh(1.4*filt(x, [180, 4200], "band"))*(1+.15*np.sin(2*np.pi*31*t)), .02, .12)
FX.update({
 "hic": lambda d: cat((0, .5*filt(noise(.05), [900, 4000], "band")*env(.05, .001, 40)), (.02, filt(sq(fm(330+900*(tt(.13)/.13)**2)), [500, 2600], "band")*hump(.13, .6)), (.05, .4*sweep(.1, 500, 1500, .7)*hump(.1))),
 "ribbit": lambda d: cat(*[(o, filt(saw(fm(np.full(len(tt(l)), f)))*(.5+.5*sq(38*tt(l))), [350, 1900], "band")*hump(l, .6)) for o, l, f in ((0, .11, 150), (.14, .17, 210))]),
 "gulp": lambda d: cat((0, sweep(.13, 520, 160, .6)*hump(.13)), (.13, .8*sweep(.12, 180, 420, .8)*hump(.12))), "bubbles": lambda d: cat(*[(i*.07+.03*(i % 3), .8*sweep(.07, 380+70*(i*5 % 7), 900+90*(i*3 % 5), .7)*env(.07, .004, 30)) for i in range(max(3, int((d or .8)/.07)))]),
 "clang": lambda d: cat((0, sum(np.sin(2*np.pi*f*tt(.7))*env(.7, .001, k) for f, k in ((523, 7), (1187, 9), (1913, 12), (2740, 16)))), (0, .5*filt(noise(.06), [1500, 8000], "band")*env(.06, .001, 60))),
 "prop": lambda d: fade(filt(noise(d or 1.4), [90, 900], "band")*(.35+.65*np.abs(np.sin(2*np.pi*5.5*tt(d or 1.4))))+.5*filt(saw(fm(np.full(len(tt(d or 1.4)), 58.))), 400), .04, .15),
 "rev": lambda d: rev(d or 1., 95, 420, .8), "revup": lambda d: rev(d or 1., 120, 760, .9), "pass": lambda d: fade(cat((0, rev(.5, 520, 560)), (.48, rev(.75, 540, 300, .4)))*np.interp(tt(1.23), [0, .45, .62, 1.23], [.15, 1, .9, .08]), .02, .2), "horn": lambda d: fade(filt(sq(415*tt(d or .35))+sq(523*tt(d or .35)), [300, 2600], "band"), .01, .05),
 "neigh": lambda d: (lambda t: fade(filt(saw(fm((900-520*t/.9)*(1+.09*np.sin(2*np.pi*13*t)))), [700, 3000], "band")*(.6+.4*np.sin(2*np.pi*13*t)), .04, .2))(tt(.9)), "gallop": lambda d: cat(*[(i*.36+o, thud(150+40*j, .08, .7)*(1-.2*j)) for i in range(max(1, int((d or 1.1)/.36))) for j, o in enumerate((0, .09, .18))]),
 "wrench": lambda d: cat(*[(i*.03, .8*filt(noise(.025), [1800, 7000], "band")*env(.025, .001, 90)) for i in range(9)], (0, .35*filt(saw(fm(np.full(len(tt(.28)), 190.))), 1800)*fade(np.ones(len(tt(.28))), .01, .05))), "sizzle": lambda d: fade(filt(noise(d or 1), 4500, "high")*(.5+.5*filt(np.abs(noise(d or 1)), 30)), .08, .2),
 "tracks": lambda d: fade(filt(noise(d or 1), 260)+.35*filt(saw(fm(np.full(len(tt(d or 1)), 47.))), 300)+.5*filt(noise(d or 1), [900, 3000], "band")*(np.sin(2*np.pi*9*tt(d or 1)) > .55), .05, .2), "cannon": lambda d: cat((0, 1.5*sweep(1.3, 150, 30, .25)*env(1.3, .001, 3.4)), (0, 1.2*filt(noise(.9), 2600)*env(.9, .001, 7)), (.09, .5*filt(noise(1.1), 500)*env(1.1, .02, 3))),
 "kettle": lambda d: fade(np.sin(2*np.pi*fm(1500+500*np.minimum(1, tt(d or .9)*2)+18*np.sin(2*np.pi*9*tt(d or .9))))+.5*filt(noise(d or .9), [2500, 6000], "band"), .15, .12), "sip": lambda d: filt(noise(.62), [1500, 5000], "band")*hump(.62, .7)*(.55+.45*np.sin(2*np.pi*(18+22*tt(.62))*tt(.62))), "flyby": lambda d: fade(sweep(d or .8, 1500, 420, .8)*(1+.3*np.sin(2*np.pi*17*tt(d or .8))), .02, .25),
 "train": lambda d: fade(filt(noise(d or 1), [120, 1400], "band")+.5*filt(noise(d or 1), 160)+.4*filt(noise(d or 1), 2500)*(np.sin(2*np.pi*7*tt(d or 1)) > .8), .08, .25), "toot": lambda d: fade(filt(sum(saw(f*tt(d or .5)) for f in (311, 370, 466)), [250, 2400], "band"), .02, .08), "moo": lambda d: (lambda t: fade(filt(saw(fm(150+40*np.sin(np.pi*np.minimum(1, t/.7)))), [220, 1100], "band"), .08, .2))(tt(.8)),
 "cricket": lambda d: cat(*[(o+i*.045, .8*np.sin(2*np.pi*4300*tt(.03))*hump(.03)) for o in (0, .42) for i in range(4)]), "cork": lambda d: cat((0, sweep(.06, 300, 1300, .5)*env(.06, .001, 20)), (.02, .6*filt(noise(.12), [600, 3000], "band")*env(.12, .001, 30))), "maglev": lambda d: fade(sum(np.sin(2*np.pi*f*tt(d or 1.5)*(1+.02*tt(d or 1.5)))/n for n, f in ((1, 220), (2, 331), (2, 441), (4, 662))), .2, .3), "bigquack": lambda d: cat((0, 1.2*quack(.75, 150)), (0, .9*thud(60, .6, .5)), (.02, .6*quack(.7, 226))),
})
DEFAULT_GAIN.update(hic=.62, ribbit=.3, gulp=.4, bubbles=.2, clang=.34, prop=.36, rev=.26, revup=.3, **{"pass": .4}, horn=.24, neigh=.26, gallop=.3, wrench=.3, sizzle=.2, tracks=.3, cannon=.9, kettle=.16, sip=.34, flyby=.2, train=.34, toot=.3, moo=.34, cricket=.12, cork=.5, maglev=.2, bigquack=.75)
DEFAULT_GAIN.update(icecrack=.5, shiphorn=.34)

# ---------------- instruments: f(midi, seconds) ----------------
def adsr(d, a, r, k=0): t = tt(d+r); return np.minimum(1, t/a)*np.minimum(1, np.maximum(0, (d+r-t)/r))*np.exp(-t*k)
def i_rhodes(m, d): t = tt(d+.4); f = mtof(m); return np.sin(2*np.pi*f*t+1.1*np.exp(-t*5)*np.sin(2*np.pi*f*t)+.22*np.exp(-t*11)*np.sin(14*np.pi*f*t))*adsr(d, .008, .4, 1.5)*(1+.12*np.sin(2*np.pi*4.6*t))
def i_pad(m, d): t = tt(d+.6); f = mtof(m); return filt(sum(saw(f*q*t+q) for q in (.995, 1., 1.006)), min(1500, f*4))*adsr(d, .35, .6)*.5
def i_strings(m, d): t = tt(d+.3); f = mtof(m)*(1+.004*np.sin(2*np.pi*5.2*t)); return filt(sum(saw(fm(f*q)+q) for q in (.996, 1.004)), min(3200, mtof(m)*6))*adsr(d, .09, .3)*.5
def i_marimba(m, d): t = tt(.7); f = mtof(m); return (np.sin(2*np.pi*f*t)+.3*np.sin(2*np.pi*f*3.93*t)*np.exp(-t*22))*env(.7, .002, 8)
def i_box(m, d): t = tt(1.6); f = mtof(m); return (np.sin(2*np.pi*f*t)+.4*np.sin(2*np.pi*f*2.76*t)*np.exp(-t*5)+.2*np.sin(2*np.pi*f*5.4*t)*np.exp(-t*14))*env(1.6, .002, 3.2)
def i_piano(m, d): t = tt(d+1.); f = mtof(m); return sum(np.sin(2*np.pi*f*n*np.sqrt(1+.0004*n*n)*t)*np.exp(-t*(1.1+.7*n))/n**1.25 for n in range(1, 7))*np.minimum(1, t/.004)*np.minimum(1, (d+1.-t)/.6)
def pluckstr(m, d, damp=.496, bright=4000):
    n = int((d+.6)*SR); p = int(SR/mtof(m)); y = np.zeros(n); y[:p] = filt(rs.standard_normal(p), bright)
    for k in range(p, n, p): e = min(n, k+p); seg = y[k-p:e-p]; prev = np.concatenate(([y[k-p-1] if k > p else 0], seg[:-1])); y[k:e] = damp*(seg+prev)
    return y*np.minimum(1, (np.arange(n)[::-1])/(.1*SR))
def i_guitar(m, d): return pluckstr(m, d, .4985, 5200)
def i_uke(m, d): return pluckstr(m, d, .494, 6500)
def i_twang(m, d): x = pluckstr(m, d+.4, .4988, 3400); return x*(1+.35*np.sin(2*np.pi*5.5*np.arange(len(x))/SR))
def i_upright(m, d): x = pluckstr(m, d, .4975, 1200); return filt(x, 900)*1.5+.5*np.sin(2*np.pi*mtof(m)*np.arange(len(x))/SR)*np.exp(-np.arange(len(x))/SR*4)
def i_sub(m, d): t = tt(d); f = mtof(m); return (np.sin(2*np.pi*f*t)+.3*np.sin(4*np.pi*f*t))*fade(np.ones(len(t)), .01, .05)*np.exp(-t*1.2)
def i_synbass(m, d): t = tt(d); return filt(saw(mtof(m)*t)+.6*sq(mtof(m)*t*.5), 620)*fade(np.exp(-t*3), .004, .03)
def i_tuba(m, d): t = tt(d); return filt(saw(mtof(m)*t), 420)*fade(np.exp(-t*2.5), .02, .05)
def i_arp(m, d): t = tt(d+.12); return filt(sq(mtof(m)*t)+saw(mtof(m)*1.005*t), 2600)*adsr(d, .004, .12, 7)*.6
def i_steel(m, d): t = tt(1.); f = mtof(m); return (np.sin(2*np.pi*f*t+1.6*np.exp(-t*9)*np.sin(4*np.pi*f*t))+.3*np.sin(6*np.pi*f*t)*np.exp(-t*7))*env(1., .003, 5)
def i_whistle(m, d): t = tt(d+.15); f = mtof(m)*(1+.012*np.sin(2*np.pi*5.6*t)*np.minimum(1, t/.25)-.05*np.exp(-t*30)); return np.sin(2*np.pi*fm(f))*adsr(d, .04, .15)+.05*filt(noise(d+.15), [mtof(m)*.8, mtof(m)*1.25], "band")*adsr(d, .04, .15)
def i_theremin(m, d): t = tt(d+.3); f = mtof(m)*(1+.018*np.sin(2*np.pi*6*t)-.06*np.exp(-t*7)); return np.sin(2*np.pi*fm(f))*adsr(d, .1, .3)
def i_brass(m, d): t = tt(d+.08); x = saw(mtof(m)*t)+saw(mtof(m)*1.004*t); return (filt(x, 900)*.6+filt(x, 2600)*np.exp(-t*4))*adsr(d, .025, .08, 1.2)*.6
def i_organ(m, d): t = tt(d+.06); f = mtof(m); return sum(np.sin(2*np.pi*f*n*t)*a for n, a in ((1, 1), (2, .6), (3, .3), (4, .25)))*adsr(d, .01, .06)*(1+.1*np.sin(2*np.pi*6.4*t))*.5
def i_pizz(m, d): return pluckstr(m, .25, .488, 3200)*1.2
def i_cowbell(m, d): t = tt(.42); f = mtof(m); return (filt(sq(f*t)+.8*sq(f*1.483*t), [f*.8, min(9000, f*5)], "band")+.25*np.sin(2*np.pi*f*t))*env(.42, .002, 9)
def i_b808(m, d): t = tt(d+.08); f = mtof(m)*(1+1.6*np.exp(-t*38)); return np.tanh(2.6*np.sin(2*np.pi*fm(f)))*np.minimum(1, t/.003)*np.minimum(1, (d+.08-t)/.07)*np.exp(-t*1.1)
INST = {k[2:]: v for k, v in globals().items() if k.startswith("i_")}
DRUM = dict(kick=lambda: sweep(.3, 150, 46, .3)*env(.3, .002, 12), snare=lambda: filt(noise(.24), [900, 6500], "band")*env(.24, .002, 20)+.5*np.sin(2*np.pi*190*tt(.24))*env(.24, .002, 24), brush=lambda: filt(noise(.18), [2500, 9000], "band")*hump(.18, .8), hat=lambda: filt(noise(.07), 7500, "high")*env(.07, .001, 60), shaker=lambda: filt(noise(.09), 5500, "high")*hump(.09), snap=lambda: filt(noise(.12), [1500, 4200], "band")*env(.12, .001, 34)+.4*np.sin(2*np.pi*1900*tt(.12))*env(.12, .001, 60), clap=lambda: cat(*[(i*.011, filt(noise(.12), [900, 4500], "band")*env(.12, .001, 30)) for i in range(3)]), tom=lambda: sweep(.35, 190, 90, .5)*env(.35, .002, 9), wood=lambda: clack(1150, .08), timp=lambda: sweep(.9, 95, 72, .3)*env(.9, .003, 4), cym=lambda: filt(noise(1.2), 5000, "high")*env(1.2, .004, 3.5), clop=lambda: clack(720, .07))

# ---------------- goats, sirens and level-ups ----------------
def bleat(d=.5, f=1.):
    d = d or .5; t = tt(d); w = np.sin(2*np.pi*(8.5+1.5*f)*t+.6*np.sin(5*t)); f0 = 400*f*(1+.07*w+.1*np.exp(-t*16)-.12*(t/d)**2); x = saw(fm(f0))+.5*sq(fm(f0))
    y = filt(x, [650*f**.4, 1150*f**.4], "band")*1.3+filt(x, [1700, 2500], "band")*1.1+.25*filt(noise(d), [1800, 5200], "band")
    return fade(y*(.62+.38*w), .025, min(.12, d*.3))
def yawn(d=1.5): d = d or 1.5; t = tt(d); f0 = 95+120*hump(d, .8)*(1-.35*t/d); x = saw(fm(f0*(1+.012*np.sin(2*np.pi*5*t)))); o = hump(d, .7); return fade(filt(x, [300, 620], "band")*1.2+filt(x, [700, 1250], "band")*o+.35*filt(noise(d), [500, 2600], "band")*o, .18, .35)
def bigburp(d=1.15):
    d = d or 1.15; t = tt(d); jit = filt(noise(d), 22, "low", 1); jit /= np.max(np.abs(jit)); f0 = (62+46*hump(d, .6))*(1+.22*jit); x = saw(fm(f0))+.6*sq(fm(f0*.5)); m = .5+.5*np.sin(np.pi*t/d)
    return fade(np.tanh(2.6*(filt(x, [320, 800], "band")+1.6*m*filt(x, [800, 1900], "band")))*(.8+.2*jit)+.15*sweep(d, 90, 60), .02, .3)
FX.update({
 "bleat": bleat, "yawn": yawn, "bigburp": bigburp,
 "siren": lambda d: fade(filt(sq(fm(820+330*np.sin(2*np.pi*1.5*tt(d or 2)-1.2))), [500, 2600], "band"), .15, .5),
 "levelup": lambda d: cat(*[(i*.065, (sq(mtof(m)*tt(.16 if i < 5 else .6))*.35+np.sin(2*np.pi*mtof(m)*tt(.16 if i < 5 else .6)))*env(.16 if i < 5 else .6, .002, 9 if i < 5 else 5)) for i, m in enumerate((67, 72, 76, 79, 84, 88))]),
 "inhale": lambda d: fade(filt(noise(.44), [700, 3200], "band")*np.linspace(.1, 1, len(tt(.44)))**1.6, .03, .03),
 "bell2": lambda d: cat((0, bell([72, 76, 79], 1.3, 3.2, .0)), (.24, bell([67, 72, 76], 1.3, 3.2, .0))),
})
DEFAULT_GAIN.update(bleat=.34, yawn=.34, bigburp=.55, siren=.1, levelup=.34, inhale=.3, bell2=.26)

# ---------------- styles: bars of 16 steps; chords = [(voicing, bass), ...] one per bar ----------------
def style(bpm, chords, comp, bass, drums, lead, swing=0., extra=None, lp=11000, room=.16): return dict(bpm=bpm, chords=chords, comp=comp, bass=bass, drums=drums, lead=lead, swing=swing, extra=extra, lp=lp, room=room)
# comp/lead/bass/extra = (instrument, gain, pattern); chord patterns: [(step, len)], bass: [(step, offset, len)], lead: per bar [(step, midi, len)]
STYLES = {
 "heist": style(112, [([52, 58, 62], 28), ([52, 58, 62], 28), ([57, 60, 66], 33), ([54, 57, 63], 35)], ("organ", .10, [(3, 1), (10, 1)]), ("upright", .5, [(0, 0, 1.6), (3, 3, .9), (4, 5, 1.6), (7, 6, .9), (8, 7, 1.6), (12, 10, 1.6), (14, 12, 1)]), dict(snap=(.3, [4, 12]), brush=(.09, [0, 2, 4, 6, 8, 10, 12, 14]), wood=(.08, [7, 15])), ("pizz", .3, [[(0, 76, 1), (3, 75, 1), (4, 76, 1), (10, 79, 1)], [(2, 76, 1), (6, 74, 1), (8, 71, 1)], [(0, 81, 1), (3, 80, 1), (4, 81, 1), (10, 84, 1)], [(0, 78, 1), (4, 75, 1), (8, 71, 1), (12, 69, 1)]]), .1, ("strings", .13, "trem")),
 "island": style(98, [([60, 64, 67, 72], 36), ([57, 60, 64, 69], 33), ([60, 65, 69, 72], 41), ([59, 62, 67, 71], 43)], ("uke", .3, [(0, 1), (3, 1), (6, 1), (8, 1), (11, 1), (14, 1)]), ("upright", .4, [(0, 0, 3), (6, 7, 2), (8, 0, 3), (14, 7, 1)]), dict(shaker=(.14, [0, 2, 4, 6, 8, 10, 12, 14]), wood=(.12, [3, 6, 11]), kick=(.26, [0, 8])), ("steel", .22, [[(0, 76, 2), (4, 79, 2), (7, 84, 3)], [(0, 81, 2), (4, 79, 2), (10, 76, 3)], [(0, 77, 2), (3, 81, 2), (6, 84, 4)], [(0, 83, 2), (4, 79, 2), (8, 74, 4)]]), .06),
 "synth": style(104, [([57, 60, 64], 33), ([53, 57, 60], 29), ([60, 64, 67], 36), ([55, 59, 62], 31)], ("pad", .16, [(0, 15.5)]), ("synbass", .34, [(i, 0, .9) for i in range(0, 16, 2)]), dict(kick=(.5, [0, 4, 8, 12]), clap=(.22, [4, 12]), hat=(.1, [2, 6, 10, 14])), ("box", .1, [[(0, 88, 4), (6, 84, 4)], [(4, 81, 4)], [(0, 84, 4), (8, 91, 4)], [(4, 86, 4), (12, 83, 2)]]), 0, ("arp", .1, "arp")),
 "chase": style(152, [([52, 55, 59], 28), ([52, 55, 59], 28), ([48, 52, 55], 36), ([50, 54, 57], 38)], ("strings", .17, [(0, .8), (3, .8), (6, .8), (8, .8), (11, .8), (14, .8)]), ("synbass", .36, [(i, 0 if i % 4 else 0, .8) for i in range(0, 16, 2)]), dict(kick=(.46, [0, 6, 8, 14]), snare=(.26, [4, 12]), hat=(.1, list(range(0, 16, 2))), tom=(.2, [13, 15])), ("brass", .16, [[(0, 76, 2), (4, 79, 2), (8, 83, 4)], [(0, 82, 2), (4, 81, 2), (8, 79, 4)], [(0, 76, 2), (4, 79, 2), (8, 84, 4)], [(0, 86, 2), (4, 81, 2), (8, 78, 4)]])),
 "spooky": style(84, [([52, 55, 59], 40), ([51, 54, 59], 39), ([48, 52, 55], 36), ([47, 51, 54], 35)], ("pad", .1, [(0, 15)]), ("upright", .34, [(0, 0, 3), (8, 7, 3)]), dict(wood=(.12, [4, 12]), brush=(.07, [2, 6, 10, 14])), ("box", .26, [[(0, 76, 2), (4, 79, 2), (8, 83, 2), (12, 79, 2)], [(0, 78, 2), (4, 83, 2), (8, 82, 4)], [(0, 76, 2), (4, 79, 2), (8, 84, 2), (12, 83, 2)], [(0, 82, 2), (4, 78, 2), (8, 75, 4)]]), .04, ("theremin", .05, "long"), room=.34),
 "lullaby": style(72, [([60, 64, 67, 71], 36), ([57, 60, 64, 67], 33), ([57, 60, 65, 69], 41), ([55, 60, 62, 67], 43)], ("piano", .26, [(0, 6), (6, 5), (12, 4)]), ("sub", .24, [(0, 0, 10)]), dict(shaker=(.03, [4, 12])), ("box", .15, [[(0, 79, 3), (4, 83, 3), (8, 88, 5)], [(0, 84, 3), (6, 83, 3), (10, 79, 4)], [(0, 81, 3), (4, 84, 3), (8, 89, 5)], [(0, 86, 3), (6, 83, 3), (10, 79, 4)]]), 0, ("strings", .2, "chord"), room=.36),
 "noir": style(96, [([50, 53, 57, 60], 38), ([55, 58, 62, 65], 31), ([52, 55, 58, 62], 40), ([49, 55, 57, 61], 33)], ("rhodes", .16, [(2, 3), (10, 3)]), ("upright", .5, [(0, 0, 3.6), (4, 3, 3.6), (8, 7, 3.6), (12, 10, 3.6)]), dict(brush=(.14, [4, 12]), hat=(.08, [0, 4, 7, 8, 12, 15]), kick=(.18, [0, 8])), ("brass", .1, [[(4, 74, 2), (7, 77, 3)], [(4, 74, 2), (8, 72, 4)], [(2, 70, 2), (6, 74, 4)], [(4, 73, 2), (8, 69, 4)]]), .16, None),
 "muzak": style(118, [([64, 67, 71, 74], 36), ([61, 64, 67, 70], 33), ([62, 65, 69, 72], 38), ([59, 62, 65, 69], 31)], ("rhodes", .17, [(0, 2), (3, 2), (6, 2), (10, 2), (12, 2)]), ("upright", .4, [(0, 0, 3), (6, 7, 2), (8, 7, 3), (14, 0, 2)]), dict(shaker=(.11, list(range(0, 16, 2))), wood=(.12, [0, 3, 6, 10, 12]), kick=(.18, [0, 8])), ("marimba", .2, [[(0, 79, 2), (3, 76, 2), (6, 83, 4)], [(0, 82, 2), (4, 79, 4)], [(0, 81, 2), (3, 77, 2), (6, 84, 4)], [(0, 83, 2), (6, 79, 4)]]), 0),
 "western": style(88, [([52, 55, 59, 64], 40), ([52, 55, 59, 64], 40), ([48, 52, 55, 60], 36), ([47, 50, 54, 59], 35)], ("guitar", .3, [(0, 2), (3, 1), (4, 2), (8, 2), (11, 1), (12, 2)]), ("upright", .4, [(0, 0, 3), (8, 7, 3)]), dict(clop=(.13, [0, 3, 4, 7, 8, 11, 12, 15]), timp=(.3, [0])), ("whistle", .13, [[(0, 76, 2), (2, 81, 2), (4, 76, 8)], [(0, 74, 3), (4, 76, 9)], [(0, 76, 2), (2, 79, 2), (4, 84, 8)], [(0, 83, 3), (4, 78, 9)]]), 0, ("twang", .2, "roots"), room=.3),
 "race": style(138, [([60, 64, 67], 36), ([60, 65, 69], 41), ([59, 62, 67], 43), ([60, 64, 67], 36)], ("brass", .15, [(2, 1), (6, 1), (10, 1), (14, 1)]), ("tuba", .42, [(0, 0, 1.6), (4, 7, 1.6), (8, 0, 1.6), (12, 7, 1.6)]), dict(snare=(.18, [2, 6, 7, 10, 14, 15]), kick=(.36, [0, 4, 8, 12]), cym=(.05, [0])), ("marimba", .22, [[(0, 79, 1), (2, 84, 1), (4, 88, 1), (6, 84, 1), (8, 91, 3)], [(0, 89, 1), (2, 84, 1), (4, 81, 1), (8, 84, 3)], [(0, 86, 1), (2, 83, 1), (4, 79, 1), (8, 83, 3)], [(0, 84, 1), (4, 88, 1), (8, 84, 3)]])),
 "phonk": style(136, [([52, 59, 64], 28), ([52, 59, 64], 28), ([48, 55, 60], 24), ([50, 57, 62], 26)], ("strings", .1, [(0, 15)]), ("b808", .46, [(0, 0, 2.6), (3, 0, 2.4), (6, 0, 1.6), (8, 0, 2.6), (11, 3, 2.2), (14, 0, 1.8)]), dict(kick=(.5, [0, 3, 6, 8, 11, 14]), clap=(.32, [4, 12]), hat=(.1, [0, 2, 4, 6, 7, 8, 10, 12, 13, 14, 15]), cym=(.04, [0])),
   ("cowbell", .2, [[(0, 76, 1), (2, 76, 1), (3, 79, 1), (6, 76, 1), (8, 74, 1), (10, 71, 1), (12, 74, 1), (14, 76, 1)], [(0, 76, 1), (2, 76, 1), (3, 79, 1), (6, 81, 1), (8, 79, 1), (11, 78, 1), (14, 74, 1)], [(0, 79, 1), (2, 79, 1), (3, 83, 1), (6, 79, 1), (8, 76, 1), (10, 74, 1), (12, 76, 1), (14, 79, 1)], [(0, 78, 1), (3, 81, 1), (6, 78, 1), (8, 74, 1), (10, 78, 1), (12, 81, 1), (14, 83, 1)]]), 0, ("arp", .07, "arp"), room=.18),
}
