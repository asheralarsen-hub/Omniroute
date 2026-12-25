"""The house, the victims and the stomach."""
from gore import *
import timeline as TL
from real import _M
S = {n: (a, b) for n, a, b in TL.SHOTS}; HW, HL, HH = .88, 7.2, 2.55
def world(k=.0015, c=(.45,.6,1.)):
    c_ = bpy.context.scene.cycles; c_.max_bounces, c_.diffuse_bounces, c_.glossy_bounces, c_.adaptive_min_samples = 3, 2, 1, 3        # grain hides the rest
    w = bpy.data.worlds.new('W'); bpy.context.scene.world = w; w.use_nodes = True; b = w.node_tree.nodes['Background']; b.inputs[0].default_value = (*c, 1); b.inputs[1].default_value = k
def spot(name, energy, deg, blend, col=(1,.965,.90), r=.012):
    l = bpy.data.lights.new(name, 'SPOT'); l.energy = energy; l.spot_size = math.radians(deg); l.spot_blend = blend; l.color = col; l.shadow_soft_size = r; o = bpy.data.objects.new(name, l); bpy.context.collection.objects.link(o); return o
class Torch:
    """A police flashlight: hot centre, soft spill, held beside the camera."""
    def __init__(s, power=1.): s.p = power; s.a = spot('TorchHot', 1, 26, .9); s.b = spot('TorchSpill', 1, 74, .75)
    def at(s, loc, tgt, k=1.):
        d = (Vector(tgt)-Vector(loc)); q = d.to_track_quat('-Z', 'Y').to_euler()
        for o, e in ((s.a, 70), (s.b, 46)): o.location = loc; o.rotation_euler = q; o.data.energy = e*k*s.p; o.hide_render = k <= 0
def shake(T, a=1.): return Vector((math.sin(T*1.9)+.5*math.sin(T*4.3+1), 0, math.sin(T*2.6+2)+.6*math.sin(T*5.9)))*.007*a
def cam(loc, tgt, lens, T=0., torch=None, off=(.13,0,-.06), lag=(0,0,0), k=1., roll=0., sh=1.):
    loc = Vector(loc)+shake(T, sh); tgt = Vector(tgt)+shake(T*.8+5, sh*3); aim(loc, tgt, lens, roll)
    if torch: d = (tgt-loc).length; torch.at(loc+Vector(off), tgt+Vector(lag)+shake(T+9, sh*6), k*1.5*(d/1.5)**1.55)        # the camera's auto exposure
def path(T, keys):
    """Smooth-stepped interpolation through (time, vec, vec, ...) keys."""
    if T <= keys[0][0]: return [Vector(x) for x in keys[0][1:]]
    for p, q in zip(keys, keys[1:]):
        if T < q[0]: k = smooth((T-p[0])/(q[0]-p[0])); return [Vector(a).lerp(Vector(b), k) for a, b in zip(p[1:], q[1:])]
    return [Vector(x) for x in keys[-1][1:]]
