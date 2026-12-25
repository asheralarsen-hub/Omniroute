"""5 Rules for Surviving Moss's House."""
from sets import *
import timeline as TL
L = TL.LINE; S = {n: (a, b) for n, a, b in TL.SHOTS}; F = TL.find; ORDER = [('chick','pip'),('cat','rosie'),('bear','blue'),('cat','peach'),('elephant','plum')]
def blinker(times, w=.13): return lambda t: max([0]+[1-abs(t-k)/w for k in times if abs(t-k) < w])
def nightsky(st=.5): return sky([(0,'#2a3358'),(.15,'#1a2146'),(.5,'#0e1330'),(1,'#070a1c')], strength=st)

def r01_invite():
    """The door is already open."""
    a, b = S['r01_invite']; FOG.update(color=srgb('#141a33'), density=.05, start=6); w = nightsky(.55); bg = w.node_tree.nodes['Background'].inputs[1]; W = mat('Facade', '#6f6a72', .9, noise=.2); dk = mat('WoodD', '#4a2c19', .8, noise=.15); wm = mat('Inner', '#c8743a', .9, noise=.08)
    for x in (-1,1): box('Fac', (3.,.3,4.6), W, None, (x*2.14,0,2.3)); box('DF', (.14,.42,2.5), dk, None, (x*.70,0,1.25))
    box('FacT', (1.4,.3,2.1), W, None, (0,0,3.55)); box('DF', (1.56,.42,.15), dk, None, (0,0,2.53)); box('InB', (3.4,.1,3.2), wm, None, (0,3.4,1.6)); box('InF', (3.4,3.4,.1), dk, None, (0,1.7,-.05)); box('InC', (3.4,3.4,.1), dk, None, (0,1.7,3.05))
    for x in (-1.6,1.6): box('InS', (.1,3.4,3.2), wm, None, (x,1.7,1.6))
    for i, k in enumerate(('pip','rosie','blue')): box('Fr', (.42,.05,.5), mat('Gilt', '#8f6a2c', .4), None, (-.55+i*.55,3.3,2.35)); ico('P', (.12,.03,.15), mat('Pt'+k, COL[k], .8), None, (-.55+i*.55,3.26,2.33), 2)
    r = random.Random(5); [ico('Stone', (r.uniform(.22,.34), r.uniform(.18,.28), .05), mat('Path', '#59586a', .55, spec=.6, noise=.2), None, (r.uniform(-.18,.18)+(-1)**i*.22, -.55-i*.42, .01), 2, jitter=.08, seed=i) for i in range(13)]; mesh('Gd', [(-20,-20,0),(20,-20,0),(20,0,0),(-20,0,0)], [(0,1,2,3)], mat('Mud', '#22261f', .8, spec=.5))
    def sm(rr, n): x = rr.uniform(-4,4,n); y = -.15-7*rr.random(n)**1.3; k = np.abs(x) > .52+.12*np.sin(y*3); return x[k], y[k]
    g = Grass(90000, sm, height=(.12,.34), h=FLAT, tones=('#152a1c','#2f5230','#5f7a4a')); [flower(COL[k], (x,-.42-.25*q,0), 1.7, x, .3, i%4).rotation_euler.__setitem__(0,.5) for i, (k, x, q) in enumerate((('pip',-1.32,0),('rosie',-.98,1.3),('blue',1.02,.4),('peach',1.36,1.5),('plum',-1.15,3.2),('white',.92,3.4)))]
    m = Moss((0,.42,0)); point('Back', (.25,2.3,2.2), (1,.55,.22), 210, .25); point('Hall', (-.9,1.2,.7), (1,.5,.2), 26, .3); area('Cool', (-2.5,-6,4), (0,0,1.2), (2,2), (.42,.52,1), 170); bolt = area('Bolt', (4,-7,8), (0,0,1), (5,5), (.72,.80,1), 0); rn = Rain(900, (-3.2,-5.6,0), (3.2,-.35,5.2)); inv = F(0,'invites'); ins = F(0,'inside'); ru = F(0,'rules'); fl = [(.10,1.),(.27,.6),(ru-.1,.8)]; bl = blinker([inv-.3])
    def at(T):
        t = T-a; g.wind(T*1.4, 1.2); rn.at(T); f = flashes(T, fl); bolt.data.energy = 2600*f; bg.default_value = .55*(1+3*f); k = smooth(T, inv-.2, ins); m.pose(T, yaw=.06, head=(.16-.05*k,.10*k,.02), look=(-.02,.02), blink=max(bl(T),.10), brow=.9+.5*smooth(T, ru-.2, ru+.3), arms=(.1,.35+.45*k+.22*k*math.sin(T*5)*(1-smooth(T, ins+.2, ins+.6))), lean=.04)
        q = smooth(t, -.6, b-a+.5); aim((lerp(.35,.05,q), lerp(-7.2,-4.7,q), lerp(1.05,1.35,q)), (0,0,lerp(1.55,1.38,q)), 40, roll=.01*math.sin(t*1.7), focus=(0,.3,1.6), fstop=2.8)
    return at

