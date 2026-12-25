"""Episode 4: no tune at all. Radio, breath, wet things, and low strings that never settle."""
from synth import *
from scipy.linalg import solve_toeplitz
from script import WHO
F = TL.find; X = {k: S[k] for k in S}; rg = np.random.default_rng(12)
# ---------- wet and living sounds ----------
def env(n, a, d): t = np.arange(n)/SR; return np.clip(t/a, 0, 1)*np.exp(-t/d)
def squelch(t, g=.4, d=.32, f=520, pan=0.):
    x = T(d); n = len(x); y = np.zeros(n)
    for _ in range(int(12*d/.3)): i = int(rg.uniform(0, .75)*n); m = int(rg.uniform(.012,.05)*SR); m = min(m, n-i); tt = np.arange(m)/SR; f0 = f*rg.uniform(.5, 1.8); y[i:i+m] += np.sin(2*np.pi*np.cumsum(f0*(1+rg.uniform(.6,2.2)*tt/tt[-1]))/SR)*np.hanning(m)*rg.uniform(.3,1)
    y += filt(R.normal(0,1,n), (300,2600), 'band')*np.hanning(n)*.55*(.5+.5*np.sin(2*np.pi*rg.uniform(17,31)*x)); put(sfx, edge(y, .004), t, g, pan)
def drip(t, g=.15, pan=0.): x = T(.16); f = rg.uniform(700,1500); put(sfx, edge(np.sin(2*np.pi*np.cumsum(f*(1+1.6*x/.16))/SR)*np.exp(-x*34), .002), t, g, pan)
def gurgle(a, b, g=.3): x = T(b-a); m = filt(R.normal(0,1,len(x)), 7); m /= np.abs(m).max()+1e-9; y = np.sin(2*np.pi*np.cumsum(62+46*m)/SR)*(.5+.5*np.sign(np.sin(2*np.pi*np.cumsum(13+16*np.abs(m))/SR)))*np.clip(.3+m*1.4, 0, 1); put(sfx, swell(filt(y, 900)+filt(R.normal(0,1,len(x)),(90,420),'band')*np.clip(m, 0, 1)*1.4, .15, .2), a, g)
def crunch(t, g=1., n=9, d=.30):
    for _ in range(n): u = t+rg.uniform(0, d); x = T(.05); put(sfx, edge(filt(R.normal(0,1,len(x)), (700,5200), 'band')*np.exp(-x*rg.uniform(70,170))*2.2+np.sin(2*np.pi*rg.uniform(130,240)*x)*np.exp(-x*60), .0006, .01), u, g*rg.uniform(.35,1), rg.uniform(-.3,.3))
def growl(a, b, g=.5, f=43, rise=0.): x = T(b-a); j = filt(R.normal(0,1,len(x)), 24); j /= np.abs(j).max(); ph = 2*np.pi*np.cumsum((f+rise*x/(b-a))*(1+.35*j))/SR; y = np.sign(np.sin(ph))*(.6+.4*np.sin(ph*.5))+.5*filt(R.normal(0,1,len(x)), (200,1400), 'band')*(.5+.5*np.sin(ph)); y = filt(y, (70,260), 'band')*1.6+filt(y, (480,900), 'band')*.8+filt(y, (1700,2400), 'band')*.3; put(sfx, swell(y, min(.3,(b-a)*.3), .2), a, g)
def breath(t, g=.12, d=.75, out=False): put(sfx, swell(noise(d, (500,2600) if not out else (260,1500), 'band', .9), d*.45, d*.4), t, g)
def beat(a, b, bpm=70, g=.6):
    t = a
    while t < b: heart(t, t+.01, 1, g); t += 60/bpm
def shriek(t, d=.9, g=.8): put(sfx, strings([79,80,85,86,91,92,97], d, .26, .004, .16, cut=7500, bend=-.8), t, g); x = T(d); f = 900+500*np.exp(-x*4)+60*np.sin(2*np.pi*31*x); put(sfx, edge(np.tanh(3*np.sin(2*np.pi*np.cumsum(f)/SR))*filt(np.abs(R.normal(0,1,len(x))), 90)*np.exp(-x*3.2)), t, g*.55)
def scream(a, b, g=.5): x = T(b-a); p = x/(b-a); vib = 1+.05*np.sin(2*np.pi*8.3*x)+.05*filt(R.normal(0,1,len(x)), 30); f = (560+330*np.sin(np.pi*np.minimum(1,p*1.2)))*vib; ph = 2*np.pi*np.cumsum(f)/SR; src = sum(np.sin(ph*k)/k**.8 for k in range(1,11))+.8*R.normal(0,1,len(x)); y = filt(src,(850,1350),'band')*1.4+filt(src,(1900,2700),'band')+.3*filt(src,(3200,4200),'band'); put(sfx, filt(swell(y, .05, .15), 1500), a, g)     # heard through him
def bed(a, b, note=31, g=.20): drone(a, b, note, g, 190, .8, .4, 0.); put(music, strings([note+12, note+13], b-a, g*.35, (b-a)*.5, .3, cut=700, bend=.5), a)
def inside(a, b, g=1.):
    gurgle(a, b, .34*g); beat(a+.10, b-.1, 58, .85*g); put(sfx, swell(noise(b-a+.1, 210, 'low', 1.2)*(.55+.45*np.sin(2*np.pi*.41*T(b-a+.1)))[:,None], .1, .1), a, .42*g)
    for t in np.arange(a+.25, b-.2, .62): squelch(t+rg.uniform(-.15,.15), .20*g, rg.uniform(.22,.45), rg.uniform(260,620), rg.uniform(-.6,.6))
    for t in np.arange(a+.4, b-.1, .47): drip(t+rg.uniform(-.2,.2), .12*g, rg.uniform(-.8,.8))
