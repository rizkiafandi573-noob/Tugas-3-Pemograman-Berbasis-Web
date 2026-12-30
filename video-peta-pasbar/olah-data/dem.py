import urllib.request,concurrent.futures as cf,io,math,numpy as np
from PIL import Image
Z=11;N=2**Z;T=256
lon2x=lambda l:(l+180)/360*N; lat2y=lambda a:(1-math.asinh(math.tan(math.radians(a)))/math.pi)/2*N
W,E_,S_,N_=99.0,100.25,-0.25,1.0
x0,x1=int(lon2x(W)),int(lon2x(E_));y0,y1=int(lat2y(N_)),int(lat2y(S_))
def g(a):
    x,y=a;return a,np.asarray(Image.open(io.BytesIO(urllib.request.urlopen(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{Z}/{x}/{y}.png',timeout=40).read())).convert('RGB')).astype(float)
M=np.zeros(((y1-y0+1)*T,(x1-x0+1)*T))
with cf.ThreadPoolExecutor(12) as ex:
    for (x,y),a in ex.map(g,[(x,y) for x in range(x0,x1+1) for y in range(y0,y1+1)]): M[(y-y0)*T:(y-y0+1)*T,(x-x0)*T:(x-x0+1)*T]=a[...,0]*256+a[...,1]+a[...,2]/256-32768
np.savez_compressed('dem.npz',M=M.astype('f4'),x0=x0,y0=y0,Z=Z)
print(M.shape,M.min(),M.max())
def at(lo,la): return M[int((lat2y(la)-y0)*T),int((lon2x(lo)-x0)*T)]
bx=[int((lon2x(l)-x0)*T) for l in(99.9,100.08)];by=[int((lat2y(l)-y0)*T) for l in(0.16,0.0)]
s=M[by[0]:by[1],bx[0]:bx[1]];i=np.unravel_index(s.argmax(),s.shape);X=(bx[0]+i[1])/T+x0;Y=(by[0]+i[0])/T+y0
print('puncak',s.max(),X/N*360-180,math.degrees(math.atan(math.sinh(math.pi*(1-2*Y/N)))),'laut',at(99.4,0.0))