def r02_tea():
    """Your point of view, from the empty stool."""
    a, b = S['r02_tea']; r = Room('candle', 5, True); r.lampL.data.energy *= .30; m = Moss((-.22,.42,0)); cup = r.cups[1]; pot = next(o for o in bpy.data.objects if o.name.startswith('Pot')); pot.location.x = -.40; pot.location.y = -.62; r.cups[0].location = (-.1,-.2,-5); tea = MATS['Tea'].node_tree.nodes['Principled BSDF'].inputs['Base Color']; tea.default_value = (.05,.09,.02,1)
    rt = mat('Root', '#a57a55', .8, noise=.25); [tube('Rt', [(sx*(.02+.13*u)+.014*math.sin(u*9), sy*(.02+.11*u)-.01, .13+.075*math.sin(u*3.0)*h-.16*max(0,u-.55)) for u in (i/9 for i in range(10))], .008, .003, rt, 5, cup) for sx, sy, h in ((1,-1,1.),(-1,-.6,.8),(.3,-1.4,.7),(-.4,.8,1.1))]; p = mesh('Pl', [(-.022,0,.137),(0,-.012,.140),(.022,0,.137),(0,.012,.140)], [(0,1,2,3)], mat('PetalW', '#fff8ee', .6), cup); dr = F(1,'drink'); sl = F(1,'do'); te = F(1,'tea'); bl = blinker([a+.5]); mo = Motes(40, (-1.8,-2.5,.4), (1.8,1.6,2.8), '#ffcf8a', 2.4, .006); area('Key', (1.2,-2.6,2.1), (0,-.3,1.3), (.5,.5), (1,.55,.25), 9)
    def at(T):
        t = T-a; k = smooth(T, a+.35, sl+.35); m.pose(T, yaw=.16, head=(.22-.06*k,.05,.10), look=(.05,.14-.12*smooth(T, te, te+.4)), blink=max(bl(T),.14), brow=1.0+.35*smooth(T, te-.1, te+.5), arms=(.1,.45*k), lean=.10*k); cup.location = (lerp(.02,.20,k), lerp(-.52,-.98,k)+.004*math.sin(T*40)*(0 < k < 1), r.th); cup.rotation_euler.z = -.6+.4*k; mo.at(T); r.candle.data.energy = 17*(1+.12*math.sin(T*13)+.08*math.sin(T*29)); r.lamp.rotation_euler = (.02*math.sin(t),.02*math.sin(t*.9),0)
        q = smooth(t, .2, b-a+.4); aim((lerp(.34,.30,q), lerp(-2.85,-2.35,q), lerp(1.62,1.50,q)), (lerp(.03,.08,q), -.35, lerp(1.24,1.14,q)), 33, focus=(.10,lerp(0.,-.85,smooth(T, dr-.1, dr+.4)),1.1), fstop=2.0)
    return at

