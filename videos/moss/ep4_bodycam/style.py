"""Look of episode 4: an officer's body camera, then a phone in the dark."""
import os, math, cv2, numpy as np, timeline as TL
from script import WHO
from PIL import Image, ImageDraw, ImageFont
FONT, SIZE, RF, CRF = 'oswald.ttf', 84, 12, 26
TXT = lambda w: w.upper()
CLR = dict(blood='#ff3b30', one='#ff3b30', eating='#ff3b30', inside='#ffffff'); COLS = dict(D='#ffe08a', C='#8fd8ff', O='#ffffff')
def COLOR(i, now): return COLS[WHO[i]]
Y = lambda i, t: 1435
LOOK = {'*': (.86, 1.07, 1.42), 'c01_wet': (.96, 1.05, 1.55), 'c01b_deep': (.96, 1.05, 1.55), 'c02_walls': (.96, 1.05, 1.60), 'c07_turn': (.90, 1.08, 1.34), 'c08_close': (.92, 1.08, 1.30), 'c09_belly': (.95, 1.08, 1.12), 'c10_grin': (.92, 1.08, 1.32), 'c11_inside': (.96, 1.04, 1.36), 'c04_two': (.86, 1.05, 1.30)}
K = TL.KNOCK; SHAKES = [(K[0], 13), (K[1], 15), (K[2], 22), (TL.BACK, 26), (TL.LUNGE, 20), (TL.BITE-.10, 34)]
BLACK = [(TL.BITE-.145, TL.BITE+.62), (TL.END-.06, 99)]; HOLD = (); RATES = {'c10_grin': 24, 'c07_turn': 24}; JUMPS = [TL.DARK, TL.BACK, TL.WAKE, TL.WAKE+.10, TL.WAKE+.22, TL.WAKE+.42, TL.WAKE+.50]
W, H = 1080, 1920; F_ = lambda s, n='vt.ttf': ImageFont.truetype(os.path.join(os.environ['MOSS_FONTS'], n), s); A, B = F_(50), F_(42); T0 = 2*3600+47*60+9; HALL = TL.LINE[2]-.32
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); u, w = xx/W*2-1, yy/H*2-1; r2 = (u*.62)**2+w*w; k_ = 1+.085*(r2-1.2); MX, MY = ((u*k_/1.02+1)*W/2).astype(np.float32), ((w*k_/1.02+1)*H/2).astype(np.float32); EDGE = np.clip(1.35-.62*r2**1.4, 0, 1)[...,None]
def rough(t, s): return sum(math.sin(t*f+s*p)*a for f, p, a in ((2.3,1.1,.45),(5.1,2.3,.28),(9.7,3.7,.17),(17.3,5.9,.10)))
_dust = np.random.default_rng(4); DU = _dust.random((46, 4)); SP = _dust.random((40, 5))
def hand(t, name):
    """Footsteps and breathing, added to the whole frame so it stays razor sharp at 24 frames a second."""
    walk = name in ('c03_hall','c05_door','c06_room'); a = 7 if name.startswith(('c01','c02')) else 9 if name == 'c11_inside' else 13 if walk else 9
    if name in ('c08_close','c09_belly','c10_grin'): a = 15
    dy = a*rough(t, 1)+(9*abs(math.sin(t*5.4)) if walk else 0); return a*rough(t*.9, 7), dy, .55*rough(t*.8, 3)*(a/9)
def post(x, t, n, name):
    x = x.astype(np.float32); dx, dy, ro = hand(t, name); cam = t >= HALL; M = cv2.getRotationMatrix2D((W/2, H/2), ro, 1.055); M[:,2] += (dx, dy); x = cv2.warpAffine(x, M, (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE); x = cv2.remap(x, MX, MY, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE); r = np.random.default_rng(n+900); g = x.mean(2, keepdims=True)
    if cam and not (TL.DARK <= t < TL.BACK or TL.BITE-.02 <= t < TL.BITE+.62):          # dust in the beam
        lay = np.zeros((H//4, W//4), np.float32)
        for a, b, c, d in DU: px = (a*W+60*t*(d-.5)+30*math.sin(t*.7+a*9)) % W; py = (b*H+22*t*(c-.3)+20*math.sin(t*.9+b*8)) % H; cv2.circle(lay, (int(px/4), int(py/4)), 1 if d < .8 else 2, float(.10+.30*c), -1, cv2.LINE_AA)
        x += cv2.resize(cv2.GaussianBlur(lay, (0,0), .9), (W, H))[...,None]*np.float32([1,.95,.85])*np.clip(cv2.GaussianBlur(g[::8,::8,0], (0,0), 14).repeat(8,0).repeat(8,1)[...,None]*2.2+.03, 0, .8)
    x += r.standard_normal((H//2, W//2, 1), np.float32).repeat(2,0).repeat(2,1)*(.020+.030*np.clip(1-3*g, 0, 1)); x *= EDGE
    ca = 3; x[:,ca:,0] = x[:,:-ca,0].copy(); x[:,:-ca,2] = x[:,ca:,2].copy()          # cheap lens fringe
    if TL.BITE-.16 <= t < TL.BITE: k = (t-TL.BITE+.16)/.16; x = x*(1-.8*k)+np.float32([.30,.002,.002])*k*.8
    im = Image.new('L', (W, 200), 0); d = ImageDraw.Draw(im); s = int(T0+(t-HALL)*1.0)
    if cam:
        if t < TL.BITE or t >= TL.WAKE or int(t*4) % 2: d.text((70, 20), 'BODY CAM  UNIT 12', font=A, fill=235); d.text((70, 78), f'{s//3600:02d}:{s//60%60:02d}:{s%60:02d}', font=A, fill=235); (d.ellipse((960, 36, 990, 66), fill=255) if int(t*2) % 2 == 0 else None); d.text((870, 22), 'REC', font=A, fill=235)
        if TL.BITE <= t < TL.WAKE: d.text((70, 136), 'SIGNAL LOST', font=B, fill=int(140+100*(int(t*6) % 2)))
    else: c = 253+int(t); d.text((70, 20), '911 CALL  LIVE', font=A, fill=235); d.text((70, 78), f'{c//60:02d}:{c%60:02d}', font=A, fill=235); (d.ellipse((960, 36, 990, 66), fill=255) if int(t*2) % 2 == 0 else None)
    m = np.asarray(im).astype(np.float32)[...,None]/255*.86; q = x[150:350]; q[:] = q*(1-m)+m*np.float32([.93,.97,.93])
    if t < .10: x = x*(.4+6*t)
    for g0, dur in [(HALL, .12), (TL.DARK-.06, .06), (TL.BACK, .10), (TL.WAKE, .10)]:
        if g0 <= t < g0+dur:
            for _ in range(9): h_ = int(r.integers(10, 90)); q0 = int(r.integers(0, H-h_)); x[q0:q0+h_] = np.roll(x[q0:q0+h_], int(r.normal(0, 120)), 1)*r.uniform(.7, 1.6)
    return x
