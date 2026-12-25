"""The 14 shots. Each function builds its set and returns at(T) which poses everything for absolute time T."""
from sets import *
import timeline as TL
L = TL.LINE; S = {n: (a, b) for n, a, b in TL.SHOTS}
def blinker(times, w=.13):
    return lambda t: max([0]+[1-abs(t-k)/w for k in times if abs(t-k) < w])
def spill(i): return L[i]
def white_grave(p, lit=False, rise=.06):
    """The clue: a fresh mound, a white flower and the visitor's lantern."""
    mound((p[0],p[1],gh(*p)), .24, 5); q = (p[0]+.38, p[1]-.14, gh(p[0]+.38,p[1]-.14)-.05); cyl('Stump', .23, .20, .05+rise, mat('Bark', '#6b4630', .9), None, q, 9); lantern((q[0],q[1],q[2]+.05+rise), lit, 1.5)

def s01_hook():
    """Cold open: storm light, his back to us, a shovel in the ground. He turns to look at whoever is watching."""
    a, b = S['s01_hook']; w = (-.12,-1.75); av = [(0,0,.45),(w[0],w[1],.30),(w[0]+.38,w[1]-.14,.27),(.86,-.25,.16)]
    g = meadow('storm', fan(0,-6,.5,24,math.pi/2,.52), 115000, av, fill=95, fill_at=(-3.2,-5.5,2.6), fog=.05); cottage((-4.4,12,gh(-4.4,12)-.1), .35, 1.15); tree((5.2,14,gh(5.2,14)), 1.5, 1); clouds('#5a4a6b', .22)
    field(330, 4, (-6,6), (-2.6,17), [(0,0,.75),(.0,-1.6,1.05),(-.2,-3.4,1.15)]); white_grave(w, rise=.24); flower(COL['white'], (w[0],w[1],gh(*w)+.05), 1.75, .4, .4); shovel((.86,-.25,gh(.86,-.25)-.14), (.06,.10,.3))
    m = Moss((0,0,gh(0,0)-.03)); mo = Motes(60, (-3,-4,.7), (3,5,4), '#ffb46a', 5); lv = word_t(0,'leaves'); hi = word_t(0,'him'); boltL = area('Bolt', (-5,-7,8), (0,0,1), (5,5), (.72,.80,1), 0); bg = bpy.context.scene.world.node_tree.nodes['Background'].inputs[1]; base = bg.default_value; r = random.Random(3)
    pet = [(mesh('Pet', [(-.06,0,0),(0,-.04,.012),(.06,0,0),(0,.04,.012)], [(0,1,2,3)], mat('Petal'+c, c, .55, transl=.4)), r.uniform(-3,3), r.uniform(-3.4,2), r.uniform(.8,3.2), r.uniform(0,6)) for c in (r.choice(list(COL.values())[:5]) for _ in range(34))]
    def at(T):
        t = T-a; g.wind(T*1.5, 1.7); mo.at(T*2.2); k = smooth(T, lv-.45, lv+.55); d = smooth(T, hi, hi+.5); m.pose(T, yaw=lerp(math.pi-.35, .52, k), head=(.16*(1-k)+.08,.07*d,lerp(.10,-.46,k)), look=(-.06*k,.03), blink=.20*k, brow=.35+.75*d, brow_up=0, arms=(-.05,-.05), lean=.05)
        f = sum(math.exp(-(t-q)*9)*h for q, h in ((.62,1.),(.80,.7),(lv-a+.62,.55)) if t > q); boltL.data.energy = 1500*f; bg.default_value = base*(1+1.6*f)
        for i, (o, x, y, z, ph) in enumerate(pet): u = (x+t*2.6+3.6) % 7.2-3.6; o.location = (u, y+.3*math.sin(t*2+ph), z+gh(0,0)*.4+.25*math.sin(t*3.1+ph)); o.rotation_euler = (t*6+ph, t*4.5+ph, t*3)
        q = smooth(t, -.2, b-a+.5); aim((lerp(-.75,-.30,q), lerp(-6.2,-4.7,q), lerp(1.05,1.62,q)), (.10,0,lerp(1.80,1.98,q)), 46, roll=.012*math.sin(t*2), focus=(0,-.4,2.4), fstop=1.8)
    return at
def word_t(i, w): return TL.find(i, w.lower())

def tea(mood, frames, empty_frame=False, friend=None, door=0.):
    r = Room(mood, frames, empty_frame, door); m = Moss((-.60,.28,0)); m.root.rotation_euler.z = .5; return r, m
