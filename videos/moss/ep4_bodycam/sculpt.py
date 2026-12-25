"""A small sculpting kit: smooth-blended shapes evaluated on a grid, turned into a mesh with per-vertex colour ids."""
import math, numpy as np, numba as nb
from skimage.measure import marching_cubes
@nb.njit(parallel=True, fastmath=True, cache=True)
def _field(P, X, Y, Z, D, M):
    nx, ny, nz = len(X), len(Y), len(Z)
    for i in nb.prange(nx):
        for j in range(ny):
            for l in range(nz):
                x, y, z = X[i], Y[j], Z[l]; d = 1e3; m = 0.
                for q in range(P.shape[0]):
                    p = P[q]; t = p[0]
                    if t == 0:          # capsule with two radii
                        ax, ay, az = x-p[1], y-p[2], z-p[3]; bx, by, bz = p[4]-p[1], p[5]-p[2], p[6]-p[3]; h = (ax*bx+ay*by+az*bz)/(bx*bx+by*by+bz*bz+1e-12); h = min(1., max(0., h)); ux, uy, uz = ax-h*bx, ay-h*by, az-h*bz; e = math.sqrt(ux*ux+uy*uy+uz*uz)-(p[7]+(p[8]-p[7])*h)
                    else:               # ellipsoid (1) or rounded box (2), rotated
                        a, b, c = x-p[1], y-p[2], z-p[3]; u = p[9]*a+p[10]*b+p[11]*c; v = p[12]*a+p[13]*b+p[14]*c; w = p[15]*a+p[16]*b+p[17]*c
                        if t == 1:
                            k0 = math.sqrt((u/p[4])**2+(v/p[5])**2+(w/p[6])**2); k1 = math.sqrt((u/p[4]**2)**2+(v/p[5]**2)**2+(w/p[6]**2)**2); e = k0*(k0-1)/k1 if k1 > 1e-9 else -min(p[4],p[5],p[6])
                        else:
                            r = p[7]; qx, qy, qz = abs(u)-p[4]+r, abs(v)-p[5]+r, abs(w)-p[6]+r; e = math.sqrt(max(qx,0.)**2+max(qy,0.)**2+max(qz,0.)**2)+min(max(qx,max(qy,qz)),0.)-r
                    k = p[18]; op = p[20]
                    if op == 0:
                        if k > 1e-6: h = min(1., max(0., .5+.5*(d-e)/k)); d = d*(1-h)+e*h-k*h*(1-h); m = m*(1-h)+p[19]*h
                        elif e < d: d = e; m = p[19]
                    else:               # carve; the cut surface takes the carving colour
                        f = -e; h = min(1., max(0., .5+.5*(f-d)/max(k,1e-6))); g = d*(1-h)+f*h+k*h*(1-h)
                        if p[19] >= 0: m = m*(1-h)+p[19]*h
                        d = g
                D[i,j,l] = d; M[i,j,l] = m
def euler(rx=0, ry=0, rz=0):
    cx, sx, cy, sy, cz, sz = math.cos(rx), math.sin(rx), math.cos(ry), math.sin(ry), math.cos(rz), math.sin(rz)
    return np.array([[cz,-sz,0],[sz,cz,0],[0,0,1]]) @ np.array([[cy,0,sy],[0,1,0],[-sy,0,cy]]) @ np.array([[1,0,0],[0,cx,-sx],[0,sx,cx]])
