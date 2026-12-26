import sys,json,math,glob,re,os,subprocess
S=os.environ['WORK']; os.chdir(S+'/bag'); sys.path.insert(0,S+'/bag')
from common import *
import numpy as np, shapely
OX,OY=121600,486800; loc=lambda x,y:(round(x-OX,2),round(OY-y,2))
LEGS={(a,b):LineString(leg(a,b)) for d in DAYS for a,b in legs(d)}; ALL=unary_union(list(LEGS.values()))