def s02_pip():
    a, b = S['s02_pip']; r, m = tea('candle', 0); c = Critter('chick', COL['pip'], (.70,-.42,.55), -.75, .60, '#fff3b8'); area('PipKey', (-.2,-3.2,1.9), (.7,-.4,1.1), (.6,.6), (1,.62,.32), 7); st = [Smoke((x,-.68,.92), 5, .05, .16, 2.2, '#fff0dc', .07, .8) for x in (-.33,.33)]
    mo = Motes(60, (-1.8,-2.5,.4), (1.8,1.6,2.8), '#ffcf8a', 3.0, .0075); bl = blinker([a+1.3,a+3.7]); bc = blinker([a+.8,a+2.6,a+4.4]); lt = word_t(1,'together')
    def at(T):
        t = T-a; gg = smooth(T, lt-.2, lt+.3)*(1-smooth(T, lt+1.5, lt+2.1)); m.pose(T, yaw=.62, head=(.10-.04*gg,0,.14), look=(.24,.10), blink=.16+.06*gg, brow=.35+.45*gg, brow_up=0, arms=(.15,.15))
        c.pose(T, yaw=-.72, head=(-.12-.1*gg,.06*math.sin(t*2.2),-.1), blink=max(bc(T),.5*gg), arms=(.3+.25*gg,.3), hop=0); [q.at(T) for q in st]; mo.at(T)
        r.lamp.rotation_euler = (.02*math.sin(t*1.3),.03*math.sin(t*1.1),0); q = smooth(t, -.4, b-a+.4); aim((lerp(.55,-.02,q), lerp(-6.3,-5.3,q), lerp(1.75,1.50,q)), (lerp(.0,.02,q),0,lerp(1.40,1.24,q)), 43, focus=(-.3,-.35,1.3), fstop=2.4)
    return at
def s03_gone():
    a, b = S['s03_gone']; r, m = tea('morning', 0); mo = Motes(60, (-1.8,-2.5,.4), (1.8,1.6,2.8), '#fff0d0', 2.2, .007); bl = blinker([a+1.0]); g = word_t(2,'gone')
    def at(T):
        t = T-a; k = smooth(T, g-.1, g+.5); m.pose(T, yaw=.70, head=(.05+.22*k,.04*k,.22), look=(.32,.18+.12*k), blink=max(bl(T),.25*k), brow_up=.5*k, squash=.03*k, arms=(-.05,-.05)); mo.at(T)
        q = smooth(t, -.3, b-a+.4); aim((lerp(-.05,.12,q), lerp(-5.7,-5.1,q), 1.45), (.03,0,1.20), 43, focus=(.6,-.4,.8), fstop=2.2)
    return at

ROW = [('pip',-1.25,-1.0),('rosie',-.15,-1.15),('blue',.95,-1.05),('peach',2.05,-1.15),('plum',3.15,-1.0)]
def graves(upto):
    for i, (k, x, y) in enumerate(ROW[:upto]): mound((x,y,gh(x,y)), .25, i)
def s04_yellow():
    a, b = S['s04_yellow']; x, y = ROW[0][1:]; z = gh(x,y); av = [(x,y,.34),(x-.62,y+.95,.38)]
    g = meadow('golden', fan(x,-5.2,.5,22,math.pi/2,.52), 105000, av, (.12,.32), 200, (x-2.5,-4.8,2.2)); clouds(); tree((3,15,gh(3,15)), 1.5, 3); graves(1)
    m = Moss((x-.55,y+1.0,gh(x-.55,y+1.0)-.03)); t0 = word_t(3,'yellow')-.05; f = Bloom(COL['pip'], (x,y,z+.08), t0, 1.75, .3); bu = Burst((x,y,z+.4), COL['pip'], t0+.08); mo = Motes(50, (x-2,-3.5,.8), (x+2,3,3), emit=6); bl = blinker([a+.6,t0+1.3]); shovel((x-1.25,y+1.25,gh(x-1.25,y+1.25)-.12), (.10,-.12,.3)); rm = word_t(3,'remember')
    def at(T):
        t = T-a; g.wind(T, .8); k = smooth(T, t0, t0+.35); q2 = smooth(T, rm-.1, rm+.6); m.pose(T, yaw=.52, lean=.30-.08*k, head=(.30-.12*k+.10*q2,.10*q2,.12), look=(.18,.25), blink=max(bl(T),.22+.12*q2), brow_up=.6*k, arms=(.1,.3*(1-k)), hop=.03*math.sin(math.pi*k)); f.at(T); bu.at(T); mo.at(T)
        q = smooth(t, -.3, b-a+.4); aim((x+lerp(.55,.30,q), lerp(-5.2,-4.4,q), lerp(1.35,1.55,q)+.25), (x-.16,y+.4,z+lerp(1.0,.92,q)), 47, focus=(x,y,z+.7), fstop=2.0)
    return at
