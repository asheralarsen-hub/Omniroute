import json, os
W = json.load(open(os.path.join(os.environ.get('MOSS_WORK', '.'), 'tts', 'words.json')))
LEN = [x['words'][-1][0]+x['words'][-1][1] for x in W]; GAP = [.50, .45, .45, .50, .55, 1.15, .60, .30, .75, .45, 0]; LINE = []; _t = .55
for l, g in zip(LEN, GAP): LINE.append(round(_t, 3)); _t += l+g
SPEECH_END = LINE[-1]+LEN[-1]; END = SPEECH_END+1.35
def find(i, w): return next(LINE[i]+x[0] for x in W[i]['words'] if x[2].lower().startswith(w))
FLOOR = [LINE[5]+LEN[5]+.16+k*.27 for k in range(3)]; LAST = [SPEECH_END+.22+k*.26 for k in range(3)]     # the two sets of three knocks
cuts = [('r01_invite', 0), ('r02_tea', LINE[1]-.2), ('r03_portraits', LINE[2]-.2), ('r04_window', LINE[3]-.2), ('r05_chairs', LINE[4]-.2), ('r06_floor', LINE[5]-.2), ('r07_listen', LINE[6]-.15), ('r08_below', LINE[7]-.15), ('r09_knock', LINE[9]-.3)]
SHOTS = [(n, round(a, 3), round(b, 3)) for (n, a), b in zip(cuts, [c[1] for c in cuts[1:]]+[END])]; FPS = 24
if __name__ == '__main__': print('total', round(END, 2)); [print(f'{n:14s} {a:6.2f} {b:6.2f}  {b-a:5.2f}s') for n, a, b in SHOTS]
