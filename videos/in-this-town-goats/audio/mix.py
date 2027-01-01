"""Score + effects + voice: python3 audio/mix.py .  ->  build/master.wav at -14 LUFS."""
import json, re, subprocess, sys
import numpy as np, soundfile as sf
from scipy.signal import fftconvolve
from sound import *
def score(name, L, cues):
    st = STYLES[name]; bars = max(4, round(L*st["bpm"]/240)); step = L/(bars*16); N = int(round(L*SR)); tr = {}
    def put(k, t, x, g, pan=.5):
        if k not in tr: tr[k] = np.zeros((N+4*SR, 2))
        i = int(round(t*SR)); x = x[:max(0, N+4*SR-i)]; tr[k][i:i+len(x), 0] += x*g*np.sqrt(2*(1-pan)); tr[k][i:i+len(x), 1] += x*g*np.sqrt(2*pan)
    sw = lambda s: s+(st["swing"]*2 if s % 4 == 2 else 0); memo = {}
    def play(i, m, d):
        k = (i, m, round(d, 2))
        if k not in memo: memo[k] = norm(INST[i](m, d), 1)
        return memo[k]
    hits = {k: norm(DRUM[k](), 1) for k in st["drums"]}
    for b in range(bars):
        ch, bass = st["chords"][b % len(st["chords"])]; t0 = b*16*step; ci, cg, cp = st["comp"]; bi, bg, bp = st["bass"]; li, lg, lp = st["lead"]
        for s, d in cp:
            for j, m in enumerate(ch): put("keys", t0+sw(s)*step+j*.008, play(ci, m, d*step), cg, .34+.1*j)
        for s, o, d in bp: put("bass", t0+sw(s)*step, play(bi, bass+o, d*step), bg)
        for k, (g, ss) in st["drums"].items():
            for s in ss: put("drum", t0+sw(s)*step, hits[k], g*(1 if s % 4 == 0 else .8), dict(hat=.64, shaker=.36, snap=.58, wood=.4, clop=.44).get(k, .5))
        for s, m, d in lp[b % len(lp)]: put("lead", t0+sw(s)*step, play(li, m, d*step), lg, .42)
        if st["extra"]:
            xi, xg, mode = st["extra"]
            if mode == "arp":
                for s in range(16): m = (ch+[ch[0]+12])[(s*3) % 4]+12; put("extra", t0+s*step, play(xi, m, .8*step), xg, .35+.3*(s % 2))
            elif mode == "trem":
                for s in range(16): put("extra", t0+s*step, play(xi, ch[0]+12, .55*step), xg*(.6+.4*s/15)); put("extra", t0+s*step, play(xi, ch[1]+12, .55*step), xg*(.6+.4*s/15), .6)
            elif mode == "chord":
                for j, m in enumerate(ch): put("extra", t0, play(xi, m, 15.5*step), xg*.5, .3+.13*j)
            elif mode == "long": put("extra", t0, play(xi, ch[2]+12, 13*step), xg, .6)
            elif mode == "roots":
                for s, o in ((0, 0), (6, 7), (10, 12)): put("extra", t0+s*step, play(xi, bass+12+o, 4*step), xg, .62)
    T = np.arange(N)/SR; mus = np.zeros((N, 2)); cues = cues or [[0, dict(keys=1, bass=1, drum=1, lead=1, extra=1), 0]]
    for k, x in tr.items():
        xs, ys, cur = [0.], [cues[0][1].get(k, 0) if cues[0][0] <= .02 else 0], None; cur = ys[0]
        for t, lay, fd in cues:
            v = lay.get(k, 0); xs += [max(xs[-1]+1e-4, t), max(xs[-1]+1e-4, t)+max(fd, .01)]; ys += [cur, v]; cur = v
        mus += x[:N]*np.interp(T, xs, ys)[:, None]
    ir = rs.standard_normal((int(1.4*SR), 2))*np.exp(-tt(1.4)*4.6)[:, None]; ir = np.stack([filt(ir[:, c], 4200) for c in (0, 1)], 1); ir /= np.sqrt((ir**2).sum(0))
    mus += st["room"]*np.stack([fftconvolve(mus[:, c], ir[:, c])[:N] for c in (0, 1)], 1)
    return np.stack([filt(mus[:, c], st["lp"]) for c in (0, 1)], 1)
