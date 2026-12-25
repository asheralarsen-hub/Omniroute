"""Smooth, grade, caption and encode. Usage: finish.py <framesdir> <mix.wav> <out.mp4> [--sheet t1,t2,..]"""
import sys, os, re, math, subprocess, numpy as np, cv2, json
from multiprocessing import Pool
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import timeline as TL
W, H, RF, F = 1080, 1920, int(os.environ.get('RF', 12)), 24; FD, AUD, OUT = sys.argv[1:4]; FONT = os.environ['MOSS_FONT']; cv2.setNumThreads(1)
CLR = dict(pip='#ffe033', yellow='#ffe033', rosie='#ff5a50', red='#ff5a50', blue='#5aa9ff', peach='#ffae73', plum='#c58bff', moss='#7be08a'); SOFT = '#ffe2ec'
# ---- captions ----
def groups():
    out = []
    for i, x in enumerate(TL.W):
        tok = [q for q in x['text'].split() if re.search(r'\w', q)]; ws = x['words']; assert len(tok) == len(ws), (x['text'], len(tok), len(ws)); cur = []
        for k, (t, w) in enumerate(zip(tok, ws)):
            cur.append((t.replace('...', '…'), TL.LINE[i]+w[0], TL.LINE[i]+w[0]+w[1])); n = sum(len(c[0]) for c in cur)
            nxt = len(tok[k+1]) if k+1 < len(tok) else 99
            if re.search(r'[.,!?]$', t) or len(cur) >= 4 or n+nxt > 15: out.append((i, cur)); cur = []
        if cur: out.append((i, cur))
    r = []
    for j, (i, g) in enumerate(out): e = g[-1][2]+.35; e = min(e, out[j+1][1][0][1]-.02) if j+1 < len(out) else min(e, TL.SPEECH_END+.02); r.append((i, g, g[0][1]-.04, e))
    return r
G = groups(); _c = {}
def font(s):
    if s not in _c: _c[s] = ImageFont.truetype(FONT, s)
    return _c[s]
def caption(img, t):
    for i, g, a, b in G:
        if a <= t < b: break
    else: return img
    size = 104; words = [w[0] for w in g]; f = font(size); sp = 26
    while True:
        lines = [[]]; x = 0
        for k, w in enumerate(words):
            wd = f.getlength(w)
            if lines[-1] and x+wd > 880: lines.append([]); x = 0
            lines[-1].append((k, x, wd)); x += wd+sp
        if len(lines) <= 2 or size < 60: break
        size -= 8; f = font(size)
    k0 = min(1, (t-a)/.10); pop = .82+.18*(1-(1-k0)**3)+.05*math.sin(math.pi*k0); lay = Image.new('RGBA', (W, 420), (0,0,0,0)); sh = Image.new('L', (W, 420), 0); d = ImageDraw.Draw(lay); ds = ImageDraw.Draw(sh); lh = size*1.12; y0 = 210-lh*len(lines)/2
    for li, ln in enumerate(lines):
        tot = ln[-1][1]+ln[-1][2]; ox = (W-tot)/2
        for k, x, wd in ln:
            w, s, e = g[k]; key = re.sub(r'\W', '', w).lower(); on = t >= s-.03; now = on and (k+1 >= len(g) or t < g[k+1][1]-.03); base = SOFT if i == 10 else '#ffffff'; col = CLR.get(key) or ('#ffd34d' if now and i < 12 and i != 10 else base)
            if i >= 12: col = '#ff6b57' if key in ('never','go') else CLR.get(key, '#fff3e0')
            al = 255 if on else 120; up = 8*math.sin(math.pi*min(1, max(0, (t-s+.03)/.16))) if on else 0; p = (ox+x, y0+li*lh-up); ds.text((p[0], p[1]+7), w, font=f, fill=230, stroke_width=11, stroke_fill=230)
            d.text(p, w, font=f, fill=(*[int(col[q:q+2], 16) for q in (1,3,5)], al), stroke_width=8, stroke_fill=(34,18,20,255))
    sh = sh.filter(ImageFilter.GaussianBlur(13)); M = cv2.getRotationMatrix2D((W/2, 210), 0, pop); L_ = cv2.warpAffine(np.asarray(lay).astype(np.float32), M, (W, 420), flags=cv2.INTER_LINEAR); S_ = cv2.warpAffine(np.asarray(sh).astype(np.float32), M, (W, 420))
    y = (1455 if i == 11 and t > TL.LINE[11] else 1330)-210; r = img[y:y+420]; r *= (1-.62*S_[...,None]/255); al = L_[...,3:]/255; r[:] = r*(1-al)+L_[...,:3]/255*al; return img
# ---- picture ----
_im = {}
def load(i):
    if i not in _im:
        if len(_im) > 4: _im.clear()
        _im[i] = cv2.cvtColor(cv2.imread(f'{FD}/{i:05d}.png'), cv2.COLOR_BGR2RGB)
    return _im[i]
