#!/usr/bin/env python3
"""Voice cast: neural TTS (edge-tts) -> trimmed, pitched and processed per character.   usage: voices.py <outdir>"""
import sys, os, asyncio, ssl, json, io, numpy as np, soundfile as sf, subprocess
from pedalboard import Pedalboard, PitchShift, Distortion, Compressor, HighpassFilter, LowpassFilter, LowShelfFilter, HighShelfFilter, Reverb, Chorus, Gain, Delay, PeakFilter, time_stretch
OUT = sys.argv[1] if len(sys.argv) > 1 else '../out/audio'; RAW = OUT + '/raw'; os.makedirs(RAW, exist_ok=True); SR = 48000
# id: (character, text, rate %, semitone offset, max seconds)
V = dict(
 d1=('dino',"It's Santa! He's here!!",15,1,1.9), s1=('santa',"Ho, ho, ho! Merry Christmas!",0,0,2.9), s2=('santa',"Ooh, a milkshake? For me?",5,0,2.6), s3=('santa',"Hurk! What was that?",0,-1,2.2), s4=('evil',"Ho, ho, ho.",-15,0,1.9),
 g1=('grim',"Heh, heh, heh, heh.",-5,0,2.0), s5=('evil',"This one, is mine now.",-20,0,2.3), d2=('dino',"That's my present!!",8,2,1.8), d3=('dino',"Heh, my turn.",5,-1,1.2), d4=('dino',"Tiny. Arm.",-15,0,1.9), d5=('dino',"Gatling!!",-35,3,1.4),
 a1=('evil',"Naughty sack!",-12,0,1.5), s6=('evil',"Presents, for the naughty!",-15,0,2.2), a2=('evil',"Peppermint guillotine!",-15,0,1.9), d6=('dino',"The mountain?!",-20,2,1.5), s7=('evil',"You've been very naughty this year.",-16,0,2.4), a3=('evil',"Coal meteor rain!",-12,-1,2.2),
 d7=('dino',"That's a lot of coal.",5,-1,1.5), d8=('dino',"Aaaaaaah!",-25,3,1.9), s8=('evil',"Is that all?",-28,0,1.4), s9=('evil',"Silent. Night.",-20,-1,1.9), s10=('evil',"Give up, kid. Christmas, is over.",-8,0,3.4), d9=('dino',"I waited all year for that!!",2,2,2.1), d10=('dino',"Chomp!",20,0,.8),
 d11=('dino',"Gigant dino fist!!",-12,2,2.3), s11=('evil',"You want it? Come and get it!",-8,0,2.3), a4=('evil',"Silent night, breaker!",-15,-1,2.0), d12=('dino',"Raaaaah!",-25,2,2.3), s12=('weak',"Kid? Help me.",-10,0,1.9), d13=('dino',"Santa! Hang on!!",12,1,1.8), s13=('weak',"What a terrible milkshake.",-15,0,1.9),
 g2=('titan',"Heh, heh, heh, heh.",-15,0,2.4), s14=('santa',"Got one more punch in you, kid?",12,0,1.45), d14=('dino',"Always.",0,-1,.8), d15=('dino',"Merry Christmas! Fist!!",5,2,2.6), s15=('santa',"Merry Christmas! Fist!!",5,1,2.6), g3=('titan',"Nooooooo!",-35,0,3.2),
 d16=('dino',"Heh heh! Ha ha ha ha!",0,1,2.4), s16=('santa',"Ho ho ho ho ho!",-20,0,2.4), s17=('santa',"I believe this is yours, champ.",-22,0,2.6), d17=('dino',"Tiny mittens?",-5,0,1.2), d18=('dino',"They fit!!",-25,3,1.4), g4=('grim',"Next year.",-45,0,1.8))
SCREAM = ('d8', 'd12', 'g3', 'd5')   # held notes: stretched to fill the shot
CAST = dict(dino=('en-US-AnaNeural',12), santa=('en-US-RogerNeural',-12), evil=('en-US-RogerNeural',-20), weak=('en-US-RogerNeural',-14), grim=('en-US-EricNeural',-30), titan=('en-US-EricNeural',-30))
async def fetch():
    import edge_tts, edge_tts.communicate as c
    ca = os.environ.get('SSL_CERT_FILE'); c.SSL_CTX = ssl.create_default_context(cafile=ca) if ca else c.SSL_CTX; sem = asyncio.Semaphore(4)
    async def one(k, who, text, rate):
        voice, hz = CAST[who]; f = f'{RAW}/{k}.mp3'; tag = json.dumps([voice, hz, text, rate])
        if os.path.exists(f + '.tag') and open(f + '.tag').read() == tag: return
        async with sem:
            for a in range(4):
                try: await edge_tts.Communicate(text, voice, pitch=f'{hz:+d}Hz', rate=f'{rate:+d}%', volume='+0%').save(f); open(f + '.tag', 'w').write(tag); return
                except Exception as e:
                    if a == 3: raise
                    await asyncio.sleep(1 + a)
    await asyncio.gather(*[one(k, v[0], v[1], v[2]) for k, v in V.items()])
