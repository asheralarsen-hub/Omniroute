"""Original score, sound design and voice mix, all synthesised. Usage: audio.py <out.wav>"""
import numpy as np, subprocess, os, sys
from scipy.signal import butter, sosfilt, fftconvolve
import timeline as TL
SR = 48000; N = int((TL.END+.02)*SR); S = {n: (a, b) for n, a, b in TL.SHOTS}; L = TL.LINE; R = np.random.default_rng(5)
music = np.zeros((N, 2)); sfx = np.zeros((N, 2)); voice = np.zeros((N, 2))
def T(d): return np.arange(int(d*SR))/SR
def hz(m): return 440*2**((m-69)/12)
def filt(x, f, kind='low', o=2): return sosfilt(butter(o, f, kind, fs=SR, output='sos'), x, axis=0)
def put(bus, x, t, g=1., pan=0.):
    i = int(t*SR)
    if x.ndim == 1: x = np.stack([x*np.sqrt(.5*(1-pan)), x*np.sqrt(.5*(1+pan))], 1)*1.2
    if i < 0: x = x[-i:]; i = 0
    n = min(len(x), N-i)
    if n > 0: bus[i:i+n] += x[:n]*g
def edge(x, a=.004, r=.03): k = int(a*SR); q = int(r*SR); x = x.copy(); x[:k] *= np.linspace(0,1,k); x[-q:] *= np.linspace(1,0,q); return x
def piano(m, d=3., v=.5):
    f = hz(m); t = T(d); x = sum(np.sin(2*np.pi*f*k*np.sqrt(1+.0004*k*k)*t+k)*(1/k**1.7)*np.exp(-t*(.9+.55*k)*(f/260)**.35) for k in range(1, 9))
    ham = filt(R.normal(0,1,len(t)), 900)*np.exp(-t*60)*.25; return edge(filt(x+ham, 900+2600*v), .003, .2)*v
def box(m, d=2.2, v=.4, det=0.):
    f = hz(m)*2**(det/1200); t = T(d); return edge((np.sin(2*np.pi*f*t)*np.exp(-t*2.6)+.45*np.sin(2*np.pi*f*2.756*t)*np.exp(-t*6)+.2*np.sin(2*np.pi*f*5.404*t)*np.exp(-t*13)), .001, .1)*v
def pluck(m, d=.9, v=.4): f = hz(m); t = T(d); return edge(sum(np.sin(2*np.pi*f*k*t)/k*np.exp(-t*(5+3*k)) for k in range(1,7)), .002)*v
def strings(ms, d, v=.12, a=1., r=1.2, cut=1500, bend=0.):
    t = T(d+r); out = np.zeros((len(t), 2))
    for m in ms:
        for c in (-9,-4,3,8):
            f = hz(m)*2**(c/1200)*2**(bend*t/d/12)*(1+.0022*np.sin(2*np.pi*(4.7+c*.03)*t+c)); ph = np.cumsum(f)/SR+R.random(); w = 2*(ph%1)-1; p = .5+c*.045; out[:,0] += w*(1-p); out[:,1] += w*p
    e = np.clip(t/a, 0, 1)**1.5*np.clip((d+r-t)/r, 0, 1); return filt(out, cut)*e[:,None]*v/np.sqrt(len(ms))
def noise(d, f, kind='low', v=.2): return filt(R.normal(0,1,(int(d*SR),2)), f, kind)*v
def swell(x, a, r): n = len(x); k = int(a*SR); q = int(r*SR); e = np.ones(n); e[:k] = np.linspace(0,1,k)**1.5; e[n-q:] *= np.linspace(1,0,q)**1.5; return x*(e[:,None] if x.ndim == 2 else e)
# ---- music ----
A3,C4,D4,E4,F4,G4,A4,B4,C5,D5,E5,F5,G5,A5,B5,C6 = 57,60,62,64,65,67,69,71,72,74,76,77,79,81,83,84
def phrase(fn, notes, t0, step, g=1., **k):
    for i, n in enumerate(notes):
        if n is not None: put(music, fn(n, **k), t0+i*step, g, .25*np.sin(i*1.9))
a, b = S['s01_hook']; put(music, piano(45,5,.5), .02); put(music, piano(A4,4,.5), .02); put(music, piano(C5,4,.45), .55, 1, .2); put(music, piano(E5,4,.5), 1.08, 1, -.1); put(music, piano(D5,3,.35), 2.0); put(music, strings([45,52,60], 2.6, .10, .9), 0)
a, b = S['s02_pip']; phrase(box, [C5,E5,G5,E5,A5,G5,E5,C5,D5,F5,A5,G5,E5], a+.05, .40, .55); [put(music, piano(m,3,.35), a+k*1.6) for k, c in enumerate(([48,55],[53,60],[43,59],[48,52])) for m in c]; put(music, strings([60,64,67], b-a-.5, .055, 1.), a)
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
def clink(t, g=.25, f=2900): x = T(.5); put(sfx, edge(sum(np.sin(2*np.pi*f*k*x)*np.exp(-x*(14+7*i)) for i, k in enumerate((1,1.52,2.37)))), t, g*.4, .2)
def bloom(t, semis=0, g=1.):
    x = T(.22); put(sfx, edge(np.sin(2*np.pi*np.cumsum(180+520*(x/.22)**.6)/SR)*np.exp(-x*9)), t-.02, .5*g); put(sfx, swell(noise(.35, (900,5000), 'band', .20), .02, .3), t-.10, .7*g)
    for i, m in enumerate((79,83,86,91)): put(sfx, box(m+semis, 1.6, .30), t+.05+i*.055, .55*g, -.4+.27*i)
