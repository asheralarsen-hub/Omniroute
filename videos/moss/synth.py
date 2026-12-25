"""Synth kit shared by all episodes: instruments, sound effects, voice chain and master. Nothing is sampled."""
import numpy as np, subprocess, os, sys, wave
from scipy.signal import butter, sosfilt, fftconvolve
import timeline as TL
SR = 48000; N = int((TL.END+.02)*SR); S = {n: (a, b) for n, a, b in TL.SHOTS}; L = TL.LINE; R = np.random.default_rng(5)
music = np.zeros((N, 2)); sfx = np.zeros((N, 2)); voice = np.zeros((N, 2)); CUTS = []
A3,C4,D4,E4,F4,G4,A4,B4,C5,D5,E5,F5,G5,A5,B5,C6 = 57,60,62,64,65,67,69,71,72,74,76,77,79,81,83,84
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
def phrase(fn, notes, t0, step, g=1., **k):
    for i, n in enumerate(notes):
        if n is not None: put(music, fn(n, **k), t0+i*step, g, .25*np.sin(i*1.9))
def drone(t0, t1, base=33, v=.30, cut=240, a=1.2, r=.5, wob=0.): put(music, strings([base, base+7, base+12], t1-t0-r*.5, v, min(a, (t1-t0)*.5), r, cut=cut, bend=wob), t0)
def sting(t, g=1., notes=(80,81,86,87,93), d=.95): put(sfx, strings(list(notes), d, .32, .01, .15, cut=6500), t, .85*g)
def riser(t0, t1, g=.4): put(sfx, swell(noise(t1-t0, (400,7000), 'band', .4), (t1-t0)*.95, .03), t0, g)
def clink(t, g=.25, f=2900): x = T(.5); put(sfx, edge(sum(np.sin(2*np.pi*f*k*x)*np.exp(-x*(14+7*i)) for i, k in enumerate((1,1.52,2.37)))), t, g*.4, .2)
def bloom(t, semis=0, g=1.):
    x = T(.22); put(sfx, edge(np.sin(2*np.pi*np.cumsum(180+520*(x/.22)**.6)/SR)*np.exp(-x*9)), t-.02, .5*g); put(sfx, swell(noise(.35, (900,5000), 'band', .20), .02, .3), t-.10, .7*g)
    for i, m in enumerate((79,83,86,91)): put(sfx, box(m+semis, 1.6, .30), t+.05+i*.055, .55*g, -.4+.27*i)
def dig(t, g=.5): put(sfx, swell(noise(.30, (300,3200), 'band', .5), .05, .22), t, g); x = T(.15); put(sfx, edge(np.sin(2*np.pi*70*x)*np.exp(-x*25)), t+.05, g*.6)
def knock(t, g=1.): x = T(.28); y = sum(np.sin(2*np.pi*f*x)*np.exp(-x*d)*v for f, d, v in ((118,26,1.),(205,34,.7),(410,55,.4),(880,90,.2)))+filt(R.normal(0,1,len(x)),1800)*np.exp(-x*130)*.8; put(sfx, edge(y, .0008), t, g*.85, .35)
def boom(t, g=1., f=46): x = T(2.6); put(sfx, edge(np.sin(2*np.pi*np.cumsum(f*(.6+1.6*np.exp(-x*9)))/SR)*np.exp(-x*1.7), .002, .3), t, g); put(sfx, swell(noise(.6,(60,900),'band',.6),.002,.5), t, g*.7)
def wind(a, b, g=.10): d = b-a+.5; x = T(d); y = noise(d, (180,900), 'band', 1.)*(.6+.4*np.sin(2*np.pi*.33*x+a))[:,None]; put(sfx, swell(y, .25, .25), a-.25, g)
def rain(a, b, g=.12, muffle=None):
    d = b-a+.4; y = noise(d, (900,9000), 'band', .55)+noise(d, (120,500), 'band', .25); k = np.zeros((int(d*SR), 2))
    for _ in range(int(d*42)): i = R.integers(0, len(k)-400); k[i:i+400] += (R.normal(0,1,400)*np.exp(-np.arange(400)/60))[:,None]*R.uniform(.1,.6)*np.array([R.random(), R.random()])
    y = y+filt(k, 2500, 'high'); put(sfx, swell(filt(y, muffle) if muffle else y, .2, .2), a-.2, g)
def thunder(t, g=1., d=3.2): x = T(d); y = filt(R.normal(0,1,(len(x),2)), 170)*(np.exp(-x*1.1)*(1+.7*np.sin(2*np.pi*3.1*x)*np.exp(-x)))[:,None]*2.6; c = filt(R.normal(0,1,(len(x),2)), (300,4000), 'band')*np.exp(-x*14)[:,None]*.5; put(sfx, edge2(y+c), t, g)
def edge2(x, a=.004, r=.3): k = int(a*SR); q = int(r*SR); x = x.copy(); x[:k] *= np.linspace(0,1,k)[:,None]; x[-q:] *= np.linspace(1,0,q)[:,None]; return x
def heart(t0, t1, step=.82, g=.75):
    for t in np.arange(t0, t1, step):
        for d, v in ((0,1.),(.22,.7)): x = T(.22); put(sfx, edge(np.sin(2*np.pi*np.cumsum(62*(1+.5*np.exp(-x*30)))/SR)*np.exp(-x*17)), t+d, g*v)
