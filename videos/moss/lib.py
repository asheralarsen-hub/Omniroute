"""Scene kit for the Moss short: materials, characters, grass, flowers, sets. Everything is a pure function of time."""
import bpy, math, numpy as np, random
from mathutils import Vector, Euler, Matrix
TAU = math.tau
FOG = dict(color=(1.0, .62, .36), density=0.0, start=0.0, max=.9)

# ---------- maths ----------
def clamp(x, a=0., b=1.): return max(a, min(b, x))
def lerp(a, b, k): return a + (b - a) * k
def vlerp(a, b, k): return tuple(lerp(x, y, k) for x, y in zip(a, b))
def smooth(x, a=0., b=1.):
    k = clamp((x - a) / (b - a)) if b != a else float(x >= a); return k*k*(3-2*k)
def ease_out_back(k, s=1.9):
    k = clamp(k) - 1; return 1 + (s+1)*k**3 + s*k**2
def srgb(h):
    h = h.lstrip('#'); c = [int(h[i:i+2], 16)/255 for i in (0, 2, 4)]
    return tuple(x/12.92 if x <= .04045 else ((x+.055)/1.055)**2.4 for x in c)

# ---------- scene ----------
def reset(w=540, h=960, spp=16, bounces=5):
    bpy.ops.wm.read_factory_settings(use_empty=True); MATS.clear()
    s = bpy.context.scene; s.render.engine = 'CYCLES'; c = s.cycles
    c.device = 'CPU'; c.samples = spp; c.use_adaptive_sampling = True; c.adaptive_threshold = .04; c.adaptive_min_samples = min(8, spp)
    c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.denoising_input_passes = 'RGB_ALBEDO_NORMAL'
    c.max_bounces = bounces; c.diffuse_bounces = bounces-1; c.glossy_bounces = 2; c.transmission_bounces = 2; c.transparent_max_bounces = 12
    c.caustics_reflective = c.caustics_refractive = False; c.sample_clamp_indirect = 4; c.sample_clamp_direct = 12; c.seed = 7
    s.render.use_persistent_data = True; s.render.resolution_x, s.render.resolution_y = w, h; s.render.resolution_percentage = 100
    s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'AgX - Medium High Contrast'
    s.render.image_settings.file_format = 'PNG'; s.render.image_settings.color_depth = '8'; s.render.image_settings.compression = 15
    cam = bpy.data.objects.new('CAM_Main', bpy.data.cameras.new('CAM_Main')); s.collection.objects.link(cam); s.camera = cam
    cam.data.sensor_fit = 'VERTICAL'; cam.data.sensor_height = 36; cam.data.clip_end = 500
    return s
def aim(loc, tgt, lens=50, roll=0, focus=None, fstop=2.8):
    cam = bpy.context.scene.camera; cam.location = loc
    q = (Vector(tgt) - Vector(loc)).to_track_quat('-Z', 'Y'); cam.rotation_euler = (q.to_matrix() @ Matrix.Rotation(roll, 3, 'Z')).to_euler()
    cam.data.lens = lens; cam.data.dof.use_dof = focus is not None
    if focus is not None:
        cam.data.dof.focus_distance = (Vector(focus) - Vector(loc)).length if hasattr(focus, '__len__') else focus
        cam.data.dof.aperture_fstop = fstop
def link(o, parent=None):
    bpy.context.scene.collection.objects.link(o)
    if parent: o.parent = parent
    return o
def empty(name, loc=(0,0,0), parent=None):
    o = bpy.data.objects.new(name, None); o.location = loc; return link(o, parent)

# ---------- materials ----------
MATS = {}
def _fog(nt, shader_out):
    if FOG['density'] <= 0: return shader_out
    n = nt.nodes; l = nt.links
    cd = n.new('ShaderNodeCameraData'); lp = n.new('ShaderNodeLightPath'); em = n.new('ShaderNodeEmission'); em.inputs[0].default_value = (*FOG['color'], 1)
    def M(op, a, b=None):
        m = n.new('ShaderNodeMath'); m.operation = op
        for i, v in enumerate((a, b)):
            if v is None: continue
            if isinstance(v, (int, float)): m.inputs[i].default_value = v
            else: l.new(v, m.inputs[i])
        return m.outputs[0]
    d = M('MAXIMUM', M('SUBTRACT', cd.outputs['View Distance'], FOG['start']), 0.0)
    f = M('SUBTRACT', 1.0, M('EXPONENT', M('MULTIPLY', d, -FOG['density'])))
    f = M('MULTIPLY', M('MULTIPLY', f, FOG['max']), lp.outputs['Is Camera Ray'])
    mx = n.new('ShaderNodeMixShader'); l.new(f, mx.inputs[0]); l.new(shader_out, mx.inputs[1]); l.new(em.outputs[0], mx.inputs[2])
    return mx.outputs[0]
