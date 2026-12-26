import subprocess,urllib.parse,os,sys
from common import *
def get(url,params,out):
    if os.path.exists(out): return
    q=url+'?'+urllib.parse.urlencode(params); subprocess.run(['curl','-sL','-m','180','--retry','3','-A','map-script/1.0',q,'-o',out],check=True)
os.makedirs('b',exist_ok=True); os.makedirs('t',exist_ok=True); seen=set()
for d in DAYS:
    c=corridor(d,120); print(d,[round(LineString(leg(a,b)).length) for a,b in legs(d)],round(c.area/1e4),'ha',c.bounds)
    x0,y0,x1,y1=c.bounds
    for i in range(int(x0//400),int(x1//400)+1):
        for j in range(int(y0//400),int(y1//400)+1):
            b=box(i*400,j*400,i*400+400,j*400+400)
            if not b.intersects(c) or (i,j) in seen: continue
            seen.add((i,j)); bb=f'{i*400},{j*400},{i*400+400},{j*400+400}'
            get('https://data.3dbag.nl/api/BAG3D/wfs',dict(service='WFS',version='2.0.0',request='GetFeature',typeNames='BAG3D:lod22',outputFormat='application/json',srsName='EPSG:28992',bbox=bb),f'b/{i}_{j}.json')
            get('https://api.data.amsterdam.nl/v1/wfs/bomen',dict(service='WFS',version='2.0.0',request='GetFeature',typeNames='stamgegevens',outputFormat='geojson',srsName='EPSG:28992',bbox=bb+',urn:ogc:def:crs:EPSG::28992'),f't/{i}_{j}.json')
print(len(seen),'tiles')
