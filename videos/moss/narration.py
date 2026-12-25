"""Record the narration with word timings. Usage: narration.py <outdir>"""
import asyncio, json, os, sys, certifi
_ca = os.environ.get("SSL_CERT_FILE")
if _ca: certifi.where = lambda: _ca          # honour a custom CA bundle (verification stays on)
import edge_tts
N = ("en-GB-RyanNeural", "-9%", "-4Hz")
B = ("en-GB-MaisieNeural", "-8%", "+0Hz")
LINES = [
 (N, "Everyone Moss loves... leaves him."),
 (N, "First, it was Pip. They had tea together, every single night."),
 (N, "Then one morning, Pip was gone."),
 (N, "So Moss planted a yellow flower, to remember him."),
 (N, "Then came Rosie. She made him laugh."),
 (N, "By spring, he was planting a red one."),
 (N, "Then Blue. Then Peach. Then Plum."),
 (N, "After a while, he stopped counting."),
 (N, "But every night, he still sets out two cups. Just in case."),
 (N, "And then, one evening... a knock."),
 (B, "What a beautiful garden! How do you get them to grow like that?"),
 (N, "And for the first time in years... Moss smiled."),
 (N, "Because nobody ever left Moss."),
 (N, "He just... never let them go."),
]
async def one(i, v, text, out):
    c = edge_tts.Communicate(text, v[0], rate=v[1], pitch=v[2], boundary="WordBoundary"); w = []
    with open(f"{out}/{i:02d}.mp3", "wb") as f:
        async for ch in c.stream():
            if ch["type"] == "audio": f.write(ch["data"])
            elif ch["type"] == "WordBoundary":
                w.append([round(ch["offset"]/1e7,3), round(ch["duration"]/1e7,3), ch["text"]])
    return {"text": text, "words": w}
async def main(out):
    os.makedirs(out, exist_ok=True)
    r = await asyncio.gather(*[one(i, v, t, out) for i, (v, t) in enumerate(LINES)])
    json.dump(r, open(f"{out}/words.json", "w"), indent=1)
    print("speech seconds:", round(sum(x["words"][-1][0]+x["words"][-1][1] for x in r), 1))
asyncio.run(main(sys.argv[1]))
