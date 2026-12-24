"""story.json -> build/timing.json + build/audio.wav (voice, original synth music, sfx)"""
import asyncio, json, os, subprocess, certifi, numpy as np
if os.environ.get('SSL_CERT_FILE'): certifi.where=lambda: os.environ['SSL_CERT_FILE']   # honour a custom CA bundle
import edge_tts
SR=48000; B='build'; os.makedirs(B,exist_ok=True)
VOICE='en-US-ChristopherNeural'; story=json.load(open('story.json')); rng=np.random.default_rng(4)
async def say(text,name,rate='+22%',pitch='+14Hz'):
    p=f'{B}/{name}'
    for k in range(5):
        try:
            w=[]
            with open(p+'.mp3','wb') as f:
                async for c in edge_tts.Communicate(text,VOICE,rate=rate,pitch=pitch,boundary='WordBoundary').stream():
                    if c['type']=='audio': f.write(c['data'])
                    elif c['type']=='WordBoundary': w.append([c['offset']/1e7,(c['offset']+c['duration'])/1e7,c['text']])
            if w: break
        except Exception as e: print('retry',e); await asyncio.sleep(2+2*k)
    else: raise SystemExit('voice service failed')
    raw=subprocess.run(['ffmpeg','-v','error','-i',p+'.mp3','-f','f32le','-ac','1','-ar',str(SR),'-'],capture_output=True,check=True).stdout
    return np.frombuffer(raw,np.float32).copy(),w
def lp(x,f):  # fft filters
    X=np.fft.rfft(x); q=np.fft.rfftfreq(len(x),1/SR); return np.fft.irfft(X/(1+(q/f)**4),len(x))
def hp(x,f): return x-lp(x,f)
def T(d): return np.arange(int(d*SR))/SR
def noise(d): return rng.standard_normal(int(d*SR))
def note(f,d,kind='pluck'):
    t=T(d)
    if kind=='pluck': return sum(np.sin(2*np.pi*f*n*t)*np.exp(-t*(5+3*n))/n for n in (1,2,3,4))*.5
    if kind=='bass': return np.tanh(2*np.sin(2*np.pi*f*t))*np.exp(-t*3.5)*np.minimum(1,t*200)
    if kind=='horn': return lp(sum(np.sin(2*np.pi*f*n*t)/n for n in range(1,9))*np.minimum(1,t*40)*np.exp(-t*4),2200)
def kick(): t=T(.32); return np.sin(2*np.pi*(48*t+9*(1-np.exp(-t*28))))*np.exp(-t*11)
def snare(): t=T(.2); return hp(noise(.2),1200)*np.exp(-t*22)*.5+np.sin(2*np.pi*190*t)*np.exp(-t*26)*.4
def hat(): t=T(.06); return hp(noise(.06),7000)*np.exp(-t*70)*.35
def whoosh(d=.45): t=T(d); return lp(hp(noise(d),400),2600)*np.sin(np.pi*t/d)**2*.8
def boom(): t=T(1.6); return np.tanh(3*np.sin(2*np.pi*(34*t+14*(1-np.exp(-t*9))))*np.exp(-t*2.6))+lp(noise(1.6),900)*np.exp(-t*7)*1.2
def boing(): t=T(.4); return np.sin(2*np.pi*(170*t+22*np.sin(2*np.pi*11*t)*np.exp(-t*6)/3+260*t*t))*np.exp(-t*7)*.6
def pop(): t=T(.09); return np.sin(2*np.pi*(420*t+2600*t*t))*np.exp(-t*30)*.7
def ding(): t=T(1.1); return sum(np.sin(2*np.pi*f*t)*a for f,a in((1568,.5),(2093,.35),(3136,.2)))*np.exp(-t*4)*.6
def cricket():
    t=T(.5); return np.sin(2*np.pi*4300*t)*(np.sin(2*np.pi*22*t)>0)*np.sin(np.pi*t/.5)*.12
def laughs(d):
    t=T(d); o=np.zeros_like(t)
    for i in range(14):   # crude crowd: many detuned "ha" pulses
        f=rng.uniform(150,420); r=rng.uniform(4.2,6.2); ph=rng.uniform(0,1)
        g=((t*r+ph)%1); env=np.exp(-g*5)*np.minimum(1,g*30)
        v=sum(np.sin(2*np.pi*f*(1+.06*(1-g))*n*t+ph*6)*np.exp(-((f*n-850)/600)**2) for n in range(1,9)); o+=v*env
    return o/14*np.sin(np.pi*t/d)**.4
