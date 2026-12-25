import sys, time, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
out, which = sys.argv[1], sys.argv[2]
if which == 'photo':
    s = reset(517, 536, 24); s.view_settings.view_transform = 'Standard'; s.view_settings.look = 'None'
    sky([(0,'#6fcfae'),(1,'#8fe3c0')], strength=.75); sun((-.45,.55,-.8), (1,.97,.9), 2.6, 1)
    box('Floor', (30,30,.1), mat('F', '#5cc7ac'), None, (0,0,-.05)); m = Moss(); m.pose(0)
    aim((-1.75,-4.6,2.45), (-.12,0,.88), 62)
else:
    FOG.update(color=srgb('#ffb27a'), density=.035, start=5)
    s = reset(540, 960, 16); d = Vector((.35,1,.16)).normalized()
    sky([(0,'#ffb070'),(.08,'#ff9a6b'),(.3,'#c98bb0'),(1,'#5d78c4')], d, glow_str=1.6, strength=.75); sun(-d, (1,.62,.32), 5, 2)
    terrain(); t0 = time.time(); g = Grass(110000, fan(0,-6,1.2,24,math.pi/2,.42)); g.wind(1.); print('grass build', round(time.time()-t0,2))
    r = random.Random(4)
    for i in range(160):
        x, y = r.uniform(-6,6), r.uniform(-3.5,14); flower(r.choice(['#ffd23e','#e8413c','#4a8df0','#ffab78','#8e4fc4','#ffffff']), (x,y,float(ground_h(x,y))), r.uniform(.9,1.3), r.uniform(0,6))
    m = Moss((0,0,float(ground_h(0,0)))); m.pose(0, yaw=.25); aim((-.5,-5.6,1.75), (0,0,1.75), 48, focus=(0,0,1.7), fstop=1.4); Motes(40,(-3,-3,.8),(3,3,3.5))
t0 = time.time(); render(out); print('RENDER', which, round(time.time()-t0,1), 's')
