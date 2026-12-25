"""Look of episode 3: an infrared trail camera with a burned-in timestamp, then plain colour for the last shot."""
import os, math, cv2, numpy as np, timeline as TL
from PIL import Image, ImageDraw, ImageFont
FONT, SIZE, RF, CRF = 'oswald.ttf', 100, 8, 21          # heavy grain needs a lighter hand from the encoder
TXT = lambda w: w.upper()
CLR = dict(new='#ff4a3d', turned='#ff4a3d', he='#ff4a3d', my='#ff4a3d', dug='#ff4a3d', door='#ff4a3d')
COLOR = lambda i, now: '#ffffff'
Y = lambda i, t: 1400
LOOK = {'*': (0., 1.10, 1.12), 'c09_door': (1.02, 1.10, 1.25)}
_f = TL.find; _so = _f(5,'so')-.10; _du = _f(9,'dug')+.10; SHAKES = [(0, 14), (_so, 16), (_du, 12)]
BLACK = [(TL.END-.20, 99)]; HOLD = tuple(n for n, *_ in TL.SHOTS if n != 'c09_door'); RATES = {'c09_door': 24}; JUMPS = list(TL.KNOCK)
_v = ImageFont.truetype(os.path.join(os.environ['MOSS_FONTS'], 'vt.ttf'), 58); _s = {n: (a, b) for n, a, b in TL.SHOTS}; W, H = 1080, 1920
INFO = dict(c01_hook=('SETUP', 19*3600+41*60+12, 'PM', 54), c02_night1=('NIGHT 1', 3*3600+12*60+8, 'AM', 49), c03_night2=('NIGHT 2', 3*3600+4, 'AM', 47), c04_night3=('NIGHT 3', 3*3600+21*60+40, 'AM', 46), c05_night4=('NIGHT 4', 3*3600+7*60+31, 'AM', 41), c06_night5=('NIGHT 5', 3*3600+33*60+29, 'AM', 38), c07_house=('NIGHT 6', 3*3600+33*60+30, 'AM', 33), c08_yard=('NIGHT 6', 3*3600+41*60+2, 'AM', 33))
GL = [q for n, a, _ in TL.SHOTS[1:8] for q in [(a, .15)]]+[(TL.TEASE, .42), (_so, .10), (_du, .12), (_f(2,'three')-.05, .08), (_f(2,'whispered')-.05, .08), (_f(2,'single')-.05, .08), (_f(3,'new')-.08, .08), (_f(4,'turned'), .10), (TL.LINE[8]-.05, .08), (TL.LINE[8]+.95, .08), (_f(9,'hole')-.08, .08)]
_yy, _xx = np.mgrid[0:H, 0:W].astype(np.float32); _u, _w = _xx/W*2-1, _yy/H*2-1; _r2 = _u*_u*.32+_w*_w; _k = 1+.045*(_r2-1.32); MX, MY = ((_u*_k+1)*W/2).astype(np.float32), ((_w*_k+1)*H/2).astype(np.float32)
SPOT = np.clip(1.12-.62*(_u*_u*.55+(_w-.05)**2*.62), .16, 1.15)[...,None]; SCAN = (1-.075*((_yy.astype(int) % 6) < 2))[...,None].astype(np.float32); TINT = np.float32([.80, 1.0, .88])
def post(x, t, n, name):
    if name == 'c09_door': return x
    r = np.random.default_rng(int(t*12)+9); f = np.random.default_rng(n+50); l = x.mean(2) if x.ndim == 3 else x; l = cv2.remap(l.astype(np.float32), MX, MY, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE); l = np.clip(l, 0, 1)**.86; l += .10*cv2.GaussianBlur(np.clip(l-.72, 0, 1), (0,0), 22)*4
    g = cv2.resize(r.standard_normal((H//3, W//3), np.float32), (W, H), interpolation=cv2.INTER_LINEAR); l = l+g*(.030+.022*(1-np.clip(l, 0, 1))); l = l[...,None]*SPOT*SCAN*(1+.02*math.sin(t*51)); y = int((t*230) % (H+300))-300; l[max(0,y):max(0,y+140)] *= 1.05
    k = max([0]+[1-(t-a)/d for a, d in GL if a <= t < a+d])
    if k > 0:                      # tape tear
        for _ in range(int(4+18*k)): h = int(f.integers(8, 120)); q = int(f.integers(0, H-h)); l[q:q+h] = np.roll(l[q:q+h], int(f.normal(0, 190*k)), 1)*f.uniform(.6, 1.5)
        l = l*(1-.45*k)+.45*k*cv2.resize(f.random((H//4, W//10), np.float32), (W, H), interpolation=cv2.INTER_NEAREST)[...,None]
    x = np.clip(l, 0, 1)*TINT; im = Image.new('L', (W, 170), 0); d = ImageDraw.Draw(im); lb, s0, ap, tp = INFO[name]; a = _s[name][0]
    if t < TL.TEASE: lb, s0, ap, tp, a = 'NIGHT 5', 3*3600+33*60+33, 'AM', 38, 0
    s = int(s0+(t-a)); hh = s//3600; tx = f'{((hh-1) % 12)+1:02d}:{s//60%60:02d}:{s%60:02d} {ap}'
    if TL.TEASE <= t < TL.TEASE+.42: d.text((70, 14), '<< REWIND', font=_v, fill=255)
    else: d.text((108, 14), lb, font=_v, fill=255); d.text((70, 78), f'{tx}   {tp}F', font=_v, fill=255); (d.ellipse((70, 34, 94, 58), fill=255) if int(t*2) % 2 == 0 else None)
    if name == 'c07_house' and int(t*3) % 2 == 0: d.text((560, 14), '! CAMERA MOVED', font=_v, fill=255)
    m = np.asarray(im, np.float32)[...,None]/255; o = cv2.GaussianBlur(m, (0,0), 5)[...,None]; q = x[196:366]; q *= 1-.6*np.clip(o*1.5, 0, 1); q[:] = q*(1-m)+m*np.float32([.92,1.,.95]); return x
