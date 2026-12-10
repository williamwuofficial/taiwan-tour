import json,math,sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd
H=np.load('H.npy')
x0,y0,x1,y1=100,140,1010,1660
h=H[y0:y1,x0:x1]
m=h>0.5
m=nd.binary_fill_holes(nd.binary_closing(m,iterations=2))
lab,n=nd.label(m); sz=nd.sum(m,lab,range(1,n+1))
keep=[i+1 for i,s in enumerate(sz) if s>30]
def ll(px,py):
    X=(px+x0)/256+426;Y=(py+y0)/256+218
    return X/512*360-180, math.degrees(math.atan(math.sinh(math.pi*(1-2*Y/512))))
def inv(lon,lat):
    X=(lon+180)/360*512;Y=(1-math.asinh(math.tan(math.radians(lat)))/math.pi)/2*512
    return ((X-426)*256-x0)/2,((Y-218)*256-y0)/2
for i in keep:
    c=nd.center_of_mass(lab==i); print(int(sz[i-1]),ll(c[1],c[0]))
main=keep[int(np.argmax([sz[i-1] for i in keep]))]
M=np.zeros_like(m)
for i in keep:
    c=nd.center_of_mass(lab==i); lo,la=ll(c[1],c[0])
    if i==main or lo>121.3 or (sz[i-1]>60 and la<22.5): M|=lab==i
hs=np.where(M,np.maximum(h,1),0)
sd=nd.gaussian_filter(nd.distance_transform_edt(M)-nd.distance_transform_edt(~M),1.2)
hs=nd.gaussian_filter(hs,1.0)
hd=nd.zoom(hs,.5,order=1)
sdd=nd.zoom(sd,.5,order=1)/2
v=np.clip(hd*8,0,65535).astype(np.uint16)
im=np.stack([v>>8,v&255,np.clip(128+sdd*2,0,255)],-1).astype(np.uint8)
out=sys.argv[1]
Image.fromarray(im).save(out+'/map.png',optimize=True); print(im.shape)
# rails
j=json.load(open('rail.json')); segs=[]
for e in j['elements']:
    t=e['tags'];L=[inv(p['lon'],p['lat']) for p in e['geometry']]
    nm=(t.get('name:en') or t.get('name') or '')
    if L[0][0]<112 and t['railway']=='narrow_gauge': continue
    if t['railway']=='narrow_gauge' and 'Alishan' not in nm and t['usage']!='main' : continue
    if any(s in nm for s in("Shen'ao","Liujia","Shalun","Port","舊山線")): continue
    k='h' if 'High Speed' in nm or t.get('highspeed')=='yes' or 'Baguashan' in nm else 'a' if t['railway']=='narrow_gauge' else 't'
    segs.append((k,L))
from collections import defaultdict
res=[]
for k in 'hta':
    ls=[np.array(L) for kk,L in segs if kk==k]
    # chain by endpoints
    key=lambda p:(round(p[0]*40),round(p[1]*40))
    used=[False]*len(ls); ends=defaultdict(list)
    for i,L in enumerate(ls): ends[key(L[0])].append(i); ends[key(L[-1])].append(i)
    chains=[]
    for i in sorted(range(len(ls)),key=lambda i:-len(ls[i])):
        if used[i]: continue
        used[i]=True; c=[tuple(p) for p in ls[i]]
        for _ in range(2):
            while True:
                cand=[q for q in ends[key(c[-1])] if not used[q]]
                best=None
                if len(c)>1: d=np.subtract(c[-1],c[-2])
                for q in cand:
                    L=ls[q]
                    if key(L[0])!=key(c[-1]): L=L[::-1]
                    dd=np.subtract(L[min(1,len(L)-1)],L[0]); cs=d@dd/(np.linalg.norm(d)*np.linalg.norm(dd)+1e-9)
                    if cs>0.2 and (best is None or cs>best[0]): best=(cs,q,L)
                if not best: break
                used[best[1]]=True; c+= [tuple(p) for p in best[2][1:]]
            c=c[::-1]
        chains.append(np.array(c))
    chains.sort(key=lambda c:-np.sum(np.hypot(*np.diff(c,axis=0).T)))
    acc=np.zeros((760,455),bool)
    for c in chains:
        # resample .5px
        s=np.r_[0,np.cumsum(np.hypot(*np.diff(c,axis=0).T))]
        if s[-1]<1.2: continue
        u=np.arange(0,s[-1],.5); P=np.c_[np.interp(u,s,c[:,0]),np.interp(u,s,c[:,1])]
        ii=np.clip(P.round().astype(int),0,[454,759])
        new=~nd.binary_dilation(acc,iterations=2)[ii[:,1],ii[:,0]]
        new=nd.binary_closing(np.pad(new,12),iterations=10)[12:-12]
        lb,n=nd.label(new)
        for q in range(1,n+1):
            w=np.where(lb==q)[0]
            if len(w)<7: continue
            a,b=max(w[0]-4,0),min(w[-1]+5,len(P)); Q=P[a:b]
            sm=nd.gaussian_filter1d(Q,2 if k!='a' else 1,axis=0,mode='nearest'); sm[0]=Q[0];sm[-1]=Q[-1]
            st=sm[::3 if k!='a' else 2]; st=np.vstack([st,sm[-1]])
            res.append({'k':k,'p':[round(float(x),1) for x in st.ravel()]})
        acc[ii[:,1],ii[:,0]]=True
json.dump({'w':im.shape[1],'h':im.shape[0],'lines':res},open(out+'/rails.json','w'),separators=(',',':'))
print(len(res),[(r['k'],len(r['p'])//2) for r in res])
from PIL import ImageDraw
pv=Image.fromarray(np.stack([hd/4000*255]*3,-1).clip(0,255).astype(np.uint8)+ (sdd>0)[...,None].astype(np.uint8)*40).resize((890,1470)); d=ImageDraw.Draw(pv)
for r in res:
    p=r['p']; d.line([(p[i]*2,p[i+1]*2) for i in range(0,len(p),2)],fill={'h':(255,80,80),'t':(255,255,255),'a':(255,255,0)}[r['k']],width=2)
pv.save('pv.png')
