from bld import *
from PIL import Image
import mapbox_earcut as ec, random, colorsys
from shapely import STRtree
from concurrent.futures import ThreadPoolExecutor
random.seed(7); X0,Y0=[round(v) for v in path.interpolate(LEN/2).coords[0]]; L=lambda x,y:(round(x-X0,2),round(-(y-Y0),2))
# ---- photos every 7 m, closest to the route
PW={i:p for i,p in P.items() if p['t'][:7] in('2025-06','2025-07')}; shots=[]
for s in np.arange(0,LEN+1,7):
    q=full.interpolate(s); d,i=min((math.dist(p['x'],(q.x,q.y)),i) for i,p in PW.items())
    if d<5 and i not in [k for k,_ in shots]: shots.append((i,round(full.project(Point(PW[i]['x'])),2)))
shots.sort(key=lambda k:k[1])
def dl(k):
    f=f'../st/pan/{k[0]}.jpg'
    if not os.path.exists(f): subprocess.run(['curl','-s','--retry','3',PW[k[0]]['b'].replace('cubic/','equirectangular/panorama_8000.jpg'),'-o',f],check=True)
with ThreadPoolExecutor(5) as ex: list(ex.map(dl,shots))
small={i:np.asarray(Image.open(f'../st/pan/{i}.jpg').resize((2000,1000))) for i,_ in shots}
B=load(); ids=list(B); shp=[B[i][0] for i in ids]; tree=STRtree(shp); near=path.buffer(80)
houses=[]; VP=[path.interpolate(k).coords[0] for k in range(0,LEN+1,15)]
def zat(gs,p):
    r=[g[1](p.x,p.y) for g in gs if g[0].distance(p)<.12]; return max(r) if r else None
