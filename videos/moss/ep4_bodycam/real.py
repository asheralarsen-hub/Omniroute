"""Photoreal materials, scanned props and gore for the body-camera episode. PH_ASSETS points at Poly Haven downloads."""
import os, re, math, glob, bpy, numpy as np, random
from mathutils import Vector, Matrix
import human as H, sculpt as C
PH = os.environ['PH_ASSETS']+'/'; TMP = os.environ.get('MOSS_WORK', '/tmp')+'/tex/'; os.makedirs(TMP, exist_ok=True); _M = {}
def img(path, data=False):
    i = bpy.data.images.load(path, check_existing=True)
    if data: i.colorspace_settings.name = 'Non-Color'
    return i
_T = {}
def _tile(det, n=1024, cells=8, rough=.55):
    if det in _T: return _T[det]
    rg = np.random.default_rng(det+3); k = np.fft.fftfreq(n)*n; K = np.hypot(k[:,None], k[None]); a = np.zeros((n, n))
    for i in range(det+1): f = cells*2**i*.78; a += rough**i*(lambda q: q/q.std())(np.fft.ifft2(np.fft.fft2(rg.standard_normal((n, n)))*np.exp(-((K-f)/(f*.42))**2)).real)
    a = np.clip(.5+a/a.std()*.112, 0, 1).astype(np.float32); im = bpy.data.images.new(f'noise{det}', n, n, float_buffer=True, is_data=True); p = np.ones((n, n, 4), np.float32); p[..., :3] = a[..., None]; im.pixels.foreach_set(p.ravel()); im.update(); im.pack(); _T[det] = im; return im
