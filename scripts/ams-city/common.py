import json,math
from pyproj import Transformer
from shapely.geometry import LineString,Point,Polygon,MultiPolygon,box
from shapely.ops import unary_union
T=Transformer.from_crs(4326,28992,always_xy=True); I=Transformer.from_crs(28992,4326,always_xy=True)
N=json.load(open('../ams/nodes3.json'))
DAYS={'canals':['sense','noordermarkt','heren','madras',('begijnhof','tusch'),'smalle','paradiso'],'south':['black','rijks',('vondel','otemba'),'loman','cuyp','dilet'],'east':['five','tigris','gooyer',('nemo','kriterion'),'sham','magere']}
def legs(day):
    s=[x if isinstance(x,tuple) else (x,) for x in DAYS[day]]; return [(a,b) for A,B in zip(s,s[1:]) for a in A for b in B]
import os
def leg(a,b):
    f=f'../ams/rt/{a}-{b}.json'; r=not os.path.exists(f)
    if r: f=f'../ams/rt/{b}-{a}.json'
    c=json.load(open(f))['routes'][0]['geometry']['coordinates']; p=[T.transform(*q) for q in c]
    return p[::-1] if r else p
def corridor(day,d): return unary_union([LineString(leg(a,b)).buffer(d) for a,b in legs(day)])
