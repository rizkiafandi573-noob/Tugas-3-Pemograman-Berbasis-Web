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
# laut: debur pelan yang naik turun, lebih keras saat badai (2,7-5,3) dan hujan (23-26)
t=T(D); k=lambda a,b,l=.5:np.clip((t-a)/l,0,1)*np.clip((b-t)/l,0,1)
def laut(s):
    g=np.random.default_rng(s); x=g.normal(size=n); y=saring(x,40,520); z=saring(g.normal(size=n),500,3800)
    q=.55+.45*np.sin(2*np.pi*.17*t+s)*np.sin(2*np.pi*.071*t+1); return nm(y,1)*(.5+.5*q)+nm(z,1)*.45*q**2
bd=.5+.95*k(2.65,5.35,.12)+.35*k(22.6,26.6,1.2); hj=k(2.65,5.35,.1)+k(22.9,26.9,1)
S=[laut(s)*bd+nm(saring(np.random.default_rng(s+9).normal(size=n),1800,9000),1)*hj*.34 for s in(1,2)]
e2=np.minimum(1,t/.5)*np.minimum(1,(D-t)/2); S=np.stack(S,1)*e2[:,None]
def taruh(x,a,v):
    a=int(a*SR); x=x[:n-a]; S[a:a+len(x)]+=x[:,None]*v
w=T(1.3); byur=nm(saring(rg.normal(size=len(w)),120,3600)*np.minimum(1,w/.05)*np.exp(-3.1*w),1); u=T(.9); desir=nm(saring(rg.normal(size=len(u)),200,2400)*np.sin(np.pi*u/.9)**2,1)
dn=T(1.6); dentum=np.sin(2*np.pi*(38+30*np.exp(-9*dn))*dn)*np.exp(-3.2*dn)
taruh(dentum,2.68,.95); taruh(byur,2.68,.8); taruh(desir,5.0,.5)
for f0 in(5.6,9.4,13.2,17.2,21.4,26.2): taruh(byur,f0+.5,.5); taruh(desir,f0-.45,.28)
for f0 in(5.6,9.4,13.2,17.2,21.4,26.2): d=T(1.6); taruh(np.sin(2*np.pi*880*d)*np.exp(-5*d)+.3*np.sin(2*np.pi*1760*d)*np.exp(-8*d),f0+.08,.10)
mus=X*(1-.35*k(2.65,5.35,.2))[:,None]; Z=mus*.62+S*.30; Z/=abs(Z).max()*1.03; save(Z,'campuran')
