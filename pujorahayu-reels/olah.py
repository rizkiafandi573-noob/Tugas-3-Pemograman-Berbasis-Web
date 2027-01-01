import json,math,io,os,urllib.request,numpy as np
from shapely.geometry import shape,box,Point,MultiPoint,Polygon
from shapely.ops import unary_union,voronoi_diagram
from shapely.strtree import STRtree
from shapely import affinity
from PIL import Image
L=lambda n:[(shape(f['geometry']),f['properties']) for f in json.load(open(f'kinali/{n}.json'))]
LON,LAT=99.8594664,0.037237; SK=3.3; KX=111.32*SK; KY=110.57*SK   # 1 unit = 0,303 km
km=lambda g: affinity.affine_transform(g,[KX,0,0,-KY,-LON*KX,LAT*KY])   # x timur, z selatan
R=48.; B=box(-R,-R,R,R)
def clip(n,tol=.004,types=None):
    for g,p in L(n):
        k=km(g)
        if not k.intersects(B): continue
        if not k.is_valid: k=k.buffer(0)
        k=k.intersection(B).simplify(tol)
        if not k.is_empty: yield k,p
def parts(g):
    return [q for h in g.geoms for q in parts(h)] if hasattr(g,'geoms') else [g]
rc=lambda cs:[int(round(v*1000)) for c in cs for v in c[:2]]
poly=lambda g:[[rc(q.exterior.coords)]+[rc(i.coords) for i in q.interiors] for q in parts(g) if q.geom_type=='Polygon' and q.area>1e-4]
lin=lambda g:[rc(q.coords) for q in parts(g) if q.geom_type=='LineString']
W=list(clip('water'))
laut=Polygon(); darat=B
ap=[g for g,p in W if p['subtype']!='ocean' and 'Polygon' in g.geom_type]
sungai=[(p['cls'],l) for g,p in W if p['subtype']!='ocean' for l in lin(g)]
LU=list(clip('land_use')); LA=list(clip('land'))
keb=[g for g,p in LU if p['cls']=='orchard']; res=[g for g,p in LU if p['cls']=='residential']
hut=[g for g,p in LA if p['cls'] in('forest','wood') and 'Polygon' in g.geom_type]; raw=[g for g,p in LA if p['cls']=='wetland']
# wilayah ilustrasi: sel Voronoi antar titik nagari OSM, disamakan luasnya dgn Perda (72,173 km2)
D=[(km(g),p['name']) for g,p in L('division') if abs(km(g).x)<70 and abs(km(g).y)<70]
s=[g for g,n in D if n=='Pujorahayu'][0]
pts=[s]+[g for g,n in D if n!='Pujorahayu' and g.distance(s)>1]
v=[c for c in voronoi_diagram(MultiPoint(pts),envelope=box(-90,-90,90,90)).geoms if c.contains(s)][0]; print('voronoi km2',v.area/SK**2)
T=float(os.environ.get('LUAS','7.25'))*SK**2; lo,hi=-8,8
for _ in range(50):
    m=(lo+hi)/2; w=v.buffer(m)
    if w.area<T: lo=m
    else: hi=m
print('tetangga di dalam',[n for g,n in D if w.contains(g)])
w=max(parts(w.buffer(-.35).buffer(.35)),key=lambda q:q.area)
w=max(parts(w.buffer(.0).simplify(.008)),key=lambda q:q.area); print('wilayah km2',w.area/SK**2,w.bounds)
b=[km(g) for g,p in L('building')]; b=[g for g in b if abs(g.x)<R and abs(g.y)<R]
bi=[g for g in b if w.contains(g)]; print('bangunan',len(b),'dlm wilayah',len(bi))
rng=np.random.default_rng(4); K=unary_union([g.buffer(0) for g in keb]).intersection(w); print('kebun dlm wilayah km2',K.area)
jal=[(p['cls'],l) for g,p in clip('segment',.005) for l in lin(g)]
from shapely.prepared import prep
from shapely.geometry import LineString
hal=prep(unary_union([LineString(np.array(l).reshape(-1,2)/1000).buffer(.09) for _,l in jal+sungai if len(l)>3]+[g.buffer(.05) for g in ap]+[g.buffer(.1) for g in bi]))
wk=prep(w.buffer(-.12)); pk=prep(K)
pohon=[];x0,z0,x1,z1=w.bounds
for x in np.arange(x0,x1,.19):
    for i,z in enumerate(np.arange(z0,z1,.19)):
        q=Point(x+(i%2)*.075+rng.normal(0,.012),z+rng.normal(0,.012))
        if not wk.contains(q) or hal.contains(q): continue
        jn=0 if pk.contains(q) else 1            # 0 = kebun terpetakan, 1 = vegetasi ilustrasi
        if jn==1 and rng.random()>.9: continue
        pohon+=[int(q.x*1000),int(q.y*1000),jn]
