"""Episode 2: rain, a lullaby that has gone wrong, and knocking."""
from synth import *
F = TL.find; b8 = lambda m, **k: box(m, det=.35, **k)
# invitation: already in the storm
a, b = S['r01_invite']; rain(a, b, .15); wind(a, b, .10); thunder(.10, .75); thunder(F(0,'rules')-.1, .45); drone(a, b+.3, 33, .22, 260, .1); put(music, piano(33,5,.9), .02); put(music, strings([57,58], 3.6, .05, 1., cut=1300, bend=-.4), .3); creak(F(0,'invites')-.2, .9, .10); put(music, piano(B4,3,.28), F(0,'inside')+.1); put(music, piano(A4+1-1,3,.28), F(0,'rules')); 
# rule one: a lullaby, slightly out of tune
a, b = S['r02_tea']; rain(a, b, .05, 1300); phrase(b8, [A4,C5,E5,None,F5,E5,C5,None,A4], a+.1, .44, .45); drone(a, b, 33, .16, 240, .6)
q = noise(.55, (500,2600), 'band', .35); put(sfx, swell(q, .15, .2), a+.38, .16); clink(a+.95, .20); clink(F(1,'tea')+.35, .10, 2300); put(music, piano(41,4,.55), F(1,'tea')+.05)
# rule two: walking past them
a, b = S['r03_portraits']; rain(a, b, .035, 1100); [creak(a+.35+i*.95, .5, .06, 190+20*(i%3), (-1)**i*.4) for i in range(4)]; phrase(b8, [E5,D5,C5,None,B4,None,A4], a+.2, .60, .36); drone(a, b, 32, .20, 230, .8, wob=-.3); boom(F(2,'portraits')+.75, .40, 40); put(music, strings([68,69,75], 1.6, .05, .5, cut=1800), F(2,'portraits')+.5)
# rule three: lightning
a, b = S['r04_window']; go, st, wi = F(3,'goes'), F(3,'stay'), F(3,'window'); rain(a, b, .11, 3800); wind(a, b, .10); [dig(a+t, .30) for t in np.arange(.45, st-a-.2, 1.85/2)]; thunder(go, .35); thunder(st, .85); drone(a, st, 31, .20, 260, .6); riser(st+.35, wi, .22); cut(st+.02, .05); sting(wi+.02, .62); thunder(wi+.05, .9); boom(wi+.02, .55, 38)
# rule four: the power
a, b = S['r05_chairs']; ch, one, la = F(4,'chairs'), F(4,'one'), F(4,'late'); outs = (ch+.34, one+.02, la-.30, la+.24); rain(a, b, .045, 1200); hum(a, b, 60, .05); drone(a, b, 33, .16, 220, .6, wob=.5)
for i, t in enumerate(outs): clunk(t, .55); static(t-.12, t, .07); clunk(t+.16, .30)
phrase(b8, [A4,None,C5,None,B4,None,G4+1], a+.3, .62, .30); put(music, strings([80,81,87], .95, .16, .02, .3, cut=4200), la-.16); boom(la-.16, .55, 40); heart(one, la+.2, .62, .5)
# rule five: listen
a, b = S['r06_floor']; rain(a, a+3., .035, 1000); drone(a, TL.FLOOR[0]-.12, 33, .17, 200, .5); cut(TL.FLOOR[0]-.06, .30); [knock(t, .95) for t in TL.FLOOR]; creak(a+.6, .8, .06, 160)
a, b = S['r07_listen']; heart(a+.1, b-.1, .56, .6); put(music, strings([44,45,51], b-a, .13, .9, .15, cut=700, bend=.8), a); creak(a+.15, 1.2, .10, 130); cut(b, .12)
# below
a, b = S['r08_below']; a9, b9 = S['r09_knock']; boom(a, .5, 38); drone(a, b9-.2, 33, .19, 300, 1.2); [step(a+.35+i*.62, .34*(1-.12*i)) for i in range(6)]; phrase(piano, [A4,C5,B4,None,G4+1,A4], F(8,'broke')-.2, .62, .38); put(music, strings([57,60,64,69], b9-a9, .09, 1.6, .4, cut=1500), a9); phrase(piano, [E5,D5,C5,None,B4], a9+.4, .60, .32)
heart(a9+.6, TL.LAST[0]-.3, .84, .42); cut(TL.LAST[0]-.05, .35); [knock(t, 1.1+.12*i) for i, t in enumerate(TL.LAST)]
def vfx(i, v): return v if i < 7 else filt(v, 5200)+.22*filt(v, 240)          # closer, boxier, from under the boards
master(sys.argv[1], voice_fx=vfx, room=.09)