def shift(x, st): return Pedalboard([PitchShift(st)])(x.astype(np.float32), SR) if st else x
def fx(x, *p): return Pedalboard(list(p))(x.astype(np.float32), SR)
def shape(who, x, st, loud):
    x = fx(x, HighpassFilter(70)); x = x / (np.abs(x).max() + 1e-9) * .8
    if who == 'dino': x = shift(x, 1.0 + st * .8); x = fx(x, PeakFilter(2800, 3, .8), Gain(9 if loud else 2), Distortion(10 if loud else 3), Compressor(-20, 4, 2, 80), HighShelfFilter(7000, -2))
    elif who in ('santa', 'weak'): x = shift(x, -2.2 + st); x = fx(x, LowShelfFilter(180, 4), PeakFilter(1800, 2, .8), Gain(4 if who == 'santa' else -2), Distortion(4), Compressor(-20, 3, 3, 100)); 
    elif who == 'evil':
        a = shift(x, -4.5 + st); b = shift(x, -12 + st); c = shift(x, -3.6 + st); L = min(map(len, (a, b, c))); t = np.arange(L) / SR; b = fx(b, LowpassFilter(1800), Distortion(16)); ring = 1 + .35 * np.sin(2 * np.pi * 47 * t)
        x = a[:L] * ring + .75 * b[:L] + .35 * np.roll(c[:L], int(.018 * SR)); x = fx(x, Gain(3), Distortion(9), HighpassFilter(75), LowShelfFilter(200, -3), PeakFilter(2300, 7, .7), Compressor(-20, 4, 2, 90)); x = np.concatenate([x, np.zeros(int(.7 * SR))]); x = fx(x, Reverb(.62, .5, .22, .9, 1))
    else:
        k = -6 if who == 'grim' else -9; a = shift(x, k + st); b = shift(x, k - 7 + st); L = min(len(a), len(b)); x = a[:L] + .8 * fx(b[:L], LowpassFilter(1400), Distortion(14)); x = fx(x, HighpassFilter(48), LowShelfFilter(150, -1), PeakFilter(1900, 7, .7), Distortion(8), Compressor(-22, 4, 3, 120))
        x = np.concatenate([x, np.zeros(int((1.6 if who == 'titan' else .8) * SR))]); x = fx(x, Reverb(.92 if who == 'titan' else .6, .4, .34 if who == 'titan' else .2, .85, 1))
    return x
def trim(x, thr=.02):
    e = np.convolve(np.abs(x), np.ones(480) / 480, 'same'); i = np.where(e > thr * e.max())[0]; a, b = max(0, i[0] - 400), min(len(x), i[-1] + 1600); y = x[a:b].copy(); y[-800:] *= np.linspace(1, 0, 800); return y
def f0(x):
    from numpy.fft import rfft, irfft
    s = x[int(len(x) * .1):int(len(x) * .1) + SR]; best = []
    for i in range(0, len(s) - 4096, 2048):
        w = s[i:i + 4096] * np.hanning(4096)
        if np.sqrt((w ** 2).mean()) < .02: continue
        ac = irfft(np.abs(rfft(w, 16384)) ** 2)[:1200]; lo = SR // 700; p = lo + ac[lo:].argmax(); best.append(SR / p)
    return np.median(best) if best else 0
def build(k):
    who, text, rate, st, mx = V[k]; w = f'{RAW}/{k}.wav'; subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', f'{RAW}/{k}.mp3', '-ar', str(SR), '-ac', '1', w], check=True); x, _ = sf.read(w, dtype='float32'); x = trim(x); d = len(x) / SR; sp = 1
    if d > mx: sp = min(1.6, d / mx); y = subprocess.run(['ffmpeg', '-loglevel', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-af', f'atempo={sp:.4f}', '-f', 'f32le', '-'], input=x.tobytes(), capture_output=True, check=True).stdout; x = np.frombuffer(y, 'f4').copy()
    if k in SCREAM: x = time_stretch(x, SR, len(x) / SR / (mx * .92), high_quality=True).ravel() if hasattr(x, 'ravel') else x
    dry = len(x) / SR; x = shape(who, x, st, '!!' in text or 'aaa' in text.lower()); x = x / np.abs(x).max() * .9; sf.write(f'{OUT}/v_{k}.wav', x.astype('f4'), SR, subtype='FLOAT'); return f'{k:4}{who:6} src {d:4.2f}s x{sp:4.2f} -> {dry:4.2f}/{mx}s  f0 {f0(x):4.0f} Hz'
if __name__ == '__main__':
    asyncio.run(fetch())
    for k in V if len(sys.argv) < 3 else sys.argv[2].split(','): print(build(k))