def dig(t, g=.5): put(sfx, swell(noise(.30, (300,3200), 'band', .5), .05, .22), t, g); x = T(.15); put(sfx, edge(np.sin(2*np.pi*70*x)*np.exp(-x*25)), t+.05, g*.6)
def knock(t, g=1.): x = T(.28); y = sum(np.sin(2*np.pi*f*x)*np.exp(-x*d)*v for f, d, v in ((118,26,1.),(205,34,.7),(410,55,.4),(880,90,.2)))+filt(R.normal(0,1,len(x)),1800)*np.exp(-x*130)*.8; put(sfx, edge(y, .0008), t, g*.85, .35)
def boom(t, g=1., f=46): x = T(2.6); put(sfx, edge(np.sin(2*np.pi*np.cumsum(f*(.6+1.6*np.exp(-x*9)))/SR)*np.exp(-x*1.7), .002, .3), t, g); put(sfx, swell(noise(.6,(60,900),'band',.6),.002,.5), t, g*.7)
def wind(a, b, g=.10): d = b-a+.5; x = T(d); y = noise(d, (180,900), 'band', 1.)*(.6+.4*np.sin(2*np.pi*.33*x+a))[:,None]; put(sfx, swell(y, .25, .25), a-.25, g)
for k in ('s01_hook','s04_yellow','s05_rosie','s06_red','s07_row','s08_field','s14_white'): wind(*S[k], .085)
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
sfx[int((S['s14_white'][0]-.04)*SR):int(S['s14_white'][0]*SR)] *= 0; music[int((go+.02)*SR):int((S['s14_white'][0])*SR)] *= 0      # hard cut to silence
bloom(S['s14_white'][0]+.40, 0, .85)
for k, g in (('s07_row', .62), ('s08_field', .74)): a, b = (int(q*SR) for q in S[k]); music[a:b] *= g; sfx[a:b] *= g+.1     # the two fullest cues sit under quick lines
# ---- voice ----
wd = os.path.join(os.environ.get('MOSS_WORK','.'), 'tts')
for i, t in enumerate(L):
    raw = subprocess.run(['ffmpeg','-v','error','-i',f'{wd}/{i:02d}.mp3','-f','f32le','-ac','1','-ar',str(SR),'-'], capture_output=True, check=True).stdout; v = np.frombuffer(raw, np.float32).astype(float); v = filt(v, 75, 'high'); v /= np.sqrt(np.mean(v[np.abs(v) > .02]**2)); v = np.tanh(v*.17*1.4)/1.4
    if i == 10: v = filt(v, 180, 'high')*.92
    if i >= 12: v = v+.35*filt(v, 260)
    put(voice, v, t, 1., .12 if i == 10 else 0)
def verb(x, d=1.9, wet=.2, cut=4200): n = int(d*SR); ir = filt(R.normal(0,1,(n,2)), cut)*np.exp(-np.arange(n)/SR*6.9/d)[:,None]; ir /= np.sqrt((ir**2).sum(0)); y = np.stack([fftconvolve(x[:,c], ir[:,c])[:N] for c in (0,1)], 1); return x+wet*y
s14 = int(S['s14_white'][0]*SR); mv = music.copy(); mv[s14:] = 0; wetm = verb(mv, 2.4, .42); wetm[s14:] *= np.exp(-np.arange(N-s14)/SR*14)[:,None]; tail = music.copy(); tail[:s14] = 0; music = wetm+verb(tail, 2., .4)
sfx = verb(sfx, 1.5, .16); q = int(.22*SR); sfx[s14-q:s14] *= (np.linspace(1,0,q)**6)[:,None]; wq = music[s14-q:s14]; wq *= (np.linspace(1,0,q)**6)[:,None]; vv = verb(voice, .7, .07); env = filt(np.abs(voice).max(1), 5); act = np.clip(filt(np.clip(env/.03, 0, 1), 2.5), 0, 1); duck = 1-.74*act; sd = 1-.62*act; mix = vv*1.0+music*.17*duck[:,None]+sfx*.33*sd[:,None]   # bed drops ~12 dB under speech, breathes back between lines
f = int(.05*SR); mix[-f:] *= np.linspace(1,0,f)[:,None]; mix = np.tanh(mix*1.05); mix *= .89/np.abs(mix).max(); import wave
with wave.open(sys.argv[1], 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix*32767).astype('<i2').tobytes())
rms = lambda x: round(20*np.log10(np.sqrt((x**2).mean())+1e-9), 1); print('voice', rms(vv), 'music', rms(music*.17*duck[:,None]), 'sfx', rms(sfx*.33*sd[:,None]))
if '--check' in sys.argv:       # voice level over everything else, line by line
    bed = music*.17*duck[:,None]+sfx*.33*sd[:,None]
    for i, t in enumerate(L): a, b = int(t*SR), int((t+TL.LEN[i])*SR); print(f'line {i:2d}  voice over bed {rms(vv[a:b])-rms(bed[a:b]):5.1f} dB')
