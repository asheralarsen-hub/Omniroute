import timeline as TL
FONT, SIZE = 'zilla.ttf', 108
TXT = lambda w: w
CLR = dict(pip='#f2d23a', yellow='#f2d23a', rosie='#e8584e', red='#e8584e', blue='#6fa8ea', peach='#f0a878', plum='#b48ae0', never='#ff5a48', go='#ff5a48')
COLOR = lambda i, now: '#f3e9dc' if i != 10 else '#f6dfe2'
Y = lambda i, t: 1455 if i == 11 else 1330
LOOK = {'*': (1.20, 1.12, 1.05), 's01_hook': (1.10, 1.10, 1.30), 's02_pip': (1.02, 1.12, 1.12), 's03_gone': (.92, 1.05, 1.0), 's09_cups': (1.08, 1.10, 1.0), 's12_smile': (1.10, 1.10, 1.0), 's13_under': (1.12, 1.10, 1.16), 's11_door': (1.18, 1.08, 1.03)}
SHAKES = [(TL.SPEECH_END-.10, 9)]
_w = TL.SHOTS[-1][1]; BLACK = [(_w-.20, _w)]
_l = TL.find(0,'leaves')
HOLD, RATES, JUMPS = (), {}, [.62, .80, _l+.62]          # shots never blended, per-shot frame rates, moments never blended across
post = lambda x, t, n, name: x