def mat(name, color='#888888', rough=.75, emit=0., transl=0., vcol=False, alpha=1., fog=True, spec=.25, noise=0.):
    if name in MATS: return MATS[name]
    m = bpy.data.materials.new('MAT_' + name); m.use_nodes = True; nt = m.node_tree; n = nt.nodes; l = nt.links; n.clear()
    out = n.new('ShaderNodeOutputMaterial'); rgb = srgb(color) if isinstance(color, str) else color; col = None
    if vcol: a = n.new('ShaderNodeVertexColor'); a.layer_name = 'Col'; col = a.outputs[0]
    elif noise:
        t = n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = 3.5; r = n.new('ShaderNodeMix'); r.data_type = 'RGBA'
        r.inputs[6].default_value = (*[c*(1-noise) for c in rgb], 1); r.inputs[7].default_value = (*[min(1, c*(1+noise)) for c in rgb], 1)
        l.new(t.outputs[0], r.inputs[0]); col = r.outputs[2]
    if emit:
        e = n.new('ShaderNodeEmission'); e.inputs[0].default_value = (*rgb, 1); e.inputs[1].default_value = emit; sh = e.outputs[0]
        if vcol: l.new(col, e.inputs[0])
    else:
        p = n.new('ShaderNodeBsdfPrincipled'); p.inputs['Base Color'].default_value = (*rgb, 1); p.inputs['Roughness'].default_value = rough
        p.inputs['Specular IOR Level'].default_value = spec; sh = p.outputs[0]
        if col: l.new(col, p.inputs['Base Color'])
        if transl:
            t = n.new('ShaderNodeBsdfTranslucent'); t.inputs[0].default_value = (*rgb, 1); mx = n.new('ShaderNodeMixShader'); mx.inputs[0].default_value = transl
            if col: l.new(col, t.inputs[0])
            l.new(sh, mx.inputs[1]); l.new(t.outputs[0], mx.inputs[2]); sh = mx.outputs[0]
    if fog: sh = _fog(nt, sh)
    if alpha < 1:
        tr = n.new('ShaderNodeBsdfTransparent'); mx = n.new('ShaderNodeMixShader'); mx.inputs[0].default_value = alpha
        l.new(tr.outputs[0], mx.inputs[1]); l.new(sh, mx.inputs[2]); sh = mx.outputs[0]
    l.new(sh, out.inputs[0]); m['shader'] = 1; MATS[name] = m; return m

# ---------- mesh primitives ----------
def mesh(name, v, f, m=None, parent=None, loc=(0,0,0), rot=(0,0,0), scl=(1,1,1)):
    d = bpy.data.meshes.new(name); d.from_pydata([tuple(x) for x in v], [], [tuple(x) for x in f]); d.update()
    o = bpy.data.objects.new('SM_' + name, d); o.location = loc; o.rotation_euler = rot; o.scale = scl if hasattr(scl, '__len__') else (scl,)*3
    if m: d.materials.append(m)
    return link(o, parent)
_ICO = {}
def ico_data(sub):
    if sub in _ICO: return _ICO[sub]
    p = (1+5**.5)/2; v = [Vector(x).normalized() for x in [(-1,p,0),(1,p,0),(-1,-p,0),(1,-p,0),(0,-1,p),(0,1,p),(0,-1,-p),(0,1,-p),(p,0,-1),(p,0,1),(-p,0,-1),(-p,0,1)]]
    f = [(0,11,5),(0,5,1),(0,1,7),(0,7,10),(0,10,11),(1,5,9),(5,11,4),(11,10,2),(10,7,6),(7,1,8),(3,9,4),(3,4,2),(3,2,6),(3,6,8),(3,8,9),(4,9,5),(2,4,11),(6,2,10),(8,6,7),(9,8,1)]
    for _ in range(sub-1):
        c = {}; nf = []
        def mid(a, b):
            k = (min(a,b), max(a,b))
            if k not in c: c[k] = len(v); v.append(((v[a]+v[b])/2).normalized())
            return c[k]
        for a, b, d in f: x, y, z = mid(a,b), mid(b,d), mid(d,a); nf += [(a,x,z),(b,y,x),(d,z,y),(x,y,z)]
        f = nf
    _ICO[sub] = (v, f); return _ICO[sub]