def s05_rosie():
    a, b = S['s05_rosie']; g = meadow('day', fan(0,-6.4,.5,24,math.pi/2,.52), 110000, [(-.62,0,.45),(.72,-.15,.35)], fill=220); clouds('#ffffff', 1.1); tree((4.6,13,gh(4.6,13)), 1.6, 4, '#5da23c'); tree((-6,16,gh(-6,16)), 1.8, 5, '#5da23c'); cottage((-3.2,13,gh(-3.2,13)-.1), .25, 1.1, .5)
    r = random.Random(6); [flower(r.choice(['#ffffff','#ffe9a8','#ffc9dd']), (x,y,gh(x,y)), r.uniform(.5,.75), r.uniform(0,6), .4, 1) for x, y in ((r.uniform(-4,4), r.uniform(-2.6,8)) for _ in range(60)) if (x+.6)**2+y*y > .6 and (x-.7)**2+(y+.1)**2 > .4]
    m = Moss((-.62,0,gh(-.62,0)-.03)); c = Critter('cat', COL['rosie'], (.74,-.15,gh(.74,-.15)), -.4, .82, '#ffe0c9'); mo = Motes(50, (-3,-4,.7), (3,5,4), '#fff0b0', 4, .010); lf = word_t(4,'laugh')
    wing = mat('Wing', '#ffb63d', .6, transl=.5); fl = []
    for i in range(3):
        e = empty('Butterfly'); e.scale = (1.5,)*3; fl.append((e, [mesh('Wg', [(0,-.05,0),(.11,-.09,0),(.13,.05,0),(0,.05,0)], [(0,1,2,3)], wing, e, scl=(q,1,1)) for q in (-1,1)]))
    def at(T):
        t = T-a; g.wind(T); k = smooth(T, lf-.5, lf-.1); am = .35+.65*k; h1 = abs(math.sin(t*5.2)); h2 = abs(math.sin(t*5.2+.9)); m.pose(T, yaw=.42, head=(-.05-.16*k,.07*math.sin(t*5.2),.12), look=(.2,.04), blink=.45*k, brow=.7, brow_up=1.0, jaw=.25+.45*k*(.6+.4*math.sin(t*16)), arms=(.35+.75*k*h1,.35+.75*k*h1), hop=.13*h1*am, squash=.09*(1-h1)*am)
        c.pose(T, yaw=-.42+(math.tau*smooth(T, lf-.75, lf+.15) if True else 0), head=(-.12*k,-.10*math.sin(t*5.2),0), blink=.55*k, arms=(.5+.9*h2,.5+.9*h2), hop=.20*h2*am, squash=.10*(1-h2)*am); mo.at(T)
        for i, (e, w) in enumerate(fl): p = t*1.1+i*2.1; e.location = (1.1*math.cos(p)+.1, -.6+.6*math.sin(p), 2.75+.25*math.sin(p*2.3+i)); e.rotation_euler = (.5,0,p+math.pi); [setattr(o.rotation_euler, 'y', s_*(.9*math.sin(t*22+i))) for o, s_ in zip(w, (1,-1))]
        q = smooth(t, -.3, b-a+.4); aim((lerp(.7,-.4,q), lerp(-6.6,-5.8,q), lerp(1.3,1.55,q)+.2), (.03,0,1.84), 43, focus=(0,-.3,1.8), fstop=2.4)
    return at
def s06_red():
    a, b = S['s06_red']; x, y = ROW[1][1:]; z = gh(x,y); mx, my = x-.35, y+1.15; g = meadow('golden', fan(x,-5.2,.5,22,math.pi/2,.52), 105000, [(x,y,.34),(ROW[0][1],ROW[0][2],.3),(mx,my,.4)], (.12,.32), 200, (x-2.5,-4.8,2.2)); clouds(); tree((3,15,gh(3,15)), 1.5, 3); graves(2)
    m = Moss((mx,my,gh(mx,my)-.03)); t0 = word_t(5,'red')-.05; f0 = Bloom(COL['pip'], (ROW[0][1],ROW[0][2],gh(*ROW[0][1:])+.08), -9, 1.75, .3); f = Bloom(COL['rosie'], (x,y,z+.08), t0, 1.75, .5, seed=1); bu = Burst((x,y,z+.4), COL['rosie'], t0+.08, seed=1); mo = Motes(50, (x-2,-3.5,.8), (x+2,3,3), emit=6); bl = blinker([a+.5])
    def at(T):
        t = T-a; g.wind(T, .8); k = smooth(T, t0, t0+.35); m.pose(T, yaw=.12, lean=.28-.05*k, head=(.32-.05*k,-.05,.10), look=(.12,.28), blink=max(bl(T),.30+.12*k), brow_up=.4*k, arms=(.05,.05)); f0.at(T); f.at(T); bu.at(T); mo.at(T)
        q = smooth(t, -.3, b-a+.4); aim((x+lerp(-.75,.15,q), lerp(-5.0,-4.5,q), 1.72), (x-.28,y+.4,z+.95), 45, focus=(x,y,z+.7), fstop=2.0)
    return at
