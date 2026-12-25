"""I Hid a Camera in His Garden. A locked-off trail camera, one frame that never moves, until it does."""
from sets import *
import timeline as TL
L = TL.LINE; S = {n: (a, b) for n, a, b in TL.SHOTS}; F = TL.find; CAM = (0,-6.2,.98); TGT = (0,2.5,1.22)
_B = {}
def bent(d, ang=1.25):
    """The same flower with its head snapped forward at the neck."""
    if d.name in _B: return _B[d.name]
    q = d.copy(); M = Matrix.Rotation(ang, 3, 'X'); p = Vector((0,0,.42))
    for i, v in enumerate(q.vertices):
        if i >= 16: v.co = M @ (v.co-p)+p
    q.update(); _B[d.name] = q; return q
_L = {}
def ir(e=520, y=-6.3, z=1.25): _L['ir'] = point('IR', (.15,y,z), (1,1,1), e, .10); _L['e'] = e; return _L['ir']
def expose(k): _L['ir'].data.energy = _L['e']*k          # the camera's auto exposure
def night(st=.16): return sky([(0,'#6d7488'),(.10,'#3a4056'),(.4,'#191d2c'),(1,'#0c0e18')], strength=st)
def garden(eyes=False, extra=True):
    FOG.update(color=(.05,.055,.07), density=.045, start=5); night(); ir(); area('Moon', (-6,2,9), (0,3,0), (3,3), (.8,.88,1), 700); mesh('Gd', [(-40,-20,0),(40,-20,0),(40,70,0),(-40,70,0)], [(0,1,2,3)], mat('GdM', '#2a3322', .95)); hills('#3c463c')
    def sm(r, n): d = .7+20*r.random(n)**1.7; a = math.pi/2+(r.random(n)*2-1)*.55; return np.cos(a)*d, -6.2+np.sin(a)*d
    g = Grass(85000, sm, height=(.10,.30), h=FLAT, avoid=[(0,9,2.7),(.05,-3.2,.40)], tones=('#27421f','#5d7a40','#a5b173')); c = cottage((0,9.4,0), 0, 1.35, .03); tree((4.9,11,0), 2.0, 3); tree((-5.0,12,0), 2.2, 6)
    r = random.Random(14); fl = []
    while len(fl) < 210:
        d = 1.7+13*r.random()**1.25; q = math.pi/2+(r.random()*2-1)*.42; x, y = math.cos(q)*d, -6.2+math.sin(q)*d
        if (x-.05)**2+(y+3.2)**2 < .60 or (abs(x) < .28 and d < 3) or (x**2+(y-9)**2 < 8): continue
        o = flower(r.choice([COL[k] for k in ('pip','rosie','blue','peach','plum')]), (x,y,0), r.uniform(1.25,1.8), 0, 0, r.randrange(4)); o.rotation_euler = (r.uniform(-.3,.35), r.uniform(-.25,.25), r.uniform(-2.5,2.5)); fl.append(o)
    return g, fl
def newcomer():
    """The flower that appears on night three, and stays."""
    mound((.05,-3.2,0), .27, 5); o = flower(COL['white'], (.05,-3.2,.08), 1.75, 0, 0, 2); o.rotation_euler = (.55,0,.2); lantern((.44,-3.0,.02), 0, 1.35); return o
def winks(): gm = mat('Eye_Glow', '#eef6ff', emit=5, fog=False); return [uvs('WEye', .075, gm, None, (-1.93+.36*x,7.28,2.05), 10, 6) for x in (0,1)]
def lens(t, z=46, jx=0, jz=0): aim((CAM[0]+jx, CAM[1], CAM[2]+jz), (TGT[0]+jx*2, TGT[1], TGT[2]+jz*2), z)
def in_lens(m, T, t0, grin=0., tilt=.16): m.pose(T, yaw=.02, loc=(-.02,-4.02,-.80), head=(.04,tilt,0), look=(0,-.04), blink=0, brow=1.35+.45*grin, jaw=.55*grin, grin=grin, breathe=.4, arms=(0,0))