def sections(M, L, N):                                   # town tune -> dead silence -> phonk -> reveal -> chase -> town tune
    y = np.zeros((N, 2)); up, dn = .02, .05
    for name, a, b, g, fo in (("muzak", 0, M["gulp"]-.5, 1, .45), ("phonk", M["up"], M["baa"]-.05, 1.12, dn), ("heist", M["truth"], M["wallcut"], .8, dn), ("chase", M["wallcut"], M["burp"]-.45, 1, dn), ("muzak", M["snail"], L, 1, .5)):
        bar = 240/STYLES[name]["bpm"]; bars = max(4, int(np.ceil((b-a)/bar))); x = score(name, bars*bar, None); act = np.abs(x).max(1) > 1e-3; x *= g*.105/np.sqrt(np.mean(x[act]**2)); i = int(a*SR); n = min(int((b-a)*SR), N-i, len(x)); k = np.arange(n)/SR
        y[i:i+n] += x[:n]*(np.minimum(1, k/up)*np.minimum(1, k[::-1]/fo))[:, None]
    return y
def main(ep):
    story = json.load(open(f"{ep}/story.json")); b = f"{ep}/build"; cues = json.load(open(f"{b}/cues.json")); tl = json.load(open(f"{b}/timeline.json")); L = tl["total"]; N = int(round(L*SR)); T = np.arange(N)/SR
    v, _ = sf.read(f"{b}/voice.wav"); v = np.pad(v[:N], (0, max(0, N-len(v)))); fx = np.zeros((N, 2)); say, near = np.zeros(N), np.zeros(N)
    for l in tl["lines"]:
        for w in l["words"]: say[int(max(0, w["s"]-.03)*SR):int((w["e"]+.04)*SR)] = 1; near[int(max(0, w["s"]-.1)*SR):int((w["e"]+.05)*SR)] = 1      # music dips just before each word
    for i, e in enumerate(cues["events"]):
        x = norm(FX[e["sfx"]](e.get("d", 0), e["f"]) if "f" in e else FX[e["sfx"]](e.get("d", 0)), 1)*DEFAULT_GAIN[e["sfx"]]*e["gain"]; p = e.get("pan", .5); k0 = int(e["t"]*SR); x = x[:max(0, N-k0)]
        if len(x): x = x*(1-.82*filt(say[k0:k0+len(x)], 12, "low", 1))      # keep speech clear: effects dip under words
        fx[k0:k0+len(x), 0] += x*np.sqrt(2*(1-p)); fx[k0:k0+len(x), 1] += x*np.sqrt(2*p)
    v = filt(v, 85, "high"); v = v+.25*filt(v, [2500, 6000], "band"); v = np.tanh(1.5*norm(v))/np.tanh(1.5)
    a = filt(np.abs(v), 6, "low", 1); duck = 1+filt(-.66*np.maximum(np.clip(a/.1, 0, 1), near), 7, "low", 1); rms = lambda x: np.sqrt(np.mean(x**2))
    m = sections(cues["marks"], L, N)*story.get("music_gain", 1); mv = m*duck[:, None]; mix = .82*v[:, None]+mv+1.15*fx
    mix *= np.minimum(1, np.minimum(np.arange(N), np.arange(N)[::-1])/(.006*SR))[:, None]; sf.write(f"{b}/premix.wav", mix/max(1, np.max(np.abs(mix))/.98), SR, subtype="FLOAT")
    def meter(f): r = subprocess.run(["ffmpeg", "-hide_banner", "-i", f, "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True).stderr; return float(re.findall(r"I:\s+(-?[\d.]+) LUFS", r)[-1]), float(re.findall(r"Peak:\s+(-?[\d.]+) dBFS", r)[-1])
    g = -14-meter(f"{b}/premix.wav")[0]
    for _ in range(3):
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", f"{b}/premix.wav", "-af", f"volume={g}dB,aresample=192000,alimiter=limit=0.84:attack=3:release=60:level=false,aresample=48000", "-c:a", "pcm_s24le", f"{b}/master.wav"], check=True); i, p = meter(f"{b}/master.wav"); g += -14-i
    db = lambda x: 20*np.log10(rms(x)+1e-9); low = []; bp = lambda x: filt(x, [300, 5000], "band"); bv, bo = bp(.82*v), bp((mv+1.15*fx).mean(1))
    for l in tl["lines"]:
        for w in l["words"]:
            s = slice(int(w["s"]*SR), int(w["e"]*SR))
            if w["e"]-w["s"] < .1 or s.start >= N: continue
            d = db(bv[s])-db(bo[s])                          # speech band only
            if d < 3: low.append(f"{w['w']}@{w['s']:.1f}({d:.0f}dB)")
    print(f"{ep.split('/')[-1]}: {L:.1f}s {i} LUFS peak {p} | voice over music {db(.82*v[a > .05])-db(mv[a > .05]):.0f} dB | words crowded: {' '.join(low) or 'none'}")
for ep in sys.argv[1:]: main(ep.rstrip("/"))
