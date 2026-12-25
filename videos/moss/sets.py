"""Sets for the Moss short: meadow, cottage, tea room, underground."""
from lib import *
GOLD = Vector((.42, 1, .17)).normalized()
COL = dict(pip='#ffe60a', rosie='#e8322e', blue='#2f86f2', peach='#ff9d5c', plum='#8b45c9', white='#fff8ee')
def gh(x, y): return float(ground_h(x, y))

def tree(loc, s=1., seed=0, tone='#4f8f35'):
    r = random.Random(seed); cyl('Trunk', .16*s, .10*s, 1.5*s, mat('Bark', '#6b4630', .9), None, loc, 6)
    for i in range(4): ico('Canopy', (r.uniform(.7,1.05)*s,)*3, mat('Leaf'+tone, tone, .8, noise=.2), None, (loc[0]+r.uniform(-.5,.5)*s, loc[1]+r.uniform(-.4,.4)*s, loc[2]+(1.7+i*.42)*s), 2, jitter=.12, seed=seed*9+i)
def hills(tone='#6d8f4a'):
    r = random.Random(8)
    for i in range(11): ico('Hill', (r.uniform(9,17), r.uniform(5,8), r.uniform(2.5,6)), mat('Hill'+tone, tone, .95), None, (-55+i*11, r.uniform(42,62), -1.2), 3, jitter=.03, seed=i)
def clouds(color='#ffd2b0', emit=.9, y=70):
    r = random.Random(5); m = mat('Cloud'+color, color, emit=emit, fog=False)
    for i in range(7):
        cx, cz = r.uniform(-34,34), r.uniform(17,40)
        for k in range(5): ico('Cloud', (r.uniform(2,4.2), 1.5, r.uniform(.8,1.7)), m, None, (cx+k*2.3-4.6, y, cz+r.uniform(-.4,.5)), 2, jitter=.06, seed=i*7+k)
def cottage(loc, yaw=0., s=1., lit=1.):
    c = empty('Cottage', loc); c.rotation_euler.z = yaw; c.scale = (s,)*3
    W = mat('Plaster', '#f3dcb8', .9, noise=.08); R = mat('Roof', '#b5502f', .85, noise=.2); B = mat('Beam', '#5b3a26', .85)
    box('Walls', (3.6,3.,2.3), W, c, (0,0,1.15)); v = [(-2.15,-1.85,2.2),(2.15,-1.85,2.2),(2.15,1.85,2.2),(-2.15,1.85,2.2),(-1.7,0,4.1),(1.7,0,4.1)]
    mesh('Roof', v, [(0,1,5,4),(2,3,4,5),(1,2,5),(3,0,4),(0,3,2,1)], R, c)
    for i in range(4): box('RoofLip', (4.4,.1,.1), mat('Roof2', '#97401f', .85), c, (0,-1.85+i*.46,2.24+i*.47), (.78,0,0))
    box('Chim', (.5,.5,1.5), mat('Brick', '#a4553c', .9), c, (1.,.5,3.7))
    for x in (-1.8,1.8,-.75,.75): box('Beam', (.13,.08,2.3), B, c, (x,-1.52,1.15))
    box('Door', (.95,.1,1.7), mat('Door', '#3d8a80', .7), c, (0,-1.53,.85)); ico('Knob', .05, mat('Brass', '#e0a83e', .3), c, (.32,-1.62,.85), 1)
    for x in (-1.27,1.27):
        box('Win', (.66,.06,.72), mat('WinLit', '#ffb24d', emit=5*lit, fog=False), c, (x,-1.52,1.3)); box('WinF', (.06,.1,.76), B, c, (x,-1.56,1.3)); box('WinF', (.7,.1,.06), B, c, (x,-1.56,1.3))
    return c
class Smoke:
    def __init__(s, loc, n=9, size=.3, rise=.55, life=6., color='#ffe2c8', alpha=.35, emit=.75):
        m = mat('Smoke'+color+str(alpha), color, emit=emit, alpha=alpha, fog=False); s.loc, s.n, s.size, s.rise, s.life = loc, n, size, rise, life
        s.o = [ico('Puff', 1., m, None, loc, 2, jitter=.1, seed=i) for i in range(n)]
        for o in s.o: o.visible_shadow = False; o.visible_diffuse = False
    def at(s, t):
        for i, o in enumerate(s.o):
            k = ((t/s.life)+i/s.n) % 1; o.location = (s.loc[0]+math.sin(k*5+i)*s.size*.8+k*s.size*1.5, s.loc[1], s.loc[2]+k*s.life*s.rise); o.scale = (s.size*math.sin(math.pi*min(1,k*1.02))**.7*(.35+k)+1e-4,)*3