def r03_portraits():
    a, b = S['r03_portraits']; FOG.update(density=0); nightsky(.12); wb = mat('WallP', '#5d3b2a', .9, noise=.15); box('Wall', (14,.2,4.2), wb, None, (2,.1,2.1)); box('Wain', (14,.08,1.0), mat('WoodD', '#3a2416', .7, noise=.2), None, (2,0,.45)); box('Rail', (14,.12,.07), mat('WoodD', '#3a2416'), None, (2,-.02,.98)); items = ORDER+[('bunny','white')]; B = []; gap = .98; g = mat('Gilt', '#a87b30', .35, spec=.6, noise=.2)
    for i, (kd, cn) in enumerate(items+[(None,None)]):
        x = i*gap; z = 1.78+.05*(-1)**i; tl = .02*math.sin(i*2.3)
        for dx, dz, sx, sz in ((0,.45,.80,.09),(0,-.45,.80,.09),(-.36,0,.09,.98),(.36,0,.09,.98)): box('Fr', (sx,.09 if dz else .075,sz-(.10 if dx else 0)), g, None, (x+dx,-.05,z+dz), (0,tl,0))
        box('Can', (.68,.03,.86), mat('Canvas%d'%i, ['#3d3a22','#3f2420','#212f45','#45301f','#33243f','#3a3a3e','#0b0a0a'][i], .95, noise=.25), None, (x,-.015,z)); 
        if kd: c = bust(kd, COL[cn], (x,-.06,z-(.07 if kd == 'bunny' else .02)), .40 if kd == 'bunny' else .46, .05*math.sin(i)); B.append((x, c)); box('Plate', (.24,.02,.06), g, None, (x,-.10,z-.45))
        else: box('Plate', (.40,.02,.15), g, None, (x,-.11,z-.45)); tc = bpy.data.curves.new('You', 'FONT'); tc.body = 'YOU'; tc.size = .15; tc.align_x = 'CENTER'; tc.align_y = 'CENTER'; tc.extrude = .004; to = bpy.data.objects.new('You', tc); bpy.context.collection.objects.link(to); to.location = (x,-.124,z-.45); to.rotation_euler = (math.pi/2,0,0); tc.materials.append(mat('Etch', '#140c06', .9))
    can = point('Candle', (0,-.8,1.6), (1,.58,.26), 20, .05); cold = area('Moon', (-3,-4,4), (3,0,1.6), (2,2), (.35,.45,1), 30); nv = F(2,'never'); po = F(2,'portraits'); X = 6*gap
    def at(T):
        t = T-a; u = t/(b-a); x = lerp(-.35, 5*gap, smooth(T, a-.5, po+.15)); x = lerp(x, X, smooth(T, po+.10, po+.72)); can.location = (x-.12+.03*math.sin(T*3),-.85,1.52+.02*math.sin(T*4.1)); can.data.energy = 19*(1+.14*math.sin(T*12)+.09*math.sin(T*27)); cold.location.x = x-3
        for bx, c in B: look_at_x(c, clamp((x-bx)*1.1,-.75,.75)); [setattr(l.rotation_euler, 'x', math.pi*.94*.12) for l in c.lids]
        aim((x+.10,-2.45+.10*math.sin(t*.8),1.70+.015*math.sin(t*2.1)), (x,0,1.70), 41, roll=.012*math.sin(t*1.3), focus=(x,-.05,1.7), fstop=2.0)
    return at