def s07_row():
    a, b = S['s07_row']; g = meadow('golden', fan(2.1,-5.4,.6,22,math.pi/2,.68), 110000, [(x,y,.32) for _, x, y in ROW], (.12,.30), 240, (0,-5.2,2.4)); clouds(); tree((4.5,15,gh(4.5,15)), 1.6, 3); cottage((-1.5,12,gh(-1.5,12)-.1), .1, 1.1); graves(5); mo = Motes(80, (-2,-3.5,.8), (5.5,3,3), emit=6); base = [Bloom(COL[k], (x,y,gh(x,y)+.08), -9, 1.7, i, seed=i%4) for i, (k, x, y) in enumerate(ROW[:2])]; act = []
    for i, (kind, w) in enumerate((('bear','blue'),('cat','peach'),('elephant','plum'))):
        k, x, y = ROW[2+i]; z = gh(x,y); tw = word_t(6, w); c = Critter(kind, COL[k], (x,y,z+.08), -.15, .80); act.append((c, tw, Bloom(COL[k], (x,y,z+.08), tw+.36, 1.75, i, seed=i), Burst((x,y,z+.5), COL[k], tw+.32, 34, i+5, 1.15)))
    def at(T):
        t = T-a; g.wind(T, .9); mo.at(T); [f.at(T) for f in base]
        for c, tw, f, bu in act:
            u = T-tw; v = 1-smooth(u, .22, .38); c.pose(T, arms=(.5+.9*abs(math.sin(T*7)),.3), hop=.06*abs(math.sin(T*6))*v, squash=.35*smooth(u,.12,.24)); c.root.scale = (.80*max(.001,v),)*3; f.at(T); bu.at(T)
            for o in c.root.children_recursive: o.hide_render = v < .02
        tx = [ROW[1][1]+.4]+[ROW[2+i][1]+.05 for i in range(3)]; tw = [act[0][1]-.75]+[q[1]-.05 for q in act]; X = tx[0]
        for i in range(3): X += (tx[i+1]-tx[i])*smooth(T, tw[i+1]-.62, tw[i+1]+.12)
        q = smooth(t, 0, b-a); aim((X-.15, -5.0+.2*q, 1.55+.1*q), (X,-1,gh(X,-1)+.72), 48, roll=.012*math.sin(t*1.5), focus=(X,-1.1,1.4), fstop=2.2)
    return at
def s08_field():
    a, b = S['s08_field']; g = meadow('golden', lambda r, n: (r.uniform(-13,13,n), -13+36*r.random(n)**1.2), 170000, [(0,9,2.6),(0,2.2,.5)], (.16,.36), 900, (-6,-9,9), .0055); clouds(); tree((4.6,11.5,gh(4.6,11.5)), 1.9, 3); tree((-5.2,12.5,gh(-5.2,12.5)), 2.1, 6); tree((8,17,gh(8,17)), 2.2, 9); cottage((0,9.2,gh(0,9.2)-.15), 0, 1.35); sm = Smoke((1.35,9.9,6.0+gh(0,9.2)), 9, .30, .45)
    fl = field(2300, 12, (-10,10), (-10.5,21), [(0,9.2,2.9),(0,2.2,.6)], (1.25,1.9)); m = Moss((0,2.2,gh(0,2.2)-.03)); mo = Motes(110, (-6,-6,1), (6,10,6), emit=8, size=.022); info = [(o, math.hypot(o.location.x, o.location.y-2.2)*.115, o.scale.x) for o in fl]
    def at(T):
        t = T-a; g.wind(T); mo.at(T); sm.at(T); m.pose(T, yaw=.1+.25*math.sin(t*.8), head=(-.05,0,.35*math.sin(t*1.1)), look=(0,.1), brow_up=.3)
        for o, d, s_ in info: k = (t-.05-d)/.5; e = max(.001, ease_out_back(k, 2.2)) if k > 0 else .001; o.scale = (s_*e,)*3; o.hide_render = k <= 0
        q = smooth(t, -.25, b-a+.55); aim((lerp(.4,0,q), lerp(-3.4,-17.5,q), lerp(2.2,10.5,q)), (0,lerp(3,4.6,q),lerp(1.9,1.2,q)), 42)
    return at