def c01_hook():
    a, b = S['c01_hook']; g, fl = garden(); m = Moss(); glow_eyes(m, True, 1.5); hid = F(0,'hid'); ks = m.root.children_recursive
    def at(T):
        g.wind(T*.8, .7); on = T < TL.TEASE; show(ks, on); in_lens(m, T, 0, 1.); expose(.16 if on else 1)
        if not on: m.root.location.z = -20
        k = smooth(T, TL.TEASE, hid+.9); n = 1-k; lens(T, 46, .16*n*math.sin(T*9)*(not on), .12*n*math.cos(T*7)*(not on))
    return at
def c02_night1():
    a, b = S['c02_night1']; g, fl = garden(); w = winks(); fw = F(1,'flowers')
    def at(T): g.wind(T*.8, .7); on = T > fw+.15; bl = .06 if fw+.72 < T < fw+.84 else 1; show(w, on); [setattr(o, 'scale', (1,1,bl)) for o in w]; lens(T)
    return at
def c03_night2():
    a, b = S['c03_night2']; g, fl = garden(); m = Moss(); wh = F(2,'whispered'); sg = F(2,'single'); P = [(a-1,(-1.35,3.6),.9),(F(2,'three')-.05,(1.05,1.5),-.7),(wh-.05,(-.75,-.4),.8),(sg-.05,(.62,-2.0),-.55)]
    def at(T):
        g.wind(T*.8, .7); i, (t0, (x, y), yw) = [(i, q) for i, q in enumerate(P) if T >= q[0]][-1]; m.pose(T, yaw=yw, loc=(x,y,0), lean=.42, head=(.42,.05*math.sin(T*2),.12*math.sin(T*1.7)), look=(0,.25), blink=.25, brow=.6, jaw=.16*abs(math.sin(T*11))*abs(math.sin(T*2.3)), arms=(.2,.2)); glow_eyes(m, True, .9); expose((1,.75,.55,.30)[i]); lens(T)
    return at
def c04_night3():
    a, b = S['c04_night3']; g, fl = garden(); o = newcomer(); nw = F(3,'new'); w = winks(); show(w, False)
    def at(T): g.wind(T*.8, .7); k = 0 if T < nw-.08 else .6 if T < nw+.12 else 1; aim(CAM, (lerp(TGT[0],.14,k), lerp(TGT[1],-3.2,k), lerp(TGT[2],.62,k)), lerp(46,68,k)); o.rotation_euler.y = .05*math.sin(T*2)
    return at
def c05_night4():
    a, b = S['c05_night4']; g, fl = garden(); fl.append(newcomer()); base = [(o, o.data, o.rotation_euler.copy()) for o in fl]; tu = F(4,'turned'); r = random.Random(3); dl = [r.uniform(0,.10) for _ in fl]
    def at(T):
        g.wind(T*.8, .7*(T < tu))
        for (o, d, e), q in zip(base, dl):
            on = T > tu+q; o.data = bent(d) if on else d; to = math.atan2(o.location.x-CAM[0], -(CAM[1]-o.location.y))
            if on: o.rotation_euler = (.04,0,-to+.0)
            else: o.rotation_euler = e
        j = .012*math.exp(-max(0,T-tu)*6)*(T > tu); lens(T, 46 if T < tu+.75 else 54, j*math.sin(T*80), j*math.cos(T*70))
    return at
def c06_night5():
    a, b = S['c06_night5']; g, fl = garden(); fl.append(newcomer()); [(setattr(o, 'data', bent(o.data)), setattr(o, 'rotation_euler', (.04,0,-math.atan2(o.location.x, o.location.y+6.2)))) for o in fl]; m = Moss(); glow_eyes(m, True, 1.6); so = F(5,'so'); he = F(5,'he')
    def at(T):
        g.wind(T*.8, .4)
        if T < so-.10: m.pose(T, yaw=0, loc=(.0,3.2,0), brow=1.2, breathe=0)
        else: in_lens(m, T, so, smooth(T, he+.40, he+1.05), lerp(.0,.20,smooth(T, so, he+.9)))
        expose(1 if T < so-.10 else .16)
        lens(T, 46)
    return at