# ---------- the house ----------
def hall(door=True, clutter=True):
    f = Splash(2*HW, HL, 1); f.pool(.36, 4.55, .34, 1.15, seed=4).pool(1.05, 2.85, .30, 1.1, seed=9).drag([(.98,2.9),(1.02,3.5),(.80,4.0),(.52,4.4)], .30, .74).drag([(.55,4.7),(.80,5.4),(.95,6.2),(.92,7.2)], .34, .78, 6).pool(.92, 7.05, .30, .7, seed=14).drops(.9, 2.6, 160, .5, .018).drops(.5, 4.5, 220, .7, .022).drops(.9, 6.4, 120, .5, .015)
    for i in range(7): f.foot(.88+(.21 if i % 2 else -.21), 6.75-i*.78, .06*(1 if i % 2 else -1), .84-.075*i)
    L = Splash(HL, HH, 2); [L.hand(2.0+i*.62, 1.22-.10*i, -.25-.1*i, 1.18, .28+.06*i, .80, 1, i) for i in range(4)]; L.pool(4.62, .62, .26, 1.3, .85, seed=22).runs(4.35, 4.95, .7, 22, (.1,.6)).drops(4.6, 1.15, 420, .42, .020, 1.2).drops(4.6, 1.0, 260, .38, .016); L.drag([(3.2,.95),(4.3,.80)], .10, .66, 8)
    Rr = Splash(HL, HH, 3); [Rr.hand(2.9+i*.75, 1.05+.08*math.sin(i*2), .5, 1.18, .20, .78, -1, i+5) for i in range(4)]; Rr.drops(5.6, 1.3, 520, .5, .024, 2.2).runs(5.3, 6.2, 1.2, 26, (.1,1.0)); Rr.drag([(5.0,.90),(5.9,1.02),(6.7,.88)], .11, .70, 4)
    wp = lambda b, n: scan('decrepit_wallpaper', b, (.86,.80,.66), .62, .12, .5); grid('Floor', (-HW,0,0), (1,0,0), (0,1,0), 2*HW, HL, scan('wood_floor_worn', f.save('floor'), dark=.62, gloss=.30)); grid('Ceil', (-HW,0,HH), (1,0,0), (0,1,0), 2*HW, HL, scan('worn_cracked_plaster', dark=.55))
    grid('WallL', (-HW,0,0), (0,1,0), (0,0,1), HL, HH, wp(L.save('wl'), 0)); grid('WallR', (HW,0,0), (0,1,0), (0,0,1), HL, HH, wp(Rr.save('wr'), 1)); grid('Back', (-HW,0,0), (1,0,0), (0,0,1), 2*HW, HH, wp(None, 2)); wd = scan('old_wood_floor', dark=.22, gloss=.2)
    for x in (-1,1): slab('Skirt', (x*(HW-.012),HL/2,.075), (.024,HL,.15), wd); slab('Rail', (x*(HW-.012),HL/2,.95), (.022,HL,.045), wd)
    dw, dh = .52, 2.12; [slab('Wall', (x*(dw+(HW-dw)/2),HL+.05,HH/2), (HW-dw,.10,HH), wp(None, 2), bev=0) for x in (-1,1)]; slab('Lintel', (0,HL+.05,(HH+dh)/2), (2*dw,.10,HH-dh), wp(None, 2), bev=0)
    for x in (-1,1): slab('Jamb', (x*(dw+.04),HL-.012,dh/2), (.09,.05,dh+.08), wd)
    slab('Head', (0,HL-.012,dh+.04), (2*dw+.17,.05,.09), wd); out = {}
    if door: out['door'] = the_door(dw, dh)
    if clutter:
        for n, x, y, z, s, rz, tilt in (('hanging_picture_frame_01',-1,1.35,1.45,1.,0,.05),('hanging_picture_frame_02',1,2.15,1.52,1.,0,-.16),('fancy_picture_frame_01',-1,5.75,1.50,1.,0,.12),('hanging_picture_frame_01',1,4.35,1.55,.9,0,.30)):
            p = prop(n); a, b = bounds(p); d = b-a; p.rotation_euler = (0, tilt, -x*math.pi/2); p.location = (x*(HW-.02-min(d[0],d[1])*.5), y, z); 
        c = prop('painted_wooden_chair_01', (.42,1.55,.23), (math.radians(82),0,.7)); t = prop('chinese_console_table', (-.62,5.95,0), (0,0,math.pi/2), .62)
    return out
def the_door(dw, dh):
    """Old panelled door with his name on it. Hinge on the left; rotate the empty to open it."""
    h = empty('Hinge', (-dw,HL+.02,0)); w = 2*dw; b = Splash(w, dh, 7); b.hand(.30, 1.05, .1, 1.18, .45, .84, 1, 2).hand(.68, .92, -.2, 1.18, .30, .80, -1, 3).pool(.52, .10, .36, .55, .8, seed=31).drops(.55, .9, 240, .35, .016).runs(.2, .85, .95, 14, (.1,.7)); m = scan('distressed_door', b.save('door'), (.80,.86,.80), .60) if os.path.isdir(PH+'distressed_door') else scan('old_wood_floor', b.save('door'), (.80,.78,.70), .95)
    d = grid('DoorF', (0,-.024,0), (1,0,0), (0,0,1), w, dh, m); d.parent = h; e = slab('DoorB', (w/2,0,dh/2), (w,.044,dh), scan('old_wood_floor', dark=.40)); e.parent = h
    for px in (.27, .77):
        for z0, z1 in ((.18,.88),(1.10,1.98)):
            for q in ((px,z0,.36,.03),(px,z1,.36,.03)): s = slab('P', (q[0],-.028,q[1]), (.39,.016,.03), scan('old_wood_floor', dark=.62, tint=(.80,.78,.70))); s.parent = h
            for x in (-.18,.18): s = slab('P', (px+x,-.028,(z0+z1)/2), (.03,.016,z1-z0), scan('old_wood_floor', dark=.62, tint=(.80,.78,.70))); s.parent = h
    k = ico('Knob', .034, simple('Brass', (.35,.22,.08), .28, metal=1.), h, (w-.07,-.085,1.0), 3); cyl('KnobStem', .012, .012, .07, k.data.materials[0], h, (w-.07,-.02,1.0), 10, (math.pi/2,0,0)); [setattr(p, 'use_smooth', True) for p in k.data.polygons]
    s = slab('Sign', (w/2,-.045,1.60), (.50,.022,.17), scan('old_wood_floor', dark=.95, tint=(1,.85,.62)), (0,.05,0)); s.parent = h; c = bpy.data.curves.new('Name', 'FONT'); c.body = 'MOSS'; c.font = bpy.data.fonts.load(os.path.join(os.environ['MOSS_FONTS'], 'cap.ttf')); c.size = .15; c.extrude = .007; c.bevel_depth = .0018; c.align_x = 'CENTER'; c.align_y = 'CENTER'; o = bpy.data.objects.new('Name', c); bpy.context.collection.objects.link(o); o.location = (w/2,-.060,1.60); o.rotation_euler = (math.pi/2,.05,0); o.parent = h; c.materials.append(simple('NamePaint', srgb('#3fae58'), .5)); return h