def ico(name, r, m, parent=None, loc=(0,0,0), sub=2, rot=(0,0,0), jitter=0., seed=0):
    v, f = ico_data(sub); rg = random.Random(seed); r = r if hasattr(r, '__len__') else (r,)*3
    vv = [(a.x*r[0]*(1+rg.uniform(-jitter,jitter)), a.y*r[1]*(1+rg.uniform(-jitter,jitter)), a.z*r[2]*(1+rg.uniform(-jitter,jitter))) for a in v]
    return mesh(name, vv, f, m, parent, loc, rot)
def uvs(name, r, m, parent=None, loc=(0,0,0), seg=12, rings=9, rot=(0,0,0), half=False):
    r = r if hasattr(r, '__len__') else (r,)*3; v = []; f = []; top = math.pi*(.5 if half else 1)
    for i in range(rings+1):
        a = top*i/rings
        for j in range(seg): b = TAU*j/seg; v.append((math.sin(a)*math.cos(b)*r[0], math.sin(a)*math.sin(b)*r[1], math.cos(a)*r[2]))
    for i in range(rings):
        for j in range(seg): f.append((i*seg+j, (i+1)*seg+j, (i+1)*seg+(j+1)%seg, i*seg+(j+1)%seg))
    return mesh(name, v, f, m, parent, loc, rot)
def cap(name, R, half, m, parent=None, seg=14, off=(0,0)):
    """Spherical cap facing -Y, so pupils hug the eyeball and slide under the lids."""
    v = [(0,-R,0)]; f = []
    for a in (half*.5, half):
        for j in range(seg): b = TAU*j/seg; v.append((math.sin(a)*math.cos(b)*R, -math.cos(a)*R, math.sin(a)*math.sin(b)*R))
    for j in range(seg): k = (j+1)%seg; f += [(0,1+j,1+k), (1+j,1+seg+j,1+seg+k,1+k)]
    return mesh(name, v, f, m, parent, (0,0,0), (off[1],0,off[0]))
def box(name, s, m, parent=None, loc=(0,0,0), rot=(0,0,0)):
    x, y, z = (k/2 for k in s); v = [(-x,-y,-z),(x,-y,-z),(x,y,-z),(-x,y,-z),(-x,-y,z),(x,-y,z),(x,y,z),(-x,y,z)]
    return mesh(name, v, [(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)], m, parent, loc, rot)
def cyl(name, r1, r2, h, m, parent=None, loc=(0,0,0), seg=6, rot=(0,0,0)):
    v = [(math.cos(TAU*i/seg)*r1, math.sin(TAU*i/seg)*r1, 0) for i in range(seg)] + [(math.cos(TAU*i/seg)*r2, math.sin(TAU*i/seg)*r2, h) for i in range(seg)]
    f = [(i, (i+1)%seg, seg+(i+1)%seg, seg+i) for i in range(seg)] + [tuple(range(seg))[::-1], tuple(range(seg, 2*seg))]
    return mesh(name, v, f, m, parent, loc, rot)

