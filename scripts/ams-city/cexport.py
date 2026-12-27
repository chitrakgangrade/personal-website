from cbase import *
from shapely import make_valid,STRtree,prepare,contains_xy
from shapely.geometry import shape
from shapely.ops import substring
from PIL import Image
import mapbox_earcut as ec, random, time, collections, shutil
t0=time.time(); say=lambda *a:print(round(time.time()-t0),*a,flush=True)
random.seed(7); C=80; OUTD='../city/out'; shutil.rmtree(OUTD,ignore_errors=True); os.makedirs(OUTD)
cells=collections.defaultdict(lambda:collections.defaultdict(list)); cell=lambda x,y:(int((x-OX)//C),int((OY-y)//C))
dm=lambda v:int(round(v*10))
def rel(c,x,y): return dm(x-OX-c[0]*C),dm(OY-y-c[1]*C)
polys=lambda g:[] if g.is_empty else [g] if g.geom_type=='Polygon' else [p for q in getattr(g,'geoms',[]) for p in polys(q)]
ZONE=ALL.buffer(120); prepare(ZONE)
# ---- buildings
B={}
for f in glob.glob('b/*.json'):
    i,j=map(int,re.findall(r'\d+',f))
    if not box(i*400,j*400,i*400+400,j*400+400).intersects(ZONE): continue
    for q in json.load(open(f))['features']: B.setdefault(q['properties']['identificatie'],{})[json.dumps(q['geometry']['coordinates'][0][:3])+str(q['properties']['b3_h_max'])]=q
say(len(B),'buildings')
H=[]
for bid,Q in B.items():
    gs=[]
    for q in Q.values():
        p=q['properties']; g=make_valid(shape(q['geometry'])); gr=p['b3_h_maaiveld'] or 0; lo,hi=p['b3_h_min'],p['b3_h_max']
        if lo is None or g.is_empty: continue
        sl=p['b3_hellingshoek'] or 0; az=p['b3_azimut'] or 0; hi=max(hi,lo); h70=(p['b3_h_70p'] or hi)-gr; K=[c for G in polys(g) for c in G.exterior.coords]
        if not K: continue
        if 4<sl<82:
            d=(math.sin(math.radians(az)),math.cos(math.radians(az))); m=max(x*d[0]+y*d[1] for x,y in K); t=math.tan(math.radians(sl)); zf=lambda x,y,m=m,d=d,t=t,lo=lo-gr,hi=hi-gr:min(hi,lo+t*(m-x*d[0]-y*d[1]))
        else: zf=lambda x,y,z=h70:z
        gs.append((g,zf,sl,p['oorspronkelijkbouwjaar'] or 1900))
    if gs:
        w=unary_union([g[0] for g in gs])
        if w.area>6 and w.intersects(ZONE): H.append((bid,w,gs))
shp=[h[1] for h in H]; tree=STRtree(shp); say(len(H),'near the routes')
# which building is which place
PT={n:T.transform(*v) for n,v in N.items()}; flag={}; NOB={'vondel','heren','loman','noordermarkt','cuyp','westerpark','magere','centraal'}
for n,p in PT.items():
    if n in NOB: continue
    k=int(tree.nearest(Point(p)))
    if shp[k].distance(Point(p))<18: flag[k]=n
rk0=next(w for i,(b,w,g) in enumerate(H) if flag.get(i)=='rijks'); pl2=lambda g:[g] if g.geom_type=='LineString' else [x for x in getattr(g,'geoms',[]) if x.geom_type=='LineString']
rl0=max((g for k,l in LEGS.items() if 'rijks' in k for g in pl2(l.intersection(rk0.convex_hull))),key=lambda g:g.length); a_,b_=rl0.coords[0],rl0.coords[-1]; L_=math.dist(a_,b_); ux,uy=(b_[0]-a_[0])/L_,(b_[1]-a_[1])/L_; RIJ=LineString([(a_[0]-ux*24,a_[1]-uy*24),(b_[0]+ux*24,b_[1]+uy*24)]).buffer(6.7,cap_style='flat')
# ---- photos, for the colours
sel=json.load(open('../city/sel.json')); PK=list(sel); PX=np.array([sel[k] for k in PK]); cache=collections.OrderedDict()
def photo(i):
    if i in cache: cache.move_to_end(i); return cache[i]
    try: im=np.asarray(Image.open(f'../city/pan/{PK[i]}.jpg').convert('RGB'))
    except Exception: im=None
    cache[i]=im
    if len(cache)>60: cache.popitem(last=False)
    return im
E=json.load(open('../city/extra.json'))['elements']; SHOPS=[]
for e in E:
    t=e.get('tags',{}); k=t.get('shop') or t.get('amenity')
    if not k: continue
    if e['type']=='node': q=(e['lon'],e['lat'])
    elif e.get('geometry'): q=(e['geometry'][0]['lon'],e['geometry'][0]['lat'])
    else: continue
    SHOPS.append((*T.transform(*q),k))
SP=np.array([s[:2] for s in SHOPS]); KIND=dict(cafe='c',bar='b',pub='b',restaurant='r',fast_food='r',bakery='k',florist='f',cheese='g',ice_cream='k',confectionery='k',books='o',bicycle='i',vacant='')
VP=np.array([l.interpolate(s).coords[0] for l in LEGS.values() for s in range(0,int(l.length)+1,14)]); VT=STRtree([Point(p) for p in VP]); TUN1=ALL.buffer(3.0); TUN2=RIJ.union(TUN1)
polys2=lambda g:[g] if g.geom_type=='LineString' else [x for x in getattr(g,'geoms',[]) if x.geom_type=='LineString']
def zat(gs,p):
    r=[g[1](p.x,p.y) for g in gs if g[0].distance(p)<.12]; return max(r) if r else None
stat=collections.Counter()
for bi,(bid,w,gs) in enumerate(H):
    hs=[zat(gs,g[0].representative_point()) or 0 for g in gs]; top=max(hs)
    if top<2.2: continue
    dist=w.distance(ALL); det=dist<105; cc=w.centroid; c=cell(cc.x,cc.y); name=flag.get(bi); roofs=[]; tun=TUN2 if name=='rijks' else TUN1; cut=w.intersects(tun) and w.intersection(tun).area>4
    def roof(p,zf,sl,base=0):
        q=p.simplify(.18); k=list(q.exterior.coords)[:-1]
        if len(k)<3 or p.area<1.2: return
        if not q.exterior.is_ccw: k=k[::-1]
        roofs.append([round(sl),[v for x,y in k for v in (*rel(c,x,y),dm(max(.3,zf(x,y))))]]+([base] if base else []))
    if det or top>28 or name:
        for g,zf,sl,_ in gs:
            for p in polys(g):
                if cut and p.intersects(tun):
                    for q in polys(p.difference(tun)): roof(q,zf,sl)
                    if zf(p.centroid.x,p.centroid.y)>7:
                        for q in polys(p.intersection(tun)): roof(q,zf,sl,92 if name=='rijks' else 55)
                else: roof(p,zf,sl)
    else:
        z=sum(g[0].area*h for g,h in zip(gs,hs))/sum(g[0].area for g in gs)
        for p in polys(w.simplify(.7)): roof(p,lambda x,y:z,0)
    if not roofs: continue
    walls=[]
    if det:
        for p in polys(w):
            k=list(p.simplify(.35).exterior.coords)
            if not p.exterior.is_ccw: k=k[::-1]
            for a,b in zip(k,k[1:]):
                l=math.dist(a,b)
                if l<2.6: continue
                if cut and LineString([a,b]).intersects(tun):
                    s=[s for s in getattr(LineString([a,b]).difference(tun),'geoms',[LineString([a,b]).difference(tun)]) if s.length>2.6]
                    segs=[(x.coords[0],x.coords[-1]) for x in s]
                else: segs=[(a,b)]
                for a2,b2 in segs:
                    L=math.dist(a2,b2); nx,ny=(b2[1]-a2[1])/L,-(b2[0]-a2[0])/L; m=((a2[0]+b2[0])/2,(a2[1]+b2[1])/2)
                    near=VP[VT.query(Point(m).buffer(105))]
                    if not len(near): continue
                    D=near-np.array(m); dd=np.hypot(D[:,0],D[:,1]); ok=(D[:,0]*nx+D[:,1]*ny>2)&(dd<105)
                    if not ok.any(): continue
                    P3=[Point(a2[0]+(b2[0]-a2[0])*u+nx*1.6,a2[1]+(b2[1]-a2[1])*u+ny*1.6) for u in(.2,.5,.8)]
                    if sum(not len(tree.query(q,predicate='within')) for q in P3)<2: continue
                    zs=[z for z in (zat(gs,Point(a2[0]+(b2[0]-a2[0])*u-nx*.5,a2[1]+(b2[1]-a2[1])*u-ny*.5)) for u in(.08,.25,.4,.5,.6,.75,.92)) if z]
                    if not zs or max(zs)<2.8: continue
                    col=[0,0]; DP=np.hypot(PX[:,0]-m[0],PX[:,1]-m[1])
                    for i in np.argsort(DP)[:7]:
                        d=DP[i]; px,py=PX[i]
                        if d>70 or (px-m[0])*nx+(py-m[1])*ny<d*.3: continue
                        ln=LineString([(px,py),(m[0]+nx*.8,m[1]+ny*.8)])
                        if len(tree.query(ln,predicate='intersects')): continue
                        im=photo(int(i))
                        if im is None: continue
                        hh=min(zs)
                        def samp(z0,z1):
                            u,z=np.meshgrid(np.linspace(.06,.94,20),np.linspace(z0,z1,14)); x=a2[0]+(b2[0]-a2[0])*u; y=a2[1]+(b2[1]-a2[1])*u; Dq=np.hypot(x-px,y-py); cx=(((np.arctan2(x-px,y-py)/(2*math.pi)+.5)%1)*(im.shape[1]-1)).astype(int); r=np.clip((.5-np.arctan2(z-2,Dq)/math.pi)*(im.shape[0]-1),0,im.shape[0]-1).astype(int); o=im[r,cx].reshape(-1,3).astype(float)
                            g=o[(o[:,1]<=np.maximum(o[:,0]*1.1+5,o[:,2]*1.02))&(o.max(1)<250)]
                            if len(g)<25: return 0
                            k=(g//28).astype(int); key=k[:,0]*100+k[:,1]*10+k[:,2]; v,n=np.unique(key,return_counts=True); q=np.median(g[np.isin(key,v[np.argsort(-n)[:3]])],0); return (int(q[0])<<16)+(int(q[1])<<8)+int(q[2])
                        col=[samp(4,max(5,hh-1)),samp(.6,2.8)]
                        if col[0]: break
                    sd=np.hypot(SP[:,0]-m[0],SP[:,1]-m[1]); si=int(np.argmin(sd)); sk=''
                    if sd[si]<max(4.5,L*.6): sk=KIND.get(SHOPS[si][2],'s')
                    stat['w']+=1; stat['col']+=bool(col[0]); stat['shop']+=bool(sk); walls.append([*rel(c,*a2),*rel(c,*b2),dm(min(zs)),dm(max(zs)),col[0],col[1],sk])
    cells[c]['h'].append([int(bid[-6:]),gs[0][3],dm(top),name or 0,roofs,walls]); stat['h']+=1
    if bi%3000==0: say(bi,dict(stat))
say(dict(stat))
# ---- ground
src=open('pack.py').read(); exec(src[:src.index("trees=STRtree([])")].split("for e in E:")[0].replace("E=json.load(open('osm.json'))['elements']","OE=json.load(open('osm.json'))['elements']")); kindw=[]
exec("for e in OE:"+src[:src.index("trees=STRtree([])")].split("for e in E:",1)[1])
GZ=ALL.buffer(135).simplify(2); u=lambda l:unary_union([g for g in l if g.intersects(GZ)]).intersection(GZ); br=u(bridge).union(ALL.buffer(2.4)); wa0=u(water).buffer(0); wa=wa0.difference(u(bridge).union(ALL.buffer(2.6))).simplify(.3).buffer(0); land=GZ.difference(wa); gn=u(green).simplify(.6).buffer(0).intersection(land); rd=u(road).buffer(.4).buffer(-.4).simplify(.25).intersection(land); bk=u(bikew).simplify(.3).buffer(0).intersection(land).difference(rd); gn=gn.difference(rd.union(bk)).difference(ALL.buffer(1.8)); pa=land.difference(unary_union([gn,rd,bk])); prepare(wa); say('ground')
layers=[pa,rd,bk,gn,wa]; trs=[STRtree(polys(l)) for l in layers]; x0,y0,x1,y1=GZ.bounds
for i in range(int((x0-OX)//C),int((x1-OX)//C)+1):
    for j in range(int((OY-y1)//C),int((OY-y0)//C)+1):
        bx=box(OX+i*C,OY-(j+1)*C,OX+(i+1)*C,OY-j*C)
        if not bx.intersects(GZ): continue
        G=[]
        for tr_ in trs:
            V,I=[],[]
            for k in tr_.query(bx,predicate='intersects'):
                for p in polys(tr_.geometries[k].intersection(bx)):
                    if p.area<.6: continue
                    rings=[list(p.exterior.coords)[:-1]]+[list(r.coords)[:-1] for r in p.interiors]; v=np.array([q for r in rings for q in r]); o=len(V)//2; I+=[o+int(q) for q in ec.triangulate_float64(v,np.cumsum([len(r) for r in rings]).astype(np.uint32))]; V+=[k2 for x,y in v for k2 in rel((i,j),x,y)]
            G.append([V,I])
        cells[(i,j)]['g']=G
def segs(poly,key,lim,extra=lambda m:[]):
    for p in polys(poly):
        for r in [p.exterior,*p.interiors]:
            k=list(r.coords)
            for a,b in zip(k,k[1:]):
                l=math.dist(a,b); m=((a[0]+b[0])/2,(a[1]+b[1])/2)
                if l<.15 or GZ.exterior.distance(Point(m))<1.5 if GZ.geom_type=='Polygon' else l<.15: continue
                if ALL.distance(Point(m))>lim: continue
                n=max(1,int(l//60)+1)
                for q in range(n):
                    a2=(a[0]+(b[0]-a[0])*q/n,a[1]+(b[1]-a[1])*q/n); b2=(a[0]+(b[0]-a[0])*(q+1)/n,a[1]+(b[1]-a[1])*(q+1)/n); c=cell((a2[0]+b2[0])/2,(a2[1]+b2[1])/2); cells[c][key].append([*rel(c,*a2),*rel(c,*b2),*extra(m)])
ub=u(bridge); segs(wa,'q',135,lambda m:[int(ub.distance(Point(m))<.7)]); segs(rd,'k',45); say('edges')
def put(key,x,y,*r): c=cell(x,y); cells[c][key].append([*rel(c,x,y),*r])
# ---- trees
# the trees of the Lomanstraat lean over the street until they meet
LOM=unary_union([LineString(tr(e['geometry'])) for e in OE if e.get('tags',{}).get('name')=='Lomanstraat']); nl=0
tt=[]; seen=set(); TZ=ALL.buffer(110); prepare(TZ)
for f in glob.glob('t/*.json'):
    for q in json.load(open(f))['features']:
        if q['id'] in seen or not q.get('geometry'): continue
        seen.add(q['id']); x,y=q['geometry']['coordinates'][:2]
        if not contains_xy(TZ,x,y): continue
        d=ALL.distance(Point(x,y))
        if d<1.8: continue
        hh=re.findall(r'\d+',str(q['properties'].get('boomhoogteklasse_actueel') or '9')); hh=sum(map(int,hh[:2]))/len(hh[:2]) if hh else 9; tt.append((x,y)); ln=[]
        if LOM.distance(Point(x,y))<13: m=LOM.interpolate(LOM.project(Point(x,y))); ln=[dm(m.x-x),dm(y-m.y)]; nl+=1; hh=max(hh,13)
        put('t',x,y,dm(min(22,max(5,hh))),dm(d),*ln)
say(len(tt),'trees',nl,'lean')
# ---- along every leg
allb=unary_union([s for s in shp if s.distance(ALL)<35]); prepare(allb); K=np.arange(4,81)*.25
class Grid:
    def __init__(s): s.g=collections.defaultdict(list)
    def add(s,x,y): s.g[(int(x//6),int(y//6))].append((x,y))
    def free(s,x,y,d): return all(math.dist((x,y),q)>d for i in(-1,0,1) for j in(-1,0,1) for q in s.g[(int(x//6)+i,int(y//6)+j)])
def clear(px,py,nx,ny):
    X=px+nx*K; Y=py+ny*K; w=contains_xy(wa,X,Y); b=contains_xy(allb,X,Y); return (K[w.argmax()] if w.any() else 25.),(K[b.argmax()] if b.any() else 25.)
TG,UG,SG=Grid(),Grid(),Grid(); [TG.add(*p) for p in tt]
HW=[]; 
for e in OE:
    t=e.get('tags',{})
    if 'highway' in t and t.get('area')!='yes' and e.get('geometry'): HW.append((LineString(tr(e['geometry'])),t['highway']))
HT=STRtree([h[0] for h in HW]); trams=[LineString(tr(e['geometry'])) for e in E if e.get('tags',{}).get('railway')=='tram']; trams=[t for t in trams if t.intersects(ALL.buffer(110))]; TR=unary_union(trams)
def kind(x,y):
    k=HT.query_nearest(Point(x,y)); h=HW[int(k[0])][1]; return 'c' if h=='cycleway' else 'f' if h in('footway','path','pedestrian') else 'r'
canal=[]; cnt=collections.Counter()
for (a,b),l in LEGS.items():
    L=l.length; run=[[],[]]
    for s in range(0,int(L)-1):
        q=l.interpolate(s); r=l.interpolate(s+.8); d=math.dist((q.x,q.y),(r.x,r.y)) or 1; dx,dy=(r.x-q.x)/d,(r.y-q.y)/d; tram=TR.distance(q) if trams else 99; kd=kind(q.x,q.y)
        for side in(0,1):
            sg=1 if side==0 else -1; nx,ny=-dy*sg,dx*sg; dw,db=clear(q.x,q.y,nx,ny); P=lambda o,f=0:(q.x+nx*o+dx*f,q.y+ny*o+dy*f)
            tq=lambda p:trams and TR.distance(Point(p))<2.1
            if dw<db and dw<15:
                e=P(dw-1.15); k=s%36
                if s%27==9:
                    p=P(dw-.6)
                    if TG.free(*p,1.1) and UG.free(*p,1.2) and not tq(p): put('l',*p); UG.add(*p); cnt['l']+=1
                elif 2<k<22 and dw>5.4 and kd=='r' and TG.free(*e,3) and UG.free(*e,5.2):
                    p=P(dw-1.7)
                    if not tq(p) and ALL.distance(Point(p))>3: put('c',*p,round(math.atan2(dx,-dy),2),random.randrange(9)); UG.add(*e); cnt['c']+=1
                elif k>24 and dw>3.2 and TG.free(*e,1) and UG.free(*e,.8): put('b',*e,round(math.atan2(nx,-ny)+random.uniform(-.25,.25),2),random.randrange(9)); UG.add(*e); cnt['b']+=1
                if s%12==0:
                    X=q.x+nx*np.arange(1,60)*.5; Y=q.y+ny*np.arange(1,60)*.5; w=np.nonzero(contains_xy(wa,X,Y))[0]
                    if len(w)>18: m=(w[0]+w[-1])/2; run[side].append((q.x+nx*(m+1)*.5,q.y+ny*(m+1)*.5)); 
                    else: canal.append(run[side]); run[side]=[]
            elif db<14:
                if s%54==9 and db>4.4:
                    p=P(db-.7)
                    if UG.free(*p,1) and not tq(p): put('l',*p); UG.add(*p)
                elif s%5==0 and (s//70)%2 and 3.8<db<9:
                    p=P(db-1.9)
                    if UG.free(*p,1.2) and not tq(p) and ALL.distance(Point(p))>1.6: put('p',*p); UG.add(*p)
                elif s%46>38 and db>4.2:
                    p=P(db-1.2)
                    if UG.free(*p,.8) and not tq(p) and TG.free(*p,1) and ALL.distance(Point(p))>2.6: put('b',*p,round(math.atan2(nx,-ny)+random.uniform(-.2,.2),2),random.randrange(9)); UG.add(*p); cnt['b']+=1
            # carts, every now and then, where there is room
            wide=min(dw,db)
            if s%110==60 and 5.4<wide:
                p=P(min(wide-1.7,5.6))
                if UG.free(*p,3) and TG.free(*p,2) and not tq(p) and SG.free(*p,5) and ALL.distance(Point(p))>3.2: put('s',*p,round(math.atan2(-nx,ny),2),random.randrange(6)); SG.add(*p); UG.add(*p); cnt['s']+=1
            for m,rad in(('cuyp',190),('noordermarkt',45)):
                if math.dist((q.x,q.y),PT[m])<rad and s%4==0 and wide>4.2:
                    p=P(min(wide-1.3,3.9))
                    if ALL.distance(Point(p))>2.5 and SG.free(*p,3.4): put('m',*p,round(math.atan2(-nx,ny),2),random.randrange(7)); SG.add(*p); UG.add(*p); cnt['m']+=1
    canal+=run
say(dict(cnt))
canal=[c for c in canal if len(c)>4]; canal.sort(key=len,reverse=True); keep=[]
for c in canal:
    n=[p for p in c if all(math.dist(p,q)>22 for k in keep for q in k)]
    if len(n)>4 and len(n)>len(c)*.6: keep.append(n)
bo=Grid(); nb=0; boats=[]
for p in polys(wa):
    if p.distance(ALL)>75: continue
    for r in [p.exterior,*p.interiors]:
        k=list(r.coords)
        for a,b in zip(k,k[1:]):
            l=math.dist(a,b)
            if l<12 or ALL.distance(LineString([a,b]))>80: continue
            dx,dy=(b[0]-a[0])/l,(b[1]-a[1])/l
            for m in np.arange(8,l-6,17):
                for sg in(1,-1):
                    cx,cy=a[0]+dx*m-dy*sg*2.7,a[1]+dy*m+dx*sg*2.7; q=Polygon([(cx+dx*i*6.6-dy*j*1.9,cy+dy*i*6.6+dx*j*1.9) for i,j in((-1,-1),(1,-1),(1,1),(-1,1))])
                    if wa.contains(q.buffer(.2)) and all(math.dist((cx,cy),v)>14.5 for v in boats): boats.append((cx,cy)); put('o',cx,cy,round(math.atan2(dx,-dy),2),random.randrange(7)); nb+=1
say('boats',nb,'canals',len(keep))
for t in trams:
    s=t.simplify(.15); k=list(s.coords)
    for a,b in zip(k,k[1:]):
        l=math.dist(a,b); n=max(1,int(l//40)+1)
        for q in range(n):
            a2=(a[0]+(b[0]-a[0])*q/n,a[1]+(b[1]-a[1])*q/n); b2=(a[0]+(b[0]-a[0])*(q+1)/n,a[1]+(b[1]-a[1])*(q+1)/n)
            if ALL.distance(Point(a2))<110: c=cell((a2[0]+b2[0])/2,(a2[1]+b2[1])/2); cells[c]['r'].append([*rel(c,*a2),*rel(c,*b2)])
from shapely.ops import linemerge
tl=linemerge(unary_union(trams)); tl=[g for g in getattr(tl,'geoms',[tl]) if g.length>60]
# ---- the days
routes={}
for d in DAYS:
    for wet in(0,1):
        ids=[x if isinstance(x,str) else x[wet] for x in DAYS[d]]; pts=[]; ends=[0]
        for a,b in zip(ids,ids[1:]):
            k=list(LEGS[(a,b)].coords); pts+=k if not pts else k[1:]; ends.append(round(LineString(pts).length))
        l=LineString(pts); P,Q,kd=[],[],''
        for s in range(0,int(l.length)+1):
            q=l.interpolate(min(s,l.length-1)); r=l.interpolate(min(s+.8,l.length)); D=math.dist((q.x,q.y),(r.x,r.y)) or 1; dx,dy=(r.x-q.x)/D,(r.y-q.y)/D; q=l.interpolate(s); P+=[dm(q.x-OX),dm(OY-q.y)]; a=clear(q.x,q.y,-dy,dx); b=clear(q.x,q.y,dy,-dx); Q+=[int(v*4) for v in(*a,*b)]; kd+=kind(q.x,q.y)
        sg=[]
        for n,p in PT.items():
            if n=='centraal': continue
            D=l.distance(Point(p))
            if D<140: sg.append([n,*loc(*p),round(l.project(Point(p))),round(D)])
        name=d+('-rain' if wet else ''); json.dump(dict(ids=ids,ends=ends,path=P,clear=Q,kind=kd,signs=sg),open(f'{OUTD}/{name}.json','w'),separators=(',',':')); say(name,len(P)//2,'m',len(sg),'signs',collections.Counter(kd))
files=collections.defaultdict(dict)
for (i,j),v in cells.items(): files[(i//2,j//2)][f'{i}_{j}']=v
for (i,j),v in files.items(): json.dump(v,open(f'{OUTD}/{i}_{j}.json','w'),separators=(',',':'))
rk=next(w for i,(b,w,g) in enumerate(H) if flag.get(i)=='rijks'); rl=max((g for k,l in LEGS.items() if 'rijks' in k for g in polys2(l.intersection(rk.convex_hull))),key=lambda g:g.length); say('passage',round(rl.length),[loc(*p) for p in rl.coords])
json.dump(dict(rijks=[v for p in rl.simplify(.5).coords for v in loc(*p)],places={n:loc(*p) for n,p in PT.items()},cell=C,files=[f'{i}_{j}' for i,j in files],trams=[[dm(v) for x,y in g.simplify(.3).coords for v in loc(x,y)] for g in tl],canals=[[dm(v) for x,y in c for v in loc(x,y)] for c in keep],
  # for every 3 metres of canal: is there open water, wide enough for a boat? A 1 means a bridge or a quay is in the way
  under=[''.join('0' if wa.contains(LineString(c).interpolate(q).buffer(2.4)) else '1' for q in range(0,int(LineString(c).length)+1,3)) for c in keep]),open(f'{OUTD}/city.json','w'),separators=(',',':'))
say('files',len(files),'cells',len(cells),sum(os.path.getsize(f) for f in glob.glob(OUTD+'/*'))//1024,'KB')

from PIL import ImageDraw
bx0,by0,bx1,by1=GZ.bounds; bx0-=20; by1+=20; k=.6; im=Image.new('RGB',(int((bx1-bx0+20)*k*2),int((by1-by0+20)*k*2)),'#f6ecd8'); dr=ImageDraw.Draw(im); q=lambda c:[((x-bx0)*k*2,(by1-y)*k*2) for x,y in c]
big=ALL.buffer(400)
def paint(g,col):
    for p in polys(g):
        dr.polygon(q(p.exterior.coords),fill=col)
def paint2(g,col,hole):
    for p in polys(g):
        dr.polygon(q(p.exterior.coords),fill=col); [dr.polygon(q(r.coords),fill=hole) for r in p.interiors]
paint2(unary_union([w for w in water if w.intersects(big)]),'#7cc3d8','#f6ecd8'); paint(unary_union([g for g in green if g.intersects(big)]),'#b5d98f')
for l,h in HW:
    if h in W and h not in('footway','path','service') and l.intersects(big): dr.line(q(l.coords),fill='#ffffff',width=max(3,int(W[h]*k*2)))
for t in trams: dr.line(q(t.coords),fill='#d9cdb8',width=2)
for w in shp: paint(w,'#e2cdaa')
im=im.resize((im.width//2,im.height//2),Image.LANCZOS); im.save(OUTD+'/map.webp',quality=58,method=6); d=json.load(open(OUTD+'/city.json')); d['map']=[round(bx0-OX,1),round(OY-by1,1),k,im.width,im.height]; json.dump(d,open(OUTD+'/city.json','w'),separators=(',',':')); say('map',im.size,os.path.getsize(OUTD+'/map.webp')//1024,'KB')