print('pohon',len(pohon)//3)
# ketinggian (Terrarium, AWS Open Data)
z=11;n=2**z;tx=lambda lo:(lo+180)/360*n;ty=lambda la:(1-math.asinh(math.tan(math.radians(la)))/math.pi)/2*n
lo0,lo1=LON-R/KX,LON+R/KX;la0,la1=LAT-R/KY,LAT+R/KY
X0,X1,Y0,Y1=int(tx(lo0)),int(tx(lo1)),int(ty(la1)),int(ty(la0)); M=np.zeros(((Y1-Y0+1)*256,(X1-X0+1)*256))
for X in range(X0,X1+1):
    for Y in range(Y0,Y1+1):
        a=np.asarray(Image.open(io.BytesIO(urllib.request.urlopen(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{X}/{Y}.png').read())).convert('RGB')).astype(float)
        M[(Y-Y0)*256:(Y-Y0+1)*256,(X-X0)*256:(X-X0+1)*256]=a[...,0]*256+a[...,1]+a[...,2]/256-32768
G=280;H=[]
for j in range(G):
    for i in range(G):
        px=(tx(lo0+(lo1-lo0)*i/(G-1))-X0)*256;py=(ty(la1-(la1-la0)*j/(G-1))-Y0)*256
        H.append(int(max(0,np.median(M[max(0,int(py)-2):int(py)+3,max(0,int(px)-2):int(px)+3]))))
print('elev max',max(H))
o=dict(R=R,laut=poly(laut),air=[k for g in ap for k in poly(g)],sungai=sungai,kebun=[k for g in keb for k in poly(g)],hutan=[k for g in hut for k in poly(g)],rawa=[k for g in raw for k in poly(g)],mukim=[k for g in res for k in poly(g)],jalan=jal,wil=rc(w.exterior.coords),bang=rc([(g.x,g.y) for g in b]),bangW=rc([(g.x,g.y) for g in bi]),pohon=pohon,G=G,H=H,nama=[[n,round(g.x,3),round(g.y,3)] for g,n in D if n and abs(g.x)<R and abs(g.y)<R])
from shapely.ops import linemerge
# rangkai jalan utama (tertiary) dari pusat ke dua arah, pilih sambungan paling lurus
SG=[[(round(x,3),round(y,3)) for x,y in np.array(l).reshape(-1,2)/1000] for c,l in jal if c in('tertiary','secondary') and len(l)>3]; SG=[g for g in SG if g[0]!=g[-1]]
g0=min(SG,key=lambda g:LineString(g).distance(s)); print('jarak jalan utama ke pusat km',LineString(g0).distance(s)/SK)
def lanjut(g,pakai):
    jalur=list(g)
    while len(jalur)<4000 and w.buffer(2).contains(Point(jalur[-1])):
        e=jalur[-1]; p=jalur[-2]; d0=math.atan2(e[1]-p[1],e[0]-p[0]); K=[]
        for n,q in enumerate(SG):
            if n in pakai: continue
            for h in (q,q[::-1]):
                if math.hypot(h[0][0]-e[0],h[0][1]-e[1])<.012:
                    d=math.atan2(h[1][1]-h[0][1],h[1][0]-h[0][0])-d0; K.append((abs(math.atan2(math.sin(d),math.cos(d))),n,h))
        if not K: break
        k=min(K,key=lambda k:k[0])
        if k[0]>1.9: break
        pakai.add(k[1]); jalur+=k[2][1:]
    return jalur
pk={SG.index(g0)}; ja=lanjut(g0,pk); jb=lanjut(ja[::-1],pk); print('jalan utama km',LineString(jb).length/SK,len(jb)); o['trunk']=rc(jb)
i=int(np.argmax(H)); print('puncak',max(H),round(-R+2*R*(i%G)/(G-1),1),round(-R+2*R*(i//G)/(G-1),1))
open(os.environ['P']+'/peta-data.js','w').write('window.PETA='+json.dumps(o,separators=(',',':'),ensure_ascii=False)); print(os.path.getsize(os.environ['P']+'/peta-data.js')//1024,'KB')