# ---------- Moss (matched to the reference photo) ----------
class Moss:
    def __init__(s, loc=(0,0,0), yaw=0):
        G = mat('Moss_Green', '#3fae58', .6); D = mat('Moss_Sole', '#2f7f47', .8); P = mat('Moss_Belly', '#bfe39a', .65)
        W = mat('Eye_White', '#fffdf0', .25, spec=.5); K = mat('Eye_Pupil', '#1a0820', .15, spec=.6); O = mat('Moss_Brow', '#f2762e', .55); N = mat('Moss_Nostril', '#2f8f49', .7)
        s.root = empty('Moss', loc); s.root.rotation_euler.z = yaw
        s.torso = empty('Moss_Torso', (0,0,.32), s.root)
        ico('Moss_Body', (.655,.60,.64), G, s.torso, (0,0,.52), 2, rot=(.2,.1,.35))
        uvs('Moss_Belly', (.35,.27,.40), P, s.torso, (0,-.41,.37), 14, 10, rot=(-.16,0,0))
        s.head = empty('Moss_Head', (0,-.07,.97), s.torso); H = s.head
        ico('Moss_Skull', (.385,.36,.345), G, H, (0,0,.24), 3)
        ico('Moss_Snout', (.35,.28,.195), G, H, (0,-.36,.05), 2, rot=(-.1,0,.3))
        for x in (-1, 1):
            ico('Moss_Nostril', .034, N, H, (x*.085,-.54,.185), 1); cyl('Moss_Fang', .034, .002, .12, W, H, (x*.185,-.50,-.05), 4, rot=(math.pi,0,0))
        s.jaw = empty('Moss_Jaw', (0,-.12,-.08), H); ico('Moss_JawMesh', (.27,.24,.145), P, s.jaw, (0,-.17,-.09), 2)
        s.mouth = ico('Moss_Mouth', (.22,.19,.06), mat('Mouth', '#5a1420', .8), s.jaw, (0,-.18,.015), 2)
        s.teeth = empty('Moss_Teeth', (0,0,0), H)
        for i in range(9):
            a = lerp(-1.02, 1.02, i/8); cyl('Moss_Tooth', .030, .004, .085, W, s.teeth, (math.sin(a)*.27,-.36-math.cos(a)*.20,-.075), 4, rot=(math.pi,0,0))
        s.eyes = []; s.pup = []; s.lids = []; s.brow = []
        for x in (-1, 1):
            e = empty('Moss_Eye', (x*.245,-.225,.265), H); e.rotation_euler = (0,0,x*.30)
            uvs('Moss_EyeBall', .135, W, e, (0,0,0), 16, 10)
            p = empty('Moss_PupilPivot', (0,0,0), e); cap('Moss_Pupil', .1365, .53, K, p, 16)
            cap('Moss_Glint', .1385, .13, mat('Glint', '#ffffff', emit=2.5, fog=False), p, 8, (.22,-.22))
            lid = empty('Moss_Lid', (0,0,0), e); uvs('Moss_LidMesh', .147, G, lid, (0,0,0), 14, 6, half=True, rot=(-math.pi/2,0,0))
            b = empty('Moss_BrowPivot', (x*.01,-.105,.128), e); box('Moss_BrowMesh', (.235,.085,.072), O, b)
            s.eyes.append(e); s.pup.append(p); s.lids.append(lid); s.brow.append(b)
        s.arms = []
        for x in (-1, 1):
            a = empty('Moss_Arm', (x*.57,-.16,.56), s.torso); cyl('Moss_ArmMesh', .082, .074, .235, G, a, (0,0,0), 6, rot=(0,0,.3)); s.arms.append(a)
        s.legs = []
        for x in (-1, 1):
            g = empty('Moss_Leg', (x*.25,0,.42), s.root); cyl('Moss_LegMesh', .085, .085, .34, G, g, (0,-.02,-.34), 6)
            box('Moss_Foot', (.33,.50,.115), G, g, (0,-.12,-.335)); box('Moss_Sole', (.33,.50,.03), D, g, (0,-.12,-.405)); s.legs.append(g)
        s.pose()
    def pose(s, t=0., yaw=None, loc=None, head=(0,0,0), look=(0,0), blink=0., brow=0., brow_up=0., jaw=0., arms=(0,0), lean=0., breathe=1., walk=0., squash=0., hop=0., grin=0.):
        """brow: 0 = worried (as in the photo), 1 = flat, 2 = sinister. blink: 0 open .. 1 shut. arms: raise per side."""
        br = math.sin(t*2.1)*.012*breathe
        if yaw is not None: s.root.rotation_euler.z = yaw
        if loc is not None: s.root.location = (loc[0], loc[1], loc[2]+hop)
        s.torso.scale = (1-br*.6+squash*.5, 1-br*.6+squash*.5, 1+br-squash); s.torso.rotation_euler = (lean, math.sin(walk)*.07, 0); s.torso.location.z = .32+abs(math.sin(walk))*.04
        s.head.rotation_euler = (head[0]+br, head[1], head[2]); s.jaw.rotation_euler.x = jaw*lerp(.55,.42,grin); s.jaw.location = (0,-.12-.13*grin,-.08-.015*grin); s.mouth.hide_render = jaw < .08
        s.teeth.scale = (1,1,max(.001,grin)); s.jaw.scale = (1+.20*grin, 1+.05*grin, 1+.10*grin); s.mouth.scale = (1+.18*grin, 1+.12*grin, 1+.5*grin)
        for o in s.teeth.children: o.hide_render = grin < .02
        for i, x in enumerate((-1, 1)):
            s.pup[i].rotation_euler = (look[1], 0, look[0]-x*.12); s.lids[i].rotation_euler.x = math.pi*.94*blink
            ang = lerp(.30, 0, brow) if brow <= 1 else lerp(0, -.42, brow-1)
            s.brow[i].rotation_euler = (0, x*ang, 0); s.brow[i].location.z = .128+brow_up*.05-max(0, brow-1)*.035
            s.arms[i].rotation_euler = (.55, x*(1.78-arms[i]), 0); s.legs[i].rotation_euler.x = math.sin(walk+(0 if x < 0 else math.pi))*.45*(1 if walk else 0)

