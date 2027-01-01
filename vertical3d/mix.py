# python mix.py <story folder> <demucs stems folder> <whisper words of the long video .json> [tempo]
# One Short out of a long video with a lot of talk: only the chosen phrases of the voice stem, one after the other, over the music + effects
# stem, which runs on underneath and jumps with slow crossfades (never a cut in the music). Then everything a little faster (pitch kept).
# phrases.json: [{a, b (seconds of the long video), t (what is said), gap, jump: 1 = the music jumps here too, slow: longer pauses, hold, th, exact}]
# Writes sound.m4a, words.json (times of the finished sound) and parts.json into the story folder; then write script.txt and run timing.py.
import numpy as np, json, soundfile as sf, sys, subprocess, os
S,D,WF=sys.argv[1:4]; T=float(sys.argv[4]) if len(sys.argv)>4 else 1.0; SR=44100
v,_=sf.read(f'{D}/vocals.wav'); b=sum(sf.read(f'{D}/{n}.wav')[0] for n in ('drums','bass','other')); W=json.load(open(WF)); words=[w for s in W for w in s['words']]
H=int(SR*0.01); mono=v.mean(1); n=len(mono)//H; E=20*np.log10(np.sqrt((mono[:n*H].reshape(n,H)**2).mean(1))+1e-6); E=np.convolve(E,np.ones(3)/3,'same')
# phrases: [start, end, gap before, bed jump?]
P=json.load(open(f'{S}/phrases.json')); out=[]; t=0.12; cuts=[]; beds=[]
def runs(a,b,TH=-28,KEEP=0.13,GAP=0.19): # speech runs; a silence longer than GAP becomes KEEP
    a=max(0,a-0.07); b+=0.09; i,j=int(a*100),int(b*100); on=np.where(E[i:j]>TH)[0]; R=[]
    for k in on:
        if R and (k-R[-1][1])/100<=GAP: R[-1][1]=k
        else: R.append([k,k])
    R=[r for r in R if r[1]-r[0]>=3]; return [(max(0,a+r[0]/100-0.03),a+(r[1]+1)/100+0.055) for r in R]
for k,p in enumerate(P):
    R=runs(p['a'],p['b'],p.get('th',-28)) if not p.get('exact') else [(p['a'],p['b'])]; t+=p.get('gap',0.1)
    if k==0 or p.get('jump'): beds.append([t-0.10,R[0][0]-0.10])
    for m,(s,e) in enumerate(R):
        if m: t+=0.13*p.get('slow',1)
        cuts.append([t,s,e,k]); t+=e-s
    t+=p.get('hold',0)
END=t+0.85; N=int(END*SR); vo=np.zeros((N,2)); bo=np.zeros((N,2))
for t0,s,e,_k in cuts:
    x=v[int(s*SR):int(e*SR)].copy(); f=int(0.018*SR); r=np.linspace(0,1,f)[:,None]; x[:f]*=r; x[-f:]*=r[::-1]; i=int(t0*SR); x=x[:N-i]; vo[i:i+len(x)]+=x
X=0.5
for k,(t0,s) in enumerate(beds):
    t1=beds[k+1][0] if k+1<len(beds) else END; a=max(0,t0-(X/2 if k else 0)); z=min(END,t1+(X/2 if k+1<len(beds) else 0)); s0=s-(t0-a); 
    if s0<0: a-=s0; s0=0
    x=b[int(s0*SR):int((s0+z-a)*SR)].copy(); f=int(X*SR); q=np.sin(np.linspace(0,np.pi/2,f))[:,None]
    if k: x[:f]*=q
    if k+1<len(beds): x[-f:]*=q[::-1]
    i=int(a*SR); x=x[:N-i]; bo[i:i+len(x)]+=x
mix=vo+bo*0.95; f=int(0.35*SR); mix[-f:]*=np.linspace(1,0,f)[:,None]; m=np.abs(mix).max(); sf.write(f'{S}/mix_raw.wav',mix/max(1,m/0.98),SR)
Wo=[]; used=set()
for k,p in enumerate(P): # every word of the phrase goes to the run it overlaps most (or the nearest one), so none is lost
    c=[q for q in cuts if q[3]==k]
    for i,w in enumerate(words):
        m=(w['s']+w['e'])/2
        if i in used or not (p['a']-0.15<=m<=p['b']+0.1): continue
        used.add(i); q=max(c,key=lambda q:min(w['e'],q[2])-max(w['s'],q[1])); t0,s,e,_=q; x,y=min(max(w['s'],s),e-0.06),max(min(w['e'],e),s+0.12)
        if y<=x+0.05: y=min(e,x+0.12)
        Wo.append(dict(w=w['w'],s=round((t0+x-s)/T,3),e=round((t0+y-s)/T,3)))
json.dump([dict(words=Wo)],open(f'{S}/words.json','w'),ensure_ascii=False); L=round(END/T,2); json.dump([[0,L]],open(f'{S}/parts.json','w')); print('length',L,'of',round(END,2))
subprocess.check_call(['ffmpeg','-y','-v','error','-i',f'{S}/mix_raw.wav','-af',f'rubberband=tempo={T}:pitchq=quality:formant=preserved','-ar','48000','-c:a','aac','-b:a','224k',f'{S}/sound.m4a']); os.remove(f'{S}/mix_raw.wav')
for k,p in enumerate(P):
    c=[q for q in cuts if q[3]==k]; print(f"{c[0][0]/T:7.2f} {(c[-1][0]+c[-1][2]-c[-1][1])/T:7.2f}  <- {c[0][1]:.2f}-{c[-1][2]:.2f} {p['t']}")
