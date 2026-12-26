from base import *
from shapely import make_valid
from shapely.geometry import shape
def load():
    zone=path.buffer(170); B={}
    for f in glob.glob('b/*.json'):
        i,j=map(int,re.findall(r'\d+',f))
        if not box(i*400,j*400,i*400+400,j*400+400).intersects(zone): continue
        for q in json.load(open(f))['features']: B.setdefault(q['properties']['identificatie'],{})[json.dumps(q['geometry']['coordinates'][0][:3])+str(q['properties']['b3_h_max'])]=q
    out={}
    for bid,Q in B.items():
        gs=[]
        for q in Q.values():
            p=q['properties']; g=make_valid(shape(q['geometry'])); gr=p['b3_h_maaiveld'] or 0; lo,hi=p['b3_h_min'],p['b3_h_max']
            if lo is None or g.is_empty: continue
            sl=p['b3_hellingshoek'] or 0; az=p['b3_azimut'] or 0; h70=(p['b3_h_70p'] or hi)-gr; hi=max(hi,lo)
            C=[c for G in ([g] if g.geom_type=='Polygon' else [x for x in g.geoms if x.geom_type=='Polygon']) for c in G.exterior.coords]
            if not C: continue
            if 4<sl<82:
                d=(math.sin(math.radians(az)),math.cos(math.radians(az))); m=max(x*d[0]+y*d[1] for x,y in C); t=math.tan(math.radians(sl)); zf=lambda x,y,m=m,d=d,t=t,lo=lo-gr,hi=hi-gr:min(hi,lo+t*(m-x*d[0]-y*d[1]))
            else: zf=lambda x,y,z=h70:z
            gs.append((g,zf,sl,p['oorspronkelijkbouwjaar'] or 1900,gr))
        if gs:
            w=unary_union([g[0] for g in gs])
            if w.intersects(zone): out[bid]=(w,gs)
    return out
