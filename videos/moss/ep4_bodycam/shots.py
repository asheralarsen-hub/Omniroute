from stage import *
K = TL.KNOCK
def c03():
    hall(); legs(Matrix.Translation((-.50,4.40,-.80)) @ Euler((0,0,.10)).to_matrix().to_4x4()); world(); t = Torch(); a, b = S['c03_hall']; bl = TL.find(2,'blood')
    def at(T):
        l, g = path(T, [(a,(.10,.25,1.45),(.05,3.4,1.15)),(a+1.5,(.05,.85,1.45),(-.25,3.6,1.0)),(bl-.1,(.10,1.45,1.45),(-.15,4.2,.80)),(bl+.75,(.16,1.65,1.45),(-.86,3.15,1.15)),(bl+1.6,(.14,1.85,1.42),(-.70,3.9,.75)),(b,(.10,2.2,1.38),(-.30,4.3,.55))]); cam(l, g, 25, T, t)
    return at
def c04():
    hall(); legs(Matrix.Translation((-.50,4.55,-.80)) @ Euler((0,0,.10)).to_matrix().to_4x4()); torso(Matrix.Translation((.17,3.55,.145)) @ Euler((math.pi/2,0,.10)).to_matrix().to_4x4() @ Matrix.Translation((0,0,-CUT))); gutline('Trail', [(.16,3.62,.05),(.10,3.80,.02),(-.05,3.92,.02),(.10,4.05,.02),(-.12,4.18,.02),(-.20,4.05,.02),(-.30,4.22,.03),(-.40,4.38,.12),(-.48,4.50,.22)], .0185, 1, .026); gutline('Loop', coil(.22,3.78,.09,2.,seed=3), .018, 5)
    world(); t = Torch(.72); a, b = S['c04_two']; no, one = TL.find(4,'no'), TL.find(4,'one')
    def at(T): l, g = path(T, [(a,(.12,2.35,1.38),(-.30,4.5,.78)),(no-.40,(.12,2.30,1.36),(-.30,4.5,.74)),(no+.05,(.10,2.08,1.28),(.16,2.98,.18)),(one-.35,(.08,2.02,1.22),(.16,2.92,.20)),(one+.35,(.02,1.95,1.55),(-.02,3.45,.12)),(b,(.02,1.92,1.55),(-.02,3.45,.12))]); cam(l, g, 27, T, t)
    return at
def thud(T): return max([0]+[math.exp(-(T-k)*9)*math.cos((T-k)*38) for k in K if T >= k])
def c05():
    d = hall()['door']; legs(Matrix.Translation((-.50,4.55,-.80)) @ Euler((0,0,.10)).to_matrix().to_4x4()); world(); t = Torch(); a, b = S['c05_door']; ph = TL.find(5,'her')
    def at(T): l, g = path(T, [(a,(.18,4.15,1.44),(-.12,6.6,.85)),(ph,(.10,4.75,1.45),(0,7.2,1.35)),(TL.LINE[6]+.2,(.03,5.45,1.46),(0,7.2,1.42)),(K[0]-.2,(.02,5.85,1.46),(.02,7.2,1.36)),(b,(.0,5.70,1.46),(.02,7.2,1.25))]); q = thud(T); d.rotation_euler.z = .035*max(0,q); l.y -= .05*max(0,q); cam(l, g, 25, T, t, sh=1+1.6*abs(q))
    return at
YAW = 1.46                       # side on, facing away to the right
def eater(M, T, a, chew=1.): c = math.sin(T*9.5); M.pose(T, loc=(-.10,9.55,0), yaw=YAW, lean=.16+.05*math.sin(T*3.1)*chew, head=(.16+.13*c*chew,.10*math.sin(T*4.7)*chew,0), look=(.25,.12), jaw=.30+.32*max(0,c)*chew, arms=(.75+.2*c*chew,.7-.2*c*chew), breathe=2.2)
def feast(): legs(Matrix.Translation((.95,8.75,-.80)) @ Euler((0,0,2.5)).to_matrix().to_4x4()); gutline('Feast', [(1.0,9.0,.16),(.75,9.15,.05),(.45,8.95,.02),(.25,8.70,.02),(.5,8.45,.02),(.2,8.3,.02)], .019, 9, .03); gutline('Feast2', coil(.55,8.75,.13,2.2,seed=7), .018, 11)
def c06():
    d = hall()['door']; room(); feast(); M = Moss(); M.pose(); bloody(M, 1.08); arm = limb('arm', Matrix.Translation((.05,-.46,-.075)) @ Euler((.25,0,-.95)).to_matrix().to_4x4(), M.head); world(.004); t = Torch(.40); a, b = S['c06_room']
    def at(T): k = smooth((T-a)/1.75); d.rotation_euler.z = 1.80*k**1.3+.02*math.sin(T*7)*(1-k); eater(M, T, a); arm.rotation_euler.x = .25+.12*math.sin(T*9.5-.6); l, g = path(T, [(a,(.0,5.70,1.46),(.02,7.2,1.25)),(a+1.1,(.02,6.15,1.46),(.62,8.6,.40)),(a+2.0,(.02,6.75,1.45),(.35,9.4,.75)),(b,(.02,7.20,1.44),(.10,9.55,1.00))]); cam(l, g, 25, T, t)
    return at
