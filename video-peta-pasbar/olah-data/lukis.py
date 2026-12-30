"""Lukis tekstur peta gaya OpenStreetMap + medan 3D, tulis ke data-peta.js."""
import numpy as np,math,io,base64,json,sys,pyarrow.parquet as pq
from PIL import Image,ImageDraw,ImageFilter
from shapely import wkb
from shapely.geometry import box,LineString
from shapely.ops import unary_union,linemerge
Image.MAX_IMAGE_PIXELS=None
OUT=sys.argv[1];W0,E0,S0,N0=99.05,100.2,-0.25,0.65;TW,TH=4096,3206;SS=2
def rd(f,cols=None): return pq.read_table(f+'.parquet').to_pylist()
BX=box(W0,S0,E0,N0)
px=lambda lo,la:((lo-W0)/(E0-W0)*TW*SS,(N0-la)/(N0-S0)*TH*SS)
im=Image.new('RGB',(TW*SS,TH*SS),'#f2efe9');d=ImageDraw.Draw(im)
def polys(g):
    g=g.intersection(BX)
    return [p for p in getattr(g,'geoms',[g]) if p.geom_type=='Polygon' and not p.is_empty]
def isi(rows,col):
    m=Image.new('L',im.size,0);dm=ImageDraw.Draw(m)
    for r in rows:
        g=wkb.loads(r['geometry'])
        if 'olygon' not in g.geom_type: continue
        for p in polys(g):
            dm.polygon([px(*c[:2]) for c in p.exterior.coords],fill=255)
            for h in p.interiors: dm.polygon([px(*c[:2]) for c in h.coords],fill=0)
    im.paste(Image.new('RGB',im.size,col),(0,0),m)
lc=rd('land_cover');lu=rd('land_use');land=rd('land');wt=rd('water')
by=lambda L,k:[r for r in L if r['subtype']==k]
isi(by(lc,'forest'),'#add19e');isi(by(lc,'shrub'),'#c8d7ab');isi(by(lc,'crop'),'#eef0d5');isi(by(lc,'grass'),'#cdebb0');isi(by(lc,'mangrove'),'#a3cfa8');isi(by(lc,'wetland'),'#c5dcc9')
isi([r for r in lu if r['class']=='orchard'],'#aedfa3');isi([r for r in lu if r['class']=='farmland'],'#eef0d5');isi([r for r in lu if r['class']=='residential'],'#d6d2d0')
isi(by(lc,'urban'),'#d6d2d0');isi([r for r in land if r['class']=='beach'],'#f5e6b8')
isi([r for r in wt if r['subtype']!='ocean'],'#aad3df')
oc=unary_union([wkb.loads(r['geometry']).intersection(BX) for r in wt if r['subtype']=='ocean' and 'olygon' in wkb.loads(r['geometry']).geom_type])
isi([{'geometry':wkb.dumps(oc)}],'#aad3df')
def garis(rows,w,col):
    for r in rows:
        g=wkb.loads(r['geometry'])
        if 'Line' not in g.geom_type: continue
        for l in getattr(g,'geoms',[g]):
            q=[px(*c[:2]) for c in l.coords];d.line(q,fill=col,width=w,joint='curve')
            if w>5:
                for x,y in(q[0],q[-1]): d.ellipse((x-w/2+.5,y-w/2+.5,x+w/2-.5,y+w/2-.5),fill=col)
