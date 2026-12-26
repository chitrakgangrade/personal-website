import sys,json,math,glob,re,os,subprocess
S=os.environ['WORK']; os.chdir(S+'/bag'); sys.path.insert(0,S+'/bag')
from common import *
from shapely.ops import substring
import numpy as np
full=LineString(leg('smalle','paradiso')); LEN=480; path=substring(full,0,LEN)
P=json.load(open('../pano/panos.json'))