# ---------- friends ----------
class Critter:
    """Little low-poly friends sharing Moss's design language. kind: chick, cat, bear, bunny, elephant"""
    def __init__(s, kind, color, loc=(0,0,0), yaw=0, scale=.55, pale=None, dim=1.):
        def tone(h, k=1.): c = srgb(h) if isinstance(h, str) else h; return tuple(min(1, v*k*dim) for v in c)
        key = f'{kind}{color}{dim}'; C = mat('C_'+key, tone(color), .65); L = mat('CL_'+key, tone(pale or '#fff1d6'), .65); Dk = mat('CD_'+key, tone(color, .6), .7)
        W = mat('Eye_White', '#fffdf0', .25, spec=.5); K = mat('Eye_Pupil', '#1a0820', .15, spec=.6); O = mat('Beak'+str(dim), tone('#f08a2c'), .5)
        s.root = empty('Crit_'+kind, loc); s.root.rotation_euler.z = yaw; s.root.scale = (scale,)*3; s.kind = kind
        s.torso = empty('T', (0,0,.2), s.root); T = s.torso
        ico('B', (.46,.43,.5), C, T, (0,0,.42), 2, rot=(.1,.2,.5)); uvs('Bl', (.27,.2,.31), L, T, (0,-.29,.36), 12, 8)
        s.head = empty('H', (0,-.02,.92), T); H = s.head; ico('Hd', (.41,.38,.37), C, H, (0,0,.22), 2, rot=(0,.3,.2))
        s.lids = []
        for x in (-1, 1):
            e = empty('E', (x*.17,-.29,.27), H); uvs('Eb', .105, W, e, (0,0,0), 14, 9); cap('Ep', .1065, .62, K, e, 14)
            cap('Eg', .1085, .15, mat('Glint', '#ffffff', emit=2.5, fog=False), e, 8, (.22,-.22))
            lid = empty('Lid', (0,0,0), e); uvs('Lm', .116, C, lid, (0,0,0), 12, 6, half=True, rot=(-math.pi/2,0,0)); s.lids.append(lid)
            box('F', (.2,.34,.09), O if kind == 'chick' else Dk, s.root, (x*.17,-.08,.045)); cyl('L', .055, .055, .2, O if kind == 'chick' else C, s.root, (x*.17,0,.08))
        s.arms = []
        for x in (-1, 1):
            a = empty('A', (x*.4,-.08,.55), T); cyl('Am', .07, .05, .24, C, a, seg=6); s.arms.append(a)
        s.ears = []
        def ear(x, *a, **k): p = empty('Ear', a[0], H); s.ears.append(p); return p
        if kind == 'chick':
            cyl('Bk', .1, .002, .17, O, H, (0,-.36,.14), 4, rot=(math.pi/2,.78,0))
            for i in range(3): cyl('Tuft', .045, .003, .17, C, H, ((i-1)*.05,0,.55), 4, rot=(0,(i-1)*.45,0))
        else:
            ico('Nz', (.05,.04,.035), mat('Nose'+str(dim), tone('#7a2a3a'), .4), H, (0,-.44,.16), 1); ico('Mz', (.15,.12,.1), L, H, (0,-.33,.12), 2)
            for x in (-1, 1):
                if kind == 'bunny':
                    p = ear(x, (x*.14,.02,.5)); uvs('Er', (.085,.05,.3), C, p, (0,0,.24), 8, 7); uvs('Ei', (.05,.03,.22), mat('EarPink'+str(dim), tone('#ffb3b8'), .7), p, (0,-.035,.24), 8, 7); p.rotation_euler = (0,x*.18,0)
                elif kind == 'cat': p = ear(x, (x*.24,0,.46)); cyl('Er', .13, .003, .26, C, p, (0,0,0), 4, rot=(0,x*.25,.78))
                elif kind == 'bear': p = ear(x, (x*.3,.02,.48)); ico('Er', (.13,.07,.13), C, p, (0,0,.02), 2)
                else: p = ear(x, (x*.36,.05,.3)); ico('Er', (.2,.05,.25), C, p, (x*.1,0,0), 2)
            if kind == 'elephant':
                for i in range(4): cyl('Tr', .085-.012*i, .075-.012*i, .14, C, H, (0,-.38-.045*i,.12-.1*i), 6, rot=(math.pi*.86+.12*i,0,0))
        s.pose()
    def pose(s, t=0., yaw=None, loc=None, head=(0,0,0), blink=0., arms=(0,0), hop=0., squash=0., lean=0., ear=0.):
        br = math.sin(t*2.7+1)*.015
        if yaw is not None: s.root.rotation_euler.z = yaw
        if loc is not None: s.root.location = (loc[0], loc[1], loc[2]+hop)
        s.torso.scale = (1+squash*.5, 1+squash*.5, 1+br-squash); s.torso.rotation_euler.x = lean; s.head.rotation_euler = head
        for i, x in enumerate((-1, 1)): s.lids[i].rotation_euler.x = math.pi*.94*blink; s.arms[i].rotation_euler = (.3, x*(2.0-arms[i]), 0)
        if s.kind == 'bunny':
            for i, x in enumerate((-1, 1)): s.ears[i].rotation_euler = (ear+math.sin(t*3+i)*.05, x*.18, 0)

