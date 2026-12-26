// node cues.mjs [out.json]  -> shot table + every sound/voice cue, in film time
import { serve, open } from './server.mjs'; import fs from 'fs'; const s = await serve(); const { b, p } = await open(s.address().port, 'index.html', 'w=64', 2);
const r = await p.evaluate('(async()=>({ shots: info(), cues: await cues() }))()'); fs.mkdirSync('out', { recursive: true }); fs.writeFileSync(process.argv[2] || 'out/cues.json', JSON.stringify(r)); await b.close(); process.exit();
