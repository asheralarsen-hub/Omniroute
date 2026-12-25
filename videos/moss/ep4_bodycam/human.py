"""Realistic people from the open MakeHuman base mesh: shape, pose with a skeleton, dress, and hand to Blender.
Set MH_REPO to a clone of makehumancommunity/makehuman and MH_ASSETS to the 1.2 base assets (skins, clothes, hair, teeth)."""
import os, json, math, functools, numpy as np
REPO = os.environ.get('MH_REPO', '/home/user/makehumancommunity/makehuman')+'/makehuman/data/'; AS = os.environ['MH_ASSETS']+'/'
def load_obj(p):
    V, U, F, FU, G, g = [], [], [], [], [], ''
    for l in open(p, errors='ignore'):
        s = l.split()
        if not s: continue
        if s[0] == 'v': V.append([float(x) for x in s[1:4]])
        elif s[0] == 'vt': U.append([float(x) for x in s[1:3]])
        elif s[0] == 'g': g = s[1] if len(s) > 1 else ''
        elif s[0] == 'f': q = [x.split('/') for x in s[1:]]; F.append([int(x[0])-1 for x in q]); FU.append([int(x[1])-1 if len(x) > 1 and x[1] else 0 for x in q]); G.append(g)
    return np.array(V), np.array(U), F, FU, np.array(G)
@functools.lru_cache(None)
def base(): return load_obj(REPO+'3dobjs/base.obj')
def target(name):
    i, d = [], []
    for l in open(REPO+'targets/'+name+'.target', errors='ignore'):
        s = l.split()
        if len(s) == 4 and s[0][0] != '#': i.append(int(s[0])); d.append([float(x) for x in s[1:]])
    return np.array(i, int), np.array(d).reshape(-1, 3)
@functools.lru_cache(None)
def rig(): return json.load(open(REPO+'rigs/default.mhskel')), json.load(open(REPO+'rigs/default_weights.mhw'))['weights']
def rot(axis, a):
    x, y, z = np.array(axis, float)/np.linalg.norm(axis); c, s = math.cos(a), math.sin(a); C = 1-c
    return np.array([[c+x*x*C,x*y*C-z*s,x*z*C+y*s],[y*x*C+z*s,c+y*y*C,y*z*C-x*s],[z*x*C-y*s,z*y*C+x*s,c+z*z*C]])