def room():
    """Where he eats."""
    y0, L, X = HL+.10, 4.6, 2.3; f = Splash(2*X, L, 11); f.pool(X, 2.5, 1.15, 1.0, 1.3, seed=41).drag([(X,.0),(X,1.2),(X-.1,2.2)], .5, .85).drops(X, 2.4, 700, 1.1, .03).pool(X-1.5, 3.4, .4, seed=43).pool(X+1.4, 1.7, .35, seed=44); w = Splash(2*X, 2.7, 12); w.drops(X, 1.1, 900, .8, .035).runs(.8, 3.8, 1.5, 70, (.2,1.3)).pool(X+.6, .5, .55, 1.2, .95, seed=45); [w.hand(1.2+i*.42, 1.0+.2*math.sin(i*1.7), .3*math.sin(i), 1.18, .35, .8, 1 if i % 2 else -1, i) for i in range(6)]
    grid('RFloor', (-X,y0,0), (1,0,0), (0,1,0), 2*X, L, scan('old_wood_floor', f.save('rf'), dark=.50, gloss=.25)); grid('RBack', (-X,y0+L,0), (1,0,0), (0,0,1), 2*X, 2.7, scan('damaged_plaster', w.save('rw'), dark=.50)); [grid('RSide', (x*X,y0,0), (0,1,0), (0,0,1), L, 2.7, scan('worn_cracked_plaster', dark=.42)) for x in (-1,1)]; grid('RCeil', (-X,y0,2.7), (1,0,0), (0,1,0), 2*X, L, scan('worn_cracked_plaster', dark=.42))
    prop('GothicCabinet_01', (-1.75,y0+L-.40,0), (0,0,0), .8); prop('vintage_grandfather_clock_01', (1.75,y0+L-.32,0), (0,0,.1), .85); ribs((-1.15,9.0,.14), (1.25,.3,.7), 1.15, seed=2); ribs((1.30,9.55,.16), (-1.3,.2,2.4), 1.1, seed=5); gutline('RG', coil(-.95,8.75,.20,2.4,seed=1)); gutline('RG2', [(.9,9.3,.02),(1.2,9.0,.02),(1.35,8.5,.02),(1.0,8.2,.02)], seed=3); limb('leg', Matrix.Translation((1.05,8.55,.10)) @ Euler((math.pi/2,.3,2.2)).to_matrix().to_4x4()); limb('arm', Matrix.Translation((-1.35,8.45,.07)) @ Euler((.0,.0,.8)).to_matrix().to_4x4())
# ---------- people ----------
def place(obs, M, parent=None):
    e = empty('Body', (0,0,0), parent); e.matrix_local = Matrix(M) if not isinstance(M, Matrix) else M
    for o in obs: o.parent = e
    return e
CUT = 1.03
def ragged(R, seed=3, a=.05): return R[:,2]+a*C.noise(R[:,0]*1., R[:,1], R[:,2]*0, 16, 3, seed)
def man(m='averagemuscle'): t = H.MALE('young', m); t.update({'expression/units/caucasian/mouth-open': .9, 'expression/units/caucasian/eyebrows-left-inner-up': .8, 'expression/units/caucasian/eyebrows-right-inner-up': .8, 'expression/units/caucasian/eye-left-opened-up': .7, 'expression/units/caucasian/eye-right-opened-up': .7}); return H.Body(t)
SUIT = ['male_casualsuit04','shoes01']; SKINM = 'middleage_lightskinned_male_diffuse.png'
def legs(M):
    b = man(); b.pose({'upperleg01.L':[((1,0,0),-86),((0,0,1),14)],'upperleg01.R':[((1,0,0),-112),((0,0,1),-26)],'lowerleg01.L':[((1,0,0),-1)],'lowerleg01.R':[((1,0,0),52)],'foot.L':[((0,0,1),25)],'foot.R':[((0,0,1),-20)]}); g = lambda P, R: np.clip(1.05-(CUT-R[:,2])*1.35, .05, 1)
    o = person(b, SKINM, SUIT, None, lambda R: ragged(R) < CUT, g, cloth_tint=(.75,.75,.8)); o.append(stump('LegStump', np.array(Matrix.Translation((0,.005,CUT-.015))), (.150,.108), 1, seed=2)); return place(o, M)
