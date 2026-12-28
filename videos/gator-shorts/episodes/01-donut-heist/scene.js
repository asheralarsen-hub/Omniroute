// The perfect museum job... that turns out to be his own kitchen.
export default S => {
  const { w, at, till, ev, mus, set, clamp, lerp, prog, smooth, easeIn, easeOut, easeIO, backOut, pop, wob, bump, hash, noise, keys, box, cyl, ico, group, glow, mat, basic, sign, cone, tube, beam, donut, room, checker, plane, starSky, END, THREE } = S;
  const put = S.put;
  const G = S.gator(), D = S.duck(), DN = S.add(donut()), DB = S.add(donut('#ff7fa8', true)), POT = S.add(ico(.42, 1, '#b98a56', .12, 5)), bite = S.pool(60, null, ['#ff7fa8', '#d99a55', '#ffd04a', '#fffdf0']), glass = S.add(group());
  // vault: dark room, pedestal, framed pictures, columns
  const NAVY = '#33407a', V = set('vault', room(12, 11, 12, { wall: '#2c3870', floor: '#39447f', floor2: '#2f3a70', skirt: '#4a58a0', n: 12 }));
  for (const x of [-4.6, 4.6]) V.add(cyl(.5, .5, 10, 10, '#44529a', x, 5, -4.6), box(1.5, .5, 1.5, '#5565b4', x, .25, -4.6));
  const ped = set('ped', box(1.7, .3, 1.7, '#6a78c8', 0, .15, 0), box(1.25, 1.35, 1.25, '#55639f', 0, .95, 0), box(1.6, .22, 1.6, '#7f8ddd', 0, 1.72, 0)); const PY = 1.83;
  const pics = [[-2.6, 5.4, '#e2674c'], [2.6, 5.4, '#4fc3b0']]; pics.forEach(([x, y, c], i) => { V.add(box(2, 2.4, .12, '#d9a441', x, y, -5.92), box(1.65, 2.05, .14, '#fff1dc', x, y, -5.9)); const d = donut(c); put(d, x, y, -5.8, 0, 1.2); V.add(d); });
  // kitchen: the same room with the lights on
  const Kt = set('kitchen', room(12, 11, 12, { wall: '#ffe2a8', wall2: '#ffd892', floor: '#fff6e0', floor2: '#f08a6a', n: 12 }));
  Kt.add(box(4.2, 1.7, 1.4, '#5fb8b0', -3.6, .85, -5.2), box(4.3, .16, 1.5, '#fff6e0', -3.6, 1.76, -5.2), box(2.1, 4.6, 1.6, '#fffaf0', 4.2, 2.3, -5.1), box(.1, 1.1, .1, '#9aa3b8', 3.4, 3.2, -4.25), box(.1, .8, .1, '#9aa3b8', 3.4, 1.2, -4.25), box(2.12, .06, 1.62, '#c9ced8', 4.2, 2.0, -5.1));
  for (let i = 0; i < 3; i++) Kt.add(box(1.2, 1.2, .06, '#4fa39c', -5 + i * 1.4, .9, -4.48));
  const mw = group(box(1.7, 1, 1, '#39405c'), box(1.05, .7, .04, basic('#8fd0e8'), -.22, 0, .51), sign('0:00', .42, .3, { bg: '#14182a', fg: '#ff5a5a', lit: false })); mw.children[2].position.set(.56, .22, .52); put(mw, -3.6, 2.36, -5.1); Kt.add(mw);
  const win = group(box(3, 2.4, .1, '#fffaf0'), box(2.7, 2.1, .12, basic('#1f2c5c')), box(.1, 2.1, .14, '#fffaf0'), box(2.7, .1, .14, '#fffaf0')); put(win, -.2, 5.6, -5.92); Kt.add(win); const table = group(cyl(1.25, 1.25, .18, 12, '#c98d58', 0, 1.72, 0), cyl(.16, .22, 1.6, 7, '#a86f42', 0, .85, 0), cyl(.8, .9, .14, 10, '#a86f42', 0, .07, 0)); Kt.add(table);
  for (const [a, b] of [[[-6, 3.2, -2], [6, 1.1, -2]], [[-6, .7, -2.6], [6, 4.2, -2.6]]]) Kt.add(tube(a, b, .035, '#e2374c', 5));       // the lasers were yarn
  const yarn = ico(.34, 1, '#e2374c'); yarn.position.set(3.9, .34, -2.0); Kt.add(yarn);
  // guard post
  const chair = group(box(1.3, .25, 1.2, '#7a4a2a', 0, .9, 0), box(1.3, 1.9, .2, '#8a5430', 0, 1.8, -.55), box(.18, .9, .18, '#5e3520', -.5, .45, .45), box(.18, .9, .18, '#5e3520', .5, .45, .45), box(.18, .9, .18, '#5e3520', -.5, .45, -.45), box(.18, .9, .18, '#5e3520', .5, .45, -.45)); const CH = S.add(chair);
  const rope = S.add(cyl(.035, .035, 14, 5, '#cfd6f2')), bag = S.add(box(.9, .1, .9, '#ffd04a'));
  // lasers: [a, b, moving?]
  const L = [[[-6, .62, 0], [6, .5, 0]], [[-6, 2.95, -.6], [6, 3.5, -.6]], [[-6, 1.0, 1.1], [6, 2.4, 1.1]], [[-6, 4.4, .6], [6, 3.0, .6]], [[-4.2, 0, .3], [-2.6, 9, .3]], [[4.0, 0, .3], [2.7, 9, .3]]].map(([a, b]) => S.add(beam(a, b)));
  const R = [0, 1, 2].map(() => S.add(beam([0, -6, 0], [0, 6, 0]))), zz = [0, 1, 2].map(() => { const z = sign('Z', .7, .7, { bg: null, fg: '#cfe0ff', size: 1, lit: false }); return S.add(z); }), halo = S.add(glow('#ff8fb4', 3.4, 0, 0, 0, .55));
  const T = { drop: .02, stop: .42, alarm: 15.95, grab: 16.4, run: at('run'), over: w('over'), under: w('over', 3), thru: w('over', 6), five: at('five'), on: 28.55, off: 35.25 };
  // ---- sound
  mus(0, { keys: 1, bass: 1, drum: 1, extra: .5 }); mus(at('laser'), { bass: 1, drum: 1, lead: 1, keys: .7 }); mus(at('guard'), { bass: .8, drum: .5, lead: .5 }); mus(at('swap'), { extra: 1, bass: .7, drum: .5 }); mus(15.1, {}, .1); mus(T.grab, { keys: 1, bass: 1, drum: 1.3, extra: 1.2, lead: 1 }); mus(T.five, { extra: 1.2, drum: .6 }, .3); mus(T.on - .1, {}, .1); mus(at('diet'), { bass: .6, drum: .5, lead: .8 }, .3);
  ev(.02, 'whoosh', .9); ev(T.stop, 'boing', .8); ev(w('hook', 7) - .1, 'shine', .8); for (let i = 1; i < 24; i++) if (i < 15 || i > 16) ev(i / 1.0246 + .02, i % 2 ? 'tick' : 'tock', .5);
  ev(at('laser') - .1, 'whoosh', .6); ev(at('laser'), 'hum', .7, { d: 5.2 }); ev(4.55, 'step'); ev(4.95, 'step'); ev(w('tight', 6), 'squeak', 1.2); ev(7.32, 'zap', .5); ev(at('guard') + .05, 'snore', 1); ev(9.75, 'snore', .7); ev(8.3, 'step', .7); ev(8.9, 'step', .7); ev(9.45, 'squeak', 1.3); ev(10.5, 'whoosh', .7);
  ev(w('swap', 3), 'swish', .6); ev(14.4, 'swish', 1); ev(14.72, 'thud', .5); ev(T.alarm, 'lights', 1); ev(T.alarm + .1, 'alarm', .6, { d: 7.9 }); ev(17.3, 'whoosh', .9); for (let i = 0; i < 9; i++) ev(17.5 + i * .23, 'step', .8); ev(T.over + .1, 'rise', .5, { d: .4 }); ev(T.over + .72, 'thud', .7); ev(T.under + .15, 'whoosh', .8); ev(T.thru + .2, 'smash', .5); ev(T.five - .2, 'whoosh', .8);
  for (let i = 0; i < 5; i++) ev(T.five + i * .86 + .05, 'heart', 1); ev(T.on, 'click', 1.4); ev(T.on + .02, 'lights', .8); ev(T.on + .12, 'ding', .9); ev(at('who') - .3, 'quack1', .8); ev(at('who') - .85, 'step', .6); ev(w('diet', 3) + .7, 'chomp', 1.1); ev(T.off, 'lights', 1);
  // ---- looks
  const NIGHT = { hemi: ['#8fa0ff', '#1c2350', 1.25], sun: ['#a8b8ff', .9, -4, 9, 7], spot: { col: '#ffe2b0', i: 75, at: [0, 9.5, 1.6], to: [0, 1.6, 0], a: .42 }, bg: '#1a2148', vig: .42 };
  const ALARM = t => { const k = .5 + .5 * Math.sin((t - T.alarm) * 14); return { hemi: ['#ffc4c4', '#5a2038', 1.15 + k * .4], sun: ['#ffc0b0', .9 + k * 1.0, -4, 9, 7], spot: { col: '#ffc8b0', i: 45, at: [0, 9.5, 1.6], to: [0, 1.6, 0], a: .6 }, flash: ['#ff1a3a', .05 + k * .13], bg: '#3a1230', vig: .42 }; };
  const DAY = { hemi: ['#fff4e0', '#c98d68', 1.7], sun: ['#fff0d0', 1.7, 3, 10, 8], bg: '#ffe2a8', vig: .14 };
  const wear = ['beanie', 'mask'];
  const clock = (t, stop) => ({ text, ctx }) => { const v = Math.max(1, 30 - (stop ?? t) * 1.0246), s = String(Math.floor(v)).padStart(2, '0'), cs = String(Math.floor((v % 1) * 100)).padStart(2, '0'), hot = v < 10; const k = 1 + .06 * (1 - ((v) % 1)) * 0 + (hot ? .1 * Math.pow(v % 1, 6) : 0); ctx.save(); ctx.translate(540, 250); ctx.scale(k, k); ctx.fillStyle = '#14182a'; ctx.beginPath(); ctx.roundRect(-285, -92, 570, 184, 34); ctx.fill(); ctx.lineWidth = 10; ctx.strokeStyle = hot ? '#ff3048' : '#fffaf0'; ctx.stroke(); ctx.restore(); text(`00:${s}`, 490, 252, 150, hot ? '#ff5a6a' : '#ffd04a', k, { stroke: .02, ink: '#14182a' }); text(cs, 758, 282, 62, hot ? '#ff5a6a' : '#ffd04a', k, { stroke: .02, ink: '#14182a' }); };
  const showDonut = (t, y = PY + .72, z = 0) => { DN.visible = halo.visible = true; put(DN, 0, y + Math.sin(t * 2) * .03, z, Math.sin(t * 1.3) * .5); halo.position.set(0, y, z - .4); };
  const run = (t, o = {}) => { const p = S.walk(t * 17, 1.25); return { ...p, ...o, bob: p.bob * 1.6 }; };
  const carry = () => { S.hold(DN, G, 0, 2.6, 3.5, -.25); DN.scale.setScalar(.92); };

  return { base: { capY: 1480 }, shots: [
    // hanging upside down, nose to nose with the donut
    [0, (t, c) => {
      Object.assign(c, NIGHT, { set: ['vault', 'ped'] }); showDonut(t); L[1].visible = L[4].visible = L[5].visible = true;
      const k = prog(t, T.drop, T.stop), y = t < T.stop ? lerp(6.75, 5.62, easeIn(k)) : 5.62 + wob(t, T.stop, -.55, 13, 4.5), sw = Math.sin(t * 2.2) * .06;
      rope.visible = true; put(rope, 0, y + 6.9, .15); S.act(G, t, { x: 0, y, z: .35, roll: Math.PI + sw, yaw: -.04, wear, wide: t > w('hook', 7) ? 1 : .3, look: [0, t > .5 && t < 1.4 ? 0 : 1], armL: [1.1 + Math.sin(t * 5) * .15, 0], armR: [1.1 - Math.sin(t * 5) * .15, 0], brow: .6 });
      c.cam = keys(t, [[0, [0, 3.35, 0, 7.4, -.25, .06]], [.5, [0, 3.2, 0, 6.6, -.1, .05]], [2.4, [0, 3.0, 0, 5.7, .1, .04]]]); c.shake = wob(t, T.stop, .05, 40, 8); c.draw = clock(t);
    }],
    [at('laser') - .06, (t, c) => {
      Object.assign(c, NIGHT, { set: 'vault', spot: { col: '#ffd9d0', i: 70, at: [0, 8, 6], to: [0, 1, 0], a: .7 } }); L.forEach((q, i) => { q.visible = i < 4; });
      const sq = t > at('tight') - .1, a = t - at('tight');
      if (!sq) { const st = t > 4.45 ? S.walk((t - 4.45) * 7, .6) : {}; S.act(G, t, { ...st, x: lerp(-2.3, -.6, smooth(t, 2.6, 5.3)), z: .5, yaw: .5, wear, headYaw: -.3, brow: .7, look: [Math.sin(t * 6), -.4], armL: [1.9, .5], armR: [1.9, .5], legL: bump(t, 2.7, 4.3) * 1.2, headPitch: -.1 }); }
      else { const br = easeOut(prog(t, w('tight', 6) - .1, w('tight', 6) + .25)); S.act(G, t, { x: 0, z: .25, y: .1, yaw: .04, wear, sq: -.16 * bump(t, 5.3, 6.7) + br * .15, wide: br, brow: .9, look: [Math.sin(t * 5) * .8, br ? -1 : .3], armL: [2.0, .3], armR: [2.0, .3], tilt: 1 }); }
      c.cam = !sq ? keys(t, [[2.36, [-1.2, 1.55, 0, 6.6, .35, .1]], [5.3, [-.4, 1.4, 0, 5.8, .1, .06]]]) : keys(t, [[5.3, [0, 1.5, 0, 5.0, -.12, .02]], [7.4, [0, 1.35, 0, 3.9, .05, .02]]]);
      if (t > 7.3) c.flash = ['#ff3048', bump(t, 7.3, 7.5) * .35]; c.draw = q => { clock(t)(q); if (!sq) q.chip('RULE #1', 540, 480, 74, pop(t, at('laser')), '#e2374c'); };
    }],
    [at('guard') - .1, (t, c) => {
      Object.assign(c, NIGHT, { set: 'vault', spot: { col: '#ffd890', i: 60, at: [1.4, 8, 3], to: [.6, 1, 0], a: .4 } }); CH.visible = true; put(CH, .95, 0, .1, -.12);
      const st = t < 9.42, k = Math.sin(t * 3.4); D.pose({ x: .95, y: 1.03, z: .15, yaw: -.12, wear: ['guard'], sleep: t > 9.55 && t < 10.1 ? 0 : 1, headPitch: t > 9.55 && t < 10.1 ? -.1 : .35 + k * .08, headRoll: .2, quack: clamp(k) * .7, scale: 1.55 });
      S.act(G, t, { ...(st ? S.walk((t - 7.6) * 8.5, .8) : {}), x: lerp(-3.2, -.95, prog(t, 7.6, 9.42)), z: -1.1, yaw: st ? 1.1 : .5, wear, headYaw: st ? -.4 : .1, wide: st ? 0 : 1, stare: !st, look: st ? [.8, -.3] : [.9, -.2], armL: [1.7, .4], armR: [1.7, .4], brow: st ? .2 : 1, sq: st ? 0 : -.08 });
      zz.forEach((z, i) => { const q = ((t * .7 + i / 3) % 1); z.visible = !(t > 9.5 && t < 10.15); z.position.set(1.5 + q * .9 + Math.sin(q * 7) * .15, 2.7 + q * 2, .6); z.scale.setScalar(.3 + q * .8); z.material.opacity = 1 - q; });
      c.cam = keys(t, [[7.6, [-.1, 1.5, 0, 6.6, .12, .08]], [10.6, [.1, 1.35, 0, 5.3, -.05, .05]]]); c.draw = q => { clock(t)(q); q.chip('RULE #2', 540, 480, 74, pop(t, at('guard')), '#e2374c'); };
    }],
    [at('swap') - .12, (t, c) => {
      Object.assign(c, NIGHT, { set: ['vault', 'ped'] }); const sw = 14.38, d = easeIO(prog(t, sw, sw + .36)), done = t > sw + .36, y0 = PY + .62;
      halo.visible = !done; halo.position.set(0, y0, .4); S.act(G, t, { x: 0, z: -1.45, y: .95, wear, brow: .3 + d * .5, tilt: done ? -.4 : 1, look: t > 12.8 && t < 13.7 ? [-.9, -.2] : t >= 13.7 && t < sw ? [.9, -.2] : [0, done && t < T.alarm ? .1 : -.8], armL: [1.0 + d * .1, 0], armR: [1.0 + d * .1, 0], wide: t > T.alarm ? 1 : 0, stare: t > T.alarm, jaw: t > T.alarm ? .2 : 0, blink: t > 15.1 && t < T.alarm ? .7 : 0, headRoll: t > 15.1 && t < T.alarm ? .1 : 0 });
      DN.visible = POT.visible = true; const px = lerp(-1.05, 0, d), dx = lerp(0, 1.02, d); put(POT, px, lerp(PY + .95 + Math.sin(t * 9) * .02, PY + .32, d) + Math.sin(d * Math.PI) * .5, lerp(.35, .05, d), t); put(DN, dx, lerp(PY + .62, PY + .95, d) - Math.sin(d * Math.PI) * .2, lerp(.05, -.3, d), Math.sin(t * 2) * .2);
      c.cam = keys(t, [[10.5, [0, 2.6, 0, 6.6, .3, .1]], [14.2, [0, 2.75, 0, 5.4, .02, .05]], [15.1, [0, 2.75, 0, 5.4, 0, .05]], [15.8, [0, 2.95, 0, 4.7, 0, .05]]]); if (t > T.alarm) { Object.assign(c, ALARM(t)); c.shake = Math.sin(t * 60) * .02; }
      c.draw = q => { clock(t)(q); if (t < 14.3) q.chip('RULE #3', 540, 480, 74, pop(t, at('swap')), '#e2374c'); };
    }],
    // run at camera
    [at('run') - .1, (t, c) => {
      Object.assign(c, ALARM(t), { set: 'vault' }); S.act(G, t, run(t, { x: Math.sin(t * 3) * .5, z: lerp(-4.5, -.2, prog(t, 17.3, 19.9)), wear, armL: [1.0, -.2], armR: [1.0, -.2], wide: .8, brow: .8, look: [Math.sin(t * 9) * .4, 0] })); carry(); halo.visible = true; halo.position.copy(DN.position);
      D.pose({ x: 2.2 + Math.sin(t * 3) * .3, z: lerp(-9, -3.2, prog(t, 17.3, 19.9)), walk: t * 26, flap: .8 + Math.sin(t * 30) * .5, quack: Math.abs(Math.sin(t * 9)), wear: ['guard'], scale: 1.4 });
      const z = G.root.position.z; c.cam = [G.root.position.x * .6, 1.55 + Math.sin(t * 17) * .04, z, lerp(6.6, 5.2, prog(t, 17.3, 19.9)), Math.sin(t * 2) * .1, .06, Math.sin(t * 8.5) * .02]; c.blur = 2; c.draw = clock(t);
    }],
    // over, under, through
    [T.over - .06, (t, c) => {
      Object.assign(c, ALARM(t), { set: 'vault' }); const i = t < T.under - .05 ? 0 : t < T.thru - .05 ? 1 : 2, s = [T.over, T.under, T.thru][i], a = t - s, k = prog(a, 0, .95); R[0].visible = true; const b = R[0]; b.rotation.set(0, 0, Math.PI / 2);
      const base = { wear, wide: .7, brow: .9, armL: [1, -.2], armR: [1, -.2] }; let p;
      if (i === 0) { const j = Math.sin(clamp(prog(a, .08, .74)) * Math.PI); p = { ...run(t, { legsUp: j * .8 }), x: lerp(-2.6, 2.2, k), y: j * 1.75, yaw: 1.0, headYaw: -.6 }; b.position.set(0, 1.35, .1); }
      else if (i === 1) { const q = smooth(a, .05, .22); p = { x: lerp(-2.6, 2.4, k), y: .1 + q * .3, yaw: .3, roll: q * 1.35, legsUp: .5 }; b.position.set(0, 2.55, .1); }
      else { p = { ...run(t), x: 0, z: lerp(-4.5, 1.6, easeIn(k)), jaw: .7 }; b.position.set(0, 1.5, 0); }
      S.act(G, t, { ...base, ...p }); carry(); if (i === 2 && a > .62) { b.visible = false; bite.set(add => { for (let n = 0; n < 24; n++) { const q = a - .62, an = hash(n) * 6.28; add(Math.cos(an) * q * 7 * (.4 + hash(n + 5)), 1.5 + Math.sin(an) * q * 6 * hash(n + 2), .3 + q * 2, .12 * (1 - q)); } }); c.flash = ['#ff3048', .4 * (1 - prog(a, .62, .9))]; }
      c.cam = i === 2 ? [0, 1.5, G.root.position.z * .6, 5.8, .08, .05, 0] : [G.root.position.x * .6, 1.9, 0, 6.6, i ? -.12 : .12, .05, (i ? 1 : -1) * .05]; c.blur = 3; c.draw = q => { clock(t)(q); q.chip(['OVER!', 'UNDER!', 'THROUGH!'][i], 540, 470, 104, pop(t, s, .22), ['#ff8a3c', '#4fa3e0', '#e2374c'][i]); };
    }],
    // the bite, in slow motion
    [T.five - .12, (t, c) => {
      const k = prog(t, T.five - .1, T.on); Object.assign(c, NIGHT, { set: 'vault', spot: { col: '#ffd0a0', i: 85, at: [0, 7, 5], to: [0, 1.6, 0], a: .4 } }); const op = smooth(t, T.five, T.on - .1);
      S.act(G, t, { x: 0, z: 0, wear, jaw: op * .9, wide: .5 + op * .5, stare: 1, brow: .4 + op * .6, look: [0, -.5], armL: [1.15 + op * .1, -.1], armR: [1.15 + op * .1, -.1], headPitch: -op * .16 }, null); DN.visible = halo.visible = true; put(DN, 0, lerp(1.0, 1.28, op), lerp(2.0, 1.32, op), Math.sin(t * 2) * .25, .85); halo.position.set(0, 1.2, 1); 
      c.cam = keys(t, [[T.five - .1, [0, 1.35, .4, 5.4, .25, .04]], [T.on, [0, 1.45, .6, 3.1, 0, .02]]], x => x); c.draw = clock(t);
    }],
    // lights on
    [T.on, (t, c) => {
      const lit = t < T.off; Object.assign(c, lit ? DAY : NIGHT, { set: 'kitchen' }); if (!lit) c.spot = null; const a = t - T.on, d = t > at('diet') - .3, wk = t < at('who') - .35;
      const bt = w('diet', 3) + .7, eaten = t > bt + .06; S.act(G, t, { x: -.75, z: .7, yaw: t < 29.6 ? .02 : .55, wear, wide: d ? .2 : 1, stare: !d, jaw: a < .8 ? .8 : t > bt - .45 && t < bt ? .8 * smooth(t, bt - .45, bt - .1) : t > bt ? Math.abs(Math.sin((t - bt) * 9)) * .3 * (1 - prog(t, bt + 1.2, bt + 1.5)) : 0, look: t < 29.5 ? [0, 0] : d && t > bt - .6 ? [.1, -.5] : [.9, -.4], brow: d ? .2 : 1, tilt: d ? -.6 : 0, armL: [1.2, -.1], armR: [1.2, -.1], headYaw: t < 29.6 ? 0 : .15, sq: wob(t, T.on, .1, 22, 6) });
      const DD = eaten ? DB : DN; S.hold(DD, G, 0, eaten ? 2.2 : 2.55 + smooth(t, bt - .4, bt) * .5, 3.4, -.2); DD.scale.setScalar(.85); if (eaten) DD.rotateZ(2.2);
      bite.burst(t, [{ t: bt + .02, n: 26, at: [-.4, 1.6, 1.8], v: [1.6, 3], size: .07, life: .9, floor: .05 }]);
      const dx = lerp(4.6, 1.35, smooth(t, 29.3, at('who') - .3)); D.pose({ x: dx, z: .9, yaw: wk ? -1.2 : -.6, walk: wk && t > 29.3 ? t * 14 : 0, wear: ['nightcap'], quack: S.jaw(t, 'D'), headRoll: t > at('who') ? .15 : 0, headPitch: -.2, scale: 1.45, sleep: t > 32.7 && t < 33.0 ? 1 : 0 });
      POT.visible = true; put(POT, 0, 2.12, -.0, 1); table.position.set(0, 0, -.4); POT.position.z = -.4;
      c.cam = keys(t, [[T.on, [-.2, 1.7, 0, 6.2, 0, .06]], [29.3, [.35, 1.75, 0, 6.6, 0, .07]], [32.6, [.4, 1.65, 0, 6.2, 0, .06]], [34.6, [.2, 1.6, .2, 5.7, 0, .05]]]); if (a < .16) c.flash = ['#fff6d8', .75 * (1 - a / .16)];
      c.draw = q => { if (a < 1.6) clock(t, T.on)(q); };
    }],
  ] };
};