def r04_window():
    """He is digging. Then he isn't. Then he is closer."""
    a, b = S['r04_window']; g = meadow('storm', fan(0,-6,1.,22,math.pi/2,.5), 90000, [(.35,.3,.6)], fill=0, fog=.05); nightsky(.5); w = bpy.context.scene.world.node_tree.nodes['Background'].inputs[1]; base = .34; [setattr(o.data, 'energy', 1.0) for o in bpy.data.objects if o.name.startswith('LGT_Key')]; [setattr(o.data, 'color', (.45,.55,1)) for o in bpy.data.objects if o.name.startswith('LGT_Key')]; tree((4.5,10,gh(4.5,10)), 1.9, 3, '#23402a'); field(260, 8, (-6,6), (-2.4,14), [(.35,.3,.9),(0,-3.5,1.6)])
    mound((.72,-.05,gh(.72,-.05)), .42, 3); ln = lantern((1.05,-.55,gh(1.05,-.55)+.10), 1, 1.4); lp = point('Lan', (1.05,-.75,gh(1.05,-.55)+.5), (1,.55,.22), 120, .08); m = Moss(); sh = shovel((.42,-.62,.35), (.5,0,0), m.torso); rn = Rain(1100, (-4.5,-5.0,.3), (4.5,1.5,6)); bolt = area('Bolt', (-3,-7,9), (0,0,1), (6,6), (.75,.83,1), 0); dk = mat('WoodD', '#2a1a10', .8, fog=False); red = mat('Curt', '#5a1c1c', .9, fog=False); yw = -6.3; cz = 2.42
    for x in (-.40,0,.40): box('Mul', (.045,.05,1.9), dk, None, (x,yw,cz))
    for z in (-.62,0,.62): box('Mul', (.9,.05,.045), dk, None, (0,yw,cz+z))
    for x in (-1,1): [box('Cur', (.07,.05,2.2), red, None, (x*(.36+.06*i),yw-.12+.03*(i%2),cz), (0,x*.05,0)) for i in range(3)]
    st = F(3,'stay'); wi = F(3,'window'); go = F(3,'goes'); spots = [(a-1,(.30,.55),0),(st+.05,(.12,-1.6),1),(wi+.02,(.05,-4.05),2)]; fl = [(go,.45),(st,1.),(st+.13,.5),(wi-.03,1.1),(wi+.18,.7),(wi+.42,.8)]
    def at(T):
        t = T-a; g.wind(T*1.4, 1.5); rn.at(T); f = flashes(T, fl, 7); bolt.data.energy = 3400*f; w.default_value = base*(1+5*f); (_, (x, y), n) = [q for q in spots if T >= q[0]][-1]; z = gh(x,y)-.03; ph = t*3.4
        if n == 0: dg = math.sin(ph); m.pose(T, yaw=.35, loc=(x,y,z), lean=.32+.20*dg, head=(.30,0,.1), look=(0,.25), blink=.2, brow=.8, arms=(.5,.5)); sh.rotation_euler = (.55+.35*dg,0,.2); sh.location = (.42,-.58,.25+.10*dg)
        else: m.pose(T, yaw=.02, loc=(x,y,z), head=(-.02 if n == 1 else .10,.16*(n == 2),0), look=(0,0), blink=0, brow=1.1+.4*(n == 2), arms=(0,0), breathe=0); sh.location = (.70,-.10,-.25); sh.rotation_euler = (0,.12,0)
        glow_eyes(m, n > 0, 1.7); lp.data.energy = 120*(1+.1*math.sin(T*15))*(1 if T < st-.02 else .55); q = smooth(t, -.3, b-a+.3); aim((lerp(.06,0,q), lerp(-8.05,-7.75,q), 2.50), (0,0,lerp(1.62,1.95,q)), 40, roll=.008*math.sin(t*2), focus=(0,lerp(0,-3.4,smooth(T, wi-.1, wi+.1)),1.9), fstop=4)
    return at