def torso(M, reach=0.):
    """Upper half, dragging himself along on his front, face up at whoever finds him."""
    b = man(); b.pose({'neck01':[((1,0,0),-24)],'neck02':[((1,0,0),-18)],'neck03':[((1,0,0),-16)],'head':[((1,0,0),-26),((0,1,0),8)],'spine03':[((1,0,0),-10)],'spine02':[((1,0,0),-8)],'shoulder01.L':[((0,1,0),-14)],'upperarm01.L':[((0,1,0),-112),((1,0,0),19)],'lowerarm01.L':[((1,0,0),11)],'wrist.L':[((1,0,0),16)],'upperarm01.R':[((0,1,0),84),((1,0,0),19)],'lowerarm01.R':[((1,0,0),11)],'wrist.R':[((1,0,0),16)],'jaw':[((1,0,0),10)]})
    def g(P, R): k = np.clip(1.10-(R[:,2]-CUT)*1.9, 0, 1); hd = np.abs(R[:,0]) > .60; k = np.maximum(k, .47*hd); mouth = np.exp(-((R[:,0]/.035)**2+((R[:,2]-1.545)/.045)**2))*(R[:,1] < -.08); chin = np.exp(-(R[:,0]/.03)**2)*(R[:,1] < -.05)*(R[:,2] < 1.56)*(R[:,2] > 1.40); return np.maximum(k, np.maximum(.8*mouth, .72*chin))
    o = person(b, SKINM, SUIT[:1], 'short02', lambda R: ragged(R, 8) > CUT, g, eye='blue', cloth_tint=(.75,.75,.8), hair_tint=(.32,.24,.18)); o.append(stump('TorsoStump', np.array(Matrix.Translation((0,.005,CUT+.02))), (.150,.105), -1, seed=5)); return place(o, M)
def limb(kind, M, parent=None):
    b = man(); arm = kind == 'arm'; x0 = .24 if arm else 0
    if arm: b.pose({'lowerarm01.L':[((0,0,1),-22)]}); keep = lambda R: R[:,0]+.03*C.noise(R[:,0]*0,R[:,1],R[:,2],22,3,4) > x0; J = b.J['upperarm01.L'][0]; g = lambda P, R: np.clip(1.05-(R[:,0]-x0)*2.4, .30, 1); c = Vector((x0,-.0,1.36)); r = (.045,.05)
    else: keep = lambda R: (R[:,0] > .012) & (R[:,2]+.03*C.noise(R[:,0],R[:,1],R[:,2]*0,20,3,4) < .74); g = lambda P, R: np.clip(1.0-(.74-R[:,2])*1.9, .12, 1); c = Vector((.12,0,.72)); r = (.075,.08)
    o = person(b, SKINM, SUIT, None, keep, g, cloth_tint=(.55,.5,.5)); X = Matrix.Translation(c) @ (Euler((0,-.95 if arm else 0,0)).to_matrix().to_4x4()); o.append(stump('LimbStump', np.array(X @ (Euler((0,-math.pi/2+.95,0)).to_matrix().to_4x4() if arm else Matrix())), r, 1, seed=7)); return place(o, Matrix(M) @ Matrix.Translation(-c), parent)

def morph(A, B):
    """Give body A a shape key that turns it into pose B, then drop B."""
    ks = []
    for a, b in zip(A.children, B.children):
        if len(a.data.vertices) != len(b.data.vertices): continue
        a.shape_key_add(name='Basis'); k = a.shape_key_add(name='B'); co = np.empty(len(b.data.vertices)*3, np.float32); b.data.vertices.foreach_get('co', co); k.data.foreach_set('co', co); ks.append(k)
    for b in list(B.children): bpy.data.objects.remove(b, do_unlink=True)
    def f(v):
        for k in ks: k.value = v
    return f
def flay(ob, R, amount, region=None, seed=0, depth=.0035, f=17):
    """Eat holes through skin: raw meat underneath, ragged wet edges."""
    me = ob.data; n = len(me.vertices); co = np.empty(n*3, np.float32); me.vertices.foreach_get('co', co); co = co.reshape(-1,3); no = np.empty(n*3, np.float32); me.vertices.foreach_get('normal', no); no = no.reshape(-1,3); q = C.noise(R[:,0],R[:,1],R[:,2],f,4,seed)+amount+(region if region is not None else 0); F = [list(p.vertices) for p in me.polygons]
    und = H.blender_mesh(ob.name+'_raw', co-no*depth, F, mat=flesh('meat')); s = und.modifiers.new('s', 'SUBSURF'); s.levels = s.render_levels = 1; und.parent = ob.parent; g = np.empty(n, np.float32); me.attributes['gore'].data.foreach_get('value', g); me.attributes['gore'].data.foreach_set('value', np.maximum(g, np.clip(.30+(q+.10)*3.2, 0, .85)))
    import bmesh; bm = bmesh.new(); bm.from_mesh(me); bm.faces.ensure_lookup_table(); bmesh.ops.delete(bm, geom=[bm.faces[i] for i, p in enumerate(F) if q[p].mean() > .02], context='FACES_ONLY'); bm.to_mesh(me); bm.free(); return und