class Body:
    """targets: {name: weight}. Units become metres, z up, facing -y, feet on the ground."""
    def __init__(s, targets):
        V, s.U, s.F, s.FU, s.G = base(); V = V.copy()
        for n, w in targets.items(): i, d = target(n); V[i] += d*w
        s.V = np.stack([V[:,0], -V[:,2], V[:,1]], 1)*.1; s.V[:,2] -= s.V[s.verts('body')][:,2].min(); s.rest = s.V.copy(); k, w = rig(); s.k = k
        s.bones = k['bones']; s.names = list(s.bones); s.J = {b: (s.rest[k['joints'][q['head']]].mean(0), s.rest[k['joints'][q['tail']]].mean(0)) for b, q in s.bones.items()}
        s.W = np.zeros((len(V), len(s.names)), np.float32)
        for j, b in enumerate(s.names):
            if b in w and w[b]: a = np.array(w[b]); s.W[a[:,0].astype(int), j] = a[:,1]
        t = s.W.sum(1, keepdims=True); s.W = np.where(t > 0, s.W/np.maximum(t, 1e-9), 0); s.W[t[:,0] == 0, s.names.index('root')] = 1; s.M = None
    def verts(s, *groups): return np.unique([v for f, g in zip(s.F, s.G) if g in groups for v in f])
    def pose(s, P):
        """P: {bone: [(axis, degrees), ...]} in world axes at rest; children follow."""
        M = {}
        def get(b):
            if b in M: return M[b]
            q = s.bones[b]; par = get(q['parent']) if q['parent'] else np.eye(4); A = np.eye(4)
            for ax, d in P.get(b, ()): R = np.eye(4); R[:3,:3] = rot(ax, math.radians(d)); A = R @ A
            h = s.J[b][0]; T, T2 = np.eye(4), np.eye(4); T[:3,3] = h; T2[:3,3] = -h; M[b] = par @ T @ A @ T2; return M[b]
        s.M = np.stack([get(b) for b in s.names]); s.V = s.skin(s.rest, s.W); return s
    def at(s, b, tail=False): p = s.J[b][1 if tail else 0]; return (s.M[s.names.index(b)] @ np.r_[p, 1])[:3] if s.M is not None else p
    def skin(s, V, W):
        if s.M is None: return V.copy()
        H = np.c_[V, np.ones(len(V))]; out = np.zeros((len(V), 3))
        for j in np.nonzero(W.sum(0) > 0)[0]: out += W[:,j:j+1]*(H @ s.M[j].T)[:,:3]
        return out
    def fit(s, path):
        """A proxy (clothes, hair, teeth) fitted at rest, then skinned with interpolated weights. Returns verts, uvs, faces, uv faces, hidden body verts."""
        n = path.rstrip('/').split('/')[-1]; d = (path if path[0] == '/' else AS+path).rstrip('/')+'/'; sc = {}; rows = []; mode = ''; hide = []; ob = n+'.obj'
        for l in open(d+n+'.mhclo', errors='ignore'):
            q = l.split()
            if not q or q[0][0] == '#': continue
            if q[0] == 'obj_file': ob = q[1]
            elif q[0] in ('x_scale','y_scale','z_scale'): sc[q[0][0]] = (int(q[1]), int(q[2]), float(q[3]))
            elif q[0] == 'verts': mode = 'v'
            elif q[0] == 'delete_verts': mode = 'd'
            elif q[0][0].isdigit() and mode == 'v': rows.append(q)
            elif mode == 'd':
                k = 0; q = [x for x in q]
                while k < len(q):
                    if k+2 < len(q) and q[k+1] == '-': hide += range(int(q[k]), int(q[k+2])+1); k += 3
                    elif q[k].isdigit(): hide.append(int(q[k])); k += 1
                    else: k += 1
            elif q[0] in ('delete_verts',): mode = 'd'
        R = s.rest; S = np.ones(3)      # source axes are x, y up, z forward
        for c, i, ax in (('x',0,0),('y',1,2),('z',2,1)):
            if c in sc: a, b, den = sc[c]; S[i] = abs(R[a,ax]-R[b,ax])*10/den
        V = np.zeros((len(rows), 3)); W = np.zeros((len(rows), s.W.shape[1]), np.float32)
        for r, q in enumerate(rows):
            if len(q) == 1: V[r] = R[int(q[0])]; W[r] = s.W[int(q[0])]
            else:
                i = [int(x) for x in q[:3]]; w = np.array([float(x) for x in q[3:6]]); o = np.array([float(x) for x in q[6:9]] if len(q) >= 9 else [0,0,0])*S*.1; V[r] = w @ R[i]+np.array([o[0], -o[2], o[1]]); W[r] = np.clip(w, 0, None) @ s.W[i]
        W /= np.maximum(W.sum(1, keepdims=True), 1e-6); _, U, F, FU, _ = load_obj(d+ob); return s.skin(V, W), U, F, FU, np.array(hide, int)
def blender_mesh(name, V, F, U=None, FU=None, mat=None, smooth=True):
    import bpy
    me = bpy.data.meshes.new(name); me.from_pydata(np.asarray(V).tolist(), [], [list(f) for f in F]); me.validate(); ob = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(ob)
    if U is not None and FU is not None and sum(len(f) for f in FU) == len(me.loops): lay = me.uv_layers.new(name='UV'); lay.data.foreach_set('uv', np.array([U[i] for f in FU for i in f], np.float32).ravel())
    if mat: me.materials.append(mat)
    if smooth: me.polygons.foreach_set('use_smooth', [True]*len(me.polygons))
    me.update(); return ob
MALE = lambda age='old', m='averagemuscle', w='averageweight': {f'macrodetails/caucasian-male-{age}': 1, f'macrodetails/universal-male-{age}-{m}-{w}': 1}
FEMALE = lambda age='young', m='averagemuscle', w='averageweight': {f'macrodetails/caucasian-female-{age}': 1, f'macrodetails/universal-female-{age}-{m}-{w}': 1}