def r05_chairs():
    a, b = S['r05_chairs']; r = Room('night', 6, False); m = Moss((-.62,.30,0)); lampE = r.lampL.data; c2 = new_objects(lambda: r.stool((-.95,-1.25))); c3 = new_objects(lambda: r.stool((.22,-2.25))); cp = empty('C3', (.22,-2.25,.55)); c3 += new_objects(lambda: r.cup((.22,-2.25,.55), '#f2ead8')); gh_ = []
    for i, ((kd, cn), (x, y)) in enumerate(zip(ORDER+[('bunny','white')], ((-1.25,1.15),(-.35,1.35),(.42,1.30),(1.30,1.05),(1.45,.10),(-1.45,-.30)))): c = Critter(kd, COL[cn], (x,y,0), -x*.25, .92 if kd != 'chick' else .8); c.pose(0, head=(.10,.16*(-1)**i,0), arms=(-.35,-.35)); glow_eyes(c, True, 2.2); gh_.append(c.root.children_recursive)
    G = [o for q in gh_ for o in q]; ch = F(4,'chairs'); yo = F(4,'you'); la = F(4,'late'); one = F(4,'one'); outs = [(ch+.34,.16),(one+.02,.16),(la-.30,.14),(la+.24,.16)]; bulb = MATS['Bulb'].node_tree.nodes['Emission'].inputs[1]; other = [(o, o.data.energy) for o in bpy.data.objects if o.type == 'LIGHT' and o.data != lampE]; w = bpy.context.scene.world.node_tree.nodes['Background'].inputs[1]; w0 = w.default_value; bl = blinker([a+.8])
    def at(T):
        t = T-a; off = any(p <= T < p+d for p, d in outs); bz = 1-.25*(math.sin(T*47) > .55)*(any(-.5 < T-p < .6 for p, _ in outs)); k = 0 if off else bz; seen = la-.16 <= T < la+.24; lampE.energy = 24*k*(.45 if seen else 1); bulb.default_value = 22*k+.2
        for o, e in other: o.data.energy = e*(.12 if off else .55 if seen else 1)
        w.default_value = w0*(.3 if off else 1); show(c2, T > outs[0][0]+.05); show(c3, T > outs[1][0]+.05); show(G, seen); l = T > outs[1][0]+.05; n = T > outs[3][0]+.05
        m.pose(T, yaw=lerp(.55,.05,float(l)), loc=(-.62,.30,0) if not n else (.05,-1.18,0), head=(.12 if not l else .04,.12*l,0), look=(.15 if not l else .02,.12 if not l else .0), blink=bl(T)*(not l), brow=.7 if not l else 1.25, arms=(0,0)); r.lamp.rotation_euler = (.03*math.sin(t*1.3),.05*math.sin(t*1.1),0); q = smooth(t, -.3, b-a+.3); aim((lerp(.40,.12,q), lerp(-7.0,-5.9,q), lerp(2.0,1.75,q)), (.0,0,lerp(1.32,1.22,q)), 42, focus=(0,-.8,1.3), fstop=4)
    return at

def r06_floor():
    a, b = S['r06_floor']; r = Room('night', 6, False); m = Moss((-.30,.62,0)); pk = [(o, o.location.z) for o in bpy.data.objects if o.name.startswith('SM_Plank')]; kn = TL.FLOOR; mid = sorted(pk, key=lambda q: abs(q[0].location.x-.30))[:3]; dust = [Burst((.30+.1*(i-1),-2.75,.0), '#8a7866', k, 40, i+3, .34, True) for i, k in enumerate(kn)]; un = F(5,'under'); low = area('Low', (1.3,-4.6,.5), (.3,-2.6,0), (.5,.4), (.45,.55,1), 16); gl = area('Seep', (.30,-2.7,-.045), (.3,-2.7,1), (.5,1.4), (.75,.85,1), 0); mo = Motes(50, (-1.4,-4.2,.05), (1.6,-1.,1.4), '#cfd8ff', 1.8, .005)
    def at(T):
        t = T-a; h = sum(math.exp(-(T-k)*13)*abs(math.cos((T-k)*38)) for k in kn if T >= k)
        for i, (o, z) in enumerate(mid): o.location.z = z+.055*h*(1,.55,.4)[i]; o.rotation_euler.x = .006*h
        [d.at(T) for d in dust]; mo.at(T); k = smooth(T, kn[0]+.02, kn[0]+.3); m.pose(T, yaw=.15-.1*k, head=(.12+.22*k,0,.1), look=(0,.3*k), blink=.1, brow=.9, breathe=1-k); r.lampL.data.energy = 22*(1-.35*h); gl.data.energy = 5*h; r.lamp.rotation_euler = (.05*math.sin(t*1.3),.06*math.sin(t*1.1),0); q = smooth(t, -.2, un+.4-a); s_ = .012*h; aim((lerp(.75,.42,q)+s_*math.sin(T*60), lerp(-5.3,-4.45,q), lerp(.95,.30,q)+s_), (lerp(.0,.12,q),lerp(-.5,-1.2,q),lerp(.95,.62,q)), 32, focus=(.3,-2.8,.1), fstop=2.6)
    return at

