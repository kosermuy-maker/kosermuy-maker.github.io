import numpy as np
from scipy.ndimage import map_coordinates
from PIL import Image,ImageDraw
rng=np.random.default_rng(17)
w,h=4608,1152
y,x=np.mgrid[:h,:w].astype('f')
y=1-y/h
x=x/h
def n(s,a=1):
 return map_coordinates(rng.standard_normal((int(s*a)+5,4*s),dtype='f'),[y*s*a,x*s],order=3,mode='grid-wrap')
def fb(s,a=1,r=.53):
 return sum(n(s*2**i,a)*r**i for i in range(7))
def color(v):
 return np.array(v,dtype='f')
def mix(a,b,t):
 return a+(b-a)*np.clip(t[...,None],0,1)
def add(v,t):
 global sky
 sky+=color(v)*t[...,None]
sky=mix(color([251,157,123]),color([60,142,191]),1-np.exp(-y*14))
sky=mix(sky,color([6,23,65]),1-np.exp(-y**1.75*23))
sky=mix(sky,color([1,4,21]),y**1.6)
f=fb(6)
m=np.exp(-abs((y-.33-.20*np.sin(6.283*x*1.5+.3)+.026*f)/.083)**1.1)
d=fb(13)
b=np.maximum(0,1+d*.35+f*.32)
add([31,58,71],m*b)
add([56,25,49],m**2*np.maximum(0,1+f*.65))
add([5,5,11],f)
add([42,17,18],np.exp(-y*9))
for i in range(2):
 u=fb(14+i*9,1.6,.57)
 z=.052-i*.026+.02*n(5+i)+.016*u-y
 z+=.018*np.cos(x*12.56+2.8)
 c=mix(color([255,181,142]),color([92,87,141]),1-np.exp(-np.maximum(z,0)*117))
 c=mix(c,color([28,44,93]),.25+i*.48+.18*u)
 c=mix(c,color([255,154,129]),np.exp(-y*44)*.85)
 sky=mix(sky,c,z*330)
im=Image.fromarray(sky.clip(0,255).astype('uint8'))
dr=ImageDraw.Draw(im)
for i in range(45000):
 a=rng.integers(w)
 b=rng.integers(h)
 if b>h*.91 or rng.random()>.26+m[b,a]:continue
 v=rng.random()**4
 col=tuple(np.minimum(255,sky[b,a]+color([177,192,202])*(.09+v)).astype(int))
 if v>.94:dr.ellipse((a-1,b-1,a+1,b+1),fill=col)
 else:dr.point((a,b),fill=col)
im.save('sky.jpg',quality=94)
im.crop((1730,540,2878,h)).save('/tmp/sky.png')
a=np.zeros((512,512,3),'uint8')
for j in range(3):a[:,:,j]=rng.integers(0,256,size=(512,512))
Image.fromarray(a).save('noise.png')