class G:
    """Tiny node-graph helper: every method returns an output socket."""
    rest = False
    def __init__(s, name): s.m = bpy.data.materials.new(name); s.m.use_nodes = True; s.nt = s.m.node_tree; s.nt.nodes.clear(); s.out = s.n('ShaderNodeOutputMaterial')
    def n(s, t, **k):
        x = s.nt.nodes.new(t)
        for a, b in k.items(): setattr(x, a, b)
        return x
    def set(s, sock, v):
        if v is None: return
        if isinstance(v, bpy.types.NodeSocket): s.nt.links.new(v, sock)
        elif hasattr(v, '__len__') and sock.type == 'RGBA': sock.default_value = (*v[:3], 1)
        else: sock.default_value = v
    def math(s, op, a, b=None, clamp=False): x = s.n('ShaderNodeMath', operation=op, use_clamp=clamp); s.set(x.inputs[0], a); s.set(x.inputs[1], b); return x.outputs[0]
    def mix(s, k, a, b, mode='MIX'): x = s.n('ShaderNodeMix', data_type='RGBA', blend_type=mode); s.set(x.inputs[0], k); s.set(x.inputs[6], a); s.set(x.inputs[7], b); return x.outputs[2]
    def mixf(s, k, a, b): x = s.n('ShaderNodeMix', data_type='FLOAT'); s.set(x.inputs[0], k); s.set(x.inputs[2], a); s.set(x.inputs[3], b); return x.outputs[0]
    def step(s, v, a, b): x = s.n('ShaderNodeMapRange', interpolation_type='SMOOTHSTEP'); s.set(x.inputs[0], v); x.inputs[1].default_value = a; x.inputs[2].default_value = b; return x.outputs[0]
    def attr(s, name, out='Fac'): x = s.n('ShaderNodeAttribute', attribute_name=name); return x.outputs[out]
    def noise(s, scale=5, detail=4, vec=None, stretch=(1,1,1), rough=.55):
        """Fractal noise read from a tiling image, box-projected: looks the same as live noise at a fraction of the cost.
        Deforming meshes carry a 'rest' attribute, so the pattern sticks to the flesh instead of swimming."""
        x = s.n('ShaderNodeTexImage', image=_tile(int(min(detail, 5))), projection='BOX', projection_blend=.3, interpolation='Linear'); v = vec or (s.attr('rest', 'Vector') if s.rest else s.n('ShaderNodeTexCoord').outputs['Object']); m = s.n('ShaderNodeVectorMath', operation='MULTIPLY_ADD'); s.set(m.inputs[0], v); m.inputs[1].default_value = [scale*q/8 for q in stretch]; s.k = getattr(s, 'k', 0)+.37; m.inputs[2].default_value = (s.k, s.k*1.7, s.k*.6); s.set(x.inputs['Vector'], m.outputs[0]); return x.outputs[0]
    def tex(s, path, uv=None, scale=1., data=False, alpha=False, ext='REPEAT'):
        x = s.n('ShaderNodeTexImage', image=img(path, data), extension=ext); u = s.n('ShaderNodeUVMap'); u.uv_map = uv or 'UV'; v = u.outputs[0]
        if scale != 1: m = s.n('ShaderNodeVectorMath', operation='SCALE'); s.set(m.inputs[0], v); m.inputs['Scale'].default_value = scale; v = m.outputs[0]
        s.set(x.inputs[0], v); return x.outputs[1 if alpha else 0]
    def bump(s, h, strength=.5, dist=.01, normal=None): x = s.n('ShaderNodeBump'); x.inputs['Strength'].default_value = strength; x.inputs['Distance'].default_value = dist; s.set(x.inputs['Height'], h); s.set(x.inputs['Normal'], normal); return x.outputs[0]
    def nmap(s, col, k=1.): x = s.n('ShaderNodeNormalMap'); x.uv_map = 'UV'; x.inputs[0].default_value = k; s.set(x.inputs[1], col); return x.outputs[0]
    def bsdf(s, col, rough=.5, normal=None, spec=.5, coat=0., sss=0., emit=None, estr=0., alpha=None, metal=0.):
        p = s.n('ShaderNodeBsdfPrincipled'); I = p.inputs; s.set(I['Base Color'], col); s.set(I['Roughness'], rough); s.set(I['Normal'], normal); s.set(I['Specular IOR Level'], spec); s.set(I['Metallic'], metal)
        if not isinstance(coat, float) or coat > 0: s.set(I['Coat Weight'], coat); I['Coat Roughness'].default_value = .07; s.set(I['Coat Normal'], normal)
        if sss: I['Subsurface Weight'].default_value = sss; I['Subsurface Radius'].default_value = (1,.25,.12); I['Subsurface Scale'].default_value = .012
        if emit is not None: s.set(I['Emission Color'], emit); s.set(I['Emission Strength'], estr)
        if alpha is not None: s.set(I['Alpha'], alpha)
        return p.outputs[0]
    def done(s, sh): s.nt.links.new(sh, s.out.inputs[0]); return s.m
def once(f):
    def g(*a, **k):
        key = (f.__name__, a, tuple(sorted(k.items())))
        if key not in _M: _M[key] = f(*a, **k)
        return _M[key]
    return g
DEEP, THIN, OLD = (.017,.0004,.0005), (.085,.0028,.0022), (.045,.006,.003)
def wet(g, base, rough, normal, k, seedvec=None, spec=.5, coat=0., sss=0.):
    """Lay blood over a surface where k (0..1) says so: thin edges red, thick middles nearly black, always glossy."""
    thick = g.step(k, .55, 1.); cov = g.step(k, .42, .54); col = g.mix(cov, base, g.mix(thick, THIN, DEEP)); r = g.mixf(cov, rough, g.mixf(thick, .22, .06)); nn = g.bump(g.math('MULTIPLY', cov, g.math('ADD', thick, .4)), .55, .004, normal); return g.bsdf(col, r, nn, spec, coat, sss)
@once
def scan(name, blood=None, tint=(1,1,1), dark=1., gloss=0., tile=1.):
    """A scanned Poly Haven surface, tiled in metres, with an optional blood map laid over it (uv 'B')."""
    g = G('SC_'+name); d = PH+name+'/'; c = g.mix(1., g.tex(d+'Diffuse.jpg', scale=tile), [t*dark for t in tint], 'MULTIPLY'); r = g.tex(d+'Rough.jpg', scale=tile, data=True) if os.path.exists(d+'Rough.jpg') else .7; n = g.nmap(g.tex(d+'nor_gl.jpg', scale=tile, data=True), 1.)
    if gloss: r = g.math('MULTIPLY', r, 1-gloss)
    return g.done(wet(g, c, r, n, g.tex(blood, 'B', data=True, ext='EXTEND')) if blood else g.bsdf(c, r, n))