def s09_cups():
    a, b = S['s09_cups']; r, m = tea('night', 5, True); st = [Smoke((x,-.68,.92), 5, .05, .16, 2.4, '#fff0dc', .07, .7) for x in (-.33,.33)]; mo = Motes(50, (-1.8,-2.5,.4), (1.8,1.6,2.8), '#ffcf8a', 2.6, .0075); ca = word_t(8,'case'); tw = word_t(8,'two'); bl = blinker([a+1.,a+4.1])
    def at(T):
        t = T-a; k = smooth(T, tw-.4, tw+.3); j = smooth(T, ca-.6, ca+.2); m.pose(T, yaw=lerp(.35,.68,k), head=(.16+.10*j,.05*j,lerp(-.05,.18,k)), look=(lerp(-.1,.30,k),.22), blink=max(bl(T),.18+.22*j), brow_up=.5*j, arms=(0,.5*(1-smooth(T, tw+.2, tw+.8))*smooth(T, a+.4, a+1.)), squash=.03*j); [q.at(T) for q in st]; mo.at(T)
        r.cups[1].location.y = lerp(-1.0,-.68,smooth(T, tw-.1, tw+.4))*1; r.cups[1].location.x = lerp(.02,.33,smooth(T, tw-.1, tw+.4)); r.lamp.rotation_euler = (.02*math.sin(t*1.1),.03*math.sin(t*.9),0); q = smooth(t, -.3, b-a+.5); aim((lerp(-.35,.12,q), lerp(-6.7,-5.1,q), lerp(1.9,1.62,q)), (lerp(-.12,-.02,q),0,lerp(1.55,1.32,q)), 42, focus=(-.2,-.35,1.3), fstop=2.6)
    return at
def s10_knock():
    a, b = S['s10_knock']; r, m = tea('evening', 5, True); m.root.location = (-.42,-.05,0); kn = [TL.KNOCK+i*.24 for i in range(3)]; gl = area('UnderDoor', (r.X-.02,.2,.05), (0,.1,0), (1.1,.05), (1,.70,.36), 9); mo = Motes(50, (-1.8,-2.5,.4), (1.8,1.6,2.8), '#ffcf8a', 3., .0075); bl = blinker([kn[2]+.55]); dust = Burst((r.X-.18,.2,1.9), '#e0b078', kn[0], 16, 2, .35)
    def at(T):
        t = T-a; sh = sum(math.exp(-(T-k)*16)*math.sin((T-k)*70) for k in kn if T > k); k = smooth(T, kn[0]+.08, kn[0]+.38); m.pose(T, yaw=lerp(.25,.95,smooth(T, kn[1], kn[2]+.4)), head=(lerp(.24,-.06,k),0,lerp(-.1,.42,k)), look=(lerp(0,.34,k),lerp(.25,0,k)), blink=max(bl(T),.30*(1-k)), brow_up=1.3*k, hop=.05*math.sin(math.pi*clamp((T-kn[0]-.05)/.25)), arms=(.2*k,.2*k)); mo.at(T); dust.at(T)
        r.doorp.rotation_euler.z = .012*sh; r.lamp.rotation_euler = (.03*math.sin(t*2)*k,.05*math.sin(t*2.4)*k,0); q = smooth(t, -.2, b-a+.3); aim((lerp(-1.0,-1.15,q)+.006*sh, lerp(-5.6,-4.8,q), 1.55+.008*sh), (.42,0,1.36), 44, focus=(-.3,-.5,1.7), fstop=2.6)
    return at