def house():
    FOG.update(color=(.05,.055,.07), density=.018, start=8); night(.20); ir(420, -7.2, 1.6); area('Moon', (-7,-3,11), (0,5,2), (3,3), (.8,.88,1), 2200); mesh('Gd', [(-40,-20,0),(40,-20,0),(40,70,0),(-40,70,0)], [(0,1,2,3)], mat('Lawn', '#39462c', .95)); sd = mat('Siding', '#a9adb3', .8, noise=.06); tr = mat('Trim', '#d8dade', .7); rf = mat('RoofH', '#3b3d45', .9, noise=.15)
    box('H', (6.4,5,5.4), sd, None, (0,7.5,2.7)); [box('Pl', (6.44,.06,.025), mat('SidingD', '#7f838a', .9), None, (0,4.98,.3+i*.27)) for i in range(19)]; mesh('RoofH', [(-3.6,4.6,5.3),(3.6,4.6,5.3),(3.6,10.4,5.3),(-3.6,10.4,5.3),(-3.6,7.5,7.6),(3.6,7.5,7.6)], [(0,1,5,4),(2,3,4,5),(1,2,5),(3,0,4),(0,3,2,1)], rf)
    def win(x, z, lit): box('WT', (1.24,.10,1.44), tr, None, (x,4.95,z)); box('WG', (1.04,.06,1.24), mat('WLit', '#ffe2ac', emit=2.6, fog=False) if lit else mat('WDk', '#0d1016', .1, spec=.8), None, (x,4.90,z)); box('WB', (.05,.05,1.24), tr, None, (x,4.86,z)); box('WB', (1.04,.05,.05), tr, None, (x,4.86,z))
    win(-1.75,4.05,False); win(1.45,4.05,True); win(-1.75,1.5,False); box('DT', (1.24,.12,2.3), tr, None, (.9,4.95,1.15)); box('DD', (1.02,.10,2.15), mat('MyDoor', '#7b2d2a', .6), None, (.9,4.9,1.08)); ico('Kn', .05, mat('Brass', '#e0a83e', .3), None, (1.28,4.80,1.05), 1); box('Porch', (2.,1.1,.18), mat('Conc', '#8d8f94', .9), None, (.9,4.4,.09))
    dkm = mat('Person', '#050505', 1., fog=False); hd = [(.118*math.cos(q), .155*math.sin(q)+4.38) for q in (i*TAU/20 for i in range(20))]; tz = [(-.30,3.44),(.30,3.44),(.31,3.84),(.27,4.03),(.17,4.11),(.06,4.16),(.055,4.27),(-.055,4.27),(-.06,4.16),(-.17,4.11),(-.27,4.03),(-.31,3.84)]
    per = [mesh('Per', [(x,0,z) for x, z in q], [tuple(range(len(q)))], dkm) for q in (hd, tz)]; [setattr(o, 'location', (1.62,4.866,0)) for o in per]
    box('Post', (.09,.09,1.0), tr, None, (-1.9,-.6,.5)); box('Mail', (.26,.48,.26), mat('MailB', '#5d6470', .5), None, (-1.9,-.6,1.1)); [box('Fence', (.12,.04,.85), tr, None, (-4.6+i*.27 if i < 11 else 2.4+(i-11)*.27,3.4,.42)) for i in range(22)]
    def sm(r, n): d = .7+13*r.random(n)**1.6; q = math.pi/2+(r.random(n)*2-1)*.55; return np.cos(q)*d, -6.8+np.sin(q)*d
    return Grass(70000, sm, height=(.05,.13), h=FLAT, avoid=[(-.35,.6,.95),(.9,4.4,1.1)], tones=('#2c4024','#5f7444','#93a068'), width=.012), per
