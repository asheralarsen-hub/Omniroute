// node render.cjs                 -> all frames (4 workers) + build/in_this_town_croc.mp4
// node render.cjs stills 1.2 3.4  -> build/still_*.jpg
const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path'),{execFileSync}=require('child_process');
const TM=JSON.parse(fs.readFileSync('build/timing.json')),FPS=30,N=Math.round(TM.dur*FPS),types={'.html':'text/html','.js':'text/javascript','.json':'application/json','.woff2':'font/woff2'};
const srv=http.createServer((q,r)=>{const f=path.join(__dirname,path.normalize(decodeURIComponent(q.url.split('?')[0])));if(!f.startsWith(__dirname)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':types[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)});
(async()=>{await new Promise(r=>srv.listen(0,'127.0.0.1',r));const url=`http://127.0.0.1:${srv.address().port}/index.html`,st=process.argv[2]=='stills';
const jobs=st?process.argv.slice(3).map(x=>[+x,`build/still_${(+x).toFixed(2).padStart(5,'0')}.jpg`]):[...Array(N).keys()].map(i=>[i/FPS,`build/frames/${String(i).padStart(5,'0')}.jpg`]);
if(!st)fs.mkdirSync('build/frames',{recursive:true});let j=0,t0=Date.now();
await Promise.all([...Array(Math.min(4,jobs.length))].map(async()=>{const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']}),p=await b.newPage();p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>m.type()=='error'&&console.log(m.text().slice(0,400)));await p.goto(url);await p.waitForFunction('window.ready',null,{timeout:60000});
while(j<jobs.length){const[t,f]=jobs[j++];const d=await p.evaluate(t=>{renderAt(t);return document.getElementById('c').toDataURL('image/jpeg',.94)},t);fs.writeFileSync(f,Buffer.from(d.split(',')[1],'base64'));if(!st&&j%200==0)console.log(j,'/',N,((Date.now()-t0)/1000|0)+'s')}await b.close()}));
console.log('frames',jobs.length,(Date.now()-t0)/1000);srv.close();
if(!st)execFileSync('ffmpeg',['-v','error','-y','-framerate',''+FPS,'-i','build/frames/%05d.jpg','-i','build/audio.wav','-c:v','libx264','-preset','medium','-crf','18','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-shortest','-movflags','+faststart','build/in_this_town_croc.mp4'],{stdio:'inherit'})})().catch(e=>{console.error(e);process.exit(1)});
