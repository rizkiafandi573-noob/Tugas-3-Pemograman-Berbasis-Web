"""Ambil data Overture (turunan OSM) untuk satu kotak wilayah, langsung dari S3 publik."""
import sys,os,urllib.request,urllib.parse,re,io,concurrent.futures as cf,time
import pyarrow as pa,pyarrow.parquet as pq,pyarrow.compute as pc
theme,typ=sys.argv[1:3];B=(99.76,0.03,99.90,0.17);H='https://overturemaps-us-west-2.s3.amazonaws.com/';t0=time.time()
def get(u,h={}):
    for k in range(4):
        try: return urllib.request.urlopen(urllib.request.Request(u,headers=h),timeout=40).read()
        except Exception as e:
            if k==3: raise
            time.sleep(1+k)
x=get(H+'?list-type=2&prefix='+urllib.parse.quote(f'release/2026-12-16.0/theme={theme}/type={typ}/')).decode()
files=re.findall(r'<Key>(.*?)</Key>.*?<Size>(\d+)</Size>',x)
class F(io.RawIOBase):
    def __init__(s,u,n): s.u,s.n,s.p=u,n,0
    def readable(s): return True
    def seekable(s): return True
    def seek(s,o,w=0): s.p=o if w==0 else s.p+o if w==1 else s.n+o; return s.p
    def tell(s): return s.p
    def read(s,n=-1):
        if n<0: n=s.n-s.p
        if n<=0: return b''
        b=get(s.u,{'Range':f'bytes={s.p}-{min(s.n,s.p+n)-1}'}); s.p+=len(b); return b
def satu(a):
    k,n=a;f=pq.ParquetFile(F(H+urllib.parse.quote(k),int(n)));m=f.metadata;ix={m.schema.column(i).path:i for i in range(m.num_columns)};ok=[]
    for g in range(m.num_row_groups):
        r=m.row_group(g);st={q:r.column(ix['bbox.'+q]).statistics for q in('xmin','xmax','ymin','ymax')}
        if st['xmin'].min<=B[2] and st['xmax'].max>=B[0] and st['ymin'].min<=B[3] and st['ymax'].max>=B[1]: ok.append(g)
    if not ok: return None
    want=[c for c in('id','geometry','bbox','names','subtype','class','sources','country','region','population','division_id','height','num_floors') if c in f.schema_arrow.names]
    t=f.read_row_groups(ok,columns=want);b=t['bbox'].combine_chunks()
    q=lambda c:pc.struct_field(b,c)
    return t.filter(pc.and_(pc.and_(pc.less_equal(q('xmin'),B[2]),pc.greater_equal(q('xmax'),B[0])),pc.and_(pc.less_equal(q('ymin'),B[3]),pc.greater_equal(q('ymax'),B[1]))))
with cf.ThreadPoolExecutor(12) as ex: R=[r for r in ex.map(satu,files) if r is not None and len(r)]
t=pa.concat_tables(R,promote_options='default');pq.write_table(t,typ+'.parquet');print(typ,len(files),'berkas',len(t),'baris',round(time.time()-t0),'dtk')
