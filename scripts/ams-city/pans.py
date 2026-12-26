from cbase import *
from concurrent.futures import ThreadPoolExecutor
P=json.load(open('../pano/panos.json')); X=np.array([p['x'] for p in P.values()]); K=list(P); T_=[p['t'][:7] for p in P.values()]; sel={}
bonus=np.array([0 if t[:4]=='2025' and t[5:7] in('06','07','09') else 5 for t in T_])
pts=[]
for l in LEGS.values():
    for s in range(0,int(l.length),20):
        q=l.interpolate(s)
        if all(abs(q.x-a)+abs(q.y-b)>13 for a,b in pts[-900:]): pts.append((q.x,q.y))
for x,y in pts:
    d=np.hypot(X[:,0]-x,X[:,1]-y); i=int(np.argmin(d+bonus)); 
    if d[i]<14: sel[K[i]]=P[K[i]]
print(len(pts),len(sel))
def dl(i):
    f=f'../city/pan/{i}.jpg'
    if os.path.exists(f) and os.path.getsize(f)>50000: return
    subprocess.run(['curl','-s','--retry','3','-m','60',P[i]['b'].replace('cubic/','equirectangular/panorama_2000.jpg'),'-o',f])
with ThreadPoolExecutor(5) as e: list(e.map(dl,sel))
json.dump({i:sel[i]['x'] for i in sel},open('../city/sel.json','w')); print('done')
