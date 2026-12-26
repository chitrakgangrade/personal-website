from base import *
from PIL import Image,ImageEnhance
from concurrent.futures import ThreadPoolExecutor
D=json.load(open('../st/street.json')); os.makedirs('../st/web',exist_ok=True)
def one(k):
    i,s=k[0],k[1]; im=Image.open(f'../st/pan/{i}.jpg').convert('RGB'); w,h=im.size; f=lambda e:int((.5-e/180)*h)
    im=im.crop((0,f(66),w,f(-42))).resize((3072,922),Image.LANCZOS); a=np.asarray(im).astype(float)
    a*=np.array([1.03,1.0,.97]); a=255*(a/255)**.97; g=a.mean(2,keepdims=True); a=g+(a-g)*1.22; Image.fromarray(np.clip(a,0,255).astype(np.uint8)).save(f'../st/web/{D["shots"].index(k):02d}.webp',quality=44,method=5)
with ThreadPoolExecutor(5) as e: list(e.map(one,D['shots']))
