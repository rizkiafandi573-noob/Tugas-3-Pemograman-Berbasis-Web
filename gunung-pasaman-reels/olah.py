# Peta & medan Gunung Pasaman: ketinggian Terrarium (AWS Open Data) + Overture/OSM. 1 unit = 1 km.
import numpy as np,math,json,io,os,base64,urllib.request
from PIL import Image,ImageDraw,ImageFilter
from concurrent.futures import ThreadPoolExecutor
P=os.path.dirname(os.path.abspath(__file__)); LON,LAT=99.9655,0.0605; KX,KY=111.32,110.57; B=9.; z=13; n=2**z
fx=lambda lo:(lo+180)/360*n; fy=lambda la:(1-np.arcsinh(np.tan(np.radians(la)))/math.pi)/2*n
x0,x1=int(fx(LON-10/KX)),int(fx(LON+10/KX)); y0,y1=int(fy(LAT+10/KY)),int(fy(LAT-10/KY))
def g(a):
    X,Y=a; i=np.asarray(Image.open(io.BytesIO(urllib.request.urlopen(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{X}/{Y}.png',timeout=30).read())).convert('RGB')).astype(float); return X,Y,i[...,0]*256+i[...,1]+i[...,2]/256-32768
M=np.zeros(((y1-y0+1)*256,(x1-x0+1)*256))
with ThreadPoolExecutor(8) as p:
    for X,Y,a in p.map(g,[(X,Y) for X in range(x0,x1+1) for Y in range(y0,y1+1)]): M[(Y-y0)*256:(Y-y0+1)*256,(X-x0)*256:(X-x0+1)*256]=a
def tinggi(N):
    u=np.linspace(-B,B,N); cx=(fx(LON+u/KX)-x0)*256-.5; cy=(fy(LAT-u/KY)-y0)*256-.5; X,Y=np.meshgrid(cx,cy); i,j=X.astype(int),Y.astype(int); a,b=X-i,Y-j
    return (M[j,i]*(1-a)+M[j,i+1]*a)*(1-b)+(M[j+1,i]*(1-a)+M[j+1,i+1]*a)*b
G=301; H=tinggi(G)
def puncak(lo,la,r=.6):
    x,zz=(lo-LON)*KX,-(la-LAT)*KY; u=np.linspace(-B,B,G); m=(np.abs(u[None]-x)<r)&(np.abs(u[:,None]-zz)<r); k=np.argmax(np.where(m,H,-1)); return [round(u[k%G],3),round(u[k//G],3),round(float(H.flat[k]))]
pk={'pasaman':puncak(99.9536,.0536),'talamau':puncak(99.9838,.0783),'nilam':puncak(99.945,.0288)}; print(pk)
a,b=pk['pasaman'],pk['talamau']; print('jarak Pasaman-Talamau km',math.hypot(a[0]-b[0],a[1]-b[1]))
def lap(nm): return json.load(open(f"{os.environ['DATA']}/{nm}.json"))
K=lambda c:((c[0]-LON)*KX,-(c[1]-LAT)*KY)
def garis(ge): return [ge['coordinates']] if ge['type']=='LineString' else ge['coordinates'] if ge['type']=='MultiLineString' else []
seg=[(f['properties']['cls'],[[K(c) for c in l] for l in garis(f['geometry'])]) for f in lap('segment')]; wat=[(f['properties']['cls'],[[K(c) for c in l] for l in garis(f['geometry'])]) for f in lap('water')]
bg=[K(f['geometry']['coordinates']) for f in lap('building')]
W={'trunk':(.13,'#e0876c'),'primary':(.11,'#e9ab7c'),'secondary':(.1,'#e8c47e'),'tertiary':(.075,'#ecd79a'),'residential':(.03,'#fffdf6'),'unclassified':(.035,'#fffdf6')}
def lukis(im,R,S,halus):
    d=ImageDraw.Draw(im); s=S/(2*R); t=lambda l:[((x+R)*s,(y+R)*s) for x,y in l]
    for c,ls in wat:
        for l in ls: d.line(t(l),fill='#6fb0c6',width=max(1,int((.1 if c=='river' else .045)*s)),joint='curve')
    for x,y in bg:
        if abs(x)<R and abs(y)<R: q=max(.5,.016*s); d.rectangle([(x+R)*s-q,(y+R)*s-q,(x+R)*s+q,(y+R)*s+q],fill='#c05a42' if halus else '#cf9b86')
    for k in ('unclassified','residential','tertiary','secondary','primary','trunk'):
        for c,ls in seg:
            if c==k:
                for l in ls: d.line(t(l),fill=W[k][1],width=max(1,int(W[k][0]*s)),joint='curve')
    return im
def uri(im,q): f=io.BytesIO(); im.save(f,'JPEG',quality=q); print(len(f.getvalue())//1024,'KB'); return 'data:image/jpeg;base64,'+base64.b64encode(f.getvalue()).decode()
rg=np.random.default_rng(4)
def bising(S,k): return np.asarray(Image.fromarray((rg.random((k,k))*255).astype('u1')).resize((S,S),Image.BICUBIC)).astype(float)/255-.5
# tekstur medan: warna menurut ketinggian + lereng + bayangan bukit
S=2048; h=tinggi(S); gy,gx=np.gradient(h,2*B*1000/S); hh=h+bising(S,60)*260+bising(S,240)*120
st=[0,120,350,800,1500,2100,2900]; wr=np.array([[226,217,180],[205,212,150],[150,186,112],[96,150,88],[70,126,80],[92,134,86],[142,150,112]],float)
rgb=np.stack([np.interp(hh,st,wr[:,i]) for i in range(3)],-1); sl=np.hypot(gx,gy); q=np.clip((sl-.75)/.6,0,1)[...,None]*.55; rgb=rgb*(1-q)+np.array([150,132,104])*q
sh=np.clip(1+.55*(-gx*.75-gy*.55)/np.sqrt(1+sl**2),.55,1.35)*(1+.16*bising(S,700)+.1*bising(S,300)); med=Image.fromarray((rgb*sh[...,None]).clip(0,255).astype('u1')); med=lukis(med,B,S,True)
# peta datar di sekitarnya, memudar di tepi data
R=30.; S2=2048; dat=Image.fromarray((np.array([238,234,221])+(bising(S2,40)+bising(S2,120))[...,None]*np.array([14,8,22])).clip(0,255).astype('u1')); pet=lukis(dat.copy(),R,S2,False)
mk=Image.new('L',(S2,S2),0); ImageDraw.Draw(mk).rectangle([((99.66-LON)*KX+R+3)*S2/60,(-(.17-LAT)*KY+R+2)*S2/60,((100.12-LON)*KX+R-2)*S2/60,(-(-.27-LAT)*KY+R)*S2/60],fill=255); pet=Image.composite(pet,dat,mk.filter(ImageFilter.GaussianBlur(50)))
# pohon: makin rapat di hutan lereng
T=[]; u=rg.uniform(-B+.1,B-.1,(60000,2)); ij=((u+B)/(2*B)*(G-1)).astype(int); hv=H[ij[:,1],ij[:,0]]; bb=np.array(bg); bb=bb[(np.abs(bb)<B).all(1)]; gr=set(map(tuple,(bb/.15).astype(int)))
for (x,y),v in zip(u,hv):
    if rg.random()<np.interp(v,[0,250,500,2000,2600,2900],[.03,.1,.42,.42,.16,.04]) and (int(x/.15),int(y/.15)) not in gr: T+=[round(x,2),round(y,2)]
print('pohon',len(T)//2,'bangunan di maket',len(bb))
o=dict(B=B,R=R,G=G,H=[int(max(0,v)) for v in H.ravel()],puncak=pk,pohon=T)
open(P+'/peta-data.js','w').write('window.PETA='+json.dumps(o,separators=(',',':'))+';window.TEX_MEDAN="'+uri(med,86)+'";window.TEX_PETA="'+uri(pet,82)+'";')
med.resize((700,700)).save(os.environ['DATA']+'/../med.jpg'); pet.resize((700,700)).save(os.environ['DATA']+'/../pet.jpg')