def girl(pose, keep, amount=.02, part=None, gore=None, hair='long01', eye='green'):
    t = H.FEMALE('young'); t.update({'expression/units/caucasian/mouth-open': .55, 'expression/units/caucasian/eyebrows-left-inner-up': 1., 'expression/units/caucasian/eyebrows-right-inner-up': 1., 'expression/units/caucasian/eye-left-opened-up': .9, 'expression/units/caucasian/eye-right-opened-up': .9}); b = H.Body(t); b.pose(pose); G_ = gore or (lambda P, R: np.full(len(P), .34)); o = person(b, 'young_lightskinned_female_diffuse.png', ['female_sportsuit01'], hair, keep, G_, eye=eye, skin_tint=(.86,.70,.62), cloth_tint=(.62,.50,.42), hair_tint=(.30,.17,.12), cloudy=False); return b, o
def phone(M=None):
    e = empty('Phone'); s = slab('PhoneBody', (0,0,0), (.072,.0085,.148), simple('Glass', (.01,.01,.012), .08), bev=.003); s.parent = e; im = Splash.__new__(Splash); from PIL import Image, ImageDraw, ImageFont; I = Image.new('RGB', (360,740), (9,12,18)); d = ImageDraw.Draw(I); f = lambda z: ImageFont.truetype(os.path.join(os.environ['MOSS_FONTS'], 'oswald.ttf'), z); [d.text((180,y), tx, font=f(z), fill=c, anchor='mm') for y, tx, z, c in ((190,'911',150,(255,255,255)),(320,'04:13',58,(160,200,170)),(410,'EMERGENCY CALL',34,(200,120,110)))]; d.ellipse((130,540,230,640), fill=(215,40,34)); p = TMP+f'phone_{os.getpid()}.png'; I.save(p)
    g = G('Screen'); c = g.tex(p); m = g.done(g.bsdf((0,0,0), .1, emit=c, estr=3.2)); me = bpy.data.meshes.new('Scr'); w, h = .033, .068; me.from_pydata([(-w,-.0048,-h),(w,-.0048,-h),(w,-.0048,h),(-w,-.0048,h)], [], [(0,1,2,3)]); u = me.uv_layers.new(name='UV'); [setattr(u.data[i], 'uv', q) for i, q in enumerate(((0,0),(1,0),(1,1),(0,1)))]; me.materials.append(m); q = bpy.data.objects.new('Scr', me); bpy.context.collection.objects.link(q); q.parent = e
    if M is not None: e.matrix_world = M
    return e
# ---------- inside ----------
class Gut:
    """A living sac of wet, wandering folds along +y, closed at the far end. at(t) makes it squeeze."""
    def __init__(s, y0=-1.0, r=.62, end=1.15, nu=330, nv=330, mat_='stomach', seed=4):
        s.nu, s.nv = nu, nv; a, u = np.meshgrid(np.linspace(0, 2*np.pi, nu, endpoint=False), np.linspace(0, 1, nv)); s.a = a.ravel(); u = u.ravel(); cap_ = r*1.05; L1 = end-cap_-y0; tot = L1+cap_*np.pi/2; d = u*tot; ph = np.clip((d-L1)/cap_, 0, np.pi/2-.004); s.y = np.where(d < L1, y0+d, end-cap_+np.sin(ph)*cap_); s.r = np.where(d < L1, r, r*np.cos(ph)); ny = np.where(d < L1, 0, np.sin(ph)); nr = np.where(d < L1, 1, np.cos(ph)); ca, sa = np.cos(s.a), np.sin(s.a)
        s.B = np.stack([ca*s.r, s.y, sa*s.r*1.12], 1); s.n = np.stack([ca*nr, ny, sa*nr], 1); X, Y, Z = s.B.T; wx = C.noise(X,Y,Z,2.2,2,seed+20)*.35; n1 = C.noise(X+wx, Y*.75, Z-wx, 3.4, 2, seed); n2 = C.noise(X-wx, Y, Z+wx, 7.5, 2, seed+5)
        s.rel = .085*(1-np.exp(-(n1/.060)**2))+.030*(1-np.exp(-(n2/.055)**2))+.16*C.noise(X,Y,Z,1.5,2,seed+9)+.012*C.noise(X,Y,Z,22,3,seed+3); F = [(i*nu+j, i*nu+(j+1)%nu, (i+1)*nu+(j+1)%nu, (i+1)*nu+j) for i in range(nv-1) for j in range(nu)]; s.ob = H.blender_mesh('Gut', s.pos(0), F, mat=flesh(mat_)); q_ = s.ob.data.attributes.new('rest', 'FLOAT_VECTOR', 'POINT'); q_.data.foreach_set('vector', s.B.astype(np.float32).ravel())
    def pos(s, t, sq=1.): w = .030*sq*np.sin(s.B[:,1]*4.6-t*3.1+s.a)+.030*sq*math.sin(t*2.6)+.018*sq*np.sin(s.B[:,2]*7+t*2.1); return s.B-s.n*(s.rel+w)[:,None]
    def at(s, t, sq=1., push=()):
        P = s.pos(t, sq)
        for c, rad, d in push: k = np.exp(-(((P-np.array(c))**2).sum(1))/rad**2); P += k[:,None]*np.array(d)
        s.ob.data.vertices.foreach_set('co', P.astype(np.float32).ravel()); s.ob.data.update()
