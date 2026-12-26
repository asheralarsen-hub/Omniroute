#!/usr/bin/env python3
"""Level report: per-shot bus loudness, and how far each spoken line sits above everything else.   usage: check.py <mix.wav> <cues.json>"""
import sys, json, numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt
M, C = sys.argv[1:3]; J = json.load(open(C)); B = {k: sf.read(M.replace('.wav', f'_{k}.wav'), dtype='float32')[0] for k in ('music', 'sfx', 'voice')}; B['MIX'] = sf.read(M, dtype='float32')[0]; SR = 48000
r = lambda x: 20 * np.log10(np.sqrt((x ** 2).mean()) + 1e-6)
print('shot'.ljust(11), *[k.rjust(7) for k in B])
for n, d, s in J['shots']: print(n.ljust(11), *[f'{r(x[int(s * SR):int((s + d) * SR)]):7.1f}' for x in B.values()])
sos = butter(4, (300, 5000), 'band', fs=SR, output='sos'); F = {k: sosfilt(sos, x, axis=0) for k, x in B.items() if k != 'MIX'}; low = []
for k, a, b in json.load(open(M.replace('.wav', '_voices.json'))):
    i, j = int(a * SR), int(min(b, a + 3) * SR); sn = r(F['voice'][i:j]) - r(F['music'][i:j] + F['sfx'][i:j]); low.append((round(float(sn), 1), k))
print('voice above bed, 300-5000 Hz (dB):', sorted(low))
