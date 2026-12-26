import glob,struct,gzip,math,sys,re,json,time
import numpy as np, mapbox_earcut as ec
from common import *
from shapely import STRtree, make_valid, set_precision
from shapely.ops import linemerge,polygonize
from shapely.geometry import shape,MultiLineString,GeometryCollection
from shapely.affinity import translate
def polys(g):
    if g.is_empty: return []
    if g.geom_type=='Polygon': return [g]
    return [p for q in getattr(g,'geoms',[]) for p in polys(q)]
E=json.load(open('osm.json'))['elements']
tr=lambda G:[T.transform(p['lon'],p['lat']) for p in G]
W=dict(primary=12,secondary=11,tertiary=9,residential=6.5,living_street=6,unclassified=6.5,pedestrian=6,service=4,cycleway=3.2,footway=2.4,path=2.4)
road,bikew,bridge,water,green=[],[],[],[],[]
def area(e):
    try:
        if e['type']=='way':
            G=e.get('geometry') or []
            if len(G)<4 or G[0]!=G[-1]: return None
            return make_valid(Polygon(tr(G)))
        ls={'outer':[],'inner':[]}
        for m in e['members']:
            if m.get('geometry') and len(m['geometry'])>1: ls['inner' if m['role']=='inner' else 'outer'].append(LineString(tr(m['geometry'])))
        o=unary_union(list(polygonize(unary_union(ls['outer'])))) if ls['outer'] else Polygon()
        i=unary_union(list(polygonize(unary_union(ls['inner'])))) if ls['inner'] else Polygon()
        return make_valid(o.difference(i))
    except Exception as x: print('area',e['id'],x); return None
for e in E:
    t=e.get('tags',{})
    if 'highway' in t:
        if t.get('area')=='yes': continue
        if t.get('tunnel') in('yes',): continue
        l=LineString(tr(e['geometry'])); h=t['highway']
        if t.get('bridge') and t['bridge']!='no': bridge.append(l.buffer(W[h]/2+1.6,cap_style='flat'))
        if h=='cycleway': bikew.append(l.buffer(1.5,quad_segs=2))
        elif h not in('footway','path','pedestrian','service'): road.append(l.buffer(W[h]/2,quad_segs=2))
        continue
    a=area(e)
    if a is None or a.is_empty: continue
    if t.get('man_made')=='bridge': bridge.append(a)
    elif t.get('natural')=='water' or t.get('waterway'): water.append(a)
    else: green.append(a)
