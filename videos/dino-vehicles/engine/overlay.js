// Everything drawn on top of the 3D picture: outlined text, labels, pointers, the radar scope and the captions.
import { clamp, lerp, prog, backOut } from './util.js';
export const W0 = 1080, H0 = 1920;
export function makeOverlay({ ctx, TL, END, scale }) {
  const INK = '#120a1e', HI = { G: '#ffd62e', D: '#7fe3f5' };
  const text = (s, x, y, size, fill = '#ffffff', k = 1, { stroke = .24, ink = INK, rot = 0, align = 'center', alpha = 1, g = ctx } = {}) => { if (k <= 0) return; g.save(); g.globalAlpha = alpha; g.translate(x, y); g.rotate(rot); g.scale(k, k); g.font = `${size}px Lilita`; g.textAlign = align; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = size * stroke; g.strokeStyle = ink; g.strokeText(s, 0, size * .05); g.fillStyle = ink; g.fillText(s, 0, size * .11); g.fillStyle = fill; g.fillText(s, 0, 0); g.restore(); };
  const tagBox = (s, x, y, size, k = 1, col = '#e8283c', fg = '#fff', rot = -.02) => { if (k <= 0) return; ctx.save(); ctx.translate(x, y); ctx.scale(k, k); ctx.rotate(rot); ctx.font = `${size}px Lilita`; const wd = ctx.measureText(s).width + size * .9, h = size * 1.42; ctx.fillStyle = INK; ctx.beginPath(); ctx.roundRect(-wd / 2 - 7, -h / 2 - 7, wd + 14, h + 20, 20); ctx.fill(); ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect(-wd / 2, -h / 2, wd, h, 14); ctx.fill(); ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(s, 0, size * .06); ctx.restore(); };
  // a line from a label to the thing it names
  const pointer = (from, to, k = 1, col = '#ffd62e', w = 7) => { if (k <= 0) return; const x = lerp(from[0], to[0], k), y = lerp(from[1], to[1], k); ctx.save(); ctx.lineCap = 'round'; for (const [c, q] of [[INK, w + 9], [col, w]]) { ctx.strokeStyle = c; ctx.lineWidth = q; ctx.beginPath(); ctx.moveTo(...from); ctx.lineTo(x, y); ctx.stroke(); } if (k >= 1) { ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(x, y, 17, 0, 7); ctx.fill(); ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, 11, 0, 7); ctx.fill(); } ctx.restore(); };
  // radar scope. o = { size: blob size 0..1, col, at: [angle, distance], lock }
  const scope = (g, x, y, r, t, o = {}) => {
    g.save(); g.translate(x, y); g.beginPath(); g.arc(0, 0, r, 0, 7); g.fillStyle = '#04140c'; g.fill(); g.save(); g.clip(); const col = o.tint || '#38ff8a';
    const a = t * 3.4 % 6.283; for (let i = 0; i < 26; i++) { g.fillStyle = col; g.globalAlpha = .34 * (1 - i / 26); g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, r, a - (i + 1) * .045, a - i * .045); g.fill(); }
    g.globalAlpha = .45; g.strokeStyle = col; g.lineWidth = Math.max(1.5, r * .014); for (const q of [.33, .66, .97]) { g.beginPath(); g.arc(0, 0, r * q, 0, 7); g.stroke(); } g.beginPath(); g.moveTo(-r, 0); g.lineTo(r, 0); g.moveTo(0, -r); g.lineTo(0, r); g.stroke(); g.globalAlpha = .9; g.lineWidth *= 1.8; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * r, Math.sin(a) * r); g.stroke();
    const [ba, bd] = o.at || [-.8, .5], bxp = Math.cos(ba) * bd * r, byp = Math.sin(ba) * bd * r, br = r * (o.size ?? .2), since = ((a - ba) % 6.283 + 6.283) % 6.283, fl = .62 + .38 * Math.exp(-since * .9);
    const gr = g.createRadialGradient(bxp, byp, 0, bxp, byp, br * 2.1); gr.addColorStop(0, '#fff'); gr.addColorStop(.28, o.col || '#ff3b30'); gr.addColorStop(1, 'rgba(255,40,30,0)'); g.globalAlpha = fl; g.fillStyle = gr; g.beginPath(); g.arc(bxp, byp, br * 2.1, 0, 7); g.fill();
    if (o.lock) { g.globalAlpha = 1; g.strokeStyle = '#ff3b30'; g.lineWidth = r * .035; const q = br * 1.5 + r * .09 + Math.sin(t * 18) * r * .02; for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { g.beginPath(); g.moveTo(bxp + i * q, byp + j * q * .5); g.lineTo(bxp + i * q, byp + j * q); g.lineTo(bxp + i * q * .5, byp + j * q); g.stroke(); } }
    g.restore(); g.globalAlpha = 1; g.lineWidth = r * .09; g.strokeStyle = INK; g.beginPath(); g.arc(0, 0, r * 1.03, 0, 7); g.stroke(); g.lineWidth = r * .045; g.strokeStyle = o.lock ? '#ff3b30' : '#d9ffe8'; g.beginPath(); g.arc(0, 0, r * 1.02, 0, 7); g.stroke(); g.restore();
  };

  // captions: a few words at a time, the spoken word lit up
  const chunks = []; for (const l of TL.lines) { const toks = l.text.split(' '); let b = []; const push = () => { if (b.length) { b.who = l.who; chunks.push(b); b = []; } };
    l.words.forEach((x, i) => { b.push({ s: x.s, e: x.e, w: toks[i] ?? x.w }); const len = b.reduce((n, q) => n + q.w.length + 1, 0), nx = toks[i + 1], last = nx && /[.!?,]$/.test(nx); if (!nx || /[.!?]$/.test(toks[i]) || (/,$/.test(toks[i]) && b.length > 1) || (b.length >= 3 && !(last && len + nx.length <= 16)) || len + nx.length > (last ? 16 : 15)) push(); }); push(); }
  chunks.forEach((c, i) => { c.s = c[0].s - .04; c.e = Math.min(chunks[i + 1] ? chunks[i + 1][0].s - .04 : END, c[c.length - 1].e + .4); });

  const overlay = (t, c, def) => {
    ctx.save(); ctx.scale(scale, scale);
    if (c.vig) { const v = ctx.createRadialGradient(540, 900, 620, 540, 940, 1220); v.addColorStop(0, 'rgba(10,6,24,0)'); v.addColorStop(1, `rgba(10,6,24,${c.vig})`); ctx.fillStyle = v; ctx.fillRect(0, 0, W0, H0); }
    if (c.red) { const v = ctx.createRadialGradient(540, 900, 420, 540, 940, 1150); v.addColorStop(0, 'rgba(255,20,30,0)'); v.addColorStop(1, `rgba(255,20,30,${clamp(c.red)})`); ctx.fillStyle = v; ctx.fillRect(0, 0, W0, H0); }
    if (c.lines) { ctx.fillStyle = 'rgba(120,200,255,.05)'; for (let y = (t * 90) % 8; y < H0; y += 8) ctx.fillRect(0, y, W0, 3); }
    if (c.fade) { ctx.fillStyle = `rgba(8,4,14,${clamp(c.fade)})`; ctx.fillRect(0, 0, W0, H0); }
    if (c.draw) c.draw(t); if (def.hud) def.hud(t, c);
    if (c.flash) { ctx.fillStyle = c.flash[0]; ctx.globalAlpha = clamp(c.flash[1]); ctx.fillRect(0, 0, W0, H0); ctx.globalAlpha = 1; }
    const q = c.capY === null ? null : chunks.find(q => t >= q.s && t < q.e);
    if (q) { const size = 104, hi = HI[q.who]; ctx.font = `${size}px Lilita`; const sp = 26, cl = q.map(z => z.w.replace(/[.,]+$/, '').toUpperCase()), ws = cl.map(z => ctx.measureText(z).width), tot = ws.reduce((a, b) => a + b, 0) + sp * (q.length - 1), fit = Math.min(1, 900 / tot); let x = -tot / 2; ctx.save(); ctx.translate(540, c.capY); const k = lerp(.72, 1, backOut(prog(t, q.s, q.s + .13))) * fit; ctx.scale(k, k); q.forEach((z, i) => { const nx = q[i + 1], act = t >= z.s - .03 && (!nx || t < nx.s - .03); text(cl[i], x + ws[i] / 2, act ? -6 : 0, size, act ? hi : '#ffffff', act ? 1.09 : 1); x += ws[i] + sp; }); ctx.restore(); }
    ctx.restore();
  };
  return { ctx, text, tag: tagBox, pointer, scope, INK, overlay };
}