class Burst:
    """Petals and sparks thrown out when a flower blooms."""
    def __init__(s, loc, color, t0, n=26, seed=0, power=1., dust=False):
        r = random.Random(seed+17); m1 = mat('BP'+color, color, .6, transl=.4); m2 = m1 if dust else mat('BS', '#ffc65a', emit=3.2, fog=False); s.t0 = t0; s.loc = loc; s.p = []
        for i in range(n):
            a = r.uniform(0,TAU); sp = r.uniform(.5,1.5)*power; v = (math.cos(a)*sp, math.sin(a)*sp*.8, r.uniform(1.1,2.6)*power)
            o = mesh('Pt', [(-.5,0,0),(0,-.32,.1),(.5,0,0),(0,.32,.1)], [(0,1,2,3)], m1) if i % 2 and not dust else ico('Sp', 1., m2, sub=1); o.visible_shadow = False
            s.p.append((o, v, r.uniform(.05,.1) if i % 2 and not dust else r.uniform(.006,.016), r.uniform(0,6), r.uniform(1.,2.)))
    def at(s, t):
        k = t-s.t0
        for o, v, sz, ph, life in s.p:
            on = 0 < k < life; o.hide_render = not on
            if on:
                d = (1-math.exp(-2.2*k))/2.2; o.location = (s.loc[0]+v[0]*d+.1*math.sin(k*4+ph), s.loc[1]+v[1]*d, max(s.loc[2]+.02, s.loc[2]+.35+v[2]*d-.55*k*k)); o.rotation_euler = (k*5+ph, k*4, k*3+ph); q = sz*min(1, k*14)*clamp((life-k)*3); o.scale = (q,)*3
class Bloom:
    """A flower that springs out of the ground at t0."""
    def __init__(s, color, loc, t0, scale=1.6, yaw=0., tilt=.45, seed=0): s.o = flower(color, loc, scale, yaw, 0, seed); s.t0, s.s, s.tilt = t0, scale, tilt
    def at(s, t):
        k = (t-s.t0)/.55; g = ease_out_back(k, 2.4) if k > 0 else 0; s.o.hide_render = k <= 0; sw = math.sin((t-s.t0)*9)*math.exp(-max(0,t-s.t0)*2.2)*.25
        s.o.scale = (s.s*max(.01, g), s.s*max(.01, g), s.s*max(.01, ease_out_back(k*1.25, 1.6) if k > 0 else 0)); s.o.rotation_euler.x = s.tilt+sw+math.sin(t*2)*.03
def lantern(loc, lit=1., s=1., parent=None):
    c = empty('Lantern', loc, parent); c.scale = (s,)*3; M = mat('LanMetal', '#4a3a34', .4); cyl('LB', .11, .11, .04, M, c, (0,0,0), 6); cyl('LT', .12, .03, .09, M, c, (0,0,.24), 6)
    for i in range(6): a = TAU*i/6; cyl('LP', .009, .009, .21, M, c, (math.cos(a)*.1, math.sin(a)*.1, .03), 4)
    if lit: ico('Flame', (.045,.045,.075), mat('Flame', '#ffae42', emit=28, fog=False), c, (0,0,.13), 2)
    else: ico('Wick', .03, mat('Wick', '#2a2020', .9), c, (0,0,.1), 1)
    return c
def shovel(loc, rot, parent=None):
    c = empty('Shovel', loc, parent); c.rotation_euler = rot; w = mat('Handle', '#a5713f', .7); m = mat('Steel', '#8d949c', .35, spec=.6)
    cyl('Sh', .028, .028, 1.15, w, c, (0,0,.36), 6); box('Sg', (.24,.05,.05), w, c, (0,0,1.52)); mesh('Bl', [(-.14,0,.42),(.14,0,.42),(.15,-.02,.16),(0,-.03,0),(-.15,-.02,.16),(0,-.06,.3)], [(0,5,1),(1,5,2),(2,5,3),(3,5,4),(4,5,0)], m, c)
    ico('Dirt', (.11,.04,.09), mat('Soil', '#5a3826', .95, noise=.3), c, (0,-.04,.1), 1, jitter=.2); return c

