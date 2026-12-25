"""Render the two cuts locally. Run from immersive-lab, see README for inputs."""
import sys, math, json, re
from pathlib import Path
import numpy as np
import cv2 as cv

cv.setNumThreads(1)
root = Path(sys.argv[1])
portrait = sys.argv[2] == 'portrait'
sample = '--sample' in sys.argv
name = 'portrait' if portrait else 'wide'
out = Path('media/film')
original = Path('../assets/media')
w, h = (1080,1920) if portrait else (1920,1080)
if sample:
    w, h = w//4, h//4
size = min(w,h)
def sat(x):
    return np.clip(x,0,1)
def fade(a,b,t):
    u = sat((t-a)/(b-a))
    return u*u*(3-2*u)
def mix(a,b,t):
    return cv.addWeighted(a,1-t,b,t,0)
def resize(im):
    return cv.resize(im,(w,h),interpolation=cv.INTER_LANCZOS4)
def read(path):
    frame = cv.imread(str(path))
    if frame is None: raise ValueError(path)
    return frame
def words(source):
    return json.load(open(root/source))['features']
def borders():
    # Equirectangular coordinates, shared by both NASA sources.
    lines=[]
    for src,key,value in [('countries.json','ADM0_A3','BRA'),('states.json','iso_3166_2','BR-SP')]:
        g=next(f['geometry'] for f in words(src) if f['properties'][key]==value)
        rings=g['coordinates'] if g['type']=='MultiPolygon' else [g['coordinates']]
        lines.append(np.radians(np.array(max(rings,key=lambda x:len(x[0]))[0])[:,:2]))
    return lines
bounds = borders()
def xyz(lon,lat):
    return np.stack([np.sin(lon)*np.cos(lat),np.sin(lat),np.cos(lon)*np.cos(lat)],axis=-1)
sp = np.radians([-46.63,-23.55])
origin = xyz(*sp)
routes=[]
for a,b in re.findall(r"\['[^']+', ([-.\d]+), ([-.\d]+)\]",Path('globe.js').read_text()):
    dest=xyz(*np.radians([float(b),float(a)]))
    d=np.arccos(origin@dest)
    t=np.linspace(0,1,150)[:,None]
    line=(origin*np.sin(d*(1-t))+dest*np.sin(d*t))/np.sin(d)
    routes.append(line*(1.001+min(.145,d*.11)*np.sin(np.pi*t)))
assert len(routes)==20
world = read(root/'9.jpg')
lights = read(root/'Earthlights_dmsp.jpg')
soft_lights=cv.GaussianBlur(lights,(0,0),1.2)
metro = read(next(root.glob('ISS-67*.jpg')))
# Neutral navy shadows and warm sodium lighting in the urban grid.
luma=cv.cvtColor(metro,cv.COLOR_BGR2GRAY)
metro=cv.merge([cv.LUT(luma,np.clip(np.arange(256)*.68+27,0,255).astype('uint8')),
                cv.LUT(luma,np.clip(np.arange(256)*.79+10,0,255).astype('uint8')),
                cv.LUT(luma,np.clip(np.arange(256)*.98+3,0,255).astype('uint8'))])
clouds=[]
for layer in ['far','mid','near']:
    im=cv.imread('media/'+layer+'.webp',cv.IMREAD_UNCHANGED)
    im[:,:,:3]=cv.transform(im[:,:,:3],np.diag([.98,.98,.84]))
    clouds.append(im)
# Calculate rays at quarter resolution, sample the textures at film resolution.
gh,gw=h//4,w//4
v,u=np.mgrid[:gh,:gw].astype('float32')
rx=(u+.5-gw/2)/min(gw,gh)*.86
ry=(gh/2-v-.5)/min(gw,gh)*.86
rr=rx*rx+ry*ry
rng=np.random.default_rng(279)
stars=np.zeros((h,w,3),np.uint8)
stars[:]=(18,9,4)
for i in range(430):
    lum=int(rng.integers(35,145))
    cv.circle(stars,(int(rng.integers(w)),int(rng.integers(h))),int(i%9==0),(lum,lum*.86,lum*.74),-1,cv.LINE_AA)
def upscale(im):
    return cv.resize(im,(w,h),interpolation=cv.INTER_LINEAR)
