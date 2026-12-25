"""Turns word timings into the cut. Shot = (name, start, end); LINE[i] = start time of narration line i."""
import json, os
W = json.load(open(os.path.join(os.environ.get('MOSS_WORK', '.'), 'tts', 'words.json')))
LEN = [x['words'][-1][0] + x['words'][-1][1] for x in W]
GAP = [.45, .40, .50, .45, .30, .40, .58, .75, .35, .75, .45, .95, .55, 0]   # pause after each line
LINE = []; _t = .30
for l, g in zip(LEN, GAP): LINE.append(round(_t, 3)); _t += l + g
SPEECH_END = LINE[13] + LEN[13]
def word(i, k): return LINE[i] + W[i]['words'][k][0]
def find(i, w): return next(LINE[i] + x[0] for x in W[i]['words'] if x[2].lower().startswith(w))
KNOCK = find(9, 'knock') - .95                                # three knocks land just before the word
cuts = [('s01_hook', 0), ('s02_pip', LINE[1]-.2), ('s03_gone', LINE[2]-.2), ('s04_yellow', LINE[3]-.2), ('s05_rosie', LINE[4]-.2), ('s06_red', LINE[5]-.15),
        ('s07_row', LINE[6]-.15), ('s08_field', LINE[7]-.03), ('s09_cups', LINE[8]-.3), ('s10_knock', LINE[9]-.15), ('s11_door', LINE[10]-.35), ('s12_smile', LINE[11]-.3),
        ('s13_under', LINE[12]-.6), ('s14_white', SPEECH_END+1.15)]
END = SPEECH_END + 1.15 + 1.9
SHOTS = [(n, round(a, 3), round(b, 3)) for (n, a), b in zip(cuts, [c[1] for c in cuts[1:]] + [END])]
FPS = 24
if __name__ == '__main__':
    print('total', round(END, 2)); [print(f'{n:10s} {a:6.2f} {b:6.2f}  {b-a:5.2f}s') for n, a, b in SHOTS]; print('knock', round(KNOCK, 2))
