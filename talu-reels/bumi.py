# Tekstur bola bumi dari ketinggian & kedalaman laut Terrarium (AWS Open Data) -> bumi-data.js
import numpy as np,math,io,os,base64,urllib.request
from PIL import Image
from concurrent.futures import ThreadPoolExecutor
P=os.path.dirname(os.path.abspath(__file__))
def ubin(z,x0,x1,y0,y1):
    M=np.zeros(((y1-y0+1)*256,(x1-x0+1)*256),np.float32)
    def g(a):
        X,Y=a
        for k in range(3):
            try: i=np.asarray(Image.open(io.BytesIO(urllib.request.urlopen(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{X}/{Y}.png',timeout=25).read())).convert('RGB')).astype(np.float32); break
            except Exception:
                if k==2: raise
        return X,Y,i[...,0]*256+i[...,1]+i[...,2]/256-32768
    with ThreadPoolExecutor(24) as p:
        for X,Y,a in p.map(g,[(X,Y) for X in range(x0,x1+1) for Y in range(y0,y1+1)]): M[(Y-y0)*256:(Y-y0+1)*256,(X-x0)*256:(X-x0+1)*256]=a
    return M
def sampel(M,z,x0,y0,lon,lat):
    n=2**z; cx=(lon+180)/360*n*256-x0*256-.5; cy=(1-np.arcsinh(np.tan(np.radians(np.clip(lat,-85,85))))/math.pi)/2*n*256-y0*256-.5
    i=np.clip(cx.astype(int),0,M.shape[1]-2); j=np.clip(cy.astype(int),0,M.shape[0]-2); a=np.clip(cx-i,0,1)[None]; b=np.clip(cy-j,0,1)[:,None]; A=M[j][:,i]; B=M[j][:,i+1]; C=M[j+1][:,i]; D=M[j+1][:,i+1]
    return (A*(1-a)+B*a)*(1-b)+(C*(1-a)+D*a)*b
def warna(h,lat,px):
    rg=np.random.default_rng(3); la=np.abs(lat)[:,None]; laut=np.stack([np.interp(h,[-7000,-4000,-1500,-200,0],c) for c in([30,42,70,118,150],[78,98,138,182,206],[112,134,164,190,200])],-1)
    hij=np.stack([np.interp(h,[0,300,1200,2500,4500],c) for c in([122,104,112,160,236],[172,152,140,146,234],[104,88,86,112,228])],-1)
    gr=np.exp(-((la-24)/9)**2)*(lat[:,None]>-90); k=np.clip(gr*.85,0,1)[...,None]; tr=hij*(1-k)+np.array([222,198,142])*k
    es=np.clip((la-62)/8,0,1)[...,None]; tr=tr*(1-es)+np.array([240,244,244])*es
    gy,gx=np.gradient(h); sh=np.clip(1+(gx*.7+gy*.7)*px,.62,1.35)[...,None]; w=np.where((h>0)[...,None],tr*sh,laut*(1+(sh-1)*.35))
    return Image.fromarray(w.clip(0,255).astype('u1'))
def uri(im,q): f=io.BytesIO(); im.save(f,'JPEG',quality=q); print(len(f.getvalue())//1024,'KB'); return 'data:image/jpeg;base64,'+base64.b64encode(f.getvalue()).decode()
M=ubin(4,0,15,0,15); lon=(np.arange(4096)+.5)/4096*360-180; lat=90-(np.arange(2048)+.5)/2048*180; a=warna(sampel(M,4,0,0,lon,lat),lat,.00085)
# tambalan tajam: Sumatera, 94-106 BT, 6 LS - 6 LU
z=8; n=2**z; fx=lambda l:int((l+180)/360*n); fy=lambda l:int((1-math.asinh(math.tan(math.radians(l)))/math.pi)/2*n)
x0,x1,y0,y1=fx(94),fx(106),fy(6),fy(-6); M2=ubin(z,x0,x1,y0,y1); S=2048; lo=94+(np.arange(S)+.5)/S*12; la=6-(np.arange(S)+.5)/S*12; h=sampel(M2,z,x0,y0,lo,la); b=warna(h,la,.0045)
open(P+'/bumi-data.js','w').write('window.TEX_BUMI="'+uri(a,84)+'";window.TEX_SUM="'+uri(b,86)+'";')
a.resize((1400,700)).save('/tmp/claude-0/s/593223053732/scratchpad/bumi/a.jpg'); b.resize((700,700)).save('/tmp/claude-0/s/593223053732/scratchpad/bumi/b.jpg')