@once
def flesh(kind='meat', wetness=1.):
    """meat, gut, fat, bone, stomach."""
    g = G('FL_'+kind); g.rest = kind == 'stomach'; a, b, sc, st, bp = dict(meat=((.17,.010,.008),(.035,.002,.002),34,(1,1,.28),.9), gut=((.36,.10,.075),(.17,.022,.018),16,(1,1,1),.5), fat=((.46,.27,.11),(.20,.03,.016),46,(1,1,1),1.), bone=((.58,.44,.27),(.22,.035,.018),18,(1,1,1),.4), stomach=((.27,.035,.028),(.060,.004,.004),4.5,(1,1,1),.8))[kind]
    n1 = g.noise(sc, 6, stretch=st); n2 = g.noise(sc*.23, 3); c = g.mix(g.step(n1, .36, .64), b, a); c = g.mix(g.step(n2, .50, .70), c, DEEP if kind != 'bone' else (.12,.008,.006))
    v = g.math('ABSOLUTE', g.math('SUBTRACT', g.noise(sc*.33, 2), .5)); c = g.mix(g.math('MULTIPLY', g.step(v, .022, .0), .65 if kind in ('gut','stomach') else 0.), c, (.055,.004,.018)); h = g.math('ADD', n1, g.math('MULTIPLY', g.noise(sc*5, 2), .22))
    return g.done(g.bsdf(c, g.mixf(n1, .10, .34) if kind != 'bone' else .35, g.bump(h, bp, .006 if kind != 'stomach' else .03), .6, coat=wetness))
@once
def pbr(diffuse, normal=None, rough=.85, tint=(1,1,1), gore=True, alpha=False, seed=0., spec=.35, sss=0., amt=0.):
    """MakeHuman skin or cloth, with blood driven by the mesh's 'gore' attribute."""
    g = G('MH_'+os.path.basename(diffuse)); c = g.mix(1., g.tex(diffuse), tint, 'MULTIPLY'); n = g.nmap(g.tex(normal, data=True), 1.) if normal else None
    if sss: n = g.bump(g.noise(900, 2), .12, .0006, n)
    a = g.tex(diffuse, alpha=True) if alpha else None
    if not gore: return g.done(g.bsdf(c, rough, n, spec, alpha=a, sss=sss))
    k = g.math('ADD', g.math('ADD', g.attr('gore'), g.math('MULTIPLY', g.math('SUBTRACT', g.noise(9, 5, stretch=(1,1,.45)), .5), 1.1)), amt); return g.done(wet(g, c, rough, n, k, spec=spec, sss=sss))
@once
def simple(name, col, rough=.5, spec=.5, coat=0., emit=0., metal=0.): g = G(name); return g.done(g.bsdf(col, rough, None, spec, coat, emit=col if emit else None, estr=emit, metal=metal))
def attr(ob, name, vals): a = ob.data.attributes.new(name, 'FLOAT', 'POINT'); a.data.foreach_set('value', np.asarray(vals, np.float32)); return ob
def grid(name, o, u, v, lu, lv, mat, sub=1):
    """A flat wall: origin, unit directions, lengths. UV is in metres, 'B' covers 0..1."""
    o, u, v = map(np.array, (o, u, v)); V = [o, o+u*lu, o+u*lu+v*lv, o+v*lv]; me = bpy.data.meshes.new(name); me.from_pydata([tuple(map(float, x)) for x in V], [], [(0,1,2,3)]); ob = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(ob); a = me.uv_layers.new(name='UV'); b = me.uv_layers.new(name='B')
    for i, (x, y) in enumerate(((0,0),(1,0),(1,1),(0,1))): a.data[i].uv = (x*lu, y*lv); b.data[i].uv = (x, y)
    me.materials.append(mat); return ob