print(len(road),len(water),len(green),len(bridge)); 
trees=STRtree([]); 
for day in DAYS:
    t0=time.time(); L=legs(day); lines={f'{a}-{b}':LineString(leg(a,b)).simplify(0.4) for a,b in L}; route=unary_union(list(lines.values()))
    near=route.buffer(42); wide=route.buffer(115); x0,y0,x1,y1=wide.bounds; ox,oy=round((x0+x1)/2),round((y0+y1)/2); assert max(x1-ox,y1-oy)<3270
    pl={k:T.transform(*v) for k,v in N.items() if wide.buffer(25).contains(Point(T.transform(*v)))}
    # ---- buildings
    B={}
    for f in glob.glob('b/*.json'):
        i,j=map(int,re.findall(r'\d+',f)); 
        if not box(i*400,j*400,i*400+400,j*400+400).intersects(wide): continue
        for q in json.load(open(f))['features']: B.setdefault(q['properties']['identificatie'],{})[json.dumps(q['geometry']['coordinates'][0][:3])+str(q['properties']['b3_h_max'])]=q
    out=[]; tun=route.buffer(3); ids=[]
    for bid,Q in B.items():
        gs=[]
        for q in Q.values():
            p=q['properties']; g=make_valid(shape(q['geometry'])); gr=p['b3_h_maaiveld'] or 0; lo,hi=p['b3_h_min'],p['b3_h_max']
            if lo is None or g.is_empty: continue
            gs.append((g,lo-gr,max(hi,lo)-gr,p['b3_hellingshoek'] or 0,p['b3_azimut'] or 0,(p['b3_h_70p'] or hi)-gr,p['oorspronkelijkbouwjaar'] or 1900))
        if not gs: continue
        whole=unary_union([g[0] for g in gs]); ids.append((bid,whole,gs))
    tree=STRtree([w for _,w,_ in ids]); flag={}
    names=sorted(pl); top={}
    for n in names:
        P=Point(pl[n]); k=tree.nearest(P); w=ids[k][1]
        if n not in('vondel','heren','loman','noordermarkt','cuyp','westerpark','magere','centraal') and w.distance(P)<18: flag[k]=names.index(n)+1; top[n]=round(max(g[5] for g in ids[k][2]),1)
    rec=[]; far=0
    for k,(bid,whole,gs) in enumerate(ids):
        if not whole.intersects(wide): continue
        seed=(int(bid[-6:])*7+int(bid[-3:]))%251; year=gs[0][6]; age=0 if year<1880 else 1 if year<1945 else 2; meta=age*64+seed%64
        def add(g,zf,base):
            for p in polys(g):
                if p.area<1.2: continue
                p=p.simplify(0.12); c=list(p.exterior.coords)[:-1]
                if len(c)<3: continue
                if not p.exterior.is_ccw: c=c[::-1]
                rec.append((meta,flag.get(k,0),base,[(x-ox,y-oy,zf(x,y)) for x,y in c]))
        if whole.intersects(near) or k in flag:
            for g,lo,hi,sl,az,h70,_ in gs:
                if hi<1.8: continue
                if sl>4 and sl<82:
                    d=(math.sin(math.radians(az)),math.cos(math.radians(az))); C=[c for p in polys(g) for c in p.exterior.coords]
                    if not C: continue
                    m=max(x*d[0]+y*d[1] for x,y in C); tn=math.tan(math.radians(sl)); zf=lambda x,y,m=m,d=d,tn=tn,lo=lo,hi=hi:min(hi,lo+tn*(m-x*d[0]-y*d[1]))
                else: zf=lambda x,y,z=h70:z
                if g.intersects(tun): add(g.difference(tun),zf,0); 
                if g.intersects(tun) and hi>7.5 and g.intersection(tun).area>12: add(g.intersection(tun),zf,1)
                if not g.intersects(tun): add(g,zf,0)
        else:
            far+=1; a=sum(g[0].area for g in gs); z=sum(g[0].area*g[5] for g in gs)/a
            if z<3: continue
            add(whole.simplify(0.7).difference(tun),lambda x,y,z=z:z,0)
    # ---- ground
    clip=route.buffer(125).simplify(3); S1=STRtree
    u=lambda l:unary_union([g for g in l if g.intersects(clip)]).intersection(clip)
    br=u(bridge); wa=u(water).buffer(0).difference(br.union(route.buffer(2.6))).simplify(0.6).buffer(0); land=clip.difference(wa); gn=u(green).simplify(0.8).buffer(0).intersection(land); rd=u(road).simplify(0.4).buffer(0).intersection(land); bk=u(bikew).simplify(0.4).buffer(0).intersection(land).difference(rd)
    pa=land.difference(unary_union([gn,rd,bk])); gn=gn.difference(rd.union(bk)); G=[(0,pa),(1,rd),(2,bk),(3,gn),(4,wa)]
    vs,idx,cls=[],[],[]
    for c,g in G:
        for p in polys(g):
            if p.area<0.8: continue
            rings=[list(p.exterior.coords)[:-1]]+[list(r.coords)[:-1] for r in p.interiors]; v=np.array([q for r in rings for q in r]); e=np.cumsum([len(r) for r in rings]).astype(np.uint32); tri=ec.triangulate_float64(v,e); o=len(vs); vs+= [(x-ox,y-oy) for x,y in v]; idx+=[o+int(i) for i in tri]; cls+=[c]*len(v)
    quay=[]
    for p in polys(wa):
        for r in [p.exterior,*p.interiors]:
            c=list(r.coords)
            for a,b in zip(c,c[1:]):
                if clip.exterior.distance(Point((a[0]+b[0])/2,(a[1]+b[1])/2))>1.5 if clip.geom_type=='Polygon' else True: quay+=[(a[0]-ox,a[1]-oy),(b[0]-ox,b[1]-oy)]
    # ---- houseboats, on the water next to a quay
    boats=[]; W0=wa
    for a,b in zip(quay[::2],quay[1::2]):
        l=math.dist(a,b)
        if l<14: continue
        dx,dy=(b[0]-a[0])/l,(b[1]-a[1])/l
        for k in range(int(l//19)+(1 if l%19>13 else 0)):
            m=9+k*19
            if m+7>l or (k*7+int(a[0]))%3==0: continue
            for s in(1,-1):
                cx,cy=a[0]+dx*m-dy*s*3,a[1]+dy*m+dx*s*3; q=Polygon([(cx+dx*i*6.5-dy*j*2.2+ox,cy+dy*i*6.5+dx*j*2.2+oy) for i,j in((-1,-1),(1,-1),(1,1),(-1,1))])
                if W0.contains(q.buffer(.3)) and route.distance(q)>7 and all(math.dist((cx,cy),o[:2])>15 for o in boats): boats.append((cx,cy,dx*100,dy*100)); break
    # ---- trees
    tt=[]; tz=route.buffer(75); seen=set()
    for f in glob.glob('t/*.json'):
        i,j=map(int,re.findall(r'\d+',f))
        if not box(i*400,j*400,i*400+400,j*400+400).intersects(tz): continue
        for q in json.load(open(f))['features']:
            if not q.get('geometry') or q['id'] in seen: continue
            seen.add(q['id']); x,y=q['geometry']['coordinates'][:2]
            if not tz.contains(Point(x,y)) or route.distance(Point(x,y))<1.6: continue
            h=re.findall(r'\d+',str(q['properties'].get('boomhoogteklasse_actueel') or q['properties'].get('boomhoogteklasseActueel') or '9')); h=sum(map(int,h[:2]))/len(h[:2]) if h else 9; tt.append((x-ox,y-oy,min(24,max(4,h))))
    # ---- write
    i16=lambda a:np.round(np.array(a,float)).astype(np.int16); d=lambda a:np.diff(i16(a).astype(int),prepend=0).astype(np.int16).tobytes()
    bv=np.array([v for r in rec for v in r[3]])*10; vs=np.array(vs)*10; tt=np.array(tt)*10; quay=np.array(quay)*10
    parts=[('bn',np.array([len(r[3]) for r in rec],np.uint16).tobytes()),('bm',bytes(r[0] for r in rec)+bytes((r[1]*2+r[2])&255 for r in rec)),('bx',d(bv[:,0])),('by',d(bv[:,1])),('bz',i16(bv[:,2]).tobytes()),('gx',d(vs[:,0])),('gy',d(vs[:,1])),('gc',bytes(cls)),('gi',np.diff(np.array(idx),prepend=0).astype(np.int32).tobytes()),('qx',d(quay[:,0])),('qy',d(quay[:,1])),('ob',i16([v for o in boats for v in (o[0]*10,o[1]*10,o[2],o[3])]).tobytes()),('tx',d(tt[:,0])),('ty',d(tt[:,1])),('tz',i16(tt[:,2]).tobytes())]
    head=dict(day=day,names=names,places={n:[round(pl[n][0]-ox,1),round(pl[n][1]-oy,1),top.get(n,9)] for n in names},legs={k:[round(v,1) for q in l.coords for v in (q[0]-ox,q[1]-oy)] for k,l in lines.items()},parts=[[n,len(b)] for n,b in parts])
    H=json.dumps(head,separators=(',',':')).encode(); H+=b' '*(-len(H)%4); raw=struct.pack('<I',len(H))+H
    for n,b in parts: raw+=b+b'\0'*(-len(b)%4)
    z=gzip.compress(raw,9,mtime=0); open(f'{day}.bin','wb').write(z)
    print(day,'bld',len(rec),'verts',len(bv),'ground',len(vs),len(idx)//3,'quay',len(quay)//2,'boats',len(boats),'trees',len(tt),'raw',len(raw)//1024,'KB gz',len(z)//1024,'KB',round(time.time()-t0),'s',{n:sum(len(b) for m,b in parts if m[0]==n)//1024 for n in 'bgqt'},len(names),'places',flush=True)