def meadow(mood='golden', fan_=None, n=90000, avoid=(), gheight=(.16,.42), fill=150, fill_at=(-3,-6,3.2), fog=.03):
    """Outdoor base: sky, sun, hills, ground and wind-blown grass."""
    if mood == 'golden':
        FOG.update(color=srgb('#ffae74'), density=fog, start=6); sky([(0,'#ffb271'),(.07,'#ff9464'),(.28,'#d184ac'),(1,'#5b70c4')], GOLD, glow_str=1.7, strength=.8); sun(-GOLD, (1,.60,.30), 6, 2)
        area('Fill', fill_at, (0,0,1.2), (3.5,3.5), (1,.70,.42), fill); tones = ('#2f6b22','#7ab336','#dcd455')
    elif mood == 'storm':
        FOG.update(color=srgb('#5d4a63'), density=fog, start=5); d = Vector((.42,1,.07)).normalized(); sky([(0,'#e0683a'),(.05,'#9a4a55'),(.16,'#4b3a63'),(.45,'#231f3f'),(1,'#0f1026')], d, '#ff7a3c', 1.1, strength=.62); sun(-d, (1,.42,.20), 3.4, 2)
        area('Fill', fill_at, (0,0,1.2), (3.5,3.5), (.55,.60,1), fill); tones = ('#1f4020','#4a7030','#a08a3e')
    elif mood == 'day':
        d = Vector((-.55,.5,.62)).normalized(); FOG.update(color=srgb('#ffe3b5'), density=fog*.6, start=8); sky([(0,'#ffe6b8'),(.12,'#bfe3ee'),(.5,'#6db4ea'),(1,'#3d83d0')], d, glow_str=.8, strength=.85); sun(-d, (1,.86,.62), 5.2, 2)
        area('Fill', fill_at, (0,0,1.2), (3.5,3.5), (1,.85,.66), fill); tones = ('#2f7a26','#74bf3c','#cfe05a')
    elif mood == 'dawn':
        d = Vector((-.5,1,.2)).normalized(); FOG.update(color=srgb('#ffc9a8'), density=fog, start=3); sky([(0,'#ffd0a0'),(.1,'#ffb08a'),(.35,'#b9a0cf'),(1,'#6f8fd0')], d, glow_str=1.5, strength=.8); sun(-d, (1,.70,.42), 5.5, 2)
        area('Fill', fill_at, (0,0,.6), (3,3), (1,.76,.55), fill); tones = ('#2f6b28','#77b340','#d8d760')
    terrain(); hills(); return Grass(n, fan_ or fan(0,-6,.8,22,math.pi/2,.50), avoid=avoid, height=gheight, tones=tones)
def field(n, seed, xr, yr, avoid=(), s=(1.0,1.55), colors=None, face=.35):
    r = random.Random(seed); out = []; cs = colors or [COL[k] for k in ('pip','rosie','blue','peach','plum')]
    while len(out) < n:
        x, y = r.uniform(*xr), r.uniform(*yr)
        if any((x-a)**2+(y-b)**2 < c*c for a, b, c in avoid): continue
        k = r.randrange(4); o = flower(r.choice(cs), (x,y,gh(x,y)), r.uniform(*s), r.uniform(0,TAU), 0, k); o.rotation_euler = (face+r.uniform(-.2,.2), r.uniform(-.2,.2), r.uniform(-.7,.7)); out.append(o)
    return out