def c07():
    hall(False, False); room(); feast(); M = Moss(); M.pose(); bloody(M, 1.08); world(.004); t = Torch(.46); arm = limb('arm', Matrix.Translation((.05,-.46,-.075)) @ Euler((.25,0,-.95)).to_matrix().to_4x4(), M.head); a, b = S['c07_turn']; tu = TL.TURN; full = TAU-YAW          # the long way round, past his own spine
    def at(T):
        k = (T-tu)/1.0; r = 0 if k <= 0 else full*min(1, .26*smooth(k/.20)+.28*smooth((k-.28)/.17)+.46*smooth((k-.56)/.34)); eater(M, T, a, max(0, 1-3*max(0,k))); e = smooth(k*1.4); M.head.rotation_euler = (.16*(1-e)-.10*smooth(k), .16*math.sin(r)+(.12*smooth((k-1)/.3) if k > 1 else 0), r); M.jaw.rotation_euler.x = (.26+.22*max(0,math.sin(T*8)))*.55; arm.rotation_euler.x = .25+.10*math.sin(T*8)
        for i, p in enumerate(M.pup): p.rotation_euler = (.04+.08*(1-e),0,.25*(1-e))
        l, g = path(T, [(a,(.02,7.20,1.44),(.10,9.55,1.05)),(tu+.2,(.0,7.55,1.46),(.02,9.55,1.34)),(b,(-.02,7.80,1.47),(.07,9.55,1.38))]); cam(l, g, 30, T, t, k=0 if TL.DARK <= T < TL.BACK else (.35 if TL.DARK-.12 < T < TL.DARK-.05 else 1), sh=1.4)
    return at
MX, CY = (0,9.05,0), 7.72
def front(M, T, **k): M.pose(T, loc=k.pop('loc', MX), yaw=0, breathe=k.pop('breathe', 2.4), **k)
def c08():
    hall(False, False); room(); M = Moss(); M.pose(); bloody(M); world(); t = Torch(.30); a, b = S['c08_close']; no = TL.LINE[10]
    def at(T): k = T-a; front(M, T, head=(.10,.20*smooth((T-a-.7)/1.6),.0), jaw=.16+.05*math.sin(T*2.1), look=(0,.02), blink=1. if no+.75 < T < no+.90 else 0., arms=(.25,.25)); l, g = path(T, [(a,(.02,CY,1.44),(.0,9.0,1.34)),(b,(.02,CY+.10,1.46),(.0,9.0,1.31))]); cam(l, g, 25, T, t, sh=2.2+3*math.exp(-k*5), k=1 if k > .10 or int(k*24) % 2 else .25)
    return at
def c09():
    hall(False, False); room(); M = Moss(); M.pose(); bloody(M); B = Belly(M); world(); t = Torch(.32); a, b = S['c09_belly']; i, li, oh = TL.LINE[11], TL.find(11,'light'), TL.find(12,'oh')
    def at(T):
        front(M, T, head=(.10,.20,0), jaw=.16, arms=(.25,.25)); fl = .82+.18*math.sin(T*23)*math.sin(T*7); g_ = smooth((T-a-.25)/.35)*fl; h1 = smooth((T-i+.02)/.45)*(1+.10*math.sin(T*9)); h2 = smooth((T-li+.25)/.40)*(1+.10*math.sin(T*8+2)); f = smooth((T-li-.15)/.55)*(1+.06*math.sin(T*11)); B.at([(.160,-.070,-.22,h1*1.05,1),(-.165,-.050,.25,h2*1.05,-1)], (.0,.060,.05*math.sin(T*3),f*1.05,1.12), g_, (0,.03), .035*g_)
        l, g = path(T, [(a,(.02,CY+.10,1.46),(0,9.0,1.31)),(a+.50,(.02,CY+.04,1.24),(0,8.40,.80)),(b,(.01,CY+.16,1.12),(0,8.40,.76))]); cam(l, g, 27, T, t, sh=1.6, k=lerp(1, .42, smooth((T-a-.2)/.5)))
    return at
