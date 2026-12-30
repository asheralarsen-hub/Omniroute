"""Downloads the photographed skies and surfaces the realistic films use (all CC0, from polyhaven.com), and NASA's Earth, into assets/.
python3 assets.py [--list]      Files that are already there are kept."""
import os, sys, urllib.request
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image
Image.MAX_IMAGE_PIXELS = None
HERE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "assets"); os.makedirs(HERE, exist_ok=True)
SKIES = ["mall_parking_lot", "goegap_road", "qwantani_afternoon_puresky"]
SURFACES = ["clean_asphalt", "moon_dusted_03", "moon_01", "snow_02", "brown_mud_dry", "metal_plate_02", "rough_linen"]
def get(url, path):
    if os.path.exists(path): return path
    for k in range(4):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "research-client/1.0"}), timeout=90) as r: b = r.read()
            open(path + ".tmp", "wb").write(b); os.replace(path + ".tmp", path); return path
        except Exception as e: err = e
    print("  failed", url, err); return None
def read_hdr(p):
    """Radiance .hdr (run-length encoded RGBE) -> float32 height x width x 3"""
    b = open(p, "rb").read(); i = b.index(b"\n\n") + 2; j = b.index(b"\n", i); q = b[i:j].split(); h, w = int(q[1]), int(q[3]); d = np.frombuffer(b, np.uint8, offset=j + 1); out = np.empty((h, 4, w), np.uint8); k = 0
    for y in range(h):
        k += 4
        for c in range(4):
            x = 0; row = out[y, c]
            while x < w:
                n = int(d[k]); k += 1
                if n > 128: n -= 128; row[x:x + n] = d[k]; k += 1
                else: row[x:x + n] = d[k:k + n]; k += n
                x += n
    e = np.ldexp(1., out[:, 3].astype(np.int32) - 136).astype(np.float32); return out[:, :3].transpose(0, 2, 1).astype(np.float32) * e[..., None]
def sky(n):
    base = f"https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr"; get(f"{base}/1k/{n}_1k.hdr", f"{HERE}/{n}.hdr"); j = f"{HERE}/{n}.jpg"
    if os.path.exists(j): return n
    p = get(f"{base}/8k/{n}_8k.hdr", f"{HERE}/{n}_8k.hdr")
    if not p: return n
    # the backdrop: values 0..8 packed into 8 bits as (x/8)^(1/2.4); the page unpacks it again
    x = read_hdr(p); Image.fromarray((np.clip(x / 8, 0, 1) ** (1 / 2.4) * 255 + .5).astype(np.uint8)).save(j, quality=93, subsampling=0); os.remove(p); return n
def surface(n):
    for k in ("diff", "nor_gl", "rough"): get(f"https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/{n}/{n}_{k}_1k.jpg", f"{HERE}/{n}_{k}.jpg")
    return n
def earth():
    """NASA's Blue Marble (public domain) and a cloud map, taken from the MIT-licensed npm package three-globe"""
    import io, tarfile
    a, b = f"{HERE}/earth.jpg", f"{HERE}/earth_clouds.jpg"
    if os.path.exists(a) and os.path.exists(b): return True
    p = get("https://registry.npmjs.org/three-globe/-/three-globe-2.31.0.tgz", f"{HERE}/globe.tgz")
    if not p: return False
    with tarfile.open(p) as t: f = lambda n: Image.open(io.BytesIO(t.extractfile("package/example/" + n).read())); Image.Image.save(f("img/earth-blue-marble.jpg").convert("RGB"), a, quality=92); f("clouds/clouds.png").convert("RGBA").split()[3].save(b, quality=90)
    os.remove(p); return True
if __name__ == "__main__":
    if "--list" in sys.argv: print("\n".join(SKIES + SURFACES)); sys.exit()
    with ThreadPoolExecutor(6) as e: a = list(e.map(surface, SURFACES))
    with ThreadPoolExecutor(3) as e: b = list(e.map(sky, SKIES))
    print("ready:", len(a), "surfaces,", len(b), "skies,", "Earth" if earth() else "no Earth")
