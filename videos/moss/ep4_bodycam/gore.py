"""Blood maps, Moss's own blood, and what he left of people."""
import cv2
from lib import *
from real import *
PX = 400
def _n(h, w, s, seed): r = np.random.default_rng(seed); return cv2.resize(r.random((max(2, int(h/s))+2, max(2, int(w/s))+2), np.float32), (w, h), interpolation=cv2.INTER_CUBIC)
class Splash:
    """Paint blood in metres; v is 0..1 where above .5 shows."""
    def __init__(s, w, h, seed=0): s.w, s.h = int(w*PX), int(h*PX); s.a = np.zeros((s.h, s.w), np.float32); s.r = np.random.default_rng(seed); s.seed = seed
    def _p(s, x, y): return int(x*PX), int(y*PX)
    def pool(s, x, y, r, sq=1., v=1.1, ragged=.45, seed=1):
        yy, xx = np.mgrid[0:s.h, 0:s.w].astype(np.float32)/PX; d = np.sqrt((xx-x)**2+((yy-y)/sq)**2)/r; n = _n(s.h, s.w, PX*.22, seed)*.6+_n(s.h, s.w, PX*.07, seed+1)*.4; s.a = np.maximum(s.a, np.clip(v*(1.35-d-ragged*(n-.5)*2), 0, 1)); return s
    def drag(s, pts, w=.16, v=.62, seed=3):
        m = np.zeros_like(s.a); P = np.array([s._p(*p) for p in pts], np.int32); cv2.polylines(m, [P], False, 1., int(w*PX), cv2.LINE_8); m = cv2.GaussianBlur(m, (0,0), PX*.012); st = cv2.resize(s.r.random((max(3, s.h//90), max(8, s.w//5)), np.float32), (s.w, s.h), interpolation=cv2.INTER_CUBIC); n = _n(s.h, s.w, PX*.12, seed); s.a = np.maximum(s.a, m*np.clip(v*(.52+.62*st+.45*(n-.35)), 0, 1)); return s
    def drops(s, x, y, n, spread, rmax=.02, ang=None, v=.85):
        for _ in range(n):
            a = s.r.uniform(0, 6.28) if ang is None else ang+s.r.normal(0, .25); d = abs(s.r.normal(0, spread)); px, py = s._p(x+math.cos(a)*d, y+math.sin(a)*d); r = rmax*s.r.random()**2.2*PX+.8; cv2.ellipse(s.a, (px, py), (max(1,int(r*(1+2.2*min(1, d/spread)*s.r.random()))), max(1,int(r))), math.degrees(a), 0, 360, float(v*s.r.uniform(.7,1.1)), -1, cv2.LINE_8)
        return s
    def runs(s, x0, x1, y, n, L=(.1,.9), v=.72):
        for _ in range(n):
            x = s.r.uniform(x0, x1); l = s.r.uniform(*L); y0 = y+s.r.normal(0, .03); w = s.r.uniform(.003,.008); P = [s._p(x+.004*math.sin(k*1.7), y0-l*k/12) for k in range(13)]; cv2.polylines(s.a, [np.array(P)], False, float(v), max(1, int(w*PX))); cv2.circle(s.a, P[-1], max(2, int(w*PX*1.1)), float(v+.2), -1)
        return s
    def hand(s, x, y, ang=0., sc=1., smear=0., v=.8, flip=1, seed=0):
        m = np.zeros((int(.42*PX),)*2, np.float32); c = m.shape[0]//2; q = lambda a, b: (int(c+a*PX*sc), int(c-b*PX*sc)); cv2.ellipse(m, q(0,-.03), (int(.042*PX*sc), int(.048*PX*sc)), 0, 0, 360, 1., -1)
        for i, (fx, L, t) in enumerate(((-.032,.072,-.20),(-.011,.084,-.05),(.011,.079,.07),(.031,.062,.22))): a0 = (fx*flip, .015); a1 = (fx*flip+math.sin(t)*flip*L*.6, .02+L); cv2.line(m, q(*a0), q(*a1), 1., int(.0165*PX*sc))
        cv2.line(m, q(-.035*flip,-.03), q(-.085*flip,.025), 1., int(.018*PX*sc)); m = cv2.GaussianBlur(m, (0,0), 1.6); m = cv2.warpAffine(m, cv2.getRotationMatrix2D((c,c), math.degrees(ang), 1), m.shape[::-1]); px, py = s._p(x, y); N = int(smear*PX)
        st = cv2.GaussianBlur(np.random.default_rng(seed+9).random((1, m.shape[1]), np.float32), (0,0), 3.2); st = np.clip((st-st.min())/(st.max()-st.min()+1e-6)*1.5-.05, 0, 1)
        for k in range(0, N+1, 3):
            f = v*np.clip(st*1.25-.75*k/max(1,N), 0, 1)*.92 if k > 4 else v; xx, yy = px-c+int(6*math.sin(k*.02+seed)), py-c-k; X0, Y0, X1, Y1 = max(0,xx), max(0,yy), min(s.w, xx+m.shape[1]), min(s.h, yy+m.shape[0])
            if X1 > X0 and Y1 > Y0: s.a[Y0:Y1, X0:X1] = np.maximum(s.a[Y0:Y1, X0:X1], m[::-1][Y0-yy:Y1-yy, X0-xx:X1-xx]*f)
        return s
    def foot(s, x, y, ang, v=.7):
        """Moss's square feet."""
        c = np.array(s._p(x, y)); R = np.array([[math.cos(ang),-math.sin(ang)],[math.sin(ang),math.cos(ang)]]); P = np.array([(-.165,-.25),(.165,-.25),(.165,.25),(-.165,.25)])*PX @ R.T+c; m = np.zeros_like(s.a); cv2.fillPoly(m, [P.astype(np.int32)], 1.); m = cv2.GaussianBlur(m, (0,0), 3); n = _n(s.h, s.w, PX*.05, int(x*100+y*37) % 997); s.a = np.maximum(s.a, m*np.clip(v*(.35+1.1*n), 0, 1)); return s
    def text(s, tx, x, y, h, font, v=.85, drip=26):
        from PIL import Image, ImageDraw, ImageFont
        f = ImageFont.truetype(font, int(h*PX)); im = Image.new('L', (s.w, s.h), 0); d = ImageDraw.Draw(im); w = f.getlength(tx); d.text((x*PX-w/2, s.h-(y+h/2)*PX), tx, font=f, fill=255, stroke_width=3, stroke_fill=255); m = np.asarray(im)[::-1].astype(np.float32)/255; m = cv2.GaussianBlur(m, (0,0), 2.2); s.a = np.maximum(s.a, m*np.clip(v*(.62+.6*_n(s.h, s.w, PX*.05, 77)), 0, 1)); s.runs(x-w/2/PX, x+w/2/PX, y-h*.35, drip, (.05,.5)); return s
    def save(s, name):
        """Row 0 of the array is the bottom of the wall (v=0)."""
        a = s.a*(.93+.14*_n(s.h, s.w, PX*.018, s.seed+50)); a = cv2.GaussianBlur(np.clip(a, 0, 1), (0,0), .9); p = TMP+f'{name}_{os.getpid()}.png'; cv2.imwrite(p, (a[::-1]*255).astype(np.uint8)); return p
# ---------- Moss, exactly as he is, after dinner ----------
def bloody(M, amount=1., hands=1.):
    """Keep every shape and colour of Moss; add blood round the mouth, down the belly, and on hands and feet."""
    bpy.context.view_layer.update(); inv = M.root.matrix_world.inverted(); seen = {}
    for o in M.root.children_recursive:
        if o.type != 'MESH' or 'Glint' in o.name or not o.data.materials: continue
        src = o.data.materials[0]
        if src.name not in seen:
            p = next((n for n in src.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None)
            if not p: seen[src.name] = None; continue
            col = tuple(p.inputs['Base Color'].default_value)[:3]; ro = p.inputs['Roughness'].default_value; g = G('RL_'+src.name); isw = 'White' in src.name; isk = 'Pupil' in src.name or 'Mouth' in src.name
            b = g.bump(g.noise(60, 4), .18, .004) if not (isw or isk) else None; c = col if isw or isk else g.mix(g.math('MULTIPLY', g.step(g.noise(5, 5), .45, .75), .40), col, [x*.45 for x in col]); k = g.math('ADD', g.attr('gore'), g.math('MULTIPLY', g.math('SUBTRACT', g.noise(7, 5, stretch=(1.6,1.6,.55)), .5), 1.15)); seen[src.name] = g.done(wet(g, c, max(.12, ro*.8), b, k))
        if seen[src.name] is None: continue
        o.data.materials[0] = seen[src.name]; X = np.array([inv @ o.matrix_world @ v.co for v in o.data.vertices]); d = np.sqrt((X[:,0]/.40)**2+((X[:,1]+.60)/.42)**2+((X[:,2]-1.22)/.24)**2); k = np.clip(1.12-.62*d, 0, .85); fr = np.clip((-X[:,1]-.12)/.3, 0, 1)*np.clip(1-np.abs(X[:,0])/.42, 0, 1); k = np.maximum(k, fr*np.where(X[:,2] < 1.22, np.clip(.80-.30*(1.22-X[:,2]), 0, 1), 0))
        if 'Fang' not in o.name and 'Tooth' not in o.name: k = np.maximum(k, .30)
        if 'Arm' in o.name: k = np.maximum(k, .60*hands)
        if 'Foot' in o.name or 'Sole' in o.name: k = np.maximum(k, .60)
        if 'Fang' in o.name or 'Tooth' in o.name: k[:] = .36
        if 'Eye' in o.name and 'Brow' not in o.name: k = np.minimum(k, .18)
        if 'Mouth' in o.name.replace('SM_Moss_Mouth', 'Mouth') and 'Jaw' not in o.name: k[:] = .6
        attr(o, 'gore', k*amount)
    return M
# ---------- remains ----------
def stump(name, M=None, r=(.155,.115), up=1, seed=0, spine=True):
    """A body torn through: wet lumps of muscle, a rim of fat, hanging shreds and a snapped spine. up=+1 when the wound faces up."""
    rg = np.random.default_rng(seed); c = C.Clay(); u = up; q0 = r[0]/.155; c.ell((0,0,-.045*u), (r[0]*.99,r[1]*.99,.055), m=0)
    for i in range(34): a = rg.uniform(0, 6.28); q = rg.random()**.55*.86; w = rg.uniform(.014,.034)*q0**.5; c.ell((math.cos(a)*r[0]*q, math.sin(a)*r[1]*q, rg.uniform(-.006,.030)*u), (w, w*rg.uniform(.6,1.2), w*rg.uniform(.6,1.5)), (rg.uniform(-.5,.5),rg.uniform(-.5,.5),a), k=.010, m=0)
    for i in range(38): a = 6.28*i/38+rg.normal(0,.06); w = rg.uniform(.005,.012)*q0**.5; c.ell((math.cos(a)*r[0]*.93, math.sin(a)*r[1]*.93, rg.uniform(-.012,.014)*u), (w*1.3,w*1.3,w), k=.005, m=1)
    for i in range(20):                      # shreds hanging over the edge
        a = rg.uniform(0, 6.28); x, y = math.cos(a), math.sin(a); L = rg.uniform(.02,.075)*q0**.5; w = rg.uniform(.004,.010); p0 = np.array((x*r[0]*.92, y*r[1]*.92, .004*u)); p1 = p0+np.array((x*.022, y*.022, rg.uniform(-.2,.5)*L*u)); p2 = p1+np.array((x*.010+rg.normal(0,.008), y*.010+rg.normal(0,.008), -L*u)); c.tube([p0,p1,p2], w, w*.35, k=.010, m=0)
    if spine:
        for i in range(3): z = (-.005+.034*i)*u; y = r[1]*.50+.004*i; c.ell((.003*i,y,z), (.024,.020,.0135), (.1*i,.08*i,0), k=.004, m=2).cap((0,y+.014,z), (0,y+.046,z-.014*u), .0075, .004, k=.006, m=2).cap((-.038,y+.012,z), (.038,y+.012,z+.004), .0055, .004, k=.006, m=2)
        c.ell((0,r[1]*.50,.085*u), (.020,.017,.010), (.5,.3,0), k=.012, m=0)
    else: c.tube([(0,0,-.03*u),(0,0,.030*u),(.008,.004,.050*u)], .016*q0**.4, .008, k=.004, m=2)
    f = lambda x,y,z,m: .007*C.noise(x,y,z,70,4,seed)+.0025*C.noise(x,y,z,210,2,seed+3); return clay_ob(name, c, .0040, (-r[0]-.09,-r[1]-.09,-.13), (r[0]+.09,r[1]+.09,.15), [flesh('meat'), flesh('fat'), flesh('bone')], f, M)
def gutline(name, pts, r=.017, seed=0, amp=.022, mat='gut'):
    """Intestine: a tube that wanders and pinches along a path of points."""
    rg = np.random.default_rng(seed); P = np.array(pts, float); n = max(24, int(np.linalg.norm(np.diff(P, axis=0), axis=1).sum()/.013)); t = np.linspace(0, len(P)-1, n); Q = np.stack([np.interp(t, range(len(P)), cv2.GaussianBlur(P[:,[i]].astype(np.float32), (1,1), 0).ravel()) for i in range(3)], 1); s = np.arange(n)*.013; ph = rg.uniform(0, 6, 4); Q[:,0] += amp*np.sin(s*46+ph[0])*(.6+.4*np.sin(s*13+ph[1])); Q[:,1] += amp*np.cos(s*39+ph[2]); Q[:,2] = np.maximum(Q[:,2]+amp*.4*np.sin(s*31+ph[3]), r*.85)
    T = np.gradient(Q, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True)+1e-9; A = np.cross(T, [0,0,1.]); A /= np.linalg.norm(A, axis=1, keepdims=True)+1e-9; B = np.cross(T, A); k = 12; R = r*(1+.20*np.abs(np.sin(s*88+ph[0]))-.12+.10*np.sin(s*21)); th = np.linspace(0, 2*np.pi, k, endpoint=False); V = (Q[:,None]+(A[:,None]*np.cos(th)[None,:,None]+B[:,None]*np.sin(th)[None,:,None])*R[:,None,None]).reshape(-1,3)
    F = [(i*k+j, i*k+(j+1)%k, (i+1)*k+(j+1)%k, (i+1)*k+j) for i in range(n-1) for j in range(k)]; return H.blender_mesh(name, V, F, mat=flesh(mat))
def coil(cx, cy, r=.10, turns=3.2, z=.02, seed=0): rg = np.random.default_rng(seed); return [(cx+math.cos(a)*r*(.35+.65*abs(math.sin(a*.37+seed)))+rg.normal(0,.01), cy+math.sin(a)*r*(.35+.65*abs(math.cos(a*.29+seed))), z+.012*(i % 3)) for i, a in enumerate(np.linspace(0, turns*6.28, int(turns*9)))]
def ribs(loc, rot=(0,0,0), sc=1., n=7, seed=0):
    """A picked rib cage."""
    c = C.Clay(); rg = np.random.default_rng(seed)
    for i in range(n+2): c.ell((0,0,-.03+.045*i), (.024,.022,.017), k=.006, m=2).cap((0,.01,-.03+.045*i), (0,.05,-.045+.045*i), .007, .004, k=.006, m=2)
    for i in range(n):
        w = .125*math.sin(.75+i*.24)+.02
        for s in (-1,1):
            e = rg.uniform(.45, 1.) if rg.random() < .5 else 1.; pts = [(s*w*math.sin(a)*1.0, .02-w*.95*(1-math.cos(a)), .045*i-.05*math.sin(a*.7)) for a in np.linspace(.05, 2.45*e, 11)]; c.tube(pts, .0085, .0065, k=.003, m=2)
            if rg.random() < .7: c.tube(pts[:int(rg.integers(3,8))], .013, .010, k=.012, m=0)
    f = lambda x,y,z,m: .003*C.noise(x,y,z,110,3,seed); M = Matrix.LocRotScale(Vector(loc), Euler(rot), Vector((sc,)*3)); return clay_ob('Ribs', c, .0045, (-.2,-.32,-.12), (.2,.10,.42), [flesh('meat'), flesh('fat'), flesh('bone')], f, np.array(M))