garis([r for r in wt if r['class'] in('stream','canal')],3,'#aad3df');garis([r for r in wt if r['class']=='river'],8,'#8fc4d6')
sg=rd('segment');k=lambda *a:[r for r in sg if r['class'] in a]
garis(k('residential','living_street','unclassified','service','unknown'),3,'#ffffff')
garis(k('tertiary'),8,'#c9c5bd');garis(k('tertiary'),5,'#ffffff')
garis(k('secondary'),13,'#c5a05a');garis(k('secondary'),9,'#f7dc8f')
garis(k('primary'),16,'#b88a3a');garis(k('primary'),11,'#fcc56b')
garis(k('trunk'),19,'#c3583c');garis(k('trunk'),13,'#f78f6b')
im=im.resize((TW,TH),Image.LANCZOS)
# medan
def halus(a,s):
    r=int(3*s+1);k=np.exp(-.5*(np.arange(-r,r+1)/s)**2);k/=k.sum();a=a.astype('f4')
    for ax in(0,1):
        p=np.pad(a,[(r,r) if i==ax else (0,0) for i in(0,1)],'edge');o=np.zeros_like(a)
        for i,w in enumerate(k): o+=w*(p[i:i+a.shape[0]] if ax==0 else p[:,i:i+a.shape[1]])
        a=o
    return a
z=np.load('dem.npz');M=z['M'];x0,y0,Z=int(z['x0']),int(z['y0']),int(z['Z']);n=2**Z
def dem(w,h):
    lo=W0+(np.arange(w)+.5)/w*(E0-W0);la=N0-(np.arange(h)+.5)/h*(N0-S0)
    X=((lo+180)/360*n-x0)*256-.5;Y=((1-np.arcsinh(np.tan(np.radians(la)))/np.pi)/2*n-y0)*256-.5
    i=np.floor(X).astype(int);j=np.floor(Y).astype(int);fx=(X-i)[None];fy=(Y-j)[:,None]
    g=lambda a,b:M[np.ix_(j+a,i+b)]
    return np.maximum(0,(g(0,0)*(1-fx)+g(0,1)*fx)*(1-fy)+(g(1,0)*(1-fx)+g(1,1)*fx)*fy)
def mask(g,w,h):
    m=Image.new('L',(w*2,h*2),0);dm=ImageDraw.Draw(m);f=lambda c:((c[0]-W0)/(E0-W0)*w*2,(N0-c[1])/(N0-S0)*h*2)
    for p in polys(g):
        dm.polygon([f(c) for c in p.exterior.coords],fill=255)
        for q in p.interiors: dm.polygon([f(c) for c in q.coords],fill=0)
    return np.asarray(m.resize((w,h),Image.BOX)).astype(float)/255
hw,hh=2048,1603;H=dem(hw,hh)*(1-mask(oc,hw,hh));cell=(E0-W0)*111320/hw
H=np.asarray(halus(H,1.1))
gy,gx=np.gradient(H*4.5,cell);sun=np.array([-.62,-.42,.66]);sun/=np.linalg.norm(sun)   # x timur, y selatan
L=(-gx*sun[0]-gy*sun[1]+sun[2])/np.sqrt(gx**2+gy**2+1)
sh=np.zeros_like(H);dx,dy=sun[0],sun[1];tn=sun[2]/math.hypot(dx,dy);u=math.hypot(dx,dy)     # bayangan jatuh
for s in range(1,90):
    ox=int(round(dx/u*s));oy=int(round(dy/u*s));R=np.roll(np.roll(H,-ox,1),-oy,0)
    if ox<0:R[:,:-ox]=0
    if oy<0:R[:-oy]=0
    sh=np.maximum(sh,np.clip((R*4.5-H*4.5-math.hypot(ox,oy)*cell*tn)/260,0,1))