def tween(a, b, k):
    A, B = load(a), load(b); h, w = A.shape[:2]; s = 480/w; g = [cv2.cvtColor(cv2.resize(q, None, fx=s, fy=s, interpolation=cv2.INTER_AREA), cv2.COLOR_RGB2GRAY) for q in (A, B)]
    dis = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM); fw = dis.calc(g[0], g[1], None); bw = dis.calc(g[1], g[0], None); up = lambda f: cv2.resize(cv2.GaussianBlur(f, (0,0), 1.2), (w, h))/s
    fw, bw = up(fw), up(bw); X, Y = np.meshgrid(np.arange(w, dtype=np.float32), np.arange(h, dtype=np.float32)); wa = cv2.remap(A, X-k*fw[...,0], Y-k*fw[...,1], cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE).astype(np.float32); wb = cv2.remap(B, X-(1-k)*bw[...,0], Y-(1-k)*bw[...,1], cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE).astype(np.float32); return wa*(1-k)+wb*k
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); VIG = 1-.26*np.clip((((xx/W-.5)/.72)**2+((yy/H-.5)/.68)**2), 0, 1.3)[...,None]**1.4
LOOK = {'s03_gone': (.92, 1.05, 1.0), 's09_cups': (1.12, 1.10, 1.0), 's12_smile': (1.10, 1.10, 1.0), 's13_under': (1.12, 1.10, 1.16), 's11_door': (1.18, 1.08, 1.03)}
def frame(n):
    t = n/F; name, a, b = next((q for q in TL.SHOTS if q[1] <= t+1e-6 < q[2]), TL.SHOTS[-1]); lo = math.ceil(a*RF-1e-6); hi = math.ceil(b*RF-1e-6)-1; p = min(max(t*RF, lo), hi); i = int(p+1e-6); k = p-i
    x = load(i).astype(np.float32) if k < .05 or i+1 > hi else tween(i, i+1, k); x = np.clip(cv2.resize(x, (W, H), interpolation=cv2.INTER_LANCZOS4), 0, 255)/255; x = np.clip(x+.55*(x-cv2.GaussianBlur(x, (0,0), 1.6)), 0, 1)
    sat, con, ex = LOOK.get(name, (1.24, 1.12, 1.05)); small = cv2.resize(x, (W//4, H//4), interpolation=cv2.INTER_AREA); hot = small*np.clip((small.max(2, keepdims=True)-.68)/.30, 0, 1); bl = .55*cv2.GaussianBlur(hot, (0,0), 7)+.55*cv2.GaussianBlur(hot, (0,0), 26); x = 1-(1-x)*(1-np.clip(.62*cv2.resize(bl, (W, H)), 0, 1))
    x *= ex; l = (x*np.float32([.2126,.7152,.0722])).sum(2, keepdims=True); x = l+(x-l)*sat; x = np.clip(x, 0, 1); c = x*x*(3-2*x); x = x+(c-x)*(con-1)*3.2; l = np.clip(l, 0, 1); x += np.float32([.018,.004,-.014])*l+np.float32([-.006,.0,.014])*(1-l); x *= VIG
    r = np.random.default_rng(n); x += cv2.resize(r.normal(0, .013, (H//2, W//2)).astype(np.float32), (W, H))[...,None]
    if t < .12: pass
    go = TL.SPEECH_END-.10; white = next(q[1] for q in TL.SHOTS if q[0] == 's14_white')
    if go < t < go+.6: d = 9*math.exp(-(t-go)*7); x = np.roll(x, (int(d*math.sin(t*90)), int(d*math.cos(t*77))), (0, 1))
    if white-.20 <= t < white: x[:] = 0
    x = np.clip(x, 0, 1); return (np.clip(caption(x, t), 0, 1)*255+.5).astype(np.uint8)
def raw(n): return frame(n).tobytes()
if __name__ == '__main__':
    if '--sheet' in sys.argv:
        for q in sys.argv[sys.argv.index('--sheet')+1].split(','): Image.fromarray(frame(round(float(q)*F))).save(f'{OUT}_{float(q):05.2f}.png')
        sys.exit()
    N = round(TL.END*F); ff = subprocess.Popen(['ffmpeg','-y','-v','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(F),'-i','-','-i',AUD,'-af','loudnorm=I=-14:TP=-1.2:LRA=11','-c:v','libx264','-preset','medium','-crf','17','-pix_fmt','yuv420p','-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-c:a','aac','-b:a','256k','-ar','48000','-movflags','+faststart','-t',f'{N/F:.3f}',OUT], stdin=subprocess.PIPE)
    with Pool(4) as p:
        for n, d in enumerate(p.imap(raw, range(N), chunksize=6)):
            ff.stdin.write(d)
            if n % 240 == 0: print('FIN', n, N, flush=True)
    ff.stdin.close(); print('ENCODED', ff.wait(), flush=True)