def r07_listen():
    a, b = S['r07_listen']; r = Room('dread', 6, False); m = Moss((0,-1.75,0)); r.lampL.data.energy = 3; key = area('Side', (-1.5,-3.6,1.9), (0,-1.9,1.5), (.4,.7), (1,.50,.20), 15); rim = area('Rim', (1.6,-.7,2.5), (0,-1.75,1.6), (.7,.7), (.40,.5,1), 40); se = F(6,'see'); li = F(6,'listening'); mo = Motes(40, (-1.8,-2.8,.6), (1.8,1.4,2.8), '#ffcf8a', 2., .006)
    def at(T):
        t = T-a; k = smooth(T, se-.15, li+.10); j = float(T > li+.12); m.pose(T, yaw=lerp(-.85,-.25,k), head=(lerp(.42,.04,k),lerp(.22,.10,k),lerp(-.30,.25,k)), look=(lerp(-.05,.30,k)*(1-j)+.02*j,lerp(.35,.05,k)), blink=.22*(1-j), brow=1.25+.35*j, breathe=.3); key.data.energy = 15*(1+.08*math.sin(T*14)); mo.at(T); q = smooth(t, -.2, b-a+.2); aim((lerp(.12,0,q), lerp(-5.0,-4.35,q), 1.52), (0,-1.75,lerp(1.50,1.46,q)), 56, roll=-.05*q, focus=(0,-2.1,1.55), fstop=2.0)
    return at

def below():
    """Under the boards: lamplight through the gaps, roots, and the visitor from episode one."""
    FOG.update(density=0); nightsky(.02); so = [mat('Soil%d'%i, c, .95, noise=.3) for i, c in enumerate(('#4a3022','#3a241a','#2c1a14'))]; r = np.random.default_rng(4); nx, nz = 34, 40; X, Z = np.meshgrid(np.linspace(-2.6,2.6,nx), np.linspace(1.75,-3.,nz)); Y = .55+.18*np.cos(X*1.2)*0+.14*(X**2)*-.5+r.normal(0,.05,X.shape); v = np.stack([X.ravel()+r.normal(0,.03,X.size), Y.ravel(), Z.ravel()+r.normal(0,.03,X.size)], 1); o = mesh('Soil', v.tolist(), [(j*nx+i,(j+1)*nx+i,(j+1)*nx+i+1,j*nx+i+1) for j in range(nz-1) for i in range(nx-1)]); [o.data.materials.append(q) for q in so]; o.data.polygons.foreach_set('material_index', [int(q) for q in r.integers(0,3,(nz-1)*(nx-1))])
    wood = mat('PlankU', '#6b4327', .7, noise=.25); P = [box('Bd', (.40,5,.06), wood, None, (-2.1+i*.435,-1.2,1.80)) for i in range(11)]; sun((.10,.32,-1), (1,.60,.28), 9, 2.2); box('Lid', (.01,.01,.01), wood); feet = [box('Ft', (.36,.55,.10), mat('Moss_Sole', '#2f7f47'), None, (0,0,1.95)) for _ in range(2)]
    for i in range(10):        # visible blades of light between the boards
        x = -1.88+i*.435; d = Vector((.10,.32,-1)); q = mesh('Blade', [(x,-3,1.76),(x,1.,1.76),(x+d.x*2.6,1.+d.y*2.6,1.76-2.6),(x+d.x*2.6,-3+d.y*2.6,1.76-2.6)], [(0,1,2,3)], None); q.data.materials.append(beam((1,.6,.3), .05, 1.76, -.7)); q.visible_shadow = q.visible_diffuse = False
    c = Critter('bunny', '#e9dfd0', (0,.05,-.62), 0, .98, '#efe6da'); wrap_roots(0, .02, -.55, 1.72, .92, 5, seed=3); cp = empty('Cup', (.46,-.22,-.12)); cp.rotation_euler = (.5,.9,.3); cp.scale = (1.5,)*3; Room.cup(None, (0,0,0), '#f2ead8').parent = cp; [ico('Cl', (.09,.08,.07), so[i%3], None, (math.cos(i*.7)*.75,.32,.25+math.sin(i*.7)*1.0), 1, jitter=.2, seed=i) for i in range(9)]
    return c, P, feet