# ---------- the tea room ----------
class Room:
    X, YB, YF, Z = 1.95, 1.9, -7.5, 3.05
    def __init__(s, mood='night', frames=0, empty_frame=False, door=0., cups=2):
        FOG.update(density=0); X, YB, YF, Z = s.X, s.YB, s.YF, s.Z
        wl = mat('WallL', '#d8643a', .9, noise=.08); wb = mat('WallB', '#eeb163', .9, noise=.07); wr = mat('WallR', '#d9823f', .9, noise=.08); wood = mat('Wood', '#8a5530', .6, noise=.18); dk = mat('WoodD', '#5d3820', .7, noise=.15)
        r = random.Random(2); pl = [mat(f'Plank{i}', c, .5, noise=.12) for i, c in enumerate(('#a86a3a','#98602f','#b57643'))]
        for i in range(13): box('Plank', (.292,YB-YF,.05), pl[r.randrange(3)], None, (-X+.15+i*.3,(YB+YF)/2,-.025))
        box('SubFloor', (2*X+.6,YB-YF+.4,.1), dk, None, (0,(YB+YF)/2,-.11))
        box('Ceil', (2*X+.4,YB-YF,.1), mat('CeilM', '#e0b078', .9), None, (0,(YB+YF)/2,Z+.05))
        for i in range(5): box('BeamC', (2*X,.17,.2), dk, None, (0,YB-.5-i*1.25,Z-.1))
        # left wall with window hole; right wall with door hole; back wall
        wy0, wy1, wz0, wz1 = -.75, .75, 1.05, 2.25; s.win = (wy0, wy1, wz0, wz1); T = .22
        def wall(x, m, y0, y1, z0, z1): box('Wall', (T,y1-y0,z1-z0), m, None, (x,(y0+y1)/2,(z0+z1)/2))
        lx = -X-T/2; wall(lx, wl, YF, wy0, 0, Z); wall(lx, wl, wy1, YB, 0, Z); wall(lx, wl, wy0, wy1, 0, wz0); wall(lx, wl, wy0, wy1, wz1, Z)
        dy0, dy1, dz = -.45, .85, 2.25; s.door = (dy0, dy1, dz); rx = X+T/2; wall(rx, wr, YF, dy0, 0, Z); wall(rx, wr, dy1, YB, 0, Z); wall(rx, wr, dy0, dy1, dz, Z)
        box('WallB', (2*X+.5,T,Z), wb, None, (0,YB+T/2,Z/2)); f = box('WallF', (2*X+.5,T,Z), wb, None, (0,YF-T/2,Z/2))
        for z in (.09,): box('Skirt', (2*X,.05,.18), dk, None, (0,YB-.02,z))
        box('Wains', (2*X,.04,.07), dk, None, (0,YB-.02,1.0))
        for y in (wy0,wy1,0): box('WF', (.12,.07,wz1-wz0+.1), dk, None, (-X-.06,y,(wz0+wz1)/2))
        for z in (wz0,wz1,(wz0+wz1)/2): box('WF', (.12,wy1-wy0+.1,.07), dk, None, (-X-.06,0,z))
        for sgn in (-1,1):
            for k in range(3): box('Curtain', (.07,.12,1.5), mat('Curt', '#c93f3a', .85, transl=.35), None, (-X+.06+.02*(k%2), sgn*(.80+k*.115), 1.62))
        for y in (dy0,dy1): box('DF', (.3,.1,dz), dk, None, (X+.06,y,dz/2))
        box('DF', (.3,dy1-dy0+.2,.1), dk, None, (X+.06,(dy0+dy1)/2,dz+.03))
        s.doorp = empty('DoorPivot', (X+.06,dy1-.05,0)); s.doorp.rotation_euler.z = door; dm = mat('Door', '#3d8a80', .7, noise=.1)
        for i in range(4): box('DoorPl', (.08,.285,dz-.12), dm, s.doorp, (0,-.15-i*.3,dz/2-.0))
        for z in (.5,1.75): box('DoorB', (.11,1.16,.12), dk, s.doorp, (0,-.6,z))
        ico('Knob', .06, mat('Brass', '#e0a83e', .25, spec=.7), s.doorp, (-.1,-1.08,1.05), 2)
        # table and tea
        cyl('Rug', 1.25, 1.25, .02, mat('Rug', '#b8433a', .95, noise=.1), None, (0,-.1,0), 20); cyl('Rug2', .95, .95, .025, mat('Rug2', '#f0c46a', .95), None, (0,-.1,0), 20); cyl('Rug3', .7, .7, .03, mat('Rug3', '#3d8a80', .95), None, (0,-.1,0), 20)
        s.tbl = (0,-.55); cyl('Table', .62, .62, .07, wood, None, (0,-.55,.70), 14); cyl('TLeg', .09, .13, .7, dk, None, (0,-.55,0), 8); s.th = .77
        s.cups = []
        for i, (x, c) in enumerate(((-.33,'#5fb0a5'),(.33,'#f2ead8'))[:cups]): s.cups.append(s.cup((x,-.68,s.th), c))
        p = empty('Pot', (0,-.38,s.th)); pm = mat('Pot', '#e8dcc0', .3, spec=.5); ico('PotB', (.16,.16,.14), pm, p, (0,0,.13), 2); cyl('PotL', .08, .03, .06, mat('PotLid','#c9503a',.4), p, (0,0,.24), 8); cyl('Spout', .035, .022, .18, pm, p, (.12,0,.12), 6, rot=(0,.9,0))
        s.stool((.78,-.45)); shovel((-1.40,1.60,0), (-.13,.05,.15)); s.lamp = None
        # shelf and portraits: one per friend
        box('Shelf', (1.15,.22,.05), dk, None, (.95,YB-.12,1.42)); keep = [('pip',.55),('rosie',.8),('blue',1.05),('peach',1.3)]
        for i, (k, x) in enumerate(keep): ico('Jar', (.075,.075,.1), mat('Jar'+k, COL[k], .35, spec=.5), None, (x,YB-.13,1.53), 2)
        for i in range(frames): s.frame(i, [COL[k] for k in ('pip','rosie','blue','peach','plum','white')][i])
        if empty_frame: s.frame(frames, None)
        s.light(mood)
    def cup(s, loc, c):
        e = empty('Cup', loc); m = mat('Cup'+c, c, .3, spec=.5); cyl('CupB', .06, .085, .12, m, e, (0,0,.015), 10); cyl('Saucer', .1, .13, .015, m, e, (0,0,0), 12); cyl('Tea', .078, .078, .004, mat('Tea', '#8c4a1c', .1, spec=.7), e, (0,0,.133), 10)
        for z in (.05,.1): box('Hdl', (.05,.018,.018), m, e, (.095,0,z))
        box('Hdl', (.018,.018,.065), m, e, (.12,0,.075)); return e
    def stool(s, xy):
        w = mat('Wood', '#8a5530'); cyl('Stool', .26, .26, .06, w, None, (*xy,.52), 10)
        for i in range(3): a = TAU*i/3+.4; cyl('SLeg', .035, .03, .52, w, None, (xy[0]+math.cos(a)*.17, xy[1]+math.sin(a)*.17, 0), 5)
    def frame(s, i, c):  # portraits of every friend; the last one waits
        x, z = [(-1.38,2.35),(-.72,2.45),(-1.40,1.72),(-.72,1.80),(-.05,2.40),(-.05,1.76)][i]; y = s.YB-.03; box('Fr', (.5,.05,.58), mat('Gilt', '#c98f35', .4, spec=.5), None, (x,y,z)); box('FrI', (.38,.06,.46), mat('Paper', '#f7ead0', .9), None, (x,y-.005,z))
        if c: ico('Port', (.12,.02,.13), mat('Pt'+c, c, .8), None, (x,y-.035,z-.07), 2); ico('Port', (.09,.02,.09), mat('Pt'+c, c, .8), None, (x,y-.04,z+.09), 2); [ico('PE', .013, mat('Eye_Pupil', '#1a0820'), None, (x+q,y-.062,z+.11), 1) for q in (-.03,.03)]
    def light(s, mood):
        X = s.X; wy0, wy1, wz0, wz1 = s.win; s.mood = mood
        def lamp(e):
            s.lamp = empty('LampPivot', (0,-.55,s.Z)); cyl('Cord', .01, .01, .75, mat('Cord','#2b1c14'), s.lamp, (0,0,-.75), 4); cyl('Shade', .27, .08, .2, mat('Shade','#e9903a',.7,transl=.6), s.lamp, (0,0,-.93), 10); ico('Bulb', .055, mat('Bulb','#ffd08a',emit=22,fog=False), s.lamp, (0,0,-.90), 2)
            s.lampL = point('Lamp', (0,0,-.98), (1,.66,.34), e, .09); s.lampL.parent = s.lamp
        def shaft(d, color, k, L=4.2):
            d = Vector(d).normalized(); v = []
            for q in (0, 1):
                for y, z in ((wy0,wz0),(wy1,wz0),(wy1,wz1),(wy0,wz1)): v.append(Vector((-X,y,z))+d*L*q)
            m = bpy.data.materials.new('MAT_Shaft'); m.use_nodes = True; n = m.node_tree.nodes; l = m.node_tree.links; n.clear(); o = n.new('ShaderNodeOutputMaterial'); a = n.new('ShaderNodeAddShader'); t = n.new('ShaderNodeBsdfTransparent'); e = n.new('ShaderNodeEmission'); g = n.new('ShaderNodeTexCoord'); sp = n.new('ShaderNodeSeparateXYZ'); mp = n.new('ShaderNodeMapRange')
            e.inputs[0].default_value = (*color, 1); k *= .75; l.new(g.outputs['Object'], sp.inputs[0]); l.new(sp.outputs[0], mp.inputs[0]); mp.inputs[1].default_value = -X; mp.inputs[2].default_value = -X+d.x*L; mp.inputs[3].default_value = k; mp.inputs[4].default_value = 0; l.new(mp.outputs[0], e.inputs[1]); l.new(t.outputs[0], a.inputs[0]); l.new(e.outputs[0], a.inputs[1]); l.new(a.outputs[0], o.inputs[0])
            q = mesh('Shaft', v, [(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)], m); q.visible_shadow = False; q.visible_diffuse = False; q.visible_glossy = False
        cy = (wy0+wy1)/2; cz = (wz0+wz1)/2; front = lambda c, e: area('Fill', (-.6,-5.6,2.2), (0,0,1.1), (2.2,2.2), c, e)
        if mood == 'evening':
            sky([(0,'#ffb066'),(.12,'#ff8a5c'),(.5,'#b77bb5'),(1,'#5b62ae')], strength=1.); d = (1,.42,-.42); sun(d, (1,.58,.28), 9, 1.5); shaft(d, (1,.55,.25), .10); area('Win', (-X-.35,cy,cz), (0,.3,.6), (1.4,1.1), (1,.62,.36), 70); lamp(34); front((1,.75,.5), 26)
        elif mood == 'morning':
            sky([(0,'#dfe9ee'),(.4,'#b4cfe2'),(1,'#7fa7cc')], strength=1.1); d = (1,-.12,-.62); sun(d, (1,.86,.66), 13, 1.5); shaft(d, (1,.85,.62), .10); area('Win', (-X-.35,cy,cz), (0,0,.6), (1.4,1.1), (.80,.88,1), 150); front((.86,.90,1), 60)
        elif mood == 'night':
            sky([(0,'#31407e'),(.4,'#202a5c'),(1,'#11183a')], strength=.7); d = (1,.25,-.55); sun(d, (.42,.56,1), 3.2, 1.5); shaft(d, (.35,.5,1), .045); area('Win', (-X-.35,cy,cz), (0,0,.6), (1.4,1.1), (.40,.52,1), 30); lamp(40); front((1,.72,.45), 14)
        elif mood == 'candle':
            sky([(0,'#27305e'),(.4,'#171d44'),(1,'#0b0f28')], strength=.6); area('Win', (-X-.35,cy,cz), (0,0,.6), (1.4,1.1), (.36,.46,1), 26); lamp(9); front((.55,.55,1), 5)
            c = empty('Candle', (.02,-.80,s.th)); cyl('Wax', .035, .032, .15, mat('Wax', '#f3e6c8', .5, transl=.3), c, (0,0,0), 8); ico('CFl', (.018,.018,.04), mat('CFlame', '#ffb04a', emit=40, fog=False), c, (0,0,.19), 2); s.candle = point('CandleL', (.02,-.86,s.th+.24), (1,.52,.20), 17, .03)
        elif mood == 'dread':
            sky([(0,'#ffa25c'),(.12,'#ff7e52'),(.5,'#9b6aae'),(1,'#4c5196')], strength=.8); area('Win', (-X-.35,cy,cz), (0,0,.6), (1.4,1.1), (.45,.45,1), 16); lamp(10)

