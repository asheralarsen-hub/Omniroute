import json, os
W = json.load(open(os.path.join(os.environ.get('MOSS_WORK', '.'), 'tts', 'words.json')))
LEN = [x['words'][-1][0]+x['words'][-1][1] for x in W]; GAP = [.55, .60, .50, .55, .60, 1.05, .50, .35, .90, .70, 1.45, 0]; LINE = []; _t = .50
for l, g in zip(LEN, GAP): LINE.append(round(_t, 3)); _t += l+g
SPEECH_END = LINE[-1]+LEN[-1]; END = SPEECH_END+1.45
def find(i, w): return next(LINE[i]+x[0] for x in W[i]['words'] if x[2].lower().startswith(w))
KNOCK = [LINE[10]+LEN[10]+.32+k*.30 for k in range(3)]; TEASE = .42
cuts = [('c01_hook', 0), ('c02_night1', LINE[1]-.2), ('c03_night2', LINE[2]-.2), ('c04_night3', LINE[3]-.2), ('c05_night4', LINE[4]-.2), ('c06_night5', LINE[5]-.2), ('c07_house', LINE[6]-.2), ('c08_yard', LINE[9]-.25), ('c09_door', LINE[10]-.3)]
SHOTS = [(n, round(a, 3), round(b, 3)) for (n, a), b in zip(cuts, [c[1] for c in cuts[1:]]+[END])]; FPS = 24
if __name__ == '__main__': print('total', round(END, 2)); [print(f'{n:14s} {a:6.2f} {b:6.2f}  {b-a:5.2f}s') for n, a, b in SHOTS]
