"""Everything is timed from the voices. Pauses between sentences are set here, not by the speech engine."""
import json, os, re
RAW = json.load(open(os.path.join(os.environ.get('MOSS_WORK', '.'), 'tts', 'words.json')))
#        911   I don't know  Unit 12     how   Two No One   alive   Ma'am  see   eating  two feet  nobody  light  Oh God   where   dark
PAUSE = [[.10], [.36,.34,.42], [.34,.34], [], [.95,1.00], [.32], [.28], [], [.20], [], [], [], [.42], [.26], [.42,.46]]
GAP   = [.50, .62, .38, .52, .62, .45, 1.95, .50, 2.35, .40, .85, .62, 1.80, .62, .50]
W, SPLICE = [], []
for x, ps in zip(RAW, PAUSE):
    ends = [k for k, tok in enumerate([q for q in x['text'].split() if re.search(r'\w', q)][:-1]) if re.search(r'[.?!]$', tok)]; out, sp, src, sh, j = [], [], 0., 0., 0
    for k, (a, d, w) in enumerate(x['words']):
        out.append([round(a-sh, 3), d, w])
        if k in ends and j < len(ps): e = a+d+.13; n = x['words'][k+1][0]-.05; sp.append((src, e, src-sh)); want = e-.13+ps[j]-.05; sh2 = sh+(n-want); src = n; sh = sh2; j += 1
    sp.append((src, 99., src-sh)); W.append(dict(text=x['text'], words=out)); SPLICE.append(sp)
LEN = [x['words'][-1][0]+x['words'][-1][1] for x in W]; LINE = []; _t = .12
for l, g in zip(LEN, GAP): LINE.append(round(_t, 3)); _t += l+g
SPEECH_END = LINE[-1]+LEN[-1]; END = round(SPEECH_END+.55, 3)
def find(i, w, k=0): return [LINE[i]+x[0] for x in W[i]['words'] if x[2].lower().startswith(w)][k]
def end(i): return LINE[i]+LEN[i]
KNOCK = [end(6)+.42+k*.40 for k in range(3)]; TURN = end(8)+.35; DARK = LINE[9]-.52; BACK = LINE[9]-.24; GRIN = find(12,'she')-.15; LUNGE = end(12)+.62; BITE = LUNGE+.42; WAKE = end(13)+.18
cuts = [('c01_wet', 0), ('c01b_deep', LINE[1]-.12), ('c02_walls', find(1,'and')-.22), ('c03_hall', LINE[2]-.32), ('c04_two', LINE[4]-.30), ('c05_door', LINE[5]-.22), ('c06_room', KNOCK[2]+.62), ('c07_turn', TURN-.45), ('c08_close', BACK), ('c09_belly', LINE[11]-.42), ('c10_grin', find(12,'oh')+.62), ('c11_inside', BITE)]
SHOTS = [(n, round(a, 3), round(b, 3)) for (n, a), b in zip(cuts, [c[1] for c in cuts[1:]]+[END])]; FPS = 24
if __name__ == '__main__':
    print('total', round(END, 2)); [print(f'{n:12s} {a:6.2f} {b:6.2f}  {b-a:5.2f}s') for n, a, b in SHOTS]; [print(f'{i:2d} {LINE[i]:6.2f} {end(i):6.2f} {x["text"]}') for i, x in enumerate(W)]