def s11_door():
    """Reverse angle: through the door, with the flower field glowing behind the visitor."""
    a, b = S['s11_door']; FOG.update(density=0); g = meadow('golden', lambda r, n: (r.uniform(-7,7,n), .85+22*r.random(n)**1.5), 90000, [(0,.9,.5)], (.14,.34), 60, (-1.4,-3.8,2.6), .03); clouds(); base = gh(0,0)
    tree((4,14,gh(4,14)), 1.6, 3); field(460, 21, (-6,6), (1.9,16), s=(1.2,1.8)); dk = mat('WoodD2', '#4a2c19', .8, fog=False); wl = mat('WallIn', '#c8672f', .9, fog=False, noise=.08); z0 = base+.14
    for x in (-1,1): box('Wall', (2.4,.24,4.4), wl, None, (x*1.86,0,z0+2.2)); box('DF', (.12,.34,2.5), dk, None, (x*.68,0,z0+1.25))
    box('WallT', (1.6,.24,2.), wl, None, (0,0,z0+3.45)); box('DF', (1.5,.34,.13), dk, None, (0,0,z0+2.48)); box('Floor', (5,5,.1), mat('PlankIn', '#7c4c28', .5, fog=False), None, (0,-2.5,z0-.0)); box('Step', (1.7,.7,.12), mat('Step', '#a08d7c', .9), None, (0,.45,z0+.0))
    dp = empty('Door', (-.62,-.02,z0+.05)); dm = mat('DoorIn', '#3d8a80', .7, fog=False)
    for i in range(4): box('DoorPl', (.29,.08,2.32), dm, dp, (.155+i*.305,0,1.18))
    for z in (.5,1.8): box('DoorB', (1.18,.12,.12), dk, dp, (.62,-.02,z))
    c = Critter('bunny', '#fff4e2', (0,.42,z0+.07), 0, .86, '#ffffff'); ln = lantern((.40,.18,z0+.55), 1, 1.25); lp = point('Lan', (.40,-.02,z0+.72), (1,.62,.26), 22, .07); m = Moss((-.86,-1.85,z0+.05), math.pi-.12); mo = Motes(70, (-1.6,.3,.9), (1.6,5,3.6), emit=8, size=.013); bt = word_t(10,'beautiful'); ho = word_t(10,'how'); lk = word_t(10,'garden'); bl = blinker([a+1.5,ho+.8])
    def at(T):
        t = T-a; g.wind(T); mo.at(T); dp.rotation_euler.z = lerp(0,1.92,ease_out_back(clamp((t+.05)/.75), .5)); lookb = smooth(T, bt-.25, bt+.15)*(1-smooth(T, ho-.55, ho-.15)); u = smooth(T, ho-.1, ho+.3)
        c.pose(T, yaw=.10+.35*lookb, head=(-.16+.05*lookb,.14*u*math.sin(t*2.2),.75*lookb-.12), blink=bl(T), arms=(.4+.5*lookb,.75), hop=.05*abs(math.sin(t*6))*(1-smooth(t,.7,1.4)), ear=-.10+.12*math.sin(t*2)); ln.rotation_euler = (.08*math.sin(t*2.3),.10*math.sin(t*2.0),0); lp.data.energy = 22*(1+.10*math.sin(t*11)+.05*math.sin(t*23))
        m.pose(T, head=(.10,0,-.10), look=(0,.1)); q = smooth(t, -.3, b-a+.4); aim((lerp(.42,.22,q), lerp(-5.2,-3.9,q), z0+lerp(1.55,1.30,q)), (lerp(.05,.06,q),.3,z0+lerp(1.24,1.10,q)), 40, focus=(0,.3,z0+1.1), fstop=2.2)
    return at
def s12_smile():
    a, b = S['s12_smile']; r, m = tea('dread', 5, True); m.root.location = (0,-1.75,0); w = word_t(11,'moss'); sm_ = word_t(11,'smiled'); warm = area('DoorLight', (1.75,-3.9,2.0), (0,-1.9,1.5), (.9,1.5), (1,.64,.32), 70); under = area('Under', (.12,-3.35,.75), (0,-2.0,1.5), (.5,.35), (1,.40,.14), 0); rim = area('Rim', (-1.6,-.7,2.6), (0,-1.75,1.6), (.7,.7), (.45,.5,1), 45); top = area('Glow', (0,-3.6,2.6), (0,-2,1.5), (.6,.6), (1,.72,.5), 10); mo = Motes(50, (-1.8,-2.8,.6), (1.8,1.4,2.8), '#ffcf8a', 2.4, .006); bl = blinker([a+.9, w-.55], .16)
    def at(T):
        t = T-a; k = smooth(T, w-.25, w+.35); j = smooth(T, sm_-.10, sm_+.85); e = smooth(T, sm_+.1, b); m.pose(T, yaw=.10-.10*k, head=(.12*(1-k)+.07*j,-.09*j,.06*(1-k)), look=(.08*(1-k),.10*(1-k)-.03*j), blink=max(bl(T)*(1-j),.12*k+.18*j), brow=.0+1.0*k+.95*j, brow_up=.3*(1-k), jaw=.14*k+.62*j, grin=j, arms=(0,0), lean=.05*j)
        warm.data.energy = lerp(70,9,j); top.data.energy = lerp(12,3,j); under.data.energy = lerp(0,15,j); r.lampL.data.energy = 10*(1-.93*j)*(1 if not (sm_ < T < sm_+.35) else .4+.6*abs(math.sin(T*60))); rim.data.energy = lerp(18,55,j); mo.at(T); q = smooth(t, -.2, b-a+.2); aim((lerp(.22,-.02,q), lerp(-5.9,-4.75,q), lerp(1.62,1.34,q)), (0,-1.75,lerp(1.48,1.33,q)), 54, roll=.05*j, focus=(0,-2.05,1.55), fstop=2.2)
    return at
