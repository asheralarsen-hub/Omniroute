// Renders one film's frames in headless Chromium.
// node render.mjs <episode> [--out dir] [--scale .5] [--times 0,1.2] [--workers 4]
import { createRequire } from 'module'; import http from 'http'; import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
let chromium; try { ({ chromium } = await import('playwright')); } catch { ({ chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright')); }
const root = path.dirname(fileURLToPath(import.meta.url)), ep = process.argv[2], arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const out = path.resolve(arg('out', path.join(root, 'episodes', ep, 'build/frames'))), scale = arg('scale', '1'), workers = +arg('workers', 4), times = arg('times', ''); fs.mkdirSync(out, { recursive: true });
const TY = { '.js': 'text/javascript', '.html': 'text/html', '.json': 'application/json', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => { const f = path.join(root, path.normalize(decodeURIComponent(q.url.split('?')[0]))); fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TY[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); }); await new Promise(r => srv.listen(0, '127.0.0.1', r));
const url = `http://127.0.0.1:${srv.address().port}/index.html?render=1&ep=${ep}&scale=${scale}`;
let jobs = null, done = 0, busy = 0; const t0 = Date.now(), errs = [];
const work = async id => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage();
  p.on('pageerror', e => { console.log('PAGE ERROR', e.stack || e.message); process.exit(1); }); p.on('console', m => { if (m.type() === 'error') console.log('console:', m.text()); });
  await p.goto(url); await p.waitForFunction('window.ready', null, { timeout: 40000 });
  if (!jobs) { const n = await p.evaluate('film.frames'); fs.writeFileSync(path.join(root, 'episodes', ep, 'build/cues.json'), JSON.stringify(await p.evaluate('film.cues'))); jobs = times ? times.split(',').map(t => Math.round(+t * 30)) : [...Array(n).keys()]; if (!times) jobs = jobs.filter(f => !fs.existsSync(path.join(out, String(f).padStart(5, '0') + '.jpg'))); console.log('frames', jobs.length); }
  while (jobs.length) { const f = jobs.shift(), a = Date.now(), d = await p.evaluate(f => window.grab(f), f); busy += (Date.now() - a) / 1000; const n = path.join(out, String(f).padStart(5, '0') + '.jpg'); fs.writeFileSync(n + '.tmp', Buffer.from(d, 'base64')); fs.renameSync(n + '.tmp', n); if (++done % 100 === 0) console.log(done, ((Date.now() - t0) / 1000).toFixed(0) + 's'); }
  await b.close();
};
const guard = i => work(i).catch(e => { errs.push(e.message); console.log(e.message); });
const first = guard(0); while (!jobs && !errs.length) await new Promise(r => setTimeout(r, 100));
await Promise.all([first, ...Array.from({ length: Math.min(workers, jobs ? jobs.length + 1 : 1) - 1 }, (_, i) => guard(i + 1))]); srv.close(); console.log('done', done, ((Date.now() - t0) / 1000).toFixed(1) + 's', 'per frame ' + (busy / Math.max(1, done)).toFixed(2) + 's in each worker'); process.exit(errs.length ? 1 : 0);
