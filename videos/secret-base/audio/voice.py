"""Synthesize the narration line by line and lay it on one timeline.
Writes build/voice.wav, build/timeline.json (line + word times) and build/mouth.json (30fps envelope)."""
import asyncio, json, os, subprocess, sys
import numpy as np, soundfile as sf
import certifi
CA = os.environ.get("SSL_CERT_FILE") or "/root/.ccr/ca-bundle.crt"
if os.path.exists(CA):
    certifi.where = lambda: CA      # trust the machine's CA bundle (verification stays on)
import edge_tts

VOICE, RATE, PITCH = "en-US-BrianMultilingualNeural", "+12%", "+4Hz"
SR = 48000
# id, text, pause AFTER the line (s)
LINES = [
    ("hook",   "This lawn is a lie.", 0.12),
    ("reveal", "There's a whole secret base down here!", 0.30),
    ("how",    "Here's how I built it.", 0.28),
    ("dig",    "Step one. Dig. Then dig way more than you think.", 0.30),
    ("beams",  "Step two. Beams. No beams, no base.", 0.35),
    ("hide",   "Step three. Hide the door. If the duck can't find it, nobody can.", 0.45),
    ("cozy",   "Step four. Make it cozy. Warm lights. Big rug. Way too many pillows.", 0.35),
    ("cool",   "Step five. Make it cool. Snack wall. Arcade. And a periscope, to spy on the duck.", 0.55),
    ("rain",   "So when it's pouring up there, it's cocoa time down here.", 0.75),
    ("ask",    "What are you putting in yours?", 0.25),
    ("loop",   "Just never tell anyone that", 0.0),
]
async def one(text, mp3):
    words = []
    with open(mp3, "wb") as f:
        async for c in edge_tts.Communicate(text, voice=VOICE, rate=RATE, pitch=PITCH, boundary="WordBoundary").stream():
            if c["type"] == "audio": f.write(c["data"])
            elif c["type"] == "WordBoundary":
                words.append([c["text"], c["offset"]/1e7, (c["offset"]+c["duration"])/1e7])
    return words

def main():
    os.makedirs("build/lines", exist_ok=True)
    t, out, tl = 0.10, [], []
    for i, (id_, text, gap) in enumerate(LINES):
        mp3, wav = f"build/lines/{id_}.mp3", f"build/lines/{id_}.wav"
        words = asyncio.run(one(text, mp3))
        subprocess.run(["ffmpeg","-y","-loglevel","error","-i",mp3,"-ar",str(SR),"-ac","1",wav], check=True)
        x, _ = sf.read(wav)
        # trim silence at both ends
        env = np.convolve(np.abs(x), np.ones(480)/480, "same"); on = np.where(env > 0.006)[0]
        a, b = max(0, on[0]-600), min(len(x), on[-1]+1800); x = x[a:b]; off = a/SR
        tl.append(dict(id=id_, text=text, start=round(t,3), end=round(t+len(x)/SR,3),
                       words=[dict(w=w, s=round(t+s-off,3), e=round(t+e-off,3)) for w,s,e in words]))
        out.append((t, x)); t += len(x)/SR + gap
    total = round(np.ceil(t*30)/30, 4)
    v = np.zeros(int(total*SR)+SR)
    for s, x in out: k = int(s*SR); v[k:k+len(x)] += x
    v = v[:int(total*SR)]; v *= 0.9/np.max(np.abs(v))
    sf.write("build/voice.wav", v, SR)
    n = int(round(total*30)); hop = SR//30
    e = np.array([np.sqrt(np.mean(v[i*hop:(i+1)*hop]**2)) if len(v[i*hop:(i+1)*hop]) else 0 for i in range(n)])
    e = np.clip(e/np.percentile(e[e>0.01], 92), 0, 1)**0.8
    json.dump([round(float(q),3) for q in e], open("build/mouth.json","w"))
    json.dump(dict(total=total, lines=tl), open("build/timeline.json","w"), indent=1)
    print("total", total)
    for l in tl: print(f"{l['start']:6.2f} {l['end']:6.2f} {l['id']:7s}", " ".join(f"{w['w']}@{w['s']:.2f}" for w in l["words"]))
main()