def slab(name, c, s, mat, rot=(0,0,0), bev=.004):
    """A bevelled box with metre UVs."""
    bpy.ops.mesh.primitive_cube_add(size=1); ob = bpy.context.object; ob.name = name; ob.scale = s; ob.location = c; ob.rotation_euler = rot; bpy.context.view_layer.update(); me = ob.data
    for v in me.vertices: v.co = Vector((v.co.x*s[0], v.co.y*s[1], v.co.z*s[2]))
    ob.scale = (1,1,1); me.uv_layers[0].name = 'UV'
    for p in me.polygons:
        ax = max(range(3), key=lambda i: abs(p.normal[i])); i, j = [(1,2),(0,2),(0,1)][ax]
        for l in p.loop_indices: co = me.vertices[me.loops[l].vertex_index].co; me.uv_layers[0].data[l].uv = (co[j]+c[1], co[i]+c[0]) if s[j] > s[i] else (co[i]+c[0], co[j]+c[1])
    me.materials.append(mat)
    if bev: m = ob.modifiers.new('b', 'BEVEL'); m.width = bev; m.segments = 2
    return ob
def prop(name, loc=(0,0,0), rot=(0,0,0), scale=1., size=None):
    """Import a scanned model under one empty; its base sits at loc."""
    if 'io_scene_gltf2' not in bpy.context.preferences.addons: bpy.ops.preferences.addon_enable(module='io_scene_gltf2')
    old = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=f'{PH}{name}/{name}.gltf'); new = [o for o in bpy.data.objects if o not in old]; e = bpy.data.objects.new('P_'+name, None); bpy.context.collection.objects.link(e)
    for o in new:
        if o.parent is None: o.parent = e
    e.location = loc; e.rotation_euler = rot; e.scale = (scale,)*3; e['ph'] = name; return e
def bounds(e): bpy.context.view_layer.update(); P = [o.matrix_world @ Vector(c) for o in e.children_recursive if o.type == 'MESH' for c in o.bound_box]; a = np.array(P); return a.min(0), a.max(0)
def clay_ob(name, clay, h, lo, hi, mats, disp=None, xf=None):
    """Mesh a Clay and split it into material slots by colour id."""
    V, F, m = clay.mesh(h, lo, hi, disp); V = V if xf is None else (np.c_[V, np.ones(len(V))] @ np.asarray(xf).T)[:,:3]; me = bpy.data.meshes.new(name); me.vertices.add(len(V)); me.vertices.foreach_set('co', V.astype(np.float32).ravel()); me.loops.add(len(F)*3); me.loops.foreach_set('vertex_index', F.astype(np.int32).ravel()); me.polygons.add(len(F)); me.polygons.foreach_set('loop_start', np.arange(0, len(F)*3, 3, dtype=np.int32))
    for x in mats: me.materials.append(x)
    me.polygons.foreach_set('material_index', np.clip(np.rint(m[F].mean(1)), 0, len(mats)-1).astype(np.int32)); me.polygons.foreach_set('use_smooth', np.ones(len(F), bool)); me.update(calc_edges=True); ob = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(ob); return ob
# ---------- people ----------
MH = H.AS
def mhm(d):
    t = {}
    for l in open(glob.glob(d+'/*.mhmat')[0], errors='ignore'):
        q = l.split()
        if len(q) > 1 and q[0] in ('diffuseTexture','normalmapTexture'): t[q[0]] = os.path.join(d, q[1])
    return t.get('diffuseTexture'), t.get('normalmapTexture')
