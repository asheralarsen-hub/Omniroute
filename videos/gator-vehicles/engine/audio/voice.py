"""Voices: python3 engine/audio/voice.py episodes/<name> ...
Reads story.json, writes build/voice.wav, build/timeline.json, build/mouth.json (30 fps envelope per speaker)."""
import asyncio, json, os, subprocess, sys
import numpy as np, soundfile as sf, certifi
CA = os.environ.get("SSL_CERT_FILE") or "/root/.ccr/ca-bundle.crt"
if os.path.exists(CA): certifi.where = lambda: CA          # trust this machine's CA bundle (verification stays on)
import edge_tts
SR = 48000
CAST = {"G": ("en-US-BrianMultilingualNeural", "+20%", "+4Hz"), "D": ("en-US-AnaNeural", "+4%", "+0Hz"), "OLD": ("en-GB-SoniaNeural", "-22%", "-18Hz"),
        "KID": ("en-GB-MaisieNeural", "+4%", "+10Hz"), "MOON": ("en-US-EmmaMultilingualNeural", "-12%", "+8Hz"), "SHADOW": ("en-US-BrianMultilingualNeural", "+0%", "-22Hz"), "MC": ("en-US-SteffanNeural", "+14%", "+0Hz")}
async def one(text, v, mp3):
    words = []
    with open(mp3, "wb") as f:
        async for c in edge_tts.Communicate(text, voice=v[0], rate=v[1], pitch=v[2], boundary="WordBoundary").stream():
            if c["type"] == "audio": f.write(c["data"])
            elif c["type"] == "WordBoundary": words.append([c["text"], c["offset"]/1e7, (c["offset"]+c["duration"])/1e7])
    return words
def tighten(x, words, keep=.09):
    """Shorten the pauses between sentences: cut the middle out of every gap, and move the later words with it."""
    out, last, cut, W = [], 0, 0., [list(w) for w in words]; F = int(.006*SR)
    for i in range(len(words)-1):
        a, b = words[i][2]+.05, words[i+1][1]-.05
        W[i+1] = [words[i+1][0], words[i+1][1]-cut, words[i+1][2]-cut]
        if b-a > keep+.03:
            i0, i1 = int((a+keep/2)*SR), int((b-keep/2)*SR); seg = x[last:i0].copy(); seg[-F:] *= np.linspace(1, 0, F); out.append(seg); last = i1; cut += (i1-i0)/SR; W[i+1] = [words[i+1][0], words[i+1][1]-cut, words[i+1][2]-cut]
    seg = x[last:].copy()
    if last: seg[:F] *= np.linspace(0, 1, F)
    return np.concatenate(out+[seg]), W
async def record(lines, d):
    sem = asyncio.Semaphore(5)
    async def go(i, l):
        v = list(CAST[l.get("who", "G")]); v[1] = l.get("rate", v[1]); v[2] = l.get("pitch", v[2])
        async with sem:
            for k in range(4):
                try: return await one(l.get("say", l["text"]), v, f"{d}/{i:02d}.mp3")
                except Exception:
                    if k == 3: raise
                    await asyncio.sleep(1.5*(k+1))
    return await asyncio.gather(*[go(i, l) for i, l in enumerate(lines)])
def main(ep):
    st = json.load(open(f"{ep}/story.json")); b = f"{ep}/build"; d = f"{b}/lines"; os.makedirs(d, exist_ok=True); L = st["lines"]; rec = asyncio.run(record(L, d))
    t, out, tl = st.get("lead", .1), [], []
    for i, l in enumerate(L):
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", f"{d}/{i:02d}.mp3", "-ar", str(SR), "-ac", "1", f"{d}/{i:02d}.wav"], check=True); x, _ = sf.read(f"{d}/{i:02d}.wav"); x, rec[i] = tighten(x, rec[i], l.get("pause", .09))
        env = np.convolve(np.abs(x), np.ones(480)/480, "same"); on = np.where(env > .006)[0]; a, e = max(0, on[0]-600), min(len(x), on[-1]+1800); x = x[a:e]/np.max(np.abs(x))*.9*l.get("vol", 1); off = a/SR
        t = max(t, l.get("at", 0)); toks = l["text"].split(" ")
        if len(toks) != len(rec[i]): print("  ! token mismatch:", l["id"], toks, [w[0] for w in rec[i]])
        tl.append(dict(id=l["id"], who=l.get("who", "G"), text=l["text"], start=round(t, 3), end=round(t+len(x)/SR, 3), words=[dict(w=w, s=round(max(t, t+s-off), 3), e=round(t+f-off, 3)) for w, s, f in rec[i]])); out.append((t, x, l.get("who", "G"))); t += len(x)/SR+l.get("gap", .25)
    total = round(np.ceil((t+st.get("tail", 0))*30)/30, 4); n = int(round(total*30)); hop = SR//30; mouth, mix = {}, np.zeros(int(total*SR)+SR)
    for who in {o[2] for o in out}:
        v = np.zeros(int(total*SR)+SR)
        for s, x, q in out:
            if q == who: k = int(s*SR); v[k:k+len(x)] += x
        mix += v; e = np.array([np.sqrt(np.mean(v[i*hop:(i+1)*hop]**2)) for i in range(n)]); mouth[who] = [round(float(q), 3) for q in np.clip(e/np.percentile(e[e > .01], 92), 0, 1)**.8]
    sf.write(f"{b}/voice.wav", mix[:int(total*SR)], SR); json.dump(mouth, open(f"{b}/mouth.json", "w")); json.dump(dict(total=total, lines=tl), open(f"{b}/timeline.json", "w"), indent=1)
    print(f"{os.path.basename(ep)}  {total:.2f}s"); [print(f"  {l['start']:6.2f} {l['end']:6.2f} {l['id']:7s}{l['who']:3s}", " ".join(f"{w['w']}@{w['s']:.2f}" for w in l["words"])) for l in tl]
for ep in sys.argv[1:]: main(ep.rstrip("/"))