# ---------- terrain, grass, flowers ----------
def ground_h(x, y):
    x = np.asarray(x, float); y = np.asarray(y, float)
    return .22*np.sin(x*.32+1.1)*np.cos(y*.27) + .10*np.sin(x*.9+y*.7) + .9*np.exp(-((x-0)**2+(y-0)**2)/30.) - .02*np.maximum(0, y)**1.02*0
def terrain(size=70, n=90, color='#4f7a2c', h=ground_h, name='Terrain'):
    xs = np.linspace(-size/2, size/2, n); X, Y = np.meshgrid(xs, xs); Z = h(X, Y); v = np.stack([X.ravel(), Y.ravel(), Z.ravel()], 1)
    f = [(j*n+i, j*n+i+1, (j+1)*n+i+1, (j+1)*n+i) for j in range(n-1) for i in range(n-1)]
    return mesh(name, v.tolist(), f, mat(name, color, .95, noise=.25))
class Grass:
    """One mesh of real blades. Wind is a travelling gust recomputed for every frame."""
    def __init__(s, n, sampler, seed=1, height=(.16,.42), width=.017, h=ground_h, tones=('#2f6b22','#6fae35','#c4d452'), avoid=(), flat=()):
        r = np.random.default_rng(seed); x, y = sampler(r, n); keep = np.ones(len(x), bool)
        for ax, ay, ar in avoid: keep &= (x-ax)**2+(y-ay)**2 > ar*ar*(.8+.4*r.random(len(x)))
        x, y = x[keep], y[keep]; n = len(x); s.n = n; s.x, s.y = x, y; z = h(x, y)-.01
        patch = .5+.5*np.sin(x*1.7+2*np.sin(y*.9))*np.cos(y*1.3+x*.4); s.H = (height[0]+(height[1]-height[0])*r.random(n))*(.7+.55*patch)
        a = r.random(n)*TAU; w = width*(.7+.6*r.random(n)); lean = r.random(n)*.35*s.H; la = r.random(n)*TAU
        dx, dy = np.cos(a)*w, np.sin(a)*w; s.V = np.zeros((n,5,3), np.float32)
        for k, (sx, hh, lf) in enumerate(((-1,0,0),(1,0,0),(.75,.5,.3),(-.75,.5,.3),(0,1,1))):
            s.V[:,k,0] = x+dx*sx+np.cos(la)*lean*lf; s.V[:,k,1] = y+dy*sx+np.sin(la)*lean*lf; s.V[:,k,2] = z+s.H*hh
        b = np.arange(n)[:,None]*5; loops = np.concatenate([b+[0,1,2,3], b+[3,2,4]], 1).ravel()
        d = bpy.data.meshes.new('Grass'); d.vertices.add(n*5); d.loops.add(n*7); d.polygons.add(n*2)
        d.loops.foreach_set('vertex_index', loops.astype(np.int32)); st = (np.arange(n)[:,None]*7+[0,4]).ravel(); d.polygons.foreach_set('loop_start', st.astype(np.int32))
        d.vertices.foreach_set('co', s.V.ravel()); d.update(calc_edges=True)
        c = np.ones((n,5,4), np.float32); lo, mi, hi = (np.array(srgb(q)) for q in tones); k = np.clip(patch*.7+r.random(n)*.45-.1, 0, 1)[:,None]; tip = mi*(1-k)+hi*k
        for q, g in enumerate((0,0,.55,.55,1)): c[:,q,:3] = lo*(1-g)+tip*g
        ca = d.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); ca.data.foreach_set('color', c.ravel())
        d.materials.append(mat('Grass', vcol=True, rough=.55, transl=.45, spec=.2)); s.o = link(bpy.data.objects.new('SM_Grass', d))
    def wind(s, t, amp=1.):
        g = np.sin(s.x*.9+s.y*.35-t*2.3)*.5+.5; g2 = np.sin(s.x*3.1-s.y*2.2-t*4.1)*.18; b = (g*g*.30+g2*.35+.05)*amp*s.H
        V = s.V.copy()
        for k, f in ((2,.3),(3,.3),(4,1.)): V[:,k,0] += b*f; V[:,k,1] += b*f*.25; V[:,k,2] -= b*b*f*.6/np.maximum(s.H,.01)
        s.o.data.vertices.foreach_set('co', V.ravel()); s.o.data.update()
