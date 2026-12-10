import urllib.request,math,os
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image
Z=9
xs=range(426,431); ys=range(218,227)
os.makedirs('tiles',exist_ok=True)
def g(t):
    x,y=t;f=f'tiles/{x}_{y}.png'
    if not os.path.exists(f):
        urllib.request.urlretrieve(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{Z}/{x}/{y}.png',f)
def yt(lat): return (1-math.asinh(math.tan(math.radians(lat)))/math.pi)/2*2**Z
print((119.9+180)/360*512,(122.15+180)/360*512,yt(25.4),yt(21.8))
xs=range(426,430); ys=range(int(yt(25.4)),int(yt(21.8))+1); print(list(xs),list(ys))
T=[(x,y) for x in xs for y in ys]
with ThreadPoolExecutor(8) as p: list(p.map(g,T))
H=np.zeros((256*len(ys),256*len(xs)))
for x,y in T:
    a=np.asarray(Image.open(f'tiles/{x}_{y}.png').convert('RGB')).astype(float)
    H[(y-ys[0])*256:(y-ys[0]+1)*256,(x-xs[0])*256:(x-xs[0]+1)*256]=a[...,0]*256+a[...,1]+a[...,2]/256-32768
np.save('H.npy',H); print(H.shape,H.max(),xs[0],ys[0])