def strands(n, box_, seed=0):
    rg = np.random.default_rng(seed)
    if 'SLIME' not in _M: g = G('SLIME'); _M['SLIME'] = g.done(g.bsdf((.42,.13,.09), .04, None, .9, coat=1., alpha=.34))
    for i in range(n):
        a = rg.uniform(.2, 2.94); y = rg.uniform(*box_); b_ = a+rg.uniform(.35,1.1); p, q = np.array((math.cos(a)*.60, y, math.sin(a)*.66)), np.array((math.cos(b_)*.60, y+rg.uniform(-.1,.1), math.sin(b_)*.66)); T_ = np.linspace(0,1,14); P = p[None]*(1-T_[:,None])+q[None]*T_[:,None]; P[:,2] -= np.sin(np.pi*T_)*rg.uniform(.08,.30); w = rg.uniform(.0006,.0017); C_ = H.blender_mesh('Str', *_tube(P, w*(1+4*np.abs(2*T_-1)**4)), mat=_M['SLIME'])
def _tube(P, R, k=8): T_ = np.gradient(P, axis=0); T_ /= np.linalg.norm(T_, axis=1, keepdims=True)+1e-9; A = np.cross(T_, [.13,.9,.2]); A /= np.linalg.norm(A, axis=1, keepdims=True)+1e-9; B = np.cross(T_, A); th = np.linspace(0, 2*np.pi, k, endpoint=False); V = (P[:,None]+(A[:,None]*np.cos(th)[None,:,None]+B[:,None]*np.sin(th)[None,:,None])*R[:,None,None]).reshape(-1,3); n = len(P); return V, [(i*k+j, i*k+(j+1)%k, (i+1)*k+(j+1)%k, (i+1)*k+j) for i in range(n-1) for j in range(k)]
def bile(z=-.40):
    g = G('Bile'); n = g.noise(5, 5); m = g.done(g.bsdf(g.mix(g.step(n, .42, .62), (.050,.006,.003), (.16,.075,.014)), .04, g.bump(g.math('ADD', n, g.math('MULTIPLY', g.noise(38, 3), .25)), .5, .02), .7, coat=1.)); return grid('BilePool', (-1,-1,z), (1,0,0), (0,1,0), 2, 3, m)
def hand_frame(b, side='L'):
    """Rotation+origin that maps the posed hand to: fingers up +z, palm facing +y."""
    w, tip, i, p = b.at('wrist.'+side), b.at('finger3-3.'+side, True), b.at('finger2-1.'+side), b.at('finger5-1.'+side); z = tip-w; z /= np.linalg.norm(z); x = i-p; x -= z*(x@z); x /= np.linalg.norm(x); y = np.cross(z, x); s = 1 if side == 'L' else -1; R = np.stack([x*s, y*s, z]) ; M = np.eye(4); M[:3,:3] = R; M[:3,3] = -R @ w; return Matrix(M)
