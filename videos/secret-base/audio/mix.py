"""Original score + every sound effect, synthesized here, then mixed under the voice. Writes build/master.wav.
The score is exactly 12 bars over the film's length, with its tails wrapped round, so the video loops cleanly."""
import json, subprocess, re
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, fftconvolve
SR = 48000; tl = json.load(open("build/timeline.json")); L = tl["total"]; N = int(round(L*SR)); rs = np.random.default_rng(7)
def tt(d): return np.arange(int(d*SR))/SR
def filt(x, f, kind="low", o=2): return sosfilt(butter(o, f, kind, fs=SR, output="sos"), x)
def noise(d): return rs.standard_normal(int(d*SR))
def env(d, a=.005, k=6.): t = tt(d); return np.minimum(1, t/a)*np.exp(-t*k)
def sweep(d, f0, f1, curve=1.): t = tt(d); f = f0*(f1/f0)**((t/d)**curve); return np.sin(2*np.pi*np.cumsum(f)/SR)
def mtof(m): return 440*2**((m-69)/12)
def norm(x, p=.9): return x*p/max(1e-9, np.max(np.abs(x)))
def cat(*parts):   # [(offset, signal), ...]
    n = max(int(o*SR)+len(x) for o, x in parts); y = np.zeros(n)
    for o, x in parts: k = int(o*SR); y[k:k+len(x)] += x
    return y

# ---------------- effects ----------------
def thud(f=70, d=.35, n=.5): return sweep(d, f*2.2, f, .35)*env(d, .002, 11) + n*filt(noise(d), 900)*env(d, .001, 28)
def clack(f=900, d=.09): return (np.sin(2*np.pi*f*tt(d))+.6*np.sin(2*np.pi*f*2.71*tt(d)))*env(d, .001, 55) + .5*filt(noise(d), [600, 5000], "band")*env(d, .001, 70)
def bell(ms, d=1.4, k=4, gap=.05):
    return cat(*[(i*gap, (np.sin(2*np.pi*mtof(m)*tt(d)) + .35*np.sin(2*np.pi*mtof(m)*2*tt(d)) + .18*np.sin(2*np.pi*mtof(m)*3.01*tt(d))*np.exp(-tt(d)*9))*env(d, .003, k)) for i, m in enumerate(ms)])
def whoosh(d=.55, lo=300, hi=3800):
    x = noise(d); t = tt(d)/d; y = np.zeros_like(x)
    for f, c in ((lo, .15), (lo*3, .4), (hi, .62), (hi*1.6, .75)): y += filt(x, [f*.7, min(f*1.5, 20000)], "band")*np.exp(-((t-c)/.2)**2)
    return y*np.sin(np.pi*t)**.7
def quack(d=.2):
    t = tt(d); f = 330*(1+.18*np.exp(-t*22)-.25*t/d); ph = 2*np.pi*np.cumsum(f)/SR; x = np.sign(np.sin(ph))*.5+((ph/np.pi)%2-1)*.6
    return (filt(x, [780, 1500], "band")*1.6+filt(x, [2300, 3200], "band"))*np.minimum(1, t/.012)*np.minimum(1, (d-t)/.05)