def fan(cx, cy, r0, r1, ang, half):
    """Sample points in a wedge seen from a camera so no blades are wasted off screen; denser up close."""
    def f(r, n):
        d = r0+(r1-r0)*r.random(n)**1.6; a = ang+(r.random(n)*2-1)*half; return cx+np.cos(a)*d, cy+np.sin(a)*d
    return f
_FL = {}
def flower_mesh(color, petals=6, r=.105, seed=0):
    k = (color, petals, seed)
    if k in _FL: return _FL[k]
    v = []; f = []; mi = []; rg = random.Random(seed); H = .42
    for z, w in ((0,.012),(H,.008)):
        for i in range(4): a = TAU*i/4; v.append((math.cos(a)*w, math.sin(a)*w, z))
    for i in range(4): f.append((i, (i+1)%4, 4+(i+1)%4, 4+i)); mi.append(0)
    for sgn in (-1, 1):
        b = len(v); v += [(0,0,.09), (sgn*.07,-.03,.17), (sgn*.15,0,.20), (sgn*.07,.03,.15)]; f.append((b,b+1,b+2,b+3)); mi.append(0)
    for i in range(petals):
        a = TAU*i/petals+rg.uniform(-.08,.08); c, s_ = math.cos(a), math.sin(a); b = len(v); w = r*.52
        def P(d, e, z): return (c*d-s_*e, s_*d+c*e, H+z)
        v += [P(.015,0,0), P(r*.6,-w,.03), P(r*1.05,0,.045), P(r*.6,w,.03), P(r*.55,0,.012)]; f += [(b,b+1,b+4),(b+1,b+2,b+4),(b+2,b+3,b+4),(b+3,b,b+4)]; mi += [1]*4
    iv, iff = ico_data(1); b = len(v); v += [(q.x*.036, q.y*.036, H+.018+q.z*.026) for q in iv]; f += [tuple(b+q for q in t) for t in iff]; mi += [2]*len(iff)
    d = bpy.data.meshes.new('Flower'); d.from_pydata(v, [], f); d.materials.append(mat('Stem', '#4c8a34', .7, transl=.2)); d.materials.append(mat('Petal'+color, color, .55, transl=.4))
    d.materials.append(mat('Pollen', '#ffc23d', .8)); d.polygons.foreach_set('material_index', mi); d.update(); _FL[k] = d; return d
def flower(color, loc, scale=1., yaw=0., tilt=.12, seed=0, parent=None):
    o = bpy.data.objects.new('SM_Flower', flower_mesh(color, seed=seed)); o.location = loc; o.scale = (scale,)*3; o.rotation_euler = (tilt*math.cos(yaw), tilt*math.sin(yaw), yaw); return link(o, parent)
def mound(loc, r=.2, seed=0, m=None): return ico('Mound', (r, r*.85, r*.38), m or mat('Soil', '#5a3826', .95, noise=.3), None, loc, 2, jitter=.12, seed=seed)

# ---------- light and sky ----------
def sun(direction, color, energy, angle=2.5):
    d = bpy.data.lights.new('LGT_Key_Sun', 'SUN'); d.color = color; d.energy = energy; d.angle = math.radians(angle)
    o = link(bpy.data.objects.new('LGT_Key_Sun', d)); o.rotation_euler = Vector(direction).to_track_quat('-Z', 'Y').to_euler(); return o
