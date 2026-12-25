"""Record an episode's narration with word timings. Usage: narration.py <episode folder> <outdir>"""
import asyncio, json, os, sys, certifi
if os.environ.get("SSL_CERT_FILE"): certifi.where = lambda: os.environ["SSL_CERT_FILE"]   # custom CA bundle; verification stays on
import edge_tts
sys.path.insert(0, sys.argv[1]); from script import LINES
async def one(i, v, text, out):
    c = edge_tts.Communicate(text, v[0], rate=v[1], pitch=v[2], boundary="WordBoundary"); w = []
    with open(f"{out}/{i:02d}.mp3", "wb") as f:
        async for ch in c.stream():
            if ch["type"] == "audio": f.write(ch["data"])
            elif ch["type"] == "WordBoundary": w.append([round(ch["offset"]/1e7,3), round(ch["duration"]/1e7,3), ch["text"]])
    return {"text": text, "words": w}
async def main(out):
    os.makedirs(out, exist_ok=True); r = await asyncio.gather(*[one(i, v, t, out) for i, (v, t) in enumerate(LINES)]); json.dump(r, open(f"{out}/words.json", "w"), indent=1)
    for x in r: print(f"{x['words'][-1][0]+x['words'][-1][1]:5.2f}s  {x['text']}")
    print("speech seconds:", round(sum(x["words"][-1][0]+x["words"][-1][1] for x in r), 1))
asyncio.run(main(sys.argv[2]))