# ---------- underground ----------
def tube(name, pts, r0, r1, m, seg=5, parent=None):
    v = []; f = []; P = [Vector(p) for p in pts]; n = len(P)
    for i, p in enumerate(P):
        d = (P[min(n-1,i+1)]-P[max(0,i-1)]).normalized(); a = d.cross(Vector((.3,1,.2))).normalized(); b = d.cross(a); r = lerp(r0, r1, i/(n-1))
        for j in range(seg): q = TAU*j/seg; v.append(p+a*math.cos(q)*r+b*math.sin(q)*r)
    for i in range(n-1):
        for j in range(seg): f.append((i*seg+j, i*seg+(j+1)%seg, (i+1)*seg+(j+1)%seg, (i+1)*seg+j))
    return mesh(name, v, f, m, parent)
def bake(root, name):
    """Join a character into one mesh so it can be repeated cheaply."""
    bpy.context.view_layer.update(); inv = root.matrix_world.inverted(); v = []; f = []; mi = []; mats = []
    def walk(o):
        if o.type == 'MESH':
            b = len(v); M = inv @ o.matrix_world; v.extend(tuple(M @ q.co) for q in o.data.vertices); m = o.data.materials[0]
            if m not in mats: mats.append(m)
            for p in o.data.polygons: f.append(tuple(b+i for i in p.vertices)); mi.append(mats.index(m))
        for c in o.children: walk(c)
    walk(root); d = bpy.data.meshes.new(name); d.from_pydata(v, [], f); [d.materials.append(m) for m in mats]; d.polygons.foreach_set('material_index', mi); d.update(); return d