# ---------- what is pushing out of his belly ----------
class Belly:
    """Moss's own belly shape, cut finely enough for a real hand and face to press through from inside."""
    def __init__(s, M, k=40):
        old = next(o for o in M.root.children_recursive if o.name.startswith('SM_Moss_Belly')); seg, rings = 14, 10; r = np.array((.35,.27,.40)); A = np.array([[(math.sin(math.pi*i/rings)*math.cos(TAU*j/seg)*r[0], math.sin(math.pi*i/rings)*math.sin(TAU*j/seg)*r[1], math.cos(math.pi*i/rings)*r[2]) for j in range(seg+1)] for i in range(rings+1)]); u, v = np.linspace(0, rings, rings*k+1), np.linspace(0, seg, seg*k+1)[:-1]; i0 = np.minimum(u.astype(int), rings-1); j0 = v.astype(int); fu, fv = (u-i0)[:,None,None], (v-j0)[None,:,None]
        s.P = (A[i0][:,j0]*(1-fu)*(1-fv)+A[i0+1][:,j0]*fu*(1-fv)+A[i0][:,j0+1]*(1-fu)*fv+A[i0+1][:,j0+1]*fu*fv).reshape(-1,3); n, m = len(u), len(v); F = [(i*m+j, (i+1)*m+j, (i+1)*m+(j+1)%m, i*m+(j+1)%m) for i in range(n-1) for j in range(m)]; s.F0 = np.array([f[0] for f in F]); s.N = s.P/r**2; s.N /= np.linalg.norm(s.N, axis=1, keepdims=True); s.front = np.clip(-s.N[:,1]*2.2-.25, 0, 1)
        s.ob = H.blender_mesh('BellyX', s.P, F, smooth=False); s.ob.parent = old.parent; s.ob.location = old.location; s.ob.rotation_euler = old.rotation_euler; X = s.P; fr = np.clip(1-np.abs(X[:,0])/.40, 0, 1)*np.clip(.22+1.7*X[:,2], 0, .78); attr(s.ob, 'gore', fr*np.clip(-s.N[:,1]+.2, 0, 1)); attr(s.ob, 'glow', X[:,0]*0); attr(s.ob, 'cav', X[:,0]*0); s.face = _face_map(); s.m = m; s.hand = _hand_map()
        g = G('BellyLit'); col = srgb('#bfe39a'); k_ = g.math('ADD', g.attr('gore'), g.math('MULTIPLY', g.math('SUBTRACT', g.noise(9, 5, stretch=(1.6,1.6,.5)), .5), 1.15)); vein = g.step(g.math('ABSOLUTE', g.math('SUBTRACT', g.noise(6.5, 4, rough=.6), .5)), .0, .028); gl = g.attr('glow'); base = wet(g, g.mix(g.attr('cav'), g.mix(g.math('MULTIPLY', gl, .6), col, (.30,.10,.05)), (.010,.001,.001)), .50, g.bump(g.noise(70, 4), .20, .003), k_); em = g.n('ShaderNodeEmission'); g.set(em.inputs[0], g.mix(vein, (.16,.004,.004), g.mix(gl, (.32,.008,.003), (1.,.105,.020)))); g.set(em.inputs[1], g.math('MULTIPLY', g.math('MULTIPLY', gl, gl), g.mixf(g.step(k_, .42, .6), 2.0, .7))); ad = g.n('ShaderNodeAddShader'); g.set(ad.inputs[0], base); g.set(ad.inputs[1], em.outputs[0]); s.ob.data.materials.append(g.done(ad.outputs[0])); bpy.data.objects.remove(old, do_unlink=True)
    def at(s, hands=(), face=None, glow=0., c=(0,.02), bulge=0.):
        """hands: (x, z, angle, amount, mirror); face: (x, z, tilt, amount)."""
        X, Y, Z = s.P.T; swell = bulge*np.exp(-((X-c[0])**2+(Z-c[1])**2)/.045); D, B, V_, F_ = swell.copy(), np.zeros(len(X)), np.zeros(len(X)), np.zeros(len(X))
        def look(mp, half, x, z, a, fl=1, zoom=1.):
            ca, sa = math.cos(a), math.sin(a); p, q = ((X-x)*ca+(Z-z)*sa)*fl/zoom, (-(X-x)*sa+(Z-z)*ca)/zoom; n = mp.shape[0]/2
            return cv2.remap(mp, ((p/half+1)*n).astype(np.float32).reshape(-1, s.m), ((1-q/half)*n).astype(np.float32).reshape(-1, s.m), cv2.INTER_LINEAR, borderValue=0).ravel()
        for x, z, a, k, fl in hands:
            if k > 0: h_ = look(*s.hand, x, z, a, fl); D = np.maximum(D, h_*k); B = np.maximum(B, np.clip(h_/.05, 0, 1)*min(1, k*1.3)*.86)
        D = D*s.front
        if face and face[3] > 0:                 # the face stays flat to the lens, so the jaw doesn't sink where the belly curves away
            x, z, a, k, zoom = face; h, half, cav, head = s.face; f_ = np.clip(-s.N[:,1]*6-.6, 0, 1); q = lambda m_: look(m_, half, x, z, a, 1, zoom)*f_; h_ = q(h); y0 = -.27*math.sqrt(max(0, 1-(x/.35)**2-(z/.40)**2))
            F_ = h_*k+np.clip(Y-y0-(Z-z+.02)*np.where(Z > z-.02, .62, .36), -.085, .16)*np.maximum(np.clip(h_/.055, 0, 1), q(head)*np.clip((z+.02-Z)/.05, 0, 1))*min(1, k); V_ = q(cav)*min(1, k); B = np.maximum(B, np.clip(q(head)*.55+V_*.6, 0, 1)*min(1, k))
        s.ob.data.vertices.foreach_set('co', (s.P+s.N*(D*.35)[:,None]-np.array([0,1,0])*np.maximum(D*.65, F_)[:,None]).astype(np.float32).ravel()); r2 = ((X-c[0])**2+(Z-c[1])**2); G_ = glow*(np.exp(-r2/.034)*.88+np.exp(-r2/.07)*.24)*(1-B)*s.front; D = np.maximum(D, F_); s.ob.data.polygons.foreach_set('use_smooth', (D[s.F0] > .0015) & (D[s.F0] > bulge*.98+.0015)); s.ob.data.attributes['cav'].data.foreach_set('value', np.clip(V_*1.05, 0, .97).astype(np.float32)); s.ob.data.attributes['glow'].data.foreach_set('value', np.clip(G_, 0, 1.3).astype(np.float32)); s.ob.data.update()
