from PIL import Image, ImageDraw
import numpy as np
import json, math, hashlib, sys
from pathlib import Path
Image.MAX_IMAGE_PIXELS=300_000_000
out=Path('media')
root=Path(sys.argv[1])
# Check provenance before opening the large raster.
for line in (out/'credits.txt').read_text().splitlines()[-4:]:
 digest, filename = line.split()
 if hashlib.sha256((root/filename).read_bytes()).hexdigest() != digest:
  raise ValueError(filename)
def store(im,name,q=84):
 im.save(out/(name+'.webp'),quality=q,method=5)
# Sunset grade, preserve skyline
im=Image.open(root/'5.jpg')
im.thumbnail((1920,1400))
a=np.asarray(im).astype(float)
y=np.arange(len(a))[:,None,None]/len(a)
light=np.clip((a.mean(2,keepdims=True)-42)/210,0,1)
sky=np.clip((.34-y)*10,0,1)*np.clip((light-.48)*6,0,1)
haze=np.exp(-((y-.28)/.145)**2)
night=(a*[.42,.39,.55]+[1,2,12])*(.6+.75*light)+haze*[47,12,9]
sun=([17,38,77]+haze*[211,94,61])*(light*.6+.46)
store(Image.fromarray(np.clip(night*(1-sky)+sun*sky,0,255).astype('uint8')),'skyline',83)
# Perspective projection inverse, distance and FOV shared with globe.js
D=4.32
T=math.tan(math.radians(16.5))
lat,lon=np.radians([-23.55,-46.63])
source=Image.open(root/'9.jpg')
def grade(a):
 a=a.astype('float32')
 water=np.clip((a[:,:,2]-a[:,:,1]-6)/20,0,1)[:,:,None]
 return np.clip(a*[1.09,1.12,1.08]+[2,8,14]+water*[0,12,13],0,255).astype('uint8')
texture=Image.fromarray(grade(np.asarray(source.resize((2048,1024),Image.Resampling.LANCZOS))))
store(texture,'earth-map',86)
pix=np.asarray(source)
del source
def project(n,span,name):
 output=np.empty((n,n,4),'uint8')
 for start in range(0,n,64):
  v,u=np.mgrid[start:min(start+64,n),:n]
  x=((u+.5)/n-.5)*span*2*T
  y=(.5-(v+.5)/n)*span*2*T
  r=x*x+y*y
  delta=1-(D*D-1)*r
  t=(D-np.sqrt(np.maximum(delta,0)))/(1+r)
  X,Y,Z=x*t,y*t,D-t
  la=np.arcsin(np.clip(Y*np.cos(lat)+Z*np.sin(lat),-1,1))
  lo=lon+np.arctan2(X,Z*np.cos(lat)-Y*np.sin(lat))
  ix=((lo/(2*np.pi)+.5)*24000).astype(int)%24000
  iy=np.clip(((.5-la/np.pi)*12000).astype(int),0,11999)
  color=grade(pix[iy,ix])
  edge=np.clip(1-delta,0,1)[:,:,None]
  shade=np.clip(.94-.22*X+.20*Y-.4*edge[:,:,0],.32,1.16)[:,:,None]
  output[start:start+64,:,:3]=np.clip(color*shade+edge**7*[45,126,198],0,255)
  output[start:start+64,:,3]=(delta>=0)*255
 img=Image.fromarray(output)
 if name!='earth-poster':
  drawing=ImageDraw.Draw(img)
  for path,key,val,color in [('countries','ADM0_A3','BRA','#e9d9a1'),('states','iso_3166_2','BR-SP','#ffca35')]:
   shape=next(f['geometry'] for f in json.load(open(root/(path+'.json')))['features'] if f['properties'][key]==val)
   rings=shape['coordinates'] if shape['type']=='MultiPolygon' else [shape['coordinates']]
   for ring in rings:
    l,b=np.radians(np.array(ring[0]).T[:2])
    z=np.cos(b)*np.cos(l-lon)
    scale=n/(span*2*T*(D-z*np.cos(lat)-np.sin(b)*np.sin(lat)))
    x=n/2+scale*np.cos(b)*np.sin(l-lon)
    y=n/2-scale*(np.sin(b)*np.cos(lat)-z*np.sin(lat))
    drawing.line(list(zip(x,y)),fill=color,width=3 if path=='states' else 2)
  img=img.resize((1280,1280),Image.Resampling.LANCZOS)
 else:
  img=img.resize((960,960),Image.Resampling.LANCZOS)
 store(img,name,86)
project(2304,.15,'state')
project(2304,.70,'brazil')
project(1920,1,'earth-poster')

for name in ['state','brazil']:
 path=Path('media/'+name+'.webp')
 im=Image.open(path).convert('RGBA')
 n=im.width
 y,x=np.mgrid[-1:1:complex(n),-1:1:complex(n)]
 a=np.clip((1-np.maximum(abs(y),abs(x)))*5,0,1)
 im.putalpha(Image.fromarray((np.array(im.getchannel('A'))*a).astype('uint8')))
 im.save(path,quality=91)