def area(name, loc, tgt, size, color, energy, spread=180):
    d = bpy.data.lights.new('LGT_'+name, 'AREA'); d.shape = 'RECTANGLE'; d.size, d.size_y = size; d.color = color; d.energy = energy; d.spread = math.radians(spread)
    o = link(bpy.data.objects.new('LGT_'+name, d)); o.location = loc; o.rotation_euler = (Vector(tgt)-Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); o.visible_camera = False; return o
def point(name, loc, color, energy, r=.08):
    d = bpy.data.lights.new('LGT_'+name, 'POINT'); d.color = color; d.energy = energy; d.shadow_soft_size = r; o = link(bpy.data.objects.new('LGT_'+name, d)); o.location = loc; o.visible_camera = False; return o
def sky(stops, sun_dir=None, glow='#ffd9a0', glow_str=0., strength=1.):
    """stops: [(elevation 0..1, hex)] gradient, with an optional soft halo around the sun."""
    w = bpy.data.worlds.new('World'); bpy.context.scene.world = w; w.use_nodes = True; nt = w.node_tree; n = nt.nodes; l = nt.links; n.clear()
    tc = n.new('ShaderNodeTexCoord'); sep = n.new('ShaderNodeSeparateXYZ'); l.new(tc.outputs['Generated'], sep.inputs[0]); ramp = n.new('ShaderNodeValToRGB'); l.new(sep.outputs[2], ramp.inputs[0])
    e = ramp.color_ramp.elements
    while len(e) < len(stops): e.new(.5)
    for i, (p, c) in enumerate(stops): e[i].position = p; e[i].color = (*srgb(c), 1)
    bg = n.new('ShaderNodeBackground'); l.new(ramp.outputs[0], bg.inputs[0]); bg.inputs[1].default_value = strength; out = n.new('ShaderNodeOutputWorld'); sh = bg.outputs[0]
    if sun_dir is not None and glow_str:
        d = n.new('ShaderNodeVectorMath'); d.operation = 'DOT_PRODUCT'; l.new(tc.outputs['Generated'], d.inputs[0]); d.inputs[1].default_value = Vector(sun_dir).normalized()
        def term(pw, k):
            a = n.new('ShaderNodeMath'); a.operation = 'MAXIMUM'; l.new(d.outputs['Value'], a.inputs[0]); a.inputs[1].default_value = 0
            p = n.new('ShaderNodeMath'); p.operation = 'POWER'; l.new(a.outputs[0], p.inputs[0]); p.inputs[1].default_value = pw
            m = n.new('ShaderNodeMath'); m.operation = 'MULTIPLY'; l.new(p.outputs[0], m.inputs[0]); m.inputs[1].default_value = k; return m.outputs[0]
        ad = n.new('ShaderNodeMath'); ad.operation = 'ADD'; l.new(term(14, .55*glow_str), ad.inputs[0]); l.new(term(260, 2.2*glow_str), ad.inputs[1])
        g = n.new('ShaderNodeBackground'); g.inputs[0].default_value = (*srgb(glow), 1); l.new(ad.outputs[0], g.inputs[1]); a2 = n.new('ShaderNodeAddShader'); l.new(sh, a2.inputs[0]); l.new(g.outputs[0], a2.inputs[1]); sh = a2.outputs[0]
    l.new(sh, out.inputs[0]); return w
class Motes:
    """Floating dust, pollen or fireflies."""
    def __init__(s, n, lo, hi, color='#ffbe55', emit=6, size=.012, seed=3, drift=(.12,.03,.05)):
        r = random.Random(seed); emit *= .38; size *= .8; m = mat('Mote'+color+str(emit), color, emit=emit, fog=False); s.p = []; s.lo, s.hi, s.d = lo, hi, drift
        base = ico('Mote', 1., m, sub=1); base.hide_render = True
        for i in range(n):
            o = bpy.data.objects.new('Mote', base.data); link(o); o.scale = (size*r.uniform(.5,1.5),)*3; o.visible_shadow = False; o.visible_diffuse = False
            s.p.append((o, [r.uniform(a, b) for a, b in zip(lo, hi)], r.uniform(0, TAU), r.uniform(.6,1.4)))
    def at(s, t):
        for o, p, ph, sp in s.p:
            q = [p[i]+s.d[i]*t*sp+.08*math.sin(t*sp*1.3+ph+i*2) for i in range(3)]; o.location = [s.lo[i]+(q[i]-s.lo[i])%(s.hi[i]-s.lo[i]) for i in range(3)]
def render(path):
    bpy.context.scene.render.filepath = path; bpy.ops.render.render(write_still=True)