def s13_under():
    """Nobody ever left Moss."""
    a, b = S['s13_under']; flat = lambda x, y: np.zeros_like(np.asarray(x, float)); FOG.update(color=(.012,.007,.006), density=0, start=0)
    sky([(0,'#ff9a5e'),(.07,'#e8705a'),(.3,'#7d5596'),(1,'#2c3270')], GOLD, glow_str=1.1, strength=.55); key = sun(-GOLD, (1,.52,.26), 4, 2); fl = area('Fill', (0,-5,2.5), (0,0,.4), (3,2), (1,.62,.40), 90); hills('#4c5a3a'); clouds('#ff9c7a', .6)
    mesh('Top', [(-30,0,0),(30,0,0),(30,60,0),(-30,60,0)], [(0,1,2,3)], mat('TopSoil', '#3f5a24', .95)); g = Grass(70000, lambda r, n: (r.uniform(-7,7,n), .02+14*r.random(n)**2.2), height=(.14,.36), h=flat, tones=('#2c5a20','#6fa034','#d0b84a'))
    # soil face: strata that darken with depth, with a lip of roots and stones
    r = np.random.default_rng(3); nx, nz = 60, 90; xs = np.linspace(-8,8,nx); zs = np.linspace(0,-15,nz); X, Z = np.meshgrid(xs, zs); Y = .50*np.clip(-Z/.35,0,1)+r.normal(0,.045,X.shape); X = X+r.normal(0,.05,X.shape); Z2 = Z+r.normal(0,.045,X.shape)*(Z < -.01); v = np.stack([X.ravel(), Y.ravel(), Z2.ravel()], 1)
    f = [(j*nx+i, (j+1)*nx+i, (j+1)*nx+i+1, j*nx+i+1) for j in range(nz-1) for i in range(nx-1)]; o = mesh('Soil', v.tolist(), f); ms = [mat('Soil%d'%i, c, .95, noise=.25) for i, c in enumerate(('#6b4229','#5a3523','#4a2b1f','#3c2320'))]; [o.data.materials.append(m) for m in ms]; o.data.polygons.foreach_set('material_index', [min(3, int((j+math.sin(i*.35)*1.6+(i*7+j*3)%3*.5)/7)) if j > 1 else 0 for j in range(nz-1) for i in range(nx-1)])
    rg = random.Random(9); st = mat('Stone', '#8a7a70', .85, noise=.2); [ico('Stone', (rg.uniform(.05,.14), .07, rg.uniform(.04,.10)), st, None, (rg.uniform(-3.5,3.5), .46, rg.uniform(-9,-.3)), 1, jitter=.2, seed=i) for i in range(90)]
    kinds = [('chick','pip'),('cat','rosie'),('bear','blue'),('cat','peach'),('elephant','plum')]; B = {}
    for kd, cn in kinds:
        c = Critter(kd, COL[cn], (0,0,0), 0, 1.); c.pose(0, blink=.93, arms=(-.35,-.35), head=(.22,.10,0)); shut = bake(c.root, cn+'_shut'); c.pose(0, blink=0., arms=(-.35,-.35), head=(-.02,0,0)); op = bake(c.root, cn+'_open'); kill(c.root); W = mat('Eye_Open', '#fff6dc', emit=1.9, fog=False)
        for i, mm in enumerate(op.materials):
            if mm.name.startswith('MAT_Eye_White'): op.materials[i] = W
        B[cn] = (shut, op)
    root = mat('Root', '#c59468', .8, noise=.2); pit = mat('Pit', '#140b0a', 1.); rim_ = mat('Clod', '#4a2c1e', .95, noise=.25); cells = []; DX, DZ = .98, 1.12
    for row in range(10):
        for col in range(-4, 5):
            x = (col+(.5 if row % 2 else 0))*DX+rg.uniform(-.07,.07); z = -.95-row*DZ+rg.uniform(-.06,.06); cn = kinds[(col*2+row*3) % 5][1] if (row or abs(col) > 2) else kinds[(col+2) % 5][1]
            if row == 0: x = col*DX
            if row == 0 and col == 0: cn = 'pip'
            if row == 0 and col == 1: x += 0
            cells.append((x, z, cn, row, col))
    pairs = []; nd = [c for c in cells]
    for x, z, cn, row, col in nd:
        ico('Pit', (.40,.10,.46), pit, None, (x,.42,z), 2, jitter=.06, seed=row*20+col)
        for i in range(11): q = TAU*i/11+rg.uniform(-.1,.1); ico('Clod', (rg.uniform(.06,.11),)*3, rim_, None, (x+math.cos(q)*.41,.37,z+math.sin(q)*.47), 1, jitter=.2, seed=i+row)
        two = []
        for d in B[cn]: oo = bpy.data.objects.new('SM_'+cn, d); link(oo); oo.location = (x,.24,z-.40); oo.scale = (.50,)*3; oo.rotation_euler = (0, rg.uniform(-.12,.12) if not two else two[0].rotation_euler.y, rg.uniform(-.2,.2) if not two else two[0].rotation_euler.z); two.append(oo)
        pairs.append((two, x, z, row, col))
        for j in range(2 if row else 3):       # roots reach down from the flower and wrap around each friend
            sgn = -1 if j % 2 else 1; pts = [(x+sgn*.02,.14,z+(.95 if row == 0 else .72))]
            for i in range(1, 15): u = i/14; ang = sgn*(u*7.0+j); pts.append((x+math.sin(ang)*(.10+.27*min(1,u*1.8))*1.05, .20-.23*math.cos(ang)*min(1,u*2.2)-.0, z+(.95 if row == 0 else .72)-u*(1.28 if row == 0 else 1.02)))
            tube('Root', pts, .034, .011, root)
    for x in [c[0] for c in cells if c[3] == 0]: flower(COL[next(c[2] for c in cells if c[3] == 0 and c[0] == x)], (x,.16,-.02), 1.5, .3, .35)
    field_ = random.Random(4); [setattr(flower(field_.choice([COL[k] for k in ('pip','rosie','blue','peach','plum')]), (field_.uniform(-6,6), .6+12*field_.random()**1.5, 0), field_.uniform(1.1,1.6), field_.uniform(0,6), .3, field_.randrange(4)), 'hide_render', False) for _ in range(230)]
    cl = point('CamLight', (0,-2.2,-1), (1,.60,.34), 0, .5); cold = point('Cold', (0,-4,-4), (.40,.50,1), 0, 1.5); nv = word_t(12,'left'); go = TL.SPEECH_END-.10; mo = Motes(60, (-2,-2.4,-6), (2,.1,0), '#d9a066', .8, .008)
    def at(T):
        t = T-a; g.wind(T, .8); mo.at(T); dn = smooth(T, a+.80, nv+.66); back = smooth(T, L[13]-.55, go+.05)
        for (sh, op), x, z, row, col in pairs:
            first = row == 0 and col == 0; o_ = T > (go if not first else go-1.15) ; sh.hide_render = o_; op.hide_render = not o_
        zc = lerp(1.18,-1.02,dn); aim((0.10*(1-dn), lerp(-3.3,-10.2,back)+.35*dn*(1-back)-.12*smooth(T, go, b), lerp(zc,-4.55,back)), (0,0,lerp(lerp(1.14,-1.02,dn),-4.55,back)), 48, roll=.03*back)
        key.data.energy = 4*(1-dn); fl.data.energy = 90*(1-dn); bpy.context.scene.world.node_tree.nodes['Background'].inputs[1].default_value = .55*(1-.75*dn)
        cl.location = (.35, lerp(-2.1,-5.2,back), lerp(-.75,-3.6,back)); cl.data.energy = dn*lerp(40,230,back)*(1-.58*smooth(T, go-.05, go+.12)); cold.location = (-1.5,-5,lerp(-2,-7.5,back)); cold.data.energy = dn*lerp(10,190,back)
    return at