def dug(x, y, s=1.): ico('Hole', (.72*s,.50*s,.02), mat('Void', '#020101', 1., fog=False), None, (x,y,.012), 3, jitter=.05); [ico('Cl', (.13*s,.12*s,.08*s), mat('Soil', '#5a3826', .95, noise=.3), None, (x+math.cos(i*.45)*.76*s, y+math.sin(i*.45)*.54*s, .03), 1, jitter=.25, seed=i) for i in range(14)]; mound((x-.95*s,y+.30,0), .52*s, 4)
def c07_house():
    a, b = S['c07_house']; g, per = house(); dug(-.35,.6,1.); my = L[8]; C = (-.25,-6.8,.62); wn = F(7,'house'); fl = flower(COL['white'], (.34,-5.35,0), 1.0, 0, 0, 1); fl.rotation_euler = (.7,0,-.2)
    def at(T):
        g.wind(T*.8, .6); k = 0 if T < my-.05 else .55 if T < my+.12 else 1 if T < my+.95 else 1.35; per[0].location.x = per[1].location.x = 1.66-.05*smooth(T, my+.3, my+.9); aim(C, (lerp(.25,1.45,min(1,k)), 4.9, lerp(2.75,4.02,min(1,k))), 38 if k == 0 else lerp(38,118,k))
    return at
def c08_yard():
    a, b = S['c08_yard']; g, per = house(); dug(-.35,.6,1.); sh = shovel((.62,.75,-.12), (.10,.14,.2)); m = Moss((-1.22,2.3,0)); glow_eyes(m, True, 2.4); ho = F(9,'hole'); al = F(9,'already'); du = F(9,'dug'); ks = m.root.children_recursive; cp = empty('Cup', (.98,.05,.02)); Room.cup(None, (0,0,0), '#f2ead8').parent = cp; cp.scale = (1.7,)*3
    def at(T): g.wind(T*.8, .6); on = T > du+.10; show(ks, on); m.pose(T, yaw=.38, head=(.05,.14*on,0), brow=1.4, breathe=0, look=(.06,0)); k = 0 if T < ho-.08 else 1; aim((-.25,-6.8,1.35), (lerp(.2,-.10,k), lerp(4,.9,k), lerp(1.8,.72,k)), lerp(38,47,k))
    return at