for bi,bid in enumerate(ids):
    w,gs=B[bid]; H=max((zat(gs,g[0].representative_point()) or 0) for g in gs)
    if H<2.2 or w.area<6: continue
    det=w.distance(path)<115; year=gs[0][3]; roofs=[]
    for g,zf,sl,_,_ in gs:
        for p in ([g] if g.geom_type=='Polygon' else [x for x in getattr(g,'geoms',[]) if x.geom_type=='Polygon']):
            if p.area<1: continue
            c=list(p.simplify(.15).exterior.coords)[:-1]
            if len(c)<3: continue
            if not p.exterior.is_ccw: c=c[::-1]
            roofs.append([round(sl),[v for x,y in c for v in (*L(x,y),round(max(.3,zf(x,y)),2))]])
    walls=[]
    for p in ([w] if w.geom_type=='Polygon' else w.geoms):
        c=list(p.simplify(.35).exterior.coords)
        if not p.exterior.is_ccw: c=c[::-1]
        for a,b in zip(c,c[1:]):
            l=math.dist(a,b)
            if l<2.2: continue
            nx,ny=(b[1]-a[1])/l,-(b[0]-a[0])/l; m=((a[0]+b[0])/2,(a[1]+b[1])/2)
            free=sum(not any(shp[k].contains(Point(a[0]+(b[0]-a[0])*u+nx*1.6,a[1]+(b[1]-a[1])*u+ny*1.6)) for k in tree.query(Point(a[0]+(b[0]-a[0])*u+nx*1.6,a[1]+(b[1]-a[1])*u+ny*1.6)) ) for u in(.2,.5,.8))
            if free<2: continue
            zs=[zat(gs,Point(a[0]+(b[0]-a[0])*u-nx*.5,a[1]+(b[1]-a[1])*u-ny*.5)) for u in(.08,.25,.4,.5,.6,.75,.92)]; zs=[z for z in zs if z]
            if not zs or max(zs)<2.5: continue
            q=path.interpolate(path.project(Point(m))); seen=any((v[0]-m[0])*nx+(v[1]-m[1])*ny>2 and math.dist(v,m)<125 for v in VP); col=[None,None]
            if seen:
                best=None
                for i,s in shots:
                    px,py=PW[i]['x']; d=math.dist((px,py),m)
                    if d>85 or (px-m[0])*nx+(py-m[1])*ny<d*.3: continue
                    ln=LineString([(px,py),(m[0]+nx*.8,m[1]+ny*.8)])
                    if any(shp[k].intersects(ln) for k in tree.query(ln)): continue
                    if best is None or d<best[0]: best=(d,i,px,py)
                if best:
                    d,i,px,py=best; im=small[i]; h=min(zs)
                    def samp(z0,z1):
                        o=[]
                        for u in np.linspace(.06,.94,22):
                            for z in np.linspace(z0,z1,16):
                                x,y=a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u; D=math.dist((x,y),(px,py)); c=int(((math.atan2(x-px,y-py)/(2*math.pi)+.5)%1)*1999); r=int((.5-math.atan2(z-2,D)/math.pi)*999); o.append(im[min(999,max(0,r)),c])
                        o=np.array(o,float); g=o[(o[:,1]<=np.maximum(o[:,0]*1.1+5,o[:,2]*1.02))&(o.max(1)<250)] 
                        if len(g)<25: return None
                        # the most common colour, so windows and white frames do not count
                        k=(g//28).astype(int); key=k[:,0]*100+k[:,1]*10+k[:,2]; v,n=np.unique(key,return_counts=True); top=v[np.argsort(-n)[:3]]; return [int(t) for t in np.median(g[np.isin(key,top)],0)]
                    col=[samp(4,max(5,h-1)),samp(.6,2.8)]
            walls.append([*L(*a),*L(*b),round(min(zs),2),round(max(zs),2),int(seen),*col])
    houses.append(dict(y=year,d=int(det),h=round(H,1),c=L(w.centroid.x,w.centroid.y),r=roofs if det or H>25 else [[0,[v for x,y in list((w if w.geom_type=='Polygon' else max(w.geoms,key=lambda g:g.area)).simplify(.6).exterior.coords)[:-1] for v in (*L(x,y),round(H*.95,1))]]],w=walls,id=bid[-6:]))
print('seen',sum(w[6] for h in houses for w in h['w']),'upper',sum(1 for h in houses for w in h['w'] if w[7]),'lower',sum(1 for h in houses for w in h['w'] if w[8]),[w[7] for h in houses for w in h['w'] if w[7]][:40]);print(len(houses),sum(len(h['w']) for h in houses),sum(1 for h in houses for w in h['w'] if w[7]),'coloured',len(shots),'shots')
# ---- ground, from the same sources as before
src=open('pack.py').read(); src=src[:src.index("trees=STRtree([])")]; exec(src)
clip=path.buffer(150); route=path; u=lambda l:unary_union([g for g in l if g.intersects(clip)]).intersection(clip)
br=u(bridge); wa=u(water).buffer(0).difference(br).simplify(.3).buffer(0); land=clip.difference(wa); gn=u(green).simplify(.6).buffer(0).intersection(land); rd=u(road).union(path.buffer(2.6)).buffer(.4).buffer(-.4).simplify(.25).intersection(land); pa=land.difference(gn.union(rd)); gn=gn.difference(rd)
def tri(g):
    V,I=[],[]
    for p in polys(g):
        if p.area<.8: continue
        rings=[list(p.exterior.coords)[:-1]]+[list(r.coords)[:-1] for r in p.interiors]; v=np.array([q for r in rings for q in r]); o=len(V)//2; I+=[o+int(i) for i in ec.triangulate_float64(v,np.cumsum([len(r) for r in rings]).astype(np.uint32))]; V+=[k for x,y in v for k in L(x,y)]
    return [V,I]
brw=br.intersection(u(water).buffer(1)); quay=[]
for p in polys(wa):
    for r in [p.exterior,*p.interiors]:
        c=list(r.coords)
        for a,b in zip(c,c[1:]):
            if clip.exterior.distance(Point((a[0]+b[0])/2,(a[1]+b[1])/2))>1.5: quay.append([*L(*a),*L(*b),int(br.distance(Point((a[0]+b[0])/2,(a[1]+b[1])/2))<.6)])
tt=[]; seen=set()
for f in glob.glob('t/*.json'):
    for q in json.load(open(f))['features']:
        if q['id'] in seen or not q.get('geometry'): continue
        seen.add(q['id']); x,y=q['geometry']['coordinates'][:2]
        if not path.buffer(130).contains(Point(x,y)) or path.distance(Point(x,y))<1.7: continue
        h=re.findall(r'\d+',str(q['properties'].get('boomhoogteklasse_actueel') or '9')); h=sum(map(int,h[:2]))/len(h[:2]) if h else 9; tt.append([*L(x,y),min(20,max(5,h))])
allb=unary_union([s for s in shp if s.distance(path)<100])
# ---- along the quay on our side: cars, bikes, lamps. Real places for trees, made-up ones for the rest.
O=dict(cars=[],bikes=[],lamps=[],boats=[],posts=[]); tp=[(t[0]+X0,Y0-t[1]) for t in tt]; far=lambda p,l,d:all(math.dist(p,q[:2])>d for q in l)
used=[]; clear=[[],[]]
for side in(1,-1):
    for s in range(0,LEN+1):
        q=path.interpolate(min(s,LEN-.5)); r=path.interpolate(min(LEN,s+.5)); dx,dy=r.x-q.x,r.y-q.y; l=math.hypot(dx,dy) or 1; nx,ny=-dy/l*side,dx/l*side
        dw=next((k*.25 for k in range(4,80) if wa.contains(Point(q.x+nx*k*.25,q.y+ny*k*.25))),99); db=next((k*.25 for k in range(4,80) if allb.contains(Point(q.x+nx*k*.25,q.y+ny*k*.25))),99); clear[side<0].append([dw,db])
        if s%27==9 and dw<db and dw<14:
            for m in(0,.5,-.5):
                e=(q.x+nx*(dw-.6)+dx/l*m*3,q.y+ny*(dw-.6)+dy/l*m*3)
                if far(e,tp,1.1): O['lamps'].append([*L(*e)]); used.append(e); break
        elif s%27==9 and db<14 and db>4 and dw>db:
            e=(q.x+nx*(db-.7),q.y+ny*(db-.7))
            if s%54==9: O['lamps'].append([*L(*e)])
for side in(1,-1):
    for s in np.arange(4,LEN-2,1.0):
        q=path.interpolate(s); r=path.interpolate(min(LEN,s+.5)); dx,dy=r.x-q.x,r.y-q.y; l=math.hypot(dx,dy) or 1; dx/=l; dy/=l; nx,ny=-dy*side,dx*side
        # how far to the water, or to a wall
        dw=next((k*.25 for k in range(8,60) if wa.contains(Point(q.x+nx*k*.25,q.y+ny*k*.25))),99); db=next((k*.25 for k in range(6,60) if allb.contains(Point(q.x+nx*k*.25,q.y+ny*k*.25))),99)
        if dw<db and dw<13:
            e=(q.x+nx*(dw-1.15),q.y+ny*(dw-1.15)); k=int(s)%36
            if far(e,tp,1.6) and far(e,used,.9 if k>23 else 5.2):
                if k in(0,): O['lamps'].append([*L(*(q.x+nx*(dw-.55),q.y+ny*(dw-.55)))]); used.append(e)
                elif k<22 and dw>5.2 and far(e,tp,3): O['cars'].append([*L(q.x+nx*(dw-1.7),q.y+ny*(dw-1.7)),round(math.atan2(dx,-dy)*1,3),random.randrange(9)]); used.append(e)
                elif k>24: O['bikes'].append([*L(*e),round(math.atan2(nx,-ny)+random.uniform(-.25,.25),3),random.randrange(9)]); used.append(e)
        elif db<9 and int(s)%5==0 and db>3.6: O['posts'].append([*L(q.x+nx*(db-1.9),q.y+ny*(db-1.9))])
b2=[]
for p in polys(wa):
    for r in [p.exterior]:
        c=list(r.coords)
        for a,b in zip(c,c[1:]):
            l=math.dist(a,b)
            if l<13: continue
            dx,dy=(b[0]-a[0])/l,(b[1]-a[1])/l
            for m in np.arange(8,l-6,17):
                for sg in(1,-1):
                    cx,cy=a[0]+dx*m-dy*sg*2.7,a[1]+dy*m+dx*sg*2.7; q=Polygon([(cx+dx*i*6.6-dy*j*1.9,cy+dy*i*6.6+dx*j*1.9) for i,j in((-1,-1),(1,-1),(1,1),(-1,1))])
                    if wa.contains(q.buffer(.2)) and far((cx,cy),b2,14.5): b2.append((cx,cy)); O['boats'].append([*L(cx,cy),round(math.atan2(dx,-dy),3),random.randrange(7)])
# a line down the middle of the canal, for boats that move
cz=[]
for s in range(0,LEN+1,12):
    q=path.interpolate(s); r=path.interpolate(min(LEN,s+1)); l=math.dist((q.x,q.y),(r.x,r.y)) or 1; best=None
    for sg in(1,-1):
        nx,ny=-(r.y-q.y)/l*sg,(r.x-q.x)/l*sg; k=[j*.5 for j in range(6,100) if wa.contains(Point(q.x+nx*j*.5,q.y+ny*j*.5))]
        if len(k)>25 and (best is None or len(k)>best[0]): best=(len(k),q.x+nx*(k[0]+k[-1])/2,q.y+ny*(k[0]+k[-1])/2)
    if best: cz.append(L(best[1],best[2]))
pl={n:[*L(*T.transform(*N[n])),round(path.project(Point(T.transform(*N[n]))),1)] for n in('smalle','anne','kafenion','bonboon')}
bz=[[*L(*a),*L(*b)] for e in E if e.get('tags',{}).get('bridge','no')!='no' and 'highway' in e['tags'] for a,b in [ (tr(e['geometry'])[0],tr(e['geometry'])[-1]) ] if clip.contains(Point(a))]
out=dict(path=[v for s in np.arange(0,LEN+.1,1) for v in L(*path.interpolate(s).coords[0])],houses=houses,ground=dict(pave=tri(pa),road=tri(rd),green=tri(gn),water=tri(wa),bridge=tri(brw)),quay=quay,trees=tt,canal=cz,clear=clear,kerb=[[k for x,y in r.coords for k in L(x,y)] for p in polys(rd) for r in [p.exterior,*p.interiors] if p.distance(path)<40],places=pl,shots=[[i,s,*L(*PW[i]['x'])] for i,s in shots],**O)
json.dump(out,open('../st/street.json','w'),separators=(',',':')); print(os.path.getsize('../st/street.json')//1024,'KB',{k:len(v) for k,v in O.items()},'trees',len(tt),'canal',len(cz),pl)