def s14_white():
    a, b = S['s14_white']; w = (.0,0.); z = gh(*w); g = meadow('dawn', fan(0,-4.2,.5,20,math.pi/2,.52), 115000, [(0,0,.36),(.38,-.14,.30),(-.62,.85,.36)], (.08,.20), 150, (2.5,-4,2.4), .03); clouds('#ffd9cf', .9); white_grave(w); shovel((-1.02,.62,gh(-1.02,.62)-.12), (.08,-.10,.2)); m = Moss((-.55,1.0,gh(-.55,1.0)-.03)); t0 = a+.40; f = Bloom(COL['white'], (0,0,z+.08), t0, 1.8, .4); bu = Burst((0,0,z+.4), COL['white'], t0+.06, 30, 9); field(220, 31, (-6,6), (1.6,14), s=(1.1,1.7)); mo = Motes(50, (-2,-3,.8), (2,3,3), emit=6)
    def at(T):
        t = T-a; g.wind(T); f.at(T); bu.at(T); mo.at(T); m.pose(T, yaw=.35, lean=.22, head=(.30,.05,.12), look=(.15,.25), blink=.25); q = smooth(t, -.2, b-a+.3); aim((lerp(.45,.25,q), lerp(-4.0,-3.4,q), z+.95), (0.02,0,z+lerp(.62,.56,q)), 50, focus=(0,0,z+.7), fstop=1.6)
    return at
SHOT = {n: globals()[n] for n, *_ in TL.SHOTS}