class Clay:
    def __init__(s): s.p = []
    def cap(s, a, b, ra, rb=None, k=0., m=0., cut=False): q = np.zeros(21); q[1:4] = a; q[4:7] = b; q[7] = ra; q[8] = ra if rb is None else rb; q[18:21] = k, m, cut; s.p.append(q); return s
    def ell(s, c, r, rot=(0,0,0), k=0., m=0., cut=False): q = np.zeros(21); q[0] = 1; q[1:4] = c; q[4:7] = r; q[9:18] = euler(*rot).T.ravel(); q[18:21] = k, m, cut; s.p.append(q); return s
    def box(s, c, r, rot=(0,0,0), rnd=.01, k=0., m=0., cut=False): q = np.zeros(21); q[0] = 2; q[1:4] = c; q[4:7] = r; q[7] = rnd; q[9:18] = euler(*rot).T.ravel(); q[18:21] = k, m, cut; s.p.append(q); return s
    def tube(s, pts, r0, r1=None, k=0., m=0., cut=False):
        r1 = r0 if r1 is None else r1; n = len(pts)-1
        for i in range(n): s.cap(pts[i], pts[i+1], r0+(r1-r0)*i/n, r0+(r1-r0)*(i+1)/n, k, m, cut)
        return s
    def mesh(s, h, lo, hi, disp=None):
        """disp(x,y,z,m) adds signed surface relief in metres before meshing."""
        ax = [np.arange(a, b+h, h) for a, b in zip(lo, hi)]; D = np.empty([len(a) for a in ax], np.float32); M = np.empty_like(D); _field(np.array(s.p), *ax, D, M)
        if disp is not None: near = np.abs(D) < 4*h+.03; i, j, l = np.nonzero(near); D[near] -= disp(ax[0][i], ax[1][j], ax[2][l], M[near])
        V, F, _, _ = marching_cubes(D, 0, spacing=(h,h,h), allow_degenerate=False); g = np.clip((V/h).round().astype(int), 0, np.array(D.shape)-1); m = M[g[:,0], g[:,1], g[:,2]]; return V+np.array(lo), F[:,::-1], m
# ---------- cheap 3D noise for relief ----------
@nb.njit(parallel=True, fastmath=True, cache=True)
def _vn(x, y, z, seed):
    o = np.empty(len(x), np.float32)
    def _h(i, j, k): n = (i*374761393+j*668265263+k*2147483647+seed*144269) & 0x7fffffff; n = ((n ^ (n >> 13))*1274126177) & 0x7fffffff; return ((n ^ (n >> 16)) & 0xffff)/65535.
    for q in nb.prange(len(x)):
        i, j, k = math.floor(x[q]), math.floor(y[q]), math.floor(z[q]); a, b, c = x[q]-i, y[q]-j, z[q]-k; a, b, c = a*a*(3-2*a), b*b*(3-2*b), c*c*(3-2*c); r = 0.
        for di in (0,1):
            for dj in (0,1):
                for dk in (0,1): r += _h(i+di, j+dj, k+dk)*(a if di else 1-a)*(b if dj else 1-b)*(c if dk else 1-c)
        o[q] = r
    return o
def noise(x, y, z, f=1., oct=4, seed=0): return sum(_vn(np.asarray(x*f*2**i, np.float64), np.asarray(y*f*2**i, np.float64), np.asarray(z*f*2**i, np.float64), seed+i)*.5**i for i in range(oct))/sum(.5**i for i in range(oct))-.5
@nb.njit(parallel=True, fastmath=True, cache=True)
def cells(x, y, z, seed=0):
    """Distance to nearest and second nearest jittered cell centre: scales, pebbled hide."""
    a = np.empty(len(x), np.float32); b = np.empty(len(x), np.float32)
    for q in nb.prange(len(x)):
        i, j, k = math.floor(x[q]), math.floor(y[q]), math.floor(z[q]); d1 = 9.; d2 = 9.
        for di in range(-1,2):
            for dj in range(-1,2):
                for dk in range(-1,2):
                    n = ((i+di)*374761393+(j+dj)*668265263+(k+dk)*2147483647+seed*7919) & 0x7fffffff; n = ((n ^ (n >> 13))*1274126177) & 0x7fffffff; u = (n & 1023)/1023.; v = ((n >> 10) & 1023)/1023.; w = ((n >> 20) & 1023)/1023.
                    e = (i+di+u-x[q])**2+(j+dj+v-y[q])**2+(k+dk+w-z[q])**2
                    if e < d1: d2 = d1; d1 = e
                    elif e < d2: d2 = e
        a[q] = math.sqrt(d1); b[q] = math.sqrt(d2)
    return a, b