def planet(t):
    # Approximately exponential increase in altitude, braking into an Atlantic orbit.
    s=sat((t-7.8)/10.8)
    distance=1+np.exp(-3.45+4.82*(s+.9*s*s-.9*s*s*s))
    drift=fade(13.3,20.4,t)
    lon=sp[0]+.55*drift
    lat=sp[1]+.27*drift
    front=xyz(lon,lat)
    right=np.array([np.cos(lon),0,-np.sin(lon)])
    up=np.cross(front,right)
    disc=1-(distance*distance-1)*rr
    depth=(distance-np.sqrt(np.maximum(0,disc)))/(1+rr)
    x,y,z=rx*depth,ry*depth,distance-depth
    a=y*np.cos(lat)+z*np.sin(lat)
    la=np.arcsin(np.clip(a,-1,1))
    lo=np.float32(lon)+np.arctan2(x,z*np.cos(lat)-y*np.sin(lat))
    uv=upscale(np.stack([lo/(2*np.pi)+.5,.5-la/np.pi],2).astype('float32'))
    def texture(img):
        return cv.remap(img,uv*np.array([img.shape[1],img.shape[0]],'float32'),None,cv.INTER_LINEAR,borderMode=cv.BORDER_WRAP)
    surface=texture(world)
    night=texture(mix(soft_lights,lights,fade(12.4,16,t))) if t<16 else texture(lights)
    # Twilight crosses the sphere, with blue limb scattering and night lights.
    edge=np.maximum(0,1-np.maximum(0,disc))
    sun=sat(.43+.63*y+.55*x)
    illumination=(.40+.55*sun)*(1-.40*edge)
    tint=np.stack([24+edge**6*140,10+edge**7*83,4+edge**8*31],2)
    shading=upscale(illumination.astype('float32'))
    light=cv.cvtColor(night,cv.COLOR_BGR2GRAY)
    light=cv.subtract(light,22)
    light=cv.convertScaleAbs(light,alpha=.09+.68*fade(11,16,t))
    glow=cv.GaussianBlur(light,(0,0),max(1,size/280))
    l=cv.addWeighted(light,.8,glow,.57,0)
    channels=[]
    for i,mult in enumerate([.49,.83,1.08]):
        plane=surface[:,:,i]*shading+upscale(tint[:,:,i].astype('float32'))+l*mult
        channels.append(np.clip(plane,0,255).astype('uint8'))
    img=cv.merge(channels)
    if np.min(disc)<0:
        halo=np.exp(np.minimum(disc,0)*13)
        space=cv.add(stars,upscale((halo[:,:,None]*[117,52,13]).astype('uint8')))
        mask=upscale(disc.astype('float32'))<0
        img[mask]=space[mask]
    # Project geographic contours and routes through exactly the same camera.
    def draw(buf,points,color,thickness,tip=False):
        px,py,pz=points@right,points@up,points@front
        factor=size/.86/(distance-pz)
        screen=np.stack([w/2+px*factor,h/2-py*factor],1).round().astype('int32')
        visible=(pz*distance>=1)|((px*px+py*py)*(distance*distance-1)>(distance-pz)**2)
        for part in np.split(screen,np.flatnonzero(np.diff(visible))+1):
            if len(part)>1 and visible[np.nonzero((screen==part[0]).all(1))[0][0]]:
                cv.polylines(buf,[part],False,color,thickness,cv.LINE_AA)
        if tip and visible[-1]:
            cv.circle(buf,tuple(screen[-1]),max(1,size//410),(185,236,255),-1,cv.LINE_AA)
    for i,(start,end) in enumerate([(11.9,15.4),(9.7,12.9)]):
        opacity=fade(start,start+.75,t)*(1-fade(end-1,end,t))
        if opacity>0:
            overlay=img.copy()
            draw(overlay,xyz(*bounds[i].T),(93,195,242),max(1,size//530))
            img=mix(img,overlay,opacity*.83)
    if t>9:
        dot=np.zeros_like(img)
        draw(dot,np.stack([origin,origin]),(51,202,255),2,True)
        if t>16.8:
            for k,path in enumerate(routes):
                progress=fade(16.8+k*.065,18.35+k*.065,t)
                if progress:
                    draw(dot,path[:max(2,int(progress*len(path)))],(41,185,240),max(1,size//530),True)
        small=cv.resize(dot,(w//4,h//4),interpolation=cv.INTER_AREA)
        aura=upscale(cv.GaussianBlur(small,(0,0),1.6))
        img=cv.addWeighted(img,1,cv.addWeighted(dot,.91,aura,1.8,0),fade(9,10,t),0)
    return img
def urban(t):
    mh,mw=metro.shape[:2]
    k=fade(4.2,10.6,t)
    scale=max(w/mw,h/mh)*(2.9-1.67*k)
    rotation=cv.getRotationMatrix2D((mw*.42,mh*.52),-8+13*k,scale)
    rotation[:,2]+=[w*.5-mw*.42,h*.5-mh*.52]
    return cv.warpAffine(metro,rotation,(w,h),borderMode=cv.BORDER_REFLECT_101)
def pass_clouds(img,t):
    for i,bank in enumerate(clouds):
        f=(t-5.8-i*.85)/3.35
        if not 0<f<1: continue
        side=[1,-1,1][i]
        bh,bw=bank.shape[:2]
        scale=size/bh*(.76+.93*f)
        pos=(w*.5+side*size*(.33+.65*f*f),h*.5+size*(-.48+f**1.5))
        matrix=np.float32([[scale,0,pos[0]-bw*scale/2],[0,scale,pos[1]-bh*scale/2]])
        layer=cv.warpAffine(bank,matrix,(w,h))
        alpha=layer[:,:,3].astype('float32')*(math.sin(math.pi*f)**1.2*.85/255)
        img=cv.blendLinear(img,cv.cvtColor(layer,cv.COLOR_BGRA2BGR),1-alpha,alpha)
    return img
def sharp(frame):
    return cv.addWeighted(frame,1.32,cv.GaussianBlur(frame,(0,0),1.15),-.32,0)
def render():
    legacy=str(original/('entrada-9x16.mp4' if portrait else 'entrada-16x9.mp4'))
    city=cv.VideoCapture(str(original/'cidade-loop.mp4') if portrait else legacy)
    if not portrait: city.set(cv.CAP_PROP_POS_FRAMES,13)
    signature=cv.VideoCapture(legacy)
    signature.set(cv.CAP_PROP_POS_FRAMES,174)
    for i in range(600):
        t=i/24
        if t<8:
            ok,raw=city.read()
            assert ok
        if t>=20.25:
            ok,mark=signature.read()
            assert ok
        if sample and i%12: continue
        if t<7.45:
            img=sharp(resize(raw))
            if i==0 and not sample:
                cv.imwrite(str(out/(name+'.webp')),img,[cv.IMWRITE_WEBP_QUALITY,94])
            if t>3.6:
                # Tip from the avenue toward the ground, moving the horizon up and out of view.
                p=fade(3.6,7.45,t)
                mapx=(u+.5)/gw
                mapy=(v+.5)/gh
                offset=(.39 if portrait else .27)*p*(1-mapy)
                mx=.5+(mapx-.5)*(1+.16*p*mapy)
                my=mapy+offset
                img=cv.remap(img,upscale(np.stack([mx*w,my*h],2).astype('float32')),None,cv.INTER_LINEAR,borderMode=cv.BORDER_REFLECT_101)
                a=upscale(fade(4.2,6.2,t-mapy*1.25).astype('float32'))
                img=cv.blendLinear(img,urban(t),1-a,a)
        elif t<8.1:
            img=urban(t)
        elif t<21.65:
            img=planet(t)
            if t<10.3:
                img=mix(urban(t),img,fade(8.1,10.3,t))
        if 5.8<t<10.85: img=pass_clouds(img,t)
        if t>=20.25:
            seal=resize(mark)
            if t<21.65:
                dark=np.full_like(seal,(19,12,6))
                img=mix(mix(img,dark,fade(20.25,21.32,t)),seal,fade(20.95,21.65,t))
            else:
                img=seal
        if sample:
            cv.imwrite(str(root/(name+str(i//12).zfill(2)+'.jpg')),img)
        else:
            sys.stdout.buffer.write(img.tobytes())
render()