def beam(color, k, z0, z1):
    m = bpy.data.materials.new('MAT_Beam'); m.use_nodes = True; n = m.node_tree.nodes; l = m.node_tree.links; n.clear(); o = n.new('ShaderNodeOutputMaterial'); a = n.new('ShaderNodeAddShader'); t = n.new('ShaderNodeBsdfTransparent'); e = n.new('ShaderNodeEmission'); g = n.new('ShaderNodeTexCoord'); s = n.new('ShaderNodeSeparateXYZ'); p = n.new('ShaderNodeMapRange'); e.inputs[0].default_value = (*color,1); l.new(g.outputs['Object'], s.inputs[0]); l.new(s.outputs[2], p.inputs[0])
    for i, q in enumerate((z0, z1, k, 0)): p.inputs[i+1].default_value = q
    l.new(p.outputs[0], e.inputs[1]); l.new(t.outputs[0], a.inputs[0]); l.new(e.outputs[0], a.inputs[1]); l.new(a.outputs[0], o.inputs[0]); m.cycles.emission_sampling = 'NONE'; return m
def r08_below():
    a, b = S['r08_below']; c, P, feet = below(); br = F(8,'broke'); fi = area('Fill', (-1.2,-3.2,.4), (0,0,.1), (.6,.6), (1,.74,.52), 26); mo = Motes(70, (-1.3,-2.4,-1), (1.3,.4,1.7), '#ffc98a', 3., .006)
    def at(T):
        t = T-a; k = smooth(T, a+.25, br+.35); w = t*1.35; [setattr(f, 'location', (lerp(-1.7,1.9,((w+.5*i) % 3.2)/3.2) if 0 else -1.5+t*.75+.18*i, -.75+.38*(i if int(w*1.6) % 2 else 1-i), 1.90)) for i, f in enumerate(feet)]; c.pose(T, head=(.34,.16,.05), blink=.97, arms=(-.3,-.3), ear=.25); mo.at(T); aim((lerp(.35,.08,k), lerp(-2.5,-3.5,k), lerp(1.05,.22,k)), (0,.1,lerp(1.66,.12,k)), 38, roll=.03*(1-k), focus=(0,-.2,lerp(1.6,.4,k)), fstop=2.4)
    return at
def r09_knock():
    a, b = S['r09_knock']; c, P, feet = below(); [setattr(f, 'hide_render', True) for f in feet]; pl = F(9,'please'); kb = F(10,'knock'); kn = TL.LAST; fi = area('Fill', (-.9,-2.8,.6), (0,0,.45), (.5,.5), (1,.74,.52), 24); mo = Motes(70, (-1.3,-2.4,-1), (1.3,.4,1.7), '#ffc98a', 3., .006); dust = [Burst((.32,-.25,1.15), '#6b5542', k, 34, i, .30, True) for i, k in enumerate(kn)]
    def at(T):
        t = T-a; o = smooth(T, pl-.05, pl+.12); h = sum(math.exp(-(T-k)*12) for k in kn if T >= k); pre = sum(smooth(T, k-.13, k-.01)*(T < k) for k in kn); c.pose(T, head=(lerp(.30,-.06,o)-.05*h,lerp(.14,.05,o),.03*math.sin(T*1.3)), blink=.97*(1-o), arms=(-.3,lerp(-.3,1.65,smooth(T, kb-.2, kn[0]-.12))+.20*h-.2*pre), ear=.20-.15*o); mo.at(T); [d.at(T) for d in dust]
        for i, p in enumerate(P): p.location.z = 1.80+.02*h*(4 <= i <= 6)
        q = smooth(t, -.2, b-a); aim((.06+.008*h*math.sin(T*70), lerp(-3.1,-2.05,q), lerp(.40,.50,q)), (0,.05,lerp(.36,.47,q)), 40, roll=.02*math.sin(t), focus=(0,-.32,.5), fstop=2.2)
    return at
SHOT = {n: globals()[n] for n, *_ in TL.SHOTS}