def kill(root):
    for c in list(root.children): kill(c)
    bpy.data.objects.remove(root)

# ---------- weather and dread (episodes 2 and 3) ----------
FLAT = lambda x, y: np.zeros_like(np.asarray(x, float))
class Rain:
    """Falling streaks in a box, recomputed for every frame."""
    def __init__(s, n, lo, hi, color='#a9bbe0', emit=.55, w=.0035, length=.34, speed=9.5, slant=.12, seed=2):
        r = np.random.default_rng(seed); s.lo, s.hi = np.array(lo, float), np.array(hi, float); s.p = s.lo+(s.hi-s.lo)*r.random((n,3)); s.v = speed*(.8+.4*r.random(n)); s.n, s.w, s.L, s.sl = n, w, length, slant
        s.o = mesh('Rain', np.zeros((n*4,3)).tolist(), [(i*4,i*4+1,i*4+2,i*4+3) for i in range(n)], mat('Rain', color, emit=emit, alpha=.42, fog=False)); s.o.visible_shadow = False; s.o.visible_diffuse = False; MATS['Rain'].cycles.emission_sampling = 'NONE'
    def at(s, t):
        z = s.lo[2]+(s.p[:,2]-s.lo[2]-s.v*t) % (s.hi[2]-s.lo[2]); x = s.p[:,0]+s.sl*(s.hi[2]-z); y = s.p[:,1]; V = np.zeros((s.n,4,3), np.float32)
        for k, (dx, dz) in enumerate(((-1,0),(1,0),(1,1),(-1,1))): V[:,k,0] = x+dx*s.w-s.sl*dz*s.L; V[:,k,1] = y; V[:,k,2] = z+dz*s.L
        s.o.data.vertices.foreach_set('co', V.ravel()); s.o.data.update()
