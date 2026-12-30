"""Musik latar lembut buatan sendiri + bunyi pin jatuh, 70 detik."""
import numpy as np,wave
R=44100;D=70;n=R*D;g=np.random.default_rng(7);mix=np.zeros((n,2))
def taruh(s,x,p=.5):
    i=int(s*R);m=min(len(x),n-i)
    if m>0: mix[i:i+m,0]+=x[:m]*(1-p)*1.4;mix[i:i+m,1]+=x[:m]*p*1.4
ch=[(146.8,220,293.7,370),(123.5,185,246.9,370),(98,196,246.9,293.7),(110,220,277.2,329.6)]
for c in range(14):
    m=int(7*R);u=np.arange(m)/R;e=np.minimum(u/1.6,1)*np.minimum((7-u)/2.2,1)
    for h,f in enumerate(ch[c%4]): taruh(c*5,sum(np.sin(2*np.pi*f*z*u+h)/z**2.3 for z in(1,2,3))*e*.028,.3+.13*h)
    for k in range(10):                      # petikan pelan
        f=ch[c%4][[0,2,1,3,2,1,3,2,1,2][k]]*2;v=np.arange(int(1.1*R))/R
        taruh(c*5+k*.5,(np.sin(2*np.pi*f*v)+.3*np.sin(4*np.pi*f*v))*np.exp(-v*5)*np.minimum(v/.006,1)*.035,.35+.3*(k%2))
v=np.arange(int(.12*R))/R
for i in range(11):
    for s in(2.95+i*.14,60.65+i*.1): taruh(s,np.sin(2*np.pi*(900-2500*v)*v)*np.exp(-v*38)*.09,.3+.4*g.random())
t=np.arange(n)/R;mix*=(np.minimum(t/.3,1)*np.clip((D-t)/2,0,1))[:,None];mix*=.7/np.abs(mix).max()
w=wave.open('/tmp/claude-0/s/494398025141/scratchpad/latar-peta.wav','wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(R);w.writeframes((mix*32767).astype('<i2').tobytes());w.close()
