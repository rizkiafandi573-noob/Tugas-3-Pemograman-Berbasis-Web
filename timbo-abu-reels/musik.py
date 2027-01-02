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
# Babak: kampung 0-6.3, gempa 7.1-10.4, sunyi 10.4-13.4, tenda hujan 13.4-18, bangun 18-26, papan 26-30.2, terbang 30.2-akhir
t=T(D); k=lambda a,b,l=.5,m=None:np.clip((t-a)/l,0,1)*np.clip((b-t)/(m or l),0,1)
nz=lambda s:np.random.default_rng(s).normal(size=n)
S=np.zeros((n,2))
def taruh(x,a,v,p=0):
    a=int(a*SR); x=x[:n-a]; S[a:a+len(x),0]+=x*v*(1-p); S[a:a+len(x),1]+=x*v*(1+p)
for c in(0,1):
    S[:,c]+=nm(saring(nz(20+c),150,900),1)*.16*(.6+.4*np.sin(t*.9+c))*(k(-1,6.6)+k(18,D+2,2))          # angin
    S[:,c]+=nm(saring(nz(30+c),1500,8000),1)*.24*k(13.4,18.1,.5)+nm(saring(nz(32+c),200,900),1)*.12*k(13.4,18.1,.5)  # hujan di tenda
    S[:,c]+=nm(saring(nz(40+c),18,85),1)*1.5*k(6.9,10.6,.35,1.8)+nm(saring(nz(42+c),90,700),1)*.5*k(7.4,10.3,.4,2)  # gemuruh
def kicau(a,f0,v,p):
    d=T(.11); taruh(np.sin(2*np.pi*(f0*d+1800*d*d*np.sign(rg.random()-.5)))*np.sin(np.pi*d/.11)**2,a,v,p)
for a in list(np.arange(.3,6,.55))+list(np.arange(19,36.5,.9)):
    f0=rg.uniform(2400,4200); p=rg.uniform(-.7,.7); a+=rg.uniform(0,.3)
    for j in range(int(rg.integers(2,5))): kicau(a+j*.13,f0*(1+.06*j),.07,p)
for j in range(60):      # kepak burung panik
    d=T(.05); taruh(nm(saring(rg.normal(size=len(d)),300,2600)*np.sin(np.pi*d/.05),1),6.4+rg.random()*1.5,.10,rg.uniform(-.8,.8))
def pukul(a,f0,dc,v,p=0,ns=.6):
    d=T(.5); taruh((np.sin(2*np.pi*f0*d)*np.exp(-dc*d)+ns*nm(saring(rg.normal(size=len(d)),200,3200),1)*np.exp(-dc*1.6*d)),a,v,p)
for j in range(34): pukul(7.55+rg.random()**1.3*2.2,rg.uniform(70,190),rg.uniform(9,18),rg.uniform(.12,.34),rg.uniform(-.7,.7),1)
pukul(7.1,46,5,.9,0,.2)
u=T(1.5); taruh(nm(saring(rg.normal(size=len(u)),300,1800)*np.sin(np.pi*u/1.5)**2,1),7.9,.22)
for a in np.arange(18.5,25.9,.392):   # palu dua orang
    pukul(a,820,38,.13,.4,.5)
    if int(a*3)%2: pukul(a+.2,610,34,.09,-.4,.5)
for j in range(260):     # tepuk tangan warga
    a=26.5+rg.random()*3.6; d=T(.05); taruh(nm(saring(rg.normal(size=len(d)),700,3800)*np.exp(-90*d),1),a,.13*min(1,(30.2-a)/1.2+.1),rg.uniform(-.8,.8))
w=T(1.8); taruh(nm(saring(rg.normal(size=len(w)),250,1500)*np.sin(np.pi*w/1.8)**2,1),30.0,.36)
# Musik dari video yang dikirim pengguna (berkas tidak ikut disimpan di GitHub): dipotong di jeda alaminya.
q=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',sys.argv[2],'-f','s16le','-ar',str(SR),'-ac','2','-'],capture_output=True).stdout,'<i2').reshape(-1,2)/32768
M=np.zeros((n,2))
def pasang(a,b,ke,msk,klr):   # bagian a-b detik musik diletakkan di detik ke
    x=q[int(a*SR):int(b*SR)].copy(); u=np.arange(len(x))/SR; x*=(np.minimum(1,u/msk)*np.minimum(1,(u[-1]-u)/klr))[:,None]; o=int(ke*SR); x=x[:n-o]; M[o:o+len(x)]+=x
pasang(9.45,16.9,0,.05,.5)            # kampung yang ceria, putus saat bumi berguncang
pasang(0,16.38,13.1,.25,.12)          # bagian pelan di tenda, lalu naik tepat saat warga membangun (18,0)
pasang(56.15,65.05,29.52,.03,.3)      # bagian akhir saat layangan terbang lagi
M/=abs(M).max()
for a,mm in((10.9,74),(11.8,69),(12.5,71)): taruh(bel(mm,2.6),a,.07)
e2=np.minimum(1,(D-t)/.5); Z=(M*.95+S*.42*(1-.45*k(18,D+2,1))[:,None])*np.minimum(1,t/.05)[:,None]*e2[:,None]
Z=np.tanh(Z*1.2); Z/=abs(Z).max()*1.03; save(Z,'campuran')
