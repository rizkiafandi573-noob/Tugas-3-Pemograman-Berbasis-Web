# Musik & efek asli dibuat dengan kode (tanpa kredit, tanpa lagu orang lain)
import numpy as np, subprocess, sys
SR=44100; D=float(sys.argv[1]); n=int(SR*D); L=np.zeros(n); Rr=np.zeros(n); rg=np.random.default_rng(3)
f=lambda m:440*2**((m-69)/12)
def add(s,t,p=0,v=1):
    a=int(t*SR)
    if a>=n: return
    s=s[:n-a]; L[a:a+len(s)]+=s*v*(1-p)*.7; Rr[a:a+len(s)]+=s*v*(1+p)*.7
def pad(m,d):
    t=np.arange(int(SR*d))/SR; e=np.minimum(1,t/1.6)*np.minimum(1,(d-t)/1.8)
    return e*sum(np.sin(2*np.pi*f(m)*k*(1+q)*t+k)/(k**2.1) for k in(1,2,3) for q in(-.0018,.0016))*.5
def bel(m,d=2.4):   # petikan hangat ala talempong lembut
    t=np.arange(int(SR*d))/SR; return np.minimum(1,t/.004)*(np.sin(2*np.pi*f(m)*t)*np.exp(-2.1*t)+.28*np.sin(2*np.pi*f(m)*2.01*t)*np.exp(-4*t)+.1*np.sin(2*np.pi*f(m)*3.9*t)*np.exp(-8*t))
bar=60/76*4; A=[(50,[62,66,69]),(47,[62,66,71]),(43,[59,62,67]),(45,[61,64,69])]; P=[74,78,81,83,86,83,81,78]
t=0;i=0
while t<D:
    b,c=A[i%4]; add(pad(b-0,bar+1.6),t,0,.5)
    for j,m in enumerate(c): add(pad(m,bar+1.6),t,(j-1)*.5,.2)
    for k in range(8):
        if rg.random()<(.42 if i<1 else .62): add(bel(P[int(rg.integers(0,8))]-12*(k%4==0)),t+k*bar/8+rg.normal(0,.006),rg.uniform(-.6,.6),.17+.06*(k%2==0))
    add(bel(b+12,3),t,0,.3); t+=bar;i+=1
for d,g in((.31,.28),(.47,.2),(.73,.13)):
    k=int(d*SR); L[k:]+=Rr[:-k]*g; Rr[k:]+=L[:-k]*g
e=np.minimum(1,np.arange(n)/SR/1.2)*np.minimum(1,(D-np.arange(n)/SR)/2.6); X=np.stack([L*e,Rr*e],1); X/=abs(X).max()*1.15
def save(x,name):
    x=np.atleast_2d(x.T).T; x=np.repeat(x,2,1) if x.shape[1]==1 else x
    subprocess.run(['ffmpeg','-v','error','-y','-f','s16le','-ar',str(SR),'-ac','2','-i','-','-b:a','160k',f'assets/audio/{name}.mp3'],input=(np.clip(x,-1,1)*32000).astype('<i2').tobytes(),check=True)
save(X,'musik')
def saring(x,lo,hi):
    F=np.fft.rfft(x); q=np.fft.rfftfreq(len(x),1/SR); return np.fft.irfft(F*np.exp(-(q/hi)**2)*(1-np.exp(-(q/lo)**2)),len(x))
def nm(x,p=.8): return x/abs(x).max()*p
T=lambda d:np.arange(int(SR*d))/SR
t=T(2.2); save(nm(saring(rg.normal(size=len(t)),30,190)*np.sin(np.pi*t/2.2)**1.3+.02*np.sin(2*np.pi*(45+14*t)*t)*np.sin(np.pi*t/2.2)),'sfx-angkat')
t=T(1.1); save(nm(saring(rg.normal(size=len(t)),250,1500)*np.sin(np.pi*t/1.1)**2),'sfx-angin')
t=T(.5); save(nm(np.sin(2*np.pi*(300+500*np.exp(-28*t))*t)*np.exp(-13*t)),'sfx-pin')
# air: gemericik pancuran kolam
t=T(5.2); x=saring(rg.normal(size=len(t)),500,4200)*(.75+.25*np.sin(2*np.pi*.9*t)); x=x/abs(x).max()
for _ in range(70):
    d=T(.09); a=int(rg.uniform(0,5)*SR); q=rg.uniform(500,1300); s=np.sin(2*np.pi*(q+2600*d)*d)*np.exp(-45*d)*rg.uniform(.1,.35); s=s[:len(x)-a]; x[a:a+len(s)]+=s
save(nm(x*np.minimum(1,t/.7)*np.minimum(1,(5.2-t)/1)),'sfx-air')
