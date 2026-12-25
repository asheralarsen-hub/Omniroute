"""Look of episode 2, plus a tally scratched into the frame as the rules go by."""
import cv2, numpy as np, timeline as TL
FONT, SIZE = 'zilla.ttf', 104
TXT = lambda w: w
CLR = dict(tea='#ff6a52', portraits='#ff6a52', window='#ff6a52', chairs='#ff6a52', knocking='#ff6a52', late='#ff6a52', broke='#ff6a52', please='#ffd9b0')
COLOR = lambda i, now: '#f3e9dc'
Y = lambda i, t: 1400
LOOK = {'*': (1.10, 1.12, 1.08), 'r01_invite': (1.12, 1.10, 1.22), 'r04_window': (1.12, 1.10, 1.16), 'r08_below': (1.05, 1.08, 1.18), 'r09_knock': (1.05, 1.08, 1.18)}
_f = TL.find; SHAKES = [(_f(3,'window')+.02, 11), (_f(4,'late')-.16, 6), (TL.LAST[2], 10)]
BLACK = [(TL.LAST[2]+.16, 99)]
_o = (_f(4,'chairs')+.34, _f(4,'one')+.02, _f(4,'late')-.30, _f(4,'late')+.24); _st, _wi = _f(3,'stay'), _f(3,'window')
HOLD, RATES = (), {'r01_invite': 24, 'r03_portraits': 24, 'r04_window': 24}          # rain and the fast pan are rendered at the full 24 fps
JUMPS = [.10, .27, _f(0,'rules')-.1, _f(3,'goes'), _st, _st+.05, _st+.13, _wi-.03, _wi+.02, _wi+.18, _wi+.42, _f(4,'late')-.16, _f(4,'late')+.24, _f(6,'listening')+.12]+[q for t in _o for q in (t, t+.16)]+TL.FLOOR
_r = np.random.default_rng(8); _m = []
for k in range(5):          # each mark is a wobbly tapered scratch
    a, b = ((455+k*42, 236), (449+k*42+_r.integers(-6, 7), 352)) if k < 4 else ((424, 334), (616, 254)); u = np.linspace(0, 1, 26)[:,None]; p = np.array(a)*(1-u)+np.array(b)*u+np.cumsum(_r.normal(0, .55, (26,2)), 0); _m.append(p)
_at = [TL.LINE[i] for i in range(1, 6)]
def post(x, t, n, name):
    if t < _at[0]-.05: return x
    lay = np.zeros((200, 260), np.uint8); red = np.zeros_like(lay); hot = t > _f(8,'broke')
    for k, (p, s) in enumerate(zip(_m, _at)):
        if t < s: continue
        q = max(2, int(26*min(1, (t-s)/.16))); L = red if hot and k == 0 else lay
        for i in range(q-1): cv2.line(L, tuple(int(c*16) for c in p[i]-(400,200)), tuple(int(c*16) for c in p[i+1]-(400,200)), 255, int(7-3.5*abs(i/25-.4)), cv2.LINE_AA, 4)
    lay, red = (np.ascontiguousarray(q, np.float32)/255 for q in (lay, red)); y, X = slice(200, 400), slice(400, 660); r = x[y, X]; sh = cv2.GaussianBlur(np.maximum(lay, red), (0,0), 7)[...,None]; r *= 1-.55*np.clip(sh*1.6, 0, 1); r[:] = r*(1-lay[...,None]*.92)+np.float32([.95,.90,.82])*lay[...,None]*.92; r[:] = r*(1-red[...,None])+np.float32([1.,.26,.18])*red[...,None]; return x