def creak(t, d=.85, g=.11, f0=210, pan=0.): x = T(d); f = f0+f0*.6*np.sin(2*np.pi*.9/d*x)+f0*.2*np.sin(2*np.pi*5.3*x); put(sfx, swell(filt(np.sign(np.sin(2*np.pi*np.cumsum(f)/SR))*(.5+.5*np.sin(2*np.pi*27*x)), (500,2600), 'band'), .1, d*.35), t, g, pan)
def static(t0, t1, g=.10): d = t1-t0; put(sfx, edge2(noise(d, (1500,9000), 'band', .5)*(.7+.3*np.sign(np.sin(2*np.pi*23*T(d))))[:,None], .002, min(.03, d*.3)), t0, g)
def hum(t0, t1, f=100, g=.03): x = T(t1-t0); put(sfx, edge(sum(np.sin(2*np.pi*f*k*x)/k for k in (1,2,3,5)), .05, .05), t0, g)
def crickets(a, b, g=.05):
    for f, r, pan, ph in ((4300,2.1,-.6,0.),(4650,1.7,.5,.3),(3900,2.6,.1,.7)):
        for t in np.arange(a+ph, b-.25, 1/r*1.6): x = T(.24); put(sfx, edge(np.sin(2*np.pi*f*x)*(.5+.5*np.sign(np.sin(2*np.pi*34*x)))*np.sin(np.pi*x/.24), .003, .01), t, g, pan)
def whisper(a, b, g=.10):
    d = b-a; x = T(d); e = np.clip(np.sin(2*np.pi*2.3*x)+.6*np.sin(2*np.pi*3.7*x+1), 0, 1.4)*(.6+.4*np.sin(2*np.pi*.7*x)); y = noise(d, (1800,5200), 'band', .8)+noise(d, (600,1100), 'band', .3); put(sfx, edge2(y*e[:len(y),None], .05, .1), a, g)
def step(t, g=.35, f=74): x = T(.2); put(sfx, edge(np.sin(2*np.pi*np.cumsum(f*(1+.6*np.exp(-x*40)))/SR)*np.exp(-x*22)+filt(R.normal(0,1,len(x)),420)*np.exp(-x*40)*.5), t, g)
def clunk(t, g=.5): x = T(.35); put(sfx, edge(sum(np.sin(2*np.pi*f*x)*np.exp(-x*d)*v for f, d, v in ((92,18,1.),(310,45,.5),(1240,90,.25)))), t, g)
def cut(t, d=.22):  CUTS.append((t, d))          # everything but the voice dies away before t
def verb(x, d=1.9, wet=.2, cut=4200): n = int(d*SR); ir = filt(R.normal(0,1,(n,2)), cut)*np.exp(-np.arange(n)/SR*6.9/d)[:,None]; ir /= np.sqrt((ir**2).sum(0)); y = np.stack([fftconvolve(x[:,c], ir[:,c])[:N] for c in (0,1)], 1); return x+wet*y
def master(out, gm=.17, gs=.33, voice_fx=None, room=.07):
    """Record in the voice, dip the bed about 12 dB under speech, apply hard cuts and write the mix."""
    global music, sfx, voice; wd = os.path.join(os.environ.get('MOSS_WORK', '.'), 'tts')
    for i, t in enumerate(L):
        raw = subprocess.run(['ffmpeg','-v','error','-i',f'{wd}/{i:02d}.mp3','-f','f32le','-ac','1','-ar',str(SR),'-'], capture_output=True, check=True).stdout; v = filt(np.frombuffer(raw, np.float32).astype(float), 75, 'high')
        v /= np.sqrt(np.mean(v[np.abs(v) > .02]**2)); v = np.tanh(v*.17*1.4)/1.4; v = voice_fx(i, v) if voice_fx else v; put(voice, v, t)
    m = verb(music, 2.2, .42); s = verb(sfx, 1.5, .16)
    for t, d in CUTS: q = int(d*SR); e = int(t*SR); k = (np.linspace(1,0,q)**6)[:,None]; m[e-q:e] *= k; s[e-q:e] *= k
    vv = verb(voice, .7, room); env = filt(np.abs(voice).max(1), 5); act = np.clip(filt(np.clip(env/.03, 0, 1), 2.5), 0, 1); bed = m*gm*(1-.74*act)[:,None]+s*gs*(1-.62*act)[:,None]; mix = vv+bed
    f = int(.05*SR); mix[-f:] *= np.linspace(1,0,f)[:,None]; mix = np.tanh(mix*1.05); mix *= .89/np.abs(mix).max()
    with wave.open(out, 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix*32767).astype('<i2').tobytes())
    rms = lambda x: 20*np.log10(np.sqrt((x**2).mean())+1e-9)
    for i, t in enumerate(L): a, b = int(t*SR), int((t+TL.LEN[i])*SR); print(f'line {i:2d}  voice over bed {rms(vv[a:b])-rms(bed[a:b]):5.1f} dB')