def c10():
    hall(False, False); room(); M = Moss(); M.pose(); bloody(M); B = Belly(M); thr = ico('Throat', (.24,.21,.20), flesh('meat'), M.head, (0,-.17,-.045), 3); [setattr(p, 'use_smooth', True) for p in thr.data.polygons]; world(); t = Torch(.32); a, b = S['c10_grin']; gr, lu = TL.GRIN, TL.LUNGE
    def at(T):
        k = smooth((T-gr)/.9); q = max(0, min(1, (T-lu)/(b-lu))); j = lerp(.16, .80, k)+1.75*smooth(q/.40); front(M, T, loc=(0,MX[1]-.60*q**2.6,-.10*q), head=(.10*(1-k)-.05-.55*smooth(q/.45),.20*(1-k),0), brow=2*k, grin=k, jaw=j, arms=(.25+.9*q,.25+.9*q), lean=.42*q); thr.hide_render = q <= .02; g_ = .55+.3*math.sin(T*19); B.at([(.160,-.070,-.22,.9+.15*math.sin(T*9),1),(-.165,-.050,.25,.9+.15*math.sin(T*8),-1)], (0,.060,.05*math.sin(T*3),1.0,1.12), g_*.9, (0,.03), .035)
        l, g = path(T, [(a,(.01,CY+.16,1.12),(0,8.40,.76)),(a+.55,(.02,CY-.02,1.38),(0,8.6,1.38)),(lu,(.02,CY-.06,1.40),(0,8.6,1.44)),(b,(.02,CY-.02,1.36),(0,8.3,1.40))]); cam(l, g, 25, T, t, sh=1.8+5*q)
    return at
# ---------- inside ----------
ARM = {'lowerarm01.L':[((0,0,1),-8)]}
def lost_hand(M, amount=.04, seed=2):
    b, o = girl(ARM, lambda R: R[:,0] > .30, gore=lambda P, R: np.clip(.36+.5*np.clip(.36-R[:,0], 0, 1)*4, 0, 1)); f = hand_frame(b); sk = next(q for q in o if q.name.startswith('H_skin')); R = np.array([v.co for v in sk.data.vertices]); flay(sk, R, amount, seed=seed, depth=.0022, f=30); o = [q for q in bpy.data.objects if q.name.startswith('H_') and q.parent is None]; return place(o, M @ f)
def glow_phone(loc, tgt, e=2.2): l = bpy.data.lights.new('Ph', 'AREA'); l.shape = 'RECTANGLE'; l.size, l.size_y = .07, .14; l.energy = e; l.color = (.74,.88,1.); o = bpy.data.objects.new('Ph', l); bpy.context.collection.objects.link(o); o.location = loc; o.rotation_euler = (Vector(tgt)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); return o
def flick(T): return 1. if math.sin(T*3.1)+math.sin(T*7.7) > -1.45 else .25
def c01():
    g_ = Gut(end=.95); world(.0004); h1 = lost_hand(Matrix.Translation((.10,.36,-.17)) @ Euler((-.30,.18,0)).to_matrix().to_4x4()); L_ = glow_phone((-.16,-.12,.10), (.05,.6,.05), 3.2); strands(3, (.2,.5), 3); a, b = S['c01_wet']; y0 = h1.location.y+.10
    def at(T): p = .5+.5*math.sin(T*4.2-.6); h1.location.y = y0+.03*p; g_.at(T+.6, 1.2, [((.10,.62,.02),.20,(0,.07*p,0)),((-.22,.55,.15),.20,(.05,-.16*(1-p),0))]); L_.data.energy = 3.2*flick(T+1.3); l, g = path(T, [(a,(.0,.02,.03),(.085,.6,-.02)),(b,(.02,.10,.03),(.09,.6,.0))]); cam(l, g, 24, T, None, sh=1.3)
    return at
def c01b():
    g_ = Gut(end=1.25); world(.0004); bile(); strands(6, (.25,.95), 8); ribs((.20,.62,-.40), (1.15,.2,.5), .85, seed=4); lm = limb('arm', Matrix.Translation((-.34,.55,-.385)) @ Euler((0,-.80,.5)).to_matrix().to_4x4()); L_ = glow_phone((-.14,-.05,.14), (0,.9,-.12), 6.5); a, b = S['c01b_deep']
    def at(T): g_.at(T, 1.5, [((0,.9,.3),.30,(0,0,-.12*(.5+.5*math.sin(T*2.6))))]); L_.data.energy = 6.5*flick(T); l, g = path(T, [(a,(0,-.22,.12),(-.05,.8,-.12)),(b,(.02,-.10,.10),(.03,.9,.02))]); cam(l, g, 23, T, None, sh=1.5)
    return at