def flashes(t, times, decay=11): return sum(math.exp(-(t-q)*decay)*h for q, h in times if t >= q)
def glow_eyes(c, on, strength=3.):
    """Swap a character's eye whites for a reflective night glow."""
    W, G = MATS['Eye_White'], mat('Eye_Glow', '#eef6ff', emit=strength, fog=False)
    for o in c.root.children_recursive:
        if o.type == 'MESH' and o.name.startswith(('SM_Moss_EyeBall', 'SM_Eb')): o.data.materials[0] = G if on else W
def bust(kind, color, loc, s=.42, tilt=0.):
    """A painted relief portrait whose eyes can follow the camera."""
    c = Critter(kind, color, (loc[0], loc[1], loc[2]-.62*s*1.55), 0, s); c.root.scale = (s, s*.30, s); c.pose(0, head=(0,tilt,0))
    for o in c.root.children:
        if o.name.startswith(('SM_F', 'SM_L')): o.hide_render = True
    return c
def look_at_x(c, k):
    for l in c.lids: l.parent.rotation_euler.z = k
def new_objects(fn):
    before = set(bpy.data.objects); fn(); return [o for o in bpy.data.objects if o not in before]
def show(objs, on):
    for o in objs: o.hide_render = not on
def wrap_roots(x, y, z, top, s=1., n=4, m=None, seed=1):
    m = m or mat('Root', '#a57a55', .8, noise=.25); r = random.Random(seed)
    for j in range(n):
        sg = -1 if j % 2 else 1; pts = [(x+sg*.05*j, y+.05, top)]
        for i in range(1, 20): u = i/19; a = sg*(u*8.5+j*1.3); q = min(1, u*2.0); pts.append((x+math.sin(a)*(.10+.50*q)*s*(1-.15*u), y-math.cos(a)*.44*q*s, lerp(top, z-.05*s, u)+r.uniform(-.02,.02)))
        tube('Root', pts, .040*s, .012*s, m, 6)
