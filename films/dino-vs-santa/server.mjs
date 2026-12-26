// Static server + raw-frame sink shared by the preview and render tools.
import http from 'http'; import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url'; import { createRequire } from 'module';
export const ROOT = path.dirname(fileURLToPath(import.meta.url)); const req = createRequire(import.meta.url);
const T = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.woff2': 'font/woff2', '.woff': 'font/woff', '.json': 'application/json', '.wasm': 'application/wasm' };
export const sinks = {};
export const serve = () => new Promise(r => { const s = http.createServer((q, a) => { const u = decodeURIComponent(q.url.split('?')[0]); if (q.method === 'POST') { const c = []; q.on('data', d => c.push(d)); q.on('end', async () => { await sinks[u.slice(1)](Buffer.concat(c)); a.end('ok'); }); return; } const p = path.join(ROOT, u); if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { a.writeHead(404); return a.end(); } a.writeHead(200, { 'content-type': T[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(a); }).listen(0, '127.0.0.1', () => r(s)); });
let pw; try { pw = req('playwright'); } catch { pw = createRequire('/opt/node22/lib/node_modules/')('playwright'); }
export async function open(port, page, qs = '', threads = 4) {
  const b = await pw.chromium.launch({ args: ['--use-angle=gl-egl', '--ignore-gpu-blocklist', '--disable-gpu-watchdog', '--js-flags=--max-old-space-size=4096'], env: { ...process.env, LP_NUM_THREADS: String(threads) } });
  const p = await b.newPage(); let fail; const bad = new Promise((_, r) => { fail = r; }); bad.catch(() => {}); p.on('pageerror', e => { fail(new Error('page error: ' + e.message)); console.log('PAGE', e.message, (e.stack || '').split('\n').slice(1, 4).join(' | ')); }); p.on('console', m => { const t = m.text(); if (m.type() === 'error' || t.startsWith('!')) console.log('LOG', t.slice(0, 1500)); });
  await p.goto(`http://127.0.0.1:${port}/${page}?${qs}`); await Promise.race([p.waitForFunction('window.ready', null, { timeout: 60000 }), bad]); return { b, p };
}
