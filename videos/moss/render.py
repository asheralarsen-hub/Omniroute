"""render.py <outdir> <shot> [--still t1,t2] [--size WxH] [--spp N] [--fps N]: renders a shot, resuming where it left off."""
import sys, os, time, argparse; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
p = argparse.ArgumentParser(); p.add_argument('out'); p.add_argument('shot'); p.add_argument('--still'); p.add_argument('--size', default='540x960'); p.add_argument('--spp', type=int, default=8); p.add_argument('--fps', type=int, default=12); p.add_argument('--threads', type=int, default=0); A = p.parse_args()
from shots import *
w, h = map(int, A.size.split('x')); s = reset(w, h, A.spp, 4); s.cycles.adaptive_threshold = .1; s.cycles.denoising_prefilter = 'FAST'; s.cycles.denoising_quality = 'BALANCED'
if A.threads: s.render.threads_mode = 'FIXED'; s.render.threads = A.threads
at = SHOT[A.shot](); a, b = S[A.shot]
s.cycles.use_light_tree = False       # few real lights per set, so sampling them all is cheaper and cleaner
for n_, m_ in MATS.items():           # glowing dust, clouds and sparks are seen by the camera but never sampled as lamps
    if n_.startswith(('Mote', 'Cloud', 'Glint', 'BS', 'Smoke')): m_.cycles.emission_sampling = 'NONE'
os.makedirs(A.out, exist_ok=True)
if A.still: times = [(f'{A.shot}_{k}', a+float(k)*(b-a)) for k in A.still.split(',')]
else: times = [(f'{i:05d}', i/A.fps) for i in range(math.ceil(a*A.fps-1e-6), math.ceil(b*A.fps-1e-6))]
for n, T in times:
    f = f'{A.out}/{n}.png'
    if os.path.exists(f) and not A.still: continue
    t0 = time.time(); at(T); render(f+'.tmp.png'); os.replace(f+'.tmp.png', f); print('FRAME', A.shot, n, round(time.time()-t0, 1), flush=True)
print('SHOTDONE', A.shot, flush=True)