def _press(h, sig):
    """Skin stretched over a height map: bridges the hollows softly, keeps the peaks."""
    a = np.maximum(cv2.GaussianBlur(h, (0,0), sig*2.2)*.90, h); return cv2.GaussianBlur(a, (0,0), sig*.5)
def _face_map(n=256, half=.17):
    """Depth map of a real screaming face, with the skull edge eased into the skin."""
    from scipy.interpolate import LinearNDInterpolator
    t = H.FEMALE('young'); t['expression/units/caucasian/mouth-open'] = 1.; b = H.Body(t); b.pose({'jaw':[((1,0,0),24)]}); F = [f for f, q in zip(b.F, b.G) if q == 'body']; P = b.V; z = np.full((n, n), -9., np.float32); px = n/2/half; cz = 1.500
    for f in F:                              # small software z-buffer, looking at the face from the front
        q = P[f]
        if q[:,2].min() < 1.36 or q[:,1].mean() > .02: continue
        u = np.stack([(q[:,0]/half+1)*n/2, (1-(q[:,2]-cz)/half)*n/2], 1); x0, y0 = np.floor(u.min(0)).astype(int)-1; x1, y1 = np.ceil(u.max(0)).astype(int)+2; x0, y0, x1, y1 = max(0,x0), max(0,y0), min(n,x1), min(n,y1)
        if x1 <= x0 or y1 <= y0: continue
        m = np.zeros((y1-y0, x1-x0), np.uint8); cv2.fillConvexPoly(m, np.round(u-[x0,y0]).astype(np.int32), 1); s = z[y0:y1, x0:x1]; s[m > 0] = np.maximum(s[m > 0], -q[:,1].mean())
    top = z.max(); h = np.clip(z-(top-.150), 0, None)/.150; yy, xx = np.mgrid[0:n, 0:n]; r = np.sqrt(((xx-n/2)/px/.082)**2+((yy-n/2-10)/px/.142)**2); h = h*np.clip((1.10-r)/.22, 0, 1); e = lambda cx, cy, a, b: np.exp(-(((xx-cx)/a)**2+((yy-cy)/b)**2)**1.6); h = h-.30*e(108,131,11,8)-.30*e(148,131,11,8)-.50*e(128,193,17,23)+.12*e(128,220,20,8)+.10*e(98,156,14,10)+.10*e(158,156,14,10)+.10*e(128,154,6,14); h = _press(np.clip(h, 0, None).astype(np.float32), 1.5)
    cav = np.clip(2.4*(e(108,132,12,8.5)+e(148,132,12,8.5)+e(128,195,15.5,24))-.35, 0, 1); head = np.clip((1.06-r)/.14, 0, 1); u = h.copy()
    for _ in range(500): u = np.maximum(cv2.blur(u, (3,3))*.9986, h)          # skin stretched from the skull down to the belly
    w = cv2.GaussianBlur(np.clip((1.0-r)/.10, 0, 1).astype(np.float32), (0,0), 2); return (cv2.GaussianBlur(u*(1-w)+h*w, (0,0), .8)*.090).astype(np.float32), half, cav.astype(np.float32), head.astype(np.float32)
def _hand_map(n=256, half=.15):
    h = np.zeros((n, n), np.float32); q = lambda x, z: (int((x/half+1)*n/2), int((1-z/half)*n/2)); px = n/2/half
    def seg(a, b, r, v): m = np.zeros((n, n), np.uint8); cv2.line(m, q(*a), q(*b), 255, 1); d = cv2.distanceTransform(255-m, cv2.DIST_L2, 5)/px; return v*np.sqrt(np.clip(1-(d/r)**2, 0, 1))
    h = np.maximum(h, seg((-.018,-.045), (.016,-.045), .038, .030))
    for x0, x1, L in ((-.034,-.062,.066),(-.012,-.021,.086),(.012,.020,.080),(.033,.058,.062)): h = np.maximum(h, seg((x0,-.01), (x1,L), .0115, .040)); h = np.maximum(h, seg((x1,L), (x1,L), .0135, .050))
    h = np.maximum(h, seg((-.040,-.050), (-.088,.002), .0135, .040)); return _press(h, 1.9), half