sh=np.asarray(halus(sh,1.6))
ao=np.asarray(halus(H,9));ao=np.clip((ao-H)/420,0,1)
S=np.clip(.36+.98*L,.44,1.25);S=S*(1-.26*sh)*(1-.28*ao);S/=.36+.98*sun[2]
S=np.asarray(Image.fromarray(S.astype('f4')).resize((TW,TH),Image.BICUBIC))
hb=np.asarray(Image.fromarray(H.astype('f4')).resize((TW,TH),Image.BICUBIC))
a=np.asarray(im).astype('f4')/255
tinggi=np.clip((hb-700)/1900,0,1)[...,None];a=a*(1-.30*tinggi)+np.array([.66,.62,.50])*.30*tinggi
warm=np.array([1.03,1.0,.94]);cool=np.array([.80,.90,1.10]);s=S[...,None];mix=np.clip((s-.5)/.6,0,1)
a=np.clip(a*s*(cool*(1-mix)+warm*mix),0,1)
im=Image.fromarray((a*255).astype('u1'))
b=io.BytesIO();im.save(b,'JPEG',quality=88,subsampling=0);tex=b.getvalue();im.resize((1400,1096)).save('cek.jpg')
# batas kabupaten
g=[wkb.loads(r['geometry']) for r in rd('division_area') if r['subtype']=='county' and r['names'] and r['names']['primary']=='Pasaman Barat'][0]
main=[p for p in sorted(g.geoms,key=lambda p:-p.area) if p.area>2e-5]
rings=[[[round(c[0],5),round(c[1],5)] for c in p.simplify(.0006).exterior.coords] for p in main]
pas=[wkb.loads(r['geometry']) for r in rd('division_area') if r['subtype']=='county' and r['names'] and r['names']['primary']=='Pasaman'][0]
keb=[wkb.loads(r['geometry']) for r in lu if r['class']=='orchard' and 'olygon' in wkb.loads(r['geometry']).geom_type]
mm=[mask(u,TW//2,TH//2) for u in(unary_union(main),pas,unary_union([k.buffer(0) for k in keb]).intersection(unary_union(main)))]
mk=Image.fromarray((np.stack(mm,-1)*255).astype('u1'));b=io.BytesIO();mk.save(b,'PNG');mb=b.getvalue()
import random
from shapely.geometry import Point
rr=random.Random(4);sawit=[]
ku=unary_union([k.buffer(0) for k in keb]).intersection(unary_union(main));mnx,mny,mxx,mxy=ku.bounds
from shapely.prepared import prep
pk=prep(ku)
for _ in range(60000):
    q=(rr.uniform(mnx,mxx),rr.uniform(mny,mxy))
    if pk.contains(Point(q)) and all((q[0]-a[0])**2+(q[1]-a[1])**2>.0105**2 for a in sawit): sawit.append((round(q[0],4),round(q[1],4)))
print('titik sawit',len(sawit),'luas kebun OSM km2',ku.area*111.32*110.57)
gw,gh=768,601;h=np.asarray(Image.fromarray(H.astype('f4')).resize((gw,gh),Image.BOX));h16=np.clip(h,0,65535).astype('<u2')
# jalan lintas (trunk) sebagai garis untuk dianimasikan
tr=linemerge([wkb.loads(r['geometry']) for r in k('trunk') if wkb.loads(r['geometry']).intersects(g)]);tr=[l for l in getattr(tr,'geoms',[tr])]
jal=[[[round(c[0],4),round(c[1],4)] for c in l.simplify(.0008).coords] for l in sorted(tr,key=lambda l:-l.length) if l.length>.01]
# bangunan Simpang Ampek
import collections
B=[]
for r in rd('building'):
    q=wkb.loads(r['geometry']);c=q.centroid
    if not(99.785<c.x<99.875 and .065<c.y<.15): continue
    mr=q.minimum_rotated_rectangle
    if mr.geom_type!='Polygon': continue
    e=list(mr.exterior.coords);a1=math.hypot(e[1][0]-e[0][0],e[1][1]-e[0][1])*111320;a2=math.hypot(e[2][0]-e[1][0],e[2][1]-e[1][1])*111320
    if a1*a2<25: continue
    B.append([round(c.x,6),round(c.y,6),round(a1,1),round(a2,1),round(math.atan2(e[1][1]-e[0][1],e[1][0]-e[0][0]),3)])
print('bangunan',len(B),'cincin',[len(r) for r in rings],'jalan',len(jal),sum(map(len,jal)),'luas laut',oc.area)
KB=(99.785,.065,99.875,.15);KW,KH=3072,2882
kx=lambda lo,la:((lo-KB[0])/(KB[2]-KB[0])*KW*2,(KB[3]-la)/(KB[3]-KB[1])*KH*2)
ki=Image.new('RGB',(KW*2,KH*2),'#f2efe9');kd=ImageDraw.Draw(ki);kbx=box(*KB)
def kisi(rows,col):
    for r in rows:
        q=wkb.loads(r['geometry'])
        if 'olygon' not in q.geom_type: continue
        q=q.buffer(0).intersection(kbx)
        for p in getattr(q,'geoms',[q]):
            if p.geom_type=='Polygon' and not p.is_empty: kd.polygon([kx(*c[:2]) for c in p.exterior.coords],fill=col)
kisi(by(lc,'forest'),'#c4ddb0');kisi(by(lc,'shrub'),'#d3dfbb');kisi(by(lc,'crop'),'#eef0d5');kisi(by(lc,'grass'),'#d8ecc2');kisi([r for r in lu if r['class']=='orchard'],'#aedfa3');kisi(by(lc,'urban'),'#e6e2de');kisi([r for r in lu if r['class']=='residential'],'#e2dedb');kisi([r for r in lu if r['class']=='school'],'#ffffe5');kisi([r for r in wt if r['subtype']!='ocean'],'#aad3df')
def kgar(cl,w,c,src=None):
    for r in (src or k(*cl)):
        q=wkb.loads(r['geometry'])
        if 'Line' not in q.geom_type or not q.intersects(kbx): continue
        for l in getattr(q,'geoms',[q]):
            t=[kx(*c2[:2]) for c2 in l.coords];kd.line(t,fill=c,width=w,joint='curve')
            for x,y in(t[0],t[-1]): kd.ellipse((x-w/2,y-w/2,x+w/2,y+w/2),fill=c)
kgar(0,12,'#aad3df',[r for r in wt if r['class'] in('stream','canal')]);kgar(0,24,'#aad3df',[r for r in wt if r['class']=='river'])
kc=('residential','living_street','unclassified','service','unknown')
for cl,w1,c1,w2,c2 in((kc,11,'#c4beb8',7,'#ffffff'),(('tertiary',),20,'#a9a49d',14,'#ffffff'),(('secondary',),28,'#b08d3c',21,'#f7dc8f'),(('trunk',),36,'#b8492e',27,'#f78f6b')): kgar(cl,w1,c1);kgar(cl,w2,c2)
ki=ki.resize((KW,KH),Image.LANCZOS);b=io.BytesIO();ki.save(b,'JPEG',quality=88,subsampling=0);kota=b.getvalue();ki.resize((900,844)).save('cek-kota.jpg')
bs=[q for q in B if KB[0]+.004<q[0]<KB[2]-.004 and KB[1]+.004<q[1]<KB[3]-.004]
e=lambda b:base64.b64encode(b).decode()
json_=json.dumps({'kotak':[W0,E0,S0,N0],'gw':gw,'gh':gh,'h':e(h16.tobytes()),'cincin':rings,'jalan':jal,'sawit':sawit,'pasaman':[[[round(c[0],4),round(c[1],4)] for c in p.simplify(.0008).exterior.coords] for p in polys(pas)]},separators=(',',':'))
open(OUT+'/data-peta.js','w').write('window.PETA='+json_+';\nPETA.tekstur="data:image/jpeg;base64,'+e(tex)+'";\nPETA.topeng="data:image/png;base64,'+e(mb)+'";\n')
fb=np.array(bs,'<f4');open(OUT+'/data-kota.js','w').write('PETA.kotaKotak='+json.dumps(KB)+';PETA.kota="data:image/jpeg;base64,'+e(kota)+'";PETA.bangunan="'+e(fb.tobytes())+'";')
print('bangunan dipakai',len(bs))