@once
def plain_top(d, light=(.60,.58,.54)):
    """Repaint the printed shirt of a MakeHuman outfit as a plain washed-out tee; the jeans stay."""
    import cv2
    a = cv2.imread(d, cv2.IMREAD_UNCHANGED); h, w = a.shape[:2]; yy, xx = np.mgrid[0:h, 0:w]; m = (yy < .405*h) | (xx > .725*w); r = np.random.default_rng(1); n = cv2.GaussianBlur(r.standard_normal((h, w), np.float32), (0,0), .8)*.05+cv2.resize(r.standard_normal((9, 9), np.float32), (w, h), interpolation=cv2.INTER_CUBIC)*.035; m |= (('sportsuit' in d) & (a[..., :3].max(2).astype(int)-a[..., :3].min(2) > 50)); c = np.clip(np.array(light[::-1])[None,None]*(1+n[...,None])*255, 0, 255); a[..., :3][m] = c[m].astype(np.uint8); p = TMP+f'top_{os.getpid()}_{os.path.basename(d)}'; cv2.imwrite(p, a); return p
def person(b, skin, clothes=(), hair=None, keep=None, gore=lambda p: np.zeros(len(p)), eye='grey', skin_tint=(1,1,1), cloth_tint=(1,1,1), hair_tint=(1,1,1), cloudy=True, top=(.60,.58,.54)):
    """keep(rest verts) -> bool mask of what is left of the body. gore(posed verts, rest verts) -> 0..1 blood."""
    out = []; body = [i for i, g in enumerate(b.G) if g == 'body']; hide = set(); parts = []
    for c in clothes: d = MH+'clothes/'+c; V, U, F, FU, hd = b.fit('clothes/'+c); W0, *_ = H.Body.fit(_rest(b), 'clothes/'+c); df, nm = mhm(d); parts.append((c, V, U, F, FU, W0, pbr(plain_top(df, top) if 'casualsuit' in c or 'sportsuit' in c else df, nm, rough=.9, tint=cloth_tint))); hide |= set(hd.tolist())
    F = [b.F[i] for i in body if not any(v in hide for v in b.F[i])]; FU = [b.FU[i] for i in body if not any(v in hide for v in b.F[i])]; parts.append(('skin', b.V, b.U, F, FU, b.rest, pbr(MH+'skins/textures/'+skin, rough=.42, tint=skin_tint, spec=.45, sss=.12)))
    eyep = H.REPO+'eyes/high-poly'; parts.append(('eyes', *b.fit(eyep)[:4], _rest(b).fit(eyep)[0], eye_mat(eye, cloudy))); V = b.fit('teeth/teeth_base'); parts.append(('teeth', *V[:4], _rest(b).fit('teeth/teeth_base')[0], pbr(MH+'teeth/materials/teeth.png', rough=.25, amt=.22, tint=(.8,.7,.5)))); V = b.fit('tongue/tongue01') if os.path.isdir(MH+'tongue/tongue01') else None
    if V: parts.append(('tongue', *V[:4], _rest(b).fit('tongue/tongue01')[0], flesh('meat')))
    if hair: V = b.fit('hair/'+hair); parts.append(('hair', *V[:4], _rest(b).fit('hair/'+hair)[0], pbr(mhm(MH+'hair/'+hair)[0], rough=.45, gore=False, alpha=True, tint=hair_tint)))
    for n, V, U, F, FU, R0, m in parts:
        if keep is not None:
            k = keep(R0); q = [i for i, f in enumerate(F) if all(k[v] for v in f)]; F = [F[i] for i in q]; FU = [FU[i] for i in q]
        if not F: continue
        used = np.unique([v for f in F for v in f]); idx = np.full(len(V), -1); idx[used] = np.arange(len(used)); ob = H.blender_mesh('H_'+n, V[used], [[idx[v] for v in f] for f in F], U, FU, m); attr(ob, 'gore', gore(V[used], R0[used]))
        if n == 'skin': s = ob.modifiers.new('s', 'SUBSURF'); s.levels = s.render_levels = 1
        out.append(ob)
    return out
def _rest(b): r = object.__new__(H.Body); r.__dict__.update(b.__dict__); r.M = None; return r
@once
def eye_mat(c, cloudy): g = G('EYE'); t = g.tex(MH+f'eyes/materials/{c}_eye.png'); return g.done(g.bsdf(g.mix(.45 if cloudy else 0., t, (.55,.50,.45)), .06, None, .7, coat=1.))
