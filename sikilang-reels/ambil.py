import pyarrow.dataset as ds, pyarrow.fs as fs, pyarrow.compute as pc, json, sys, shapely, os
s3=fs.S3FileSystem(anonymous=True,region='us-west-2',proxy_options=os.environ.get('HTTPS_PROXY'),tls_ca_file_path='/root/.ccr/ca-bundle.crt')
B=(99.15,-0.05,99.75,0.45)
for th,ty in [('divisions','division'),('divisions','division_area'),('base','water'),('base','land_use'),('base','land'),('transportation','segment'),('places','place'),('buildings','building')]:
    d=ds.dataset(f'overturemaps-us-west-2/release/2026-12-16.0/theme={th}/type={ty}/',filesystem=s3,format='parquet')
    f=(pc.field('bbox','xmin')<B[2])&(pc.field('bbox','xmax')>B[0])&(pc.field('bbox','ymin')<B[3])&(pc.field('bbox','ymax')>B[1])
    cols=[c for c in ['geometry','names','subtype','class','country','population','sources','categories'] if c in d.schema.names]
    t=d.to_table(filter=f,columns=cols).to_pylist()
    out=[]
    for r in t:
        g=shapely.from_wkb(r['geometry'])
        if ty=='building': g=g.centroid
        out.append(dict(type='Feature',geometry=shapely.geometry.mapping(g),properties=dict(name=(r.get('names') or {}).get('primary'),subtype=r.get('subtype'),cls=r.get('class'),src=sorted({s['dataset'] for s in r['sources'] or []}))))
    json.dump(out,open(f'peta/{ty}.json','w'))
    print(ty,len(out),[ (o['properties']['name'],o['properties']['subtype'],o['geometry']['coordinates'] if o['geometry']['type']=='Point' else '') for o in out if 'ikilang' in str(o['properties']['name'])],flush=True)