def c02():
    g_ = Gut(end=.95); world(.0004); strands(4, (.15,.6), 5); h1 = lost_hand(Matrix.Translation((.17,.34,-.16)) @ Euler((-.3,.25,0)).to_matrix().to_4x4()); L_ = glow_phone((-.14,-.10,.12), (0,.6,.05), 3.4); a, b = S['c02_walls']; y0 = h1.location.y+.08; br = TL.find(1,'breath')
    def at(T): k = smooth((T-br+.15)/.45)-.55*smooth((T-br-.55)/.4); p = .5+.5*math.sin(T*5); h1.location.y = y0+.03*p-.17*k; g_.at(T, 1.2, [((0,.55,.05),.34,(0,-.42*k,0)),((.17,.58,.02),.16,(0,.05*p,0)),((-.5,.3,.2),.3,(.20*k,0,0)),((.5,.3,-.1),.3,(-.18*k,0,0))]); L_.data.energy = 3.4*flick(T+.4); cam((-.02,-.06-.05*k,.05), (.03,.6,.02), 23, T, None, sh=1.4+2*k)
    return at
def c11():
    g_ = Gut(end=1.3); world(.0003); bile(-.36); strands(5, (.2,.8), 12); keep = lambda R: R[:,2] > 1.10; seed = 6
    def region(R): side = np.clip((R[:,0]+.012)/.05, -1, 1); return .13*side*(R[:,2] > 1.40)-.03
    P0 = {'neck01':[((1,0,0),10)],'neck02':[((0,1,0),10)],'head':[((1,0,0),8),((0,1,0),12)],'upperarm01.R':[((0,1,0),70),((1,0,0),-52)],'lowerarm01.R':[((1,0,0),-30)],'upperarm01.L':[((0,1,0),20)],'eye.L':[((1,0,0),22),((0,0,1),25)],'eye.R':[((1,0,0),22),((0,0,1),25)]}; P1 = dict(P0); P1['neck01'] = [((1,0,0),-2)]; P1['head'] = [((1,0,0),-9),((0,1,0),5)]; P1['eye.L'] = P1['eye.R'] = [((1,0,0),3)]; P1['jaw'] = [((1,0,0),17)]
    def build(P):
        b, o = girl(P, keep, gore=lambda p, R: np.clip(.36+.55*np.clip(1.40-R[:,2], 0, 1)*2, 0, .9)); sk = next(q for q in o if q.name.startswith('H_skin')); rs = b.rest; k = keep(rs); hide = b.fit('clothes/female_sportsuit01')[4]; used = np.unique([v for f, q in zip(b.F, b.G) if q == 'body' and not any(v in _hs(hide) for v in f) and all(k[v] for v in f) for v in f]); R = rs[used]; und = flay(sk, R, .02, region(R), seed, .0045, 21); return place(o+[und], Matrix.Translation((.05,.66,-1.50)) @ Euler((.10,0,0)).to_matrix().to_4x4())
    A = build(P0); Bb = build(P1); wake = morph(A, Bb); ph = phone(Matrix.Translation((-.17,.40,-.17)) @ Euler((-.35,.35,.35)).to_matrix().to_4x4()); t = Torch(.36); a, b = S['c11_inside']; w0, dk, wt = TL.WAKE, TL.find(14,'dark'), TL.find(14,'wet')
    def at(T):
        k = smooth((T-wt+.25)/.30); wake(k+.03*math.sin(T*31)*k); g_.at(T, 1.2, [((.45,.55,-.1),.28,(-.12,0,.05)),((-.45,.6,-.1),.26,(.10,0,.0))]); on = 0 if T < w0 or w0+.10 < T < w0+.22 or w0+.42 < T < w0+.50 else 1
        l, g = path(T, [(a,(-.10,.06,-.02),(-.17,.40,-.15)),(w0+.25,(-.09,.05,-.01),(-.17,.40,-.12)),(TL.LINE[14]+.30,(.0,-.08,.06),(-.30,.7,.10)),(dk+.05,(.03,-.10,.04),(.06,.62,-.02)),(wt-.2,(.04,-.06,.04),(.06,.62,-.02)),(b,(.05,.08,.05),(.06,.62,.0))]); cam(l, g, 25, T, t, off=(.10,.0,.02), k=on, sh=1.6)
    return at
_hs_c = {}
def _hs(h): return _hs_c.setdefault(len(h), set(h.tolist()))
SHOT = dict(c01_wet=c01, c01b_deep=c01b, c02_walls=c02, c03_hall=c03, c04_two=c04, c05_door=c05, c06_room=c06, c07_turn=c07, c08_close=c08, c09_belly=c09, c10_grin=c10, c11_inside=c11)