# ---------- the call ----------
a, b = 0, X['c02_walls'][1]; inside(a, b, 1.); bed(a, b, 29, .20); breath(1.95, .16); breath(F(1,"it's")-.42, .15); breath(F(1,"it's",1)-.44, .15); br = F(1,'breath'); squelch(br-.12, .75, .75, 210); growl(br-.05, b, .22, 36); riser(b-.75, b, .22); static(0, .07, .35)
# ---------- the house ----------
h = X['c03_hall'][0]; ro = X['c06_room'][0]; cut(h, .05); static(h, h+.16, .42); hum(h, TL.DARK, 60, .016); bed(h, X['c04_two'][0], 33, .15); wind(h, ro, .035); [step(t, .22, 76) for t in np.arange(h+.35, h+4.6, .62)]; creak(h+1.1, .7, .07, 150); static(TL.LINE[3]-.16, TL.LINE[3]-.02, .16); static(TL.end(3)+.02, TL.end(3)+.12, .14); [drip(t, .10, .4) for t in np.arange(h+.8, ro, .93)]; [breath(t, .05, .6, k % 2 == 1) for k, t in enumerate(np.arange(h+.3, ro, .85))]
a, b = X['c04_two']; no, one = F(4,'no'), F(4,'one'); bed(a, b, 32, .18); put(sfx, strings([44,50,51,56], 1.4, .22, .02, .5, cut=1500), no-.10, .6); boom(no-.10, .50, 40); squelch(no+.05, .28, .4); put(sfx, strings([68,69,74,75], b-one+.1, .13, .35, .2, cut=2600), one-.05, .7); boom(one-.05, .35, 36)
a, b = X['c05_door']; bed(a, TL.KNOCK[0]-.35, 31, .22); [step(t, .20, 70) for t in np.arange(a+.3, TL.LINE[6]+.2, .72)]; [static(t, t+.12, .15) for t in (TL.LINE[5]-.15, TL.end(5)+.02)]; cut(TL.KNOCK[0]-.30, .25)
for i, t in enumerate(TL.KNOCK): boom(t, .62+.16*i, 58); knock(t, .9+.15*i); squelch(t+.02, .5, .30, 240); put(sfx, edge(filt(R.normal(0,1,int(.2*SR)), (200,900), 'band')*np.exp(-T(.2)*24)), t, .5)
# ---------- his room ----------
a, b = X['c06_room']; creak(a+.05, 1.7, .34, 96); creak(a+.75, .9, .20, 170, .3); tu = TL.TURN; bed(a, tu, 30, .22); gurgle(a+.5, tu, .16)
for t in np.arange(a+.55, tu-.05, .54): squelch(t, .42, .34, 380, .1); crunch(t+.10, .34, 4, .14)
static(TL.LINE[7]-.15, TL.LINE[7]-.02, .16); cut(tu, .06)
for k, t in enumerate((tu+.03, tu+.33, tu+.58)): crunch(t, .60+.15*k, 7, .16); put(music, strings([43+k*3, 44+k*3], .5, .16, .05, .3, cut=1100), t)
growl(tu+.70, TL.DARK, .34, 38); riser(tu+.5, TL.DARK, .30); cut(TL.DARK, .03); clunk(TL.DARK, .5); bk = TL.BACK; shriek(bk, 1.0, .85); boom(bk, 1., 42); static(bk-.02, bk+.10, .4)
a, b = X['c08_close']; growl(bk+.55, b, .16, 33); beat(bk+.7, b, 96, .60); [breath(t, .15, .85, True) for t in (bk+1.0, bk+2.35, bk+3.5)]; [drip(t, .14, .2) for t in np.arange(bk+.9, b, .55)]; put(music, strings([32,33,39], b-bk, .16, 1., .3, cut=520), bk+.3)
a, b = X['c09_belly']; bl = X['c10_grin'][1]; g_ = TL.GRIN; lu, bi = TL.LUNGE, TL.BITE; beat(a, g_, 112, .62); squelch(a+.2, .55, .7, 200); squelch(F(11,'i')-.05, .5, .6, 260); squelch(F(11,'light')-.1, .75, .9, 220); scream(F(11,'light')+.42, F(12,"she")-.25, .20); put(music, strings([56,57,62,63], g_-a, .10, 1.8, .2, cut=1800, bend=1.), a); gurgle(a, lu, .24)
growl(g_, lu, .42, 40, 16); riser(g_, lu, .42); beat(g_, lu, 138, .7); cut(lu, .04); shriek(lu, bi-lu+.03, 1.0); growl(lu, bi+.05, 1.3, 62, 60); crunch(bi-.05, 1.6, 24, .34); boom(bi-.04, 1.1, 38); squelch(bi+.06, .9, .55, 180); squelch(bi+.45, .4, .6, 160)
# ---------- unit twelve ----------
a, b = X['c11_inside']; wk = TL.WAKE; static(bi+.30, bi+.62, .22); static(TL.LINE[13]-.12, TL.LINE[13]-.01, .18); inside(bi+.55, b, .9); clunk(wk, .30); clunk(wk+.42, .22); static(wk, wk+.08, .2); bed(wk, b, 29, .22); breath(wk+.2, .16, .5); breath(F(14,"it's")-.40, .16, .4); wt = F(14,'wet'); put(sfx, strings([67,68,73,74,79], b-wt+.1, .16, .5, .05, cut=3200, bend=.8), wt-.2, .75); boom(wt-.2, .5, 40); crunch(wt-.12, .3, 5, .2); cut(b, .03)
# ---------- voices ----------
def lpc_whisper(v, order=30, fr=.028):
    """Keep the shape of the mouth, throw away the vocal cords: a real whisper."""
    d = 3; x = v[::d]; sr = SR//d; n = int(fr*sr); hop = n//2; w = np.hanning(n); x = np.r_[x, np.zeros(n)]; pe = np.r_[x[0], x[1:]-.95*x[:-1]]; out = np.zeros(len(x)+n); nz = np.random.default_rng(3).normal(0, 1, len(x)+n); from scipy.signal import lfilter
    for i in range(0, len(x)-n, hop):
        s = pe[i:i+n]*w; r = np.correlate(s, s, 'full')[n-1:n+order]; 
        if r[0] < 1e-7: continue
        r = r.copy(); r[0] *= 1.0008; a_ = solve_toeplitz(r[:-1], r[1:]); e = max(1e-12, r[0]-a_@r[1:]); y = lfilter([1], np.r_[1, -a_], nz[i:i+n]*math.sqrt(e/n*2.6)); out[i:i+n] += y*w
    out = out[:len(v)//d+1]; y = np.repeat(out, d)[:len(v)]; return filt(filt(np.r_[y, np.zeros(max(0, len(v)-len(y)))], 7000), 160, 'high')
import math
def splice(i, v):
    segs = TL.SPLICE[i]; L_ = int((TL.LEN[i]+.35)*SR); o = np.zeros(L_+SR)
    for s0, s1, d0 in segs: a_, b_ = int(s0*SR), min(len(v), int(s1*SR)); q = v[a_:b_].copy(); f = int(.012*SR); q[:f] *= np.linspace(0,1,f); q[-f:] *= np.linspace(1,0,f); j = int(max(0,d0)*SR); q = q[:len(o)-j]; o[j:j+len(q)] += q
    return o[:L_]
def fx(i, v):
    v = splice(i, v); w = WHO[i]
    if w == 'D': y = np.tanh(filt(filt(v, 420, 'high', 3), 2900, 'low', 3)*4.2)/2.6; m = np.abs(filt(np.abs(v), 12)) > .004; return y+filt(R.normal(0,1,len(v)), (900,3600), 'band')*.012*m
    if w == 'C': y = lpc_whisper(v); y *= .15/np.sqrt(np.mean(y[np.abs(y) > .01]**2)+1e-9); y = np.tanh((y+.16*v)*1.3); return filt(filt(y, 240, 'high'), 5200)*(1.05 if i == 1 else 1.25)
    y = v*1.0; y = np.tanh(y*1.5)/1.35; return y if i < 14 else filt(y, 3600)*1.05
for i, k in {0:.72, 1:.60, 4:.48, 5:.85, 7:.40, 8:.70, 9:.32, 11:.55, 12:.55, 13:.62, 14:.52}.items():      # make room for the words
    a_, b_ = int((TL.LINE[i]-.08)*SR), int((TL.end(i)+.10)*SR); f = int(.10*SR); e = np.full(b_-a_, k); e[:f] = np.linspace(1, k, f); e[-f:] = np.linspace(k, 1, f); sfx[a_:b_] *= e[:,None]; music[a_:b_] *= (.5+.5*e)[:,None]
master(sys.argv[1], gm=.20, gs=.36, voice_fx=fx, room=.08)