def pillow(): f = 90+rs.random()*50; return filt(noise(.22), 700)*env(.22, .004, 18)*1.4+.5*sweep(.22, f*1.8, f, .4)*env(.22, .003, 18)
def pluck(m, d=.18): return np.sin(2*np.pi*mtof(m)*tt(d))*env(d, .002, 26)
n_tick = [0]; n_pop = [0]
def tick(): n_tick[0] += 1; m = [72, 74, 76, 79, 81, 84, 86, 88, 91][min(8, n_tick[0]//2)]; return cat((0, .7*clack(2300, .05)), (0, .6*bell([m], .7, 7)))
def pops(): n_pop[0] += 1; d = .1; m = 60+n_pop[0]*2; return sweep(d, mtof(m), mtof(m+9), .6)*env(d, .003, 24)
FX = {
 "trapdoor": lambda: cat((0, clack(420, .12)), (.03, thud(95, .3)), (.06, .5*filt(noise(.35), [250, 900], "band")*env(.35, .01, 9)), (.2, .5*thud(120, .2))),
 "fall": lambda: .55*sweep(.86, 1150, 210, 1.2)*np.minimum(1, tt(.86)/.05)*(1+.25*np.sin(2*np.pi*9*tt(.86)))+.7*np.pad(whoosh(.8), (0, int(.06*SR)))[:int(.86*SR)],
 "poof": lambda: cat((0, 1.2*thud(58, .5, .3)), (0, 1.3*filt(noise(.6), 1100)*env(.6, .01, 8)), (.16, .5*pillow()), (.3, .4*pillow())),
 "shine": lambda: .55*bell([72, 76, 79, 84, 88], 1.6, 3.2, .055),
 "clonk": lambda: cat((0, clack(620, .16)), (0, .6*bell([84], .4, 14)), (.09, .35*clack(740, .1))),
 "whoosh": lambda: whoosh(.55),
 "dig": lambda: cat((0, filt(noise(.16), [1500, 6000], "band")*env(.16, .002, 26)), (.02, .9*thud(100, .22, .9)), (.12, .55*filt(noise(.35), [500, 2600], "band")*env(.35, .02, 10)*(rs.random(int(.35*SR)) > .5))),
 "drill": lambda: (lambda d: (.55*filt(np.sign(np.sin(2*np.pi*np.cumsum(60+170*(tt(d)/d)**1.4)/SR)), 1200)+.6*filt(noise(d), [300, 2500], "band")*(.55+.45*np.sin(2*np.pi*17*tt(d))))*np.minimum(1, tt(d)/.05)*np.minimum(1, (d-tt(d))/.12))(1.15),
 "rumble": lambda: cat((0, 1.3*filt(noise(.75), 180)*env(.75, .03, 4)), (.02, .8*thud(50, .6)), (.05, .5*filt(noise(.6), [400, 1800], "band")*env(.6, .02, 7))),
 "crumble": lambda: cat(*[(.06*i+.03*rs.random(), .7*clack(500+900*rs.random(), .05)) for i in range(11)]),
 "slam": lambda: cat((0, 1.1*thud(72, .4, .7)), (0, .6*clack(310, .16))),
 "plank": lambda: clack(380+rs.random()*380, .09),
 "lid": lambda: cat((0, thud(85, .3, .8)), (.012, .5*clack(260, .12))),
 "creak": lambda: .8*filt(np.sign(np.sin(2*np.pi*np.cumsum(70+60*tt(.4)/.4+14*np.sin(2*np.pi*6*tt(.4)))/SR)), [600, 1900], "band")*np.sin(np.pi*tt(.4)/.4)**.6,
 "quack": lambda: cat((0, quack()), (.21, .85*quack(.16))),
 "tick": tick, "pop": pops, "pillow": pillow,
 "unroll": lambda: cat((0, .9*filt(noise(.55), [350, 1700], "band")*np.sin(np.pi*tt(.55)/.55)*(.6+.4*np.sin(2*np.pi*13*tt(.55)))), (.52, .7*thud(110, .2))),
 "neon": lambda: cat(*[(o, .5*filt(np.sign(np.sin(2*np.pi*120*tt(d))), [900, 5000], "band")*np.minimum(1, (d-tt(d))/.01)) for o, d in ((0, .05), (.1, .04), (.19, .07), (.34, .3))], (.34, .5*bell([79, 83, 86], 1.0, 5, .03))),
 "crunch": lambda: cat(*[(i*.022, filt(noise(.03), [1200, 7000], "band")*env(.03, .001, 90)) for i in range(5)]),
 "arcade": lambda: .5*cat(*[(i*.065, filt(np.sign(np.sin(2*np.pi*mtof(m)*tt(.08))), 4200)*env(.08, .002, 14)) for i, m in enumerate([72, 76, 79, 84, 79, 84, 88, 91, 88, 96])]),
 "servo": lambda: cat((0, .5*filt(np.sign(sweep(.3, 180, 420)), 1500)*np.sin(np.pi*tt(.3)/.3)**.5), (.29, .8*clack(700, .1))),
 "sip": lambda: filt(noise(.34), [1400, 4200], "band")*np.sin(np.pi*tt(.34)/.34)*(.5+.5*np.sin(2*np.pi*31*tt(.34)))*.7,
}
GAIN = dict(trapdoor=.8, fall=.2, poof=.85, shine=.3, clonk=.46, whoosh=.36, dig=.42, drill=.2, rumble=.34, crumble=.3, slam=.6, plank=.26, lid=.55, creak=.4, quack=.42, tick=.3, pop=.3, pillow=.42, unroll=.4, neon=.32, crunch=.3, arcade=.24, servo=.36, sip=.22)
events = json.load(open("build/events.json")); fx = np.zeros((N, 2)); rainT = next(e["t"] for e in events if e["sfx"] == "rain"); upT = [e["t"] for e in events if e["sfx"] == "whoosh"][-1]
for i, e in enumerate(events):
    if e["sfx"] == "rain": continue
    x = norm(FX[e["sfx"]]())*GAIN[e["sfx"]]*e["gain"]; p = .5+.22*np.sin(i*2.4) if e["sfx"] in ("plank", "tick", "pop", "pillow", "crumble") else .5
    k = np.arange(int(e["t"]*SR), int(e["t"]*SR)+len(x)); ok = k < N; fx[k[ok], 0] += x[ok]*np.sqrt(2*(1-p)); fx[k[ok], 1] += x[ok]*np.sqrt(2*p)
# rain: bright outside, muffled once the camera sinks into the base
T = np.arange(N)/SR; ss = lambda a, b: np.clip((T-a)/(b-a), 0, 1)**2*(3-2*np.clip((T-a)/(b-a), 0, 1)); gate = ss(rainT-.05, rainT+.15)*(1-ss(upT, upT+.3)); under = ss(28.7, 30.3)
for c in range(2):
    r = rs.standard_normal(N); drops = np.where(rs.random(N) > .9994, rs.standard_normal(N)*9, 0)
    fx[:, c] += gate*((1-under)*(.055*filt(r, [900, 9000], "band")+.1*filt(drops, [1500, 7000], "band"))+under*(.10*filt(r, 420)+.02*filt(r, [900, 5000], "band")))

# ---------------- score: 12 bars of cozy lo-fi ----------------
BEAT = L/48; mus = {k: np.zeros((N, 2)) for k in ("keys", "bass", "drum", "lead", "sneak")}
def put(tr, t, x, g=1., pan=.5):
    k = (int(round(t*SR))+np.arange(len(x))) % N; np.add.at(mus[tr][:, 0], k, x*g*np.sqrt(2*(1-pan))); np.add.at(mus[tr][:, 1], k, x*g*np.sqrt(2*pan))
def rhodes(m, d):
    t = tt(d+.5); f = mtof(m); e = np.minimum(1, t/.008)*np.exp(-t*1.5)*np.minimum(1, np.maximum(0, (d+.5-t)/.45)); return np.sin(2*np.pi*f*t+1.1*np.exp(-t*5)*np.sin(2*np.pi*f*t*1.0)+.22*np.exp(-t*11)*np.sin(2*np.pi*f*7*t))*e*(1+.12*np.sin(2*np.pi*4.6*t))
def marimba(m, d=.7): t = tt(d); f = mtof(m); return (np.sin(2*np.pi*f*t)+.3*np.sin(2*np.pi*f*3.93*t)*np.exp(-t*22))*env(d, .002, 8)
CH = [([57, 60, 64, 67], 41), ([55, 59, 62, 66], 40), ([53, 57, 60, 64], 38), ([55, 59, 60, 64], 36)]   # Fmaj9, Em9, Dm9, Cmaj7
kick = norm(sweep(.3, 150, 46, .3)*env(.3, .002, 12)); snare = norm(filt(noise(.24), [900, 6500], "band")*env(.24, .002, 20)+.5*np.sin(2*np.pi*190*tt(.24))*env(.24, .002, 24)); hat = norm(filt(noise(.07), 7500, "high")*env(.07, .001, 60))
SW = .1
for bar in range(12):
    c, b = CH[bar % 4]; t0 = bar*4*BEAT
    for o, d in ((0, 1.7), (2.5, 1.2)):
        for j, m in enumerate(c): put("keys", t0+o*BEAT+j*.012, rhodes(m, d*BEAT), .17, .35+.1*j)
    for o, m, d in ((0, b, 1.4), (1.5+SW, b, .4), (2, b+7, .9), (3.5+SW, b+12, .4)): t = tt(d*BEAT); put("bass", t0+o*BEAT, (np.sin(2*np.pi*mtof(m)*t)+.3*np.sin(4*np.pi*mtof(m)*t))*np.minimum(1, t/.01)*np.minimum(1, (d*BEAT-t)/.05)*np.exp(-t*1.2), .34)
    for o in (0, 1.75, 2.5): put("drum", t0+o*BEAT, kick, .5 if o != 1.75 else .3)
    for o in (1, 3): put("drum", t0+o*BEAT, snare, .22, .53)
    for k in range(8): put("drum", t0+(k/2+(SW if k % 2 else 0))*BEAT, hat, .075 if k % 2 else .11, .62)
    mel = [[(0, 76), (.5, 79), (1.5, 84), (2.5, 83), (3, 79)], [(0, 78), (1, 74), (1.5, 76), (3, 71)], [(0, 72), (.5, 76), (1.5, 81), (2.5, 79), (3.5, 76)], [(0, 74), (1, 72), (2, 67), (3, 69), (3.5, 72)]][bar % 4]
    for o, m in mel: put("lead", t0+(o+(SW if o % 1 else 0))*BEAT, marimba(m), .15, .4)
    for o, m in ((0, b+12), (.5, b+19), (1, b+24), (1.5, b+19), (2, b+12), (2.5, b+18), (3, b+19), (3.5, b+24)): put("sneak", t0+o*BEAT, pluck(m+12, .16), .46, .5+.12*(-1)**int(o*2))
S = lambda *k: np.interp(T, *zip(*k))[:, None]
P = json.load(open("build/timeline.json"))["lines"]; at = {l["id"]: l["start"] for l in P}; lights = [w for l in P if l["id"] == "cozy" for w in l["words"]][5]["s"]
e = .12
lay = dict(
 sneak=S((0, 1), (1.05, 1), (1.12, 0), (at["hide"]-e, 0), (at["hide"], 1), (at["cozy"]-.4, 1), (at["cozy"], .55), (lights-.1, .55), (lights, 0), (L-.5, 0), (L-.3, 1), (L, 1)),
 keys=S((0, .35), (1.05, .35), (1.12, 0), (2.02, 0), (2.06, 1), (at["hide"], 1), (at["hide"]+e, .5), (lights-.1, .4), (lights, 1), (L-.5, 1), (L-.3, .35), (L, .35)),
 bass=S((0, 0), (2.02, 0), (2.06, 1), (at["hide"]-e, 1), (at["hide"], .35), (lights-.1, .3), (lights, 1), (rainT, 1), (rainT+.3, .7), (upT, .7), (upT+.1, 0), (L, 0)),
 drum=S((0, 0), (4.2, 0), (4.3, 1), (at["hide"]-e, 1), (at["hide"], .3), (at["cozy"]-e, .3), (at["cozy"], 0), (lights, 0), (lights+.05, 1), (rainT-.05, 1), (rainT, .22), (upT, .22), (upT+.05, 0), (L, 0)),
 lead=S((0, 0), (2.02, 0), (2.06, .8), (4.2, .8), (4.3, .9), (at["hide"]-e, .9), (at["hide"], 0), (lights, 0), (lights+.05, 1), (rainT, 1), (rainT+.3, .55), (upT, .55), (upT+.1, 0), (L, 0)))
music = sum(mus[k]*lay[k] for k in mus)
ir = rs.standard_normal((int(1.3*SR), 2))*np.exp(-tt(1.3)*5)[:, None]; ir[:, 0] = filt(ir[:, 0], 3800); ir[:, 1] = filt(ir[:, 1], 3800); ir /= np.sqrt((ir**2).sum(0))
wet = np.stack([fftconvolve(music[:, c], ir[:, c]) for c in (0, 1)], 1); tail = wet[N:]; wet = wet[:N]; wet[:len(tail)] += tail; music = music+.16*wet
cr = np.where(rs.random(N) > .99985, rs.standard_normal(N), 0); music += .05*filt(cr, [1200, 7000], "band")[:, None]
music = np.stack([filt(music[:, c], 9500) for c in (0, 1)], 1)

# ---------------- mix ----------------
v, _ = sf.read("build/voice.wav"); v = v[:N]; v = np.pad(v, (0, N-len(v)))
v = filt(v, 85, "high"); v = v+.25*filt(v, [2500, 6000], "band"); v = np.tanh(1.5*norm(v))/np.tanh(1.5)
a = filt(np.abs(v), 6, "low", 1); duck = 1-.58*np.clip(a/.1, 0, 1); duck = filt(duck-1, 5, "low", 1)+1
rms = lambda x: np.sqrt(np.mean(x**2)); music *= .108/rms(music)
mix = .82*v[:, None]+music*duck[:, None]+1.2*fx*(1-.3*(1-duck[:, None])/.58)
fade = np.minimum(1, np.minimum(np.arange(N), np.arange(N)[::-1])/(.004*SR)); mix *= fade[:, None]     # no click at the loop point
sf.write("build/premix.wav", mix/max(1, np.max(np.abs(mix))/.98), SR, subtype="FLOAT")
def meter(f): r = subprocess.run(["ffmpeg", "-hide_banner", "-i", f, "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True).stderr; return float(re.findall(r"I:\s+(-?[\d.]+) LUFS", r)[-1]), float(re.findall(r"Peak:\s+(-?[\d.]+) dBFS", r)[-1])
i, _ = meter("build/premix.wav"); g = -14-i
for _ in range(3):
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", "build/premix.wav", "-af", f"volume={g}dB,aresample=192000,alimiter=limit=0.84:attack=3:release=60:level=false,aresample=48000", "-c:a", "pcm_s24le", "build/master.wav"], check=True)
    i, p = meter("build/master.wav"); g += -14-i
print("LUFS", i, "peak dBFS", p, "len", sf.info("build/master.wav").duration, "voice/music dB while speaking", round(20*np.log10(rms(.82*v[a > .05])/rms((music*duck[:, None])[a > .05])), 1))