async def main():
    h,hw=await say('Huss!','huss','+25%','+6Hz')
    a=np.abs(h); k=np.where(a>.02*a.max())[0]; h=h[k[0]:k[-1]]; h=h[:int(.34*SR)]; h/=np.abs(h).max()
    n=len(h); br=hp(noise(n/SR)[:n],1500)*np.interp(np.arange(n)/n,[0,.12,.3,.6,.8,1],[0,.5,.06,.1,.45,0]); h=h*.9+br*.22
    h*=np.interp(np.arange(n)/n,[0,.02,.85,1],[0,1,1,0])
    gapafter={'grandma':.1,'reach':.12,'belly':.75,'silent':1.0,'answer':.28,'normal':.85,'ruler12':.25,'mayor2':.2,'huss5':.35}
    lead={'fly':0,'bed':.35}
    t=.12; shots=[]; words=[]; vo=[]; hus=[]; start={}
    sem=asyncio.Semaphore(6)
    async def one(n,x):
        async with sem: return n,await say(x,n)
    clips=dict(await asyncio.gather(*[one(n,x) for n,x in story if not x.startswith('HUSS')]))
    for name,text in story:
        t+=lead.get(name,0); s=max(0,t-.05) if shots else 0; start[name]=s
        if text.startswith('HUSS'):
            for i in range(3): hus.append(t); words.append([round(t,3),round(t+.3,3),'HUSS!']); t+=.36
            t+=.1+gapafter.get(name,0)
        else:
            x,w=clips[name]; a0=max(0,w[0][0]-.03); a1=w[-1][1]+.08; x=x[int(a0*SR):int(a1*SR)]
            f=int(.02*SR); x[-f:]*=np.linspace(1,0,f); vo.append((t,x)); sh=text.split()
            assert len(sh)==len(w),(text,w)
            for (p,q,_),z in zip(w,sh): words.append([round(t+p-a0,3),round(t+q-a0,3),z])
            t+=a1-a0+.07+gapafter.get(name,0)
        shots.append([round(s,3),name])
    dur=round(np.ceil(t*30)/30,3); N=int(dur*SR)+SR*2
    V=np.zeros(N); X=np.zeros(N); Mu=np.zeros(N)
    def put(b,at,x,g=1):
        i=int(max(0,at)*SR); x=x[:N-i]; b[i:i+len(x)]+=x*g
    for at,x in vo: put(V,at,x/np.abs(x).max(),.85)
    for at in hus: put(V,at,h,.95)
    wt=lambda shot,word:[w for w in words if w[0]>=start[shot] and w[2].lower().strip('.,?!')==word][0][0]
    # ---- music: 112 bpm, original minor loop -------------------------------------------------
    bt=60/112; quiet=start['allbump']; impact=wt('belly','did')+.32
    roots=[45,41,48,43]; hz=lambda m:440*2**((m-69)/12); mel=[0,7,12,15,12,7,10,7]; alt=[0,4,7,12,7,4,12,7]
    def beat(t0,t1,level):
        i=0
        while t0+i*bt/2<t1:
            at=t0+i*bt/2; bar=(i//8)%4; r=roots[bar]; seq=mel if bar in(0,) else alt
            put(Mu,at,note(hz(r+24+seq[i%8]),.5),.20)
            if i%8 in(0,3,6): put(Mu,at,note(hz(r-0),.45,'bass'),.22 if level else .14)
            if level>0:
                if i%4==0: put(Mu,at,kick(),.55)
                if i%4==2: put(Mu,at,snare(),.33)
                put(Mu,at,hat(),.25); 
            if level>1:
                if i%8 in(3,5): put(Mu,at,kick(),.4)
                if i%2: put(Mu,at,note(hz(r+12+(3 if bar==0 else 4)),.3,'horn'),.13); put(Mu,at,note(hz(r+19),.3,'horn'),.13)
            i+=1
    beat(.0,start['train'],0); beat(start['train'],start['ruler12'],1); beat(start['ruler12'],start['champ'],0)
    beat(start['champ'],start['reach'],1)
    beat(quiet,start['bed']-1.1,2); beat(start['nobody'],dur+.1,1)
    for at in(start['reach'],start['bed']-1.1): i=int(at*SR); Mu[i:i+int(.04*SR)]*=np.linspace(1,0,int(.04*SR)); Mu[i+int(.04*SR):int((quiet if at<quiet else start['nobody'])*SR)]=0
    # ---- sfx -------------------------------------------------------------------------------
    for s,nm in shots[1:]:
        if nm not in('silent','belly','reach','bed'): put(X,s-.1,whoosh(.28),.16)
    for nm,w in(('ruler11','eleven'),('ruler12','twelve'),('grandma','poke')): put(X,wt(nm,w),pop() if nm=='grandma' else ding(),.35)
    put(X,start['laugh']+.7,laughs(1.9),.5)
    d=impact-start['reach']; tt=T(d); put(X,start['reach'],np.sin(2*np.pi*(90*tt+60*tt**3/d**2))*(tt/d)**2,.16)
    put(X,impact,boom(),.95); put(X,impact,boing(),.4); put(X,start['fly'],whoosh(1.0),.35); land=wt('fly','next')+.1; put(X,land,boom(),.5)
    for k in(.1,.75,1.45): put(X,start['silent']+k,cricket(),.9)
    put(X,start['allbump']+.3,boing(),.3); put(X,start['allbump']+.8,boing(),.3)
    for nm in('baker2','police2'): put(X,wt(nm,'bumped')+.1,boom(),.28); put(X,wt(nm,'bumped')+.1,boing(),.4); put(X,wt(nm,'bumped')+.2,whoosh(.5),.3)
    won=wt('mayor2','won'); put(X,wt('mayor2','bumped')+.1,boing(),.3); put(X,won-.05,boom(),.45)
    grow=wt('bed','arms'); tt=T(.7); put(X,grow,np.sin(2*np.pi*(200*tt+500*tt*tt))*np.sin(np.pi*tt/.7),.14); put(X,wt('end','me')-.1,ding(),.35)
    # duck music under voice, then master
    env=lp(np.abs(V),6); env=np.clip(env/(np.percentile(env,90)+1e-6),0,1); mix=V+X*.9+Mu*(.95-.45*env)
    i=int(dur*SR); mix=mix[:i]; mix[-1200:]*=np.linspace(1,0,1200); mix=np.tanh(mix*.9)
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-af','loudnorm=I=-14:TP=-1.5','-ar','48000','-ac','2',f'{B}/audio.wav'],input=mix.astype(np.float32).tobytes(),check=True)
    cues=dict(impact=impact,land=land,won=won,grow=grow,poke=wt('grandma','poke'),b2=wt('baker2','bumped')+.1,p2=wt('police2','bumped')+.1,m2=wt('mayor2','bumped')+.1)
    json.dump(dict(dur=dur,shots=shots,words=words,cues=cues),open(f'{B}/timing.json','w')); print(dur,len(words),cues); print(shots)
asyncio.run(main())
