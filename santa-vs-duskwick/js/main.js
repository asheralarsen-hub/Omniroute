import { begin, finish, both, cam, c, ST, LIGHTS } from './eng.js';
import * as K from './chars.js';
const q = new URLSearchParams(location.search);
await Promise.all(['100px Dela', '100px Anton', '600 40px Barlow'].map(f => document.fonts.load(f, 'A聖')));
if (q.get('test') === 'model') {
  window.DUR = 10; window.render = t => {
    ST.light = ['day', 'night', 'warm', 'gold', 'dark', 'dawn'][Math.floor(t) % 6]; begin(['#9fb0c8', '#232a5c', '#4a3040', '#c87820', '#10122a', '#e0a890'][Math.floor(t) % 6]);
    const S = 1.25; const put = (f, o) => both(g => f(g, { ...o, s: S }, { t }));
    put(K.santa, { x: 250, y: 500, a1: [30, 100], a2: [60, 130], l1: [-20, -30], l2: [28, 6] });
    put(K.dusk, { x: 640, y: 480, a1: [-30, 20], a2: [40, 80], open2: 1, l1: [-14, -20], l2: [20, 4], st: 170 });
    both(g => { for (const [f, x, o] of [[K.santaHead, 1050, { brow: 1, lid: .7 }], [K.santaHead, 1500, { mouth: 1, brow: 1, lid: 1, glow: t % 6 >= 3 && t % 6 < 4 ? 1 : 0 }]]) { g.save(); g.translate(x, 260); g.scale(1.35, 1.35); f(g, { t, ...o }); g.restore(); }
      for (const [x, o] of [[1050, { grin: .4 }], [1500, { mouth: 1, grin: 1, flame: 1 }]]) { g.save(); g.translate(x, 840); g.scale(1.35, 1.35); K.duskHead(g, { t, ...o }); g.restore(); }
      g.save(); g.translate(150, 950); g.scale(.6, .6); K.bigFist(g); g.restore(); });
    finish();
  };
} else { const m = await import('./film.js'); await m.init(); }
window.READY = true;