def c09_door():
    """No more night vision. This is the narrator's own hallway, right now."""
    a, b = S['c09_door']; FOG.update(density=0); sky([(0,'#39456a'),(1,'#10152a')], strength=.10); wl = mat('HallW', '#5f6a78', .9, noise=.08); fl = mat('HallF', '#4a3324', .45, spec=.5, noise=.15); tr = mat('Trim2', '#a9a49a', .7); dr = mat('MyDoor2', '#6b2624', .55, noise=.12)
    for x in (-1,1): box('Side', (.1,8,3.), wl, None, (x*1.12,-3.4,1.5)); box('Skirt', (.04,8,.16), tr, None, (x*1.06,-3.4,.08)); box('End', (.62,.14,3.), wl, None, (x*.87,.07,1.5)); box('Tr', (.10,.2,2.5), tr, None, (x*.60,.02,1.25))
    box('EndT', (1.2,.14,.6), wl, None, (0,.07,2.75)); box('TrT', (1.3,.2,.10), tr, None, (0,.02,2.46)); box('Flr', (2.3,8,.1), fl, None, (0,-3.4,-.05)); box('Clg', (2.3,8,.1), wl, None, (0,-3.4,3.05)); [box('Bd', (2.2,.012,.004), mat('Gap', '#1c120c'), None, (0,-.6-i*.42,.003)) for i in range(16)]
    dp = empty('DoorP', (-.55,0,0)); gz0, gz1, gx = 1.12, 2.16, .33       # a door with a frosted pane
    for x, w in ((.08,.16),(1.02,.16)): box('D', (w,.07,2.4), dr, dp, (x,0,1.2))
    box('D', (.78,.07,gz0), dr, dp, (.55,0,gz0/2)); box('D', (.78,.07,2.4-gz1), dr, dp, (.55,0,(2.4+gz1)/2)); [box('Pn', (.46,.03,.36), mat('MyDoor3', '#551d1c', .6), dp, (.55,-.04,z)) for z in (.32,.80)]; kb = ico('Knob', .045, mat('Brass', '#e0a83e', .2, spec=.8), dp, (1.0,-.09,1.02), 2); lev = box('Lever', (.16,.03,.03), mat('Brass', '#e0a83e'), dp, (.95,-.12,1.02)); box('Chain', (.26,.015,.02), mat('Steel', '#8d949c', .35, spec=.6), dp, (.98,-.06,1.42))
    m = bpy.data.materials.new('MAT_Frost'); m.use_nodes = True; n = m.node_tree.nodes; l = m.node_tree.links; n.clear(); o = n.new('ShaderNodeOutputMaterial'); mx = n.new('ShaderNodeMixShader'); mx.inputs[0].default_value = .30; tb = n.new('ShaderNodeBsdfTransparent'); tl = n.new('ShaderNodeBsdfTranslucent'); tb.inputs[0].default_value = (.75,.82,.95,1); tl.inputs[0].default_value = (.8,.86,1,1); l.new(tb.outputs[0], mx.inputs[1]); l.new(tl.outputs[0], mx.inputs[2]); l.new(mx.outputs[0], o.inputs[0]); box('Glass', (.78,.02,gz1-gz0), m, dp, (.55,0,(gz0+gz1)/2))
    porch = area('Porch', (.5,3.2,2.9), (0,.3,1.5), (.8,.8), (.62,.75,1), 150); area('PorchBG', (0,4.6,1.6), (0,0,1.6), (3,3), (.45,.60,1), 60); box('Yard', (7,.1,5), mat('Out', '#6d86b8', emit=.55, fog=False), None, (0,5.2,2)); hall = point('Hall', (.2,-4.6,2.6), (1,.66,.38), 150, .15); seep = area('Under', (0,.05,.04), (0,-1,0), (1.,.03), (.6,.75,1), 5); ms = Moss((.10,1.05,0)); kn = TL.KNOCK; so = F(11,"someone"); dc = Burst((0,-.2,2.35), '#b8b2a4', kn[0], 24, 2, .25, True); en = TL.SPEECH_END
    def at(T):
        t = T-a; h = sum(math.exp(-(T-k)*15)*math.sin((T-k)*75) for k in kn if T >= k); come = smooth(T, a+.35, kn[0]-.18); tr_ = smooth(T, en+.15, en+.75); ms.pose(T, yaw=0, loc=(lerp(1.45,-.03,come),lerp(2.1,1.30,come),.16), head=(.02,.16*smooth(T, so, en+.2),0), walk=(T*9 if come < 1 and come > 0 else 0), brow=1.6, breathe=.3, arms=(0,.9*(kn[0]-.15 < T < kn[2]+.2)))
        glow_eyes(ms, True, 1.3); dp.rotation_euler.z = .010*h+.17*smooth(T, en+.55, en+1.10); lev.rotation_euler.y = .55*tr_; hall.data.energy = 150*(1-.8*(kn[1] < T < kn[1]+.10)); dc.at(T); q = smooth(t, -.3, b-a+.2); aim((lerp(.16,.03,q)+.004*h, lerp(-4.7,-3.3,q)+.05*math.sin(t*5)*.2, 1.50+.012*math.sin(t*2.2)), (0,0,lerp(1.38,1.52,q)), 38, roll=.012*math.sin(t*1.4), focus=(0,0,1.5), fstop=3.2)
    return at
SHOT = {n: globals()[n] for n, *_ in TL.SHOTS}
