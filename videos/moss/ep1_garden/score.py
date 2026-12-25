"""Episode 1 score and sound design."""
from synth import *
# ---- music ----
a, b = S['s01_hook']; drone(0, b+.3, 33, .22, 300, .15); put(music, strings([57,58], 2.4, .06, .8, cut=1500, bend=-.5), .2); put(music, piano(33,5,.9), .02); put(music, piano(C5,3,.3), 1.15); put(music, piano(B4,3,.3), 1.75)
thunder(.62, .55); thunder(TL.find(0,'leaves')+.62, .3); wind(a, b, .13); boom(TL.find(0,'him')+.05, .45, 40)
a, b = S['s02_pip']; phrase(box, [A4,C5,E5,None,D5,C5,A4,None,G4+1,B4], a+.10, .52, .5); drone(a, b, 33, .16, 260, .8); put(music, strings([57,60,64], b-a-.5, .045, 1.2, cut=800), a); put(music, piano(45,4,.4), a+.05); put(music, piano(41,4,.4), a+2.7); rain(a, b, .05, 1400)
a, b = S['s03_gone']; put(music, piano(A3,4,.5), a+.05); put(music, piano(E5,3,.35), a+.55); put(music, piano(C5,3.5,.4), TL.find(2,'gone')+.05); put(music, strings([45,57,64], 2.2, .07, .7, cut=900), a+.2)
a, b = S['s04_yellow']; put(music, strings([53,57,60,64], 1.9, .09), a); put(music, strings([55,59,62,67], 1.6, .10, .4), a+1.8); phrase(piano, [53,A4,C5,F5,E5,C5,G4,55,B4,D5], a+.05, .36, .8, d=2.4, v=.42)
a, b = S['s05_rosie']; ch = [(48,64,67),(45,60,64),(53,65,69),(55,62,67)]
for i in range(15): c = ch[(i//4)%4]; put(music, pluck(c[0] if i%4 == 0 else c[1+i%2]+(12 if i%4 == 3 else 0), v=.42), a+.03+i*.235, 1, .3*(-1)**i)
phrase(box, [G5,A5,C6,A5,G5,E5,G5,C6], a+.03, .47, .5)
a, b = S['s06_red']; put(music, strings([45,52,60,64], 2.6, .10, .5, cut=1100), a); phrase(piano, [45,E4,A4,C5,B4,A4,E4], a+.05, .40, .85, d=2.6, v=.42)
a, b = S['s07_row']; put(music, strings([53,60,65], 1.4, .09, .3), a); put(music, strings([55,62,67], 1.4, .10, .3), a+1.3); put(music, strings([57,64,69,72], 1.7, .11, .3), a+2.6)
for i in range(18): c = [(53,60,65,69),(55,62,67,71),(57,64,69,72)][min(2,i//6)]; put(music, piano(c[i%4]+(12 if i%6 > 3 else 0), 1.8, .34), a+.04+i*.235, .9, .3*np.sin(i))
a, b = S['s08_field']; put(music, strings([41,53,60,65,69,72], 1.6, .17, .35, cut=2600), a-.05); put(music, strings([43,55,62,67,71,79], 1.9, .19, .4, 1.4, cut=3200), a+1.45); phrase(piano, [A5,C6,G5+5,C6,B5,D5+12,G5,B5], a, .38, .75, d=2.6, v=.5); put(music, piano(41,5,.8), a); put(music, piano(43,5,.8), a+1.5)
a, b = S['s09_cups']; phrase(box, [C5,E5,G5,E5,None,A5,G5,E5,None,D5,C5,A4], a+.35, .46, .6); put(music, strings([45,57,60], 5., .05, 1.6, cut=700), a+.2); put(music, piano(33,6,.45), a+.3)
a, b = S['s10_knock']; put(music, strings([57,64], .9, .045, .3, .25, cut=900), a)           # then silence, so the knock lands
a, b = S['s11_door']; put(music, strings([53,60,69], 2.4, .085, .8), a+.3); put(music, strings([52,59,68], 2.6, .085, .7), a+2.5); phrase(box, [C6,A5,F5,A5,None,B5,G5,E5,None,E5], a+.5, .45, .42)
a, b = S['s12_smile']; sm = TL.find(11,'smiled'); put(music, strings([45,52,57], sm-a, .075, 1.2, .6, cut=600), a); put(music, strings([33,45,46,57], b-sm+.2, .19, 1.3, .7, cut=700, bend=-1.), sm-.1); [put(music, box(n, 2.6, .4, -25*i), a+.3+i*.62*(1+.06*i), .55, .2*np.sin(i)) for i, n in enumerate([C5,E5,G5,E5,None,A5-1]) if n]
a, b = S['s13_under']; go = TL.SPEECH_END-.10; put(music, strings([26,33,38], go-a, .30, 1.6, .15, cut=260), a); put(music, strings([57,58,63], go-a-1.6, .05, 2.6, .2, cut=1600, bend=1.), a+1.6); [put(music, box(n-12, 3.2, .5, -45-14*i), a+.9+i*.74, .55, .4*np.sin(i*2)) for i, n in enumerate([C5,E5,G5,E5,A5-1,G5-1])]
a, b = S['s14_white']; put(music, box(E5,2.,.4), a+.42, .8); put(music, box(A5,2.,.3), a+.95, .6); put(music, piano(A4,2.,.3), a+1.45, .7)
# ---- sound design ----
for k in ('s04_yellow','s05_rosie','s06_red','s07_row','s08_field','s14_white'): wind(*S[k], .085)
wind(*S['s11_door'], .05); a, b = S['s05_rosie']
for i in range(9): x = T(.13); f0 = R.uniform(2700,3900); put(sfx, edge(np.sin(2*np.pi*np.cumsum(f0+900*np.sin(2*np.pi*13*x))/SR)*np.sin(np.pi*x/.13)), a+.2+i*.37+R.uniform(0,.1), .035, R.uniform(-.8,.8))
clink(S['s02_pip'][0]+.25); clink(S['s02_pip'][0]+2.9, .2, 3300); clink(TL.find(8,'two')+.38, .3, 2500)
for k in ('s02_pip','s09_cups','s10_knock','s12_smile'):
    a, b = S[k]
    for t in np.arange(a, b, .11): 
        if R.random() < .4: x = T(.02); put(sfx, edge(R.normal(0,1,len(x))*np.exp(-x*400), .0005, .005), t+R.uniform(0,.1), R.uniform(.01,.05), R.uniform(-.5,.5))
t = TL.find(3,'yellow')-.05; dig(t-.75); dig(t-.40,.4); bloom(t); t = TL.find(5,'red')-.05; dig(t-.6); bloom(t, 2)
for i, w in enumerate(('blue','peach','plum')): bloom(TL.find(6,w)+.36, 3+2*i)
a, b = S['s08_field']; put(sfx, swell(noise(2.6,(500,6000),'band',.28), 1.2, 1.2), a-.3, .5); [put(sfx, box(R.choice([77,81,84,86,89,93,96]), 1.4, .2), a+.1+2.6*(i/34)**.8, .30, R.uniform(-.8,.8)) for i in range(34)]
for i in range(3): knock(TL.KNOCK+i*.24, (1,.9,1.05)[i])
a, b = S['s11_door']; x = T(.85); f = 210+130*np.sin(2*np.pi*1.1*x)+45*np.sin(2*np.pi*5.3*x); cr = np.sign(np.sin(2*np.pi*np.cumsum(f)/SR))*(.5+.5*np.sin(2*np.pi*27*x)); put(sfx, swell(filt(cr, (500,2600), 'band'), .1, .3), a-.02, .11, .3)
x = T(.7); sm = TL.find(11,'smiled'); put(sfx, edge(filt(np.sign(np.sin(2*np.pi*100*x)), 1800)*(np.sin(2*np.pi*9.5*x) > -.2), .01, .1), sm+.02, .05); boom(sm+.05, .55, 40); put(sfx, swell(noise(1.6,(300,2600),'band',.3), 1.5, .08), sm-1.6, .30)
a, b = S['s13_under']; put(sfx, swell(noise(go-a+.3, 130, 'low', 2.2), 1.2, .2), a, .42); put(sfx, swell(noise(1.8,(200,1500),'band',.5), .5, 1.), a+.15, .42)
for t in np.arange(a+1.1, go-.1, .82): 
    for d, g in ((0,1.),(.22,.7)): x = T(.22); put(sfx, edge(np.sin(2*np.pi*np.cumsum(62*(1+.5*np.exp(-x*30)))/SR)*np.exp(-x*17)), t+d, .75*g)
for i in range(16): x = T(.12); put(sfx, edge(filt(R.normal(0,1,len(x)), (400,1500), 'band')*np.exp(-x*R.uniform(25,60))), a+1.+R.random()*(go-a-1.), R.uniform(.08,.22), R.uniform(-.9,.9))
x = T(.10); put(sfx, edge(np.sin(2*np.pi*1500*x)*np.exp(-x*50)), go-1.15, .16)
put(sfx, swell(noise(1.0,(400,7000),'band',.4), .95, .03), go-1.0, .5); boom(go, 1.25, 44); put(sfx, strings([80,81,86,87,93], .95, .32, .01, .12, cut=6500), go, .85); [put(sfx, edge(np.sin(2*np.pi*R.uniform(1200,2600)*T(.05))*np.exp(-T(.05)*90)), go+R.random()*.16, .12, R.uniform(-1,1)) for _ in range(26)]
cut(S['s14_white'][0])     # hard cut to silence
bloom(S['s14_white'][0]+.40, 0, .85)
def vfx(i, v): return filt(v, 120, 'high') if i == 10 else v+.35*filt(v, 260) if i >= 12 else v
for k, g in (('s07_row', .62), ('s08_field', .74)): a, b = (int(q*SR) for q in S[k]); music[a:b] *= g; sfx[a:b] *= g+.1     # the two fullest cues sit under quick lines
master(sys.argv[1], voice_fx=vfx)
