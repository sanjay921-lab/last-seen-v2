"""Build Meher's skinned mesh from hand-authored cross sections and the supplied
turnaround. All dimensions here are in sheet pixels. The embedded art is the
unaltered source PNG. No DCC or previous character data is used.
"""
from pathlib import Path
from math import sin, cos, tau, hypot, copysign
import json
import struct

sheet = Path(__file__).with_name('reference') / 'turnaround.png'
atlas = sheet.read_bytes()
width, height = struct.unpack_from('>II', atlas, 16)
assert (width, height) == (1344, 756)
scale = .00298
def xyz(x, row, z):
    return (x*scale, (686-row)*scale, z*scale)

points = []
nodes = []
joint = {}

def bone(name, px, parent=None):
    pos = xyz(*px)
    i = joint[name] = len(points)
    points.append(pos)
    origin = (0, 0, 0)
    if parent:
        j = joint[parent]
        nodes[j].setdefault('children', []).append(i)
        origin = points[j]
    nodes.append(dict(name=name, translation=[a-b for a,b in zip(pos, origin)]))

bone('hips', (0,401,0))
bone('chest',(0,348,0),'hips')
bone('head',(0,231,1),'chest')
bone('tail',(0,140,-35),'head')
for sign,suffix in [(1,'.L'),(-1,'.R')]:
    bone('thigh'+suffix,(30*sign,409,0),'hips')
    bone('shin'+suffix,(33*sign,526,5),'thigh'+suffix)
    bone('foot'+suffix,(39*sign,649,-2),'shin'+suffix)
    bone('upper_arm'+suffix,(56*sign,261,0),'chest')
    bone('forearm'+suffix,(79*sign,335,-3),'upper_arm'+suffix)
    bone('hand'+suffix,(92*sign,410,3),'forearm'+suffix)
    bone('knuckles'+suffix,(94*sign,435,3),'hand'+suffix)
    bone('fingers'+suffix,(93*sign,447,3),'knuckles'+suffix)

def skin(part,row,side):
    def mix(a,b,y,r):
        t=max(0,min(1,(row-y+r)/(2*r)))
        t=t*t*(3-2*t)
        return (joint[a],joint[b],0,0),(1-t,t,0,0)
    if part=='coat':
        return mix('chest','hips',352,50)
    if part=='sleeve':
        if row<293: return mix('chest','upper_arm'+side,251,14)
        if row<382: return mix('upper_arm'+side,'forearm'+side,335,34)
        return mix('forearm'+side,'hand'+side,408,10)
    if part=='jeans':
        if row<478: return mix('hips','thigh'+side,413,31)
        return mix('thigh'+side,'shin'+side,526,29)
    if part=='grip':
        if row<=440:return mix('hand'+side,'knuckles'+side,435,3)
        return mix('knuckles'+side,'fingers'+side,447,3)
    return (joint[part],0,0,0),(1,0,0,0)

positions=[]; normals=[]; tex=[]; joints=[]; weights=[]; indices=[]

def unit(vec):
    size=hypot(*vec)
    return tuple(x/size for x in vec) if size else (0,1,0)

def sub(l,r): return [a-b for a,b in zip(l,r)]
def cross(a,b):
    return (a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])

def loft(rows,part,uv,side='',sides=16,roundness=1,sculpt=None):
    """Each row is (height on page, centre x, half width, centre depth, half depth).
    The cross section has a separate UV seam on each side and closed ends."""
    rings=[]
    def curve(f): return copysign(abs(f)**roundness,f)
    for row,x,w,z,d in rows:
        ring=[]
        for i in range(sides):
            a=tau*i/sides
            u,v=curve(sin(a)),curve(cos(a))
            px=x+u*w
            depth=z+d*v
            if sculpt: depth+=sculpt(px,row,v)
            ring.append((xyz(px,row,depth),u,v))
        rings.append(ring)
    cache={}
    def vertex(k,i,zone):
        i%=sides
        if (k,i,zone) in cache: return cache[k,i,zone]
        pos,u,v=rings[k][i]
        tangent=sub(rings[k][(i+1)%sides][0],rings[k][(i-1)%sides][0])
        down=sub(rings[min(k+1,len(rows)-1)][i][0],rings[max(k-1,0)][i][0])
        n=unit(cross(down,tangent))
        y=rows[k][0]
        tx,ty=uv(u,v,y,zone)
        assert 0<=tx<=width and 0<=ty<=height
        j,w=skin(part,y,side)
        ix=len(positions)
        cache[k,i,zone]=ix
        positions.append(pos);normals.append(n);tex.append((tx/width,ty/height))
        joints.append(j);weights.append(w)
        return ix
    for k in range(1,len(rows)):
        for i in range(sides):
            a=tau*(i+.5)/sides
            zone='front' if cos(a)>0 else 'back'
            if getattr(uv,'profile',False) and abs(sin(a))>.7:
                zone='side' if sin(a)>0 else 'inner'
            a,b=vertex(k-1,i,zone),vertex(k,i,zone)
            c,d=vertex(k-1,i+1,zone),vertex(k,i+1,zone)
            indices.extend((a,b,c,c,b,d))
    for k,step in [(0,1),(len(rows)-1,-1)]:
        for i in range(1,sides-1):
            indices.extend(vertex(k,step*j,'back') for j in (0,i,i+1))

def projected(rows,front,back=None):
    by_y={y:(x,w) for y,x,w,z,d in rows}
    def uv(u,v,y,zone):
        x,w=by_y[y]
        if zone=='front' or back is None: return front+x+u*w*.92,y
        return back-x-u*w*.92,y
    return uv

def sample(x,y): return lambda u,v,row,zone:(x,y)

# Shoulder yoke, fitted waist, ribbed waistband and varsity collar.
coat=[(230,0,21,0,21),(237,0,43,0,25),(247,0,56,0,29),
      (263,0,59,0,32),(287,0,57,1,36),(317,0,54,0,34),
      (342,0,52,0,32),(364,0,58,0,33),(376,0,63,-1,36),
      (384,0,62,-1,35),(389,0,59,0,33),(402,0,60,0,32),(408,0,58,0,30)]
def jacket(u,v,y,zone):
    x,sy=projected(coat,168,923)(u,v,y,zone)
    if zone=='back': return 923+(x-923)*.96,min(sy,400)
    return x,sy
loft(coat,'coat',jacket,sides=24,roundness=.83)
collar=[(219,0,18,0,17),(223,0,21,0,20),(232,0,25,0,24),(243,0,27,0,27),(251,0,27,0,28)]
loft(collar,'chest',projected(collar,168,923),sides=18)
loft([(207,0,15,0,15),(221,0,16,0,16),(242,0,19,0,18)],'head',sample(168,233))

# Jaw, cheeks, recessed temples and a raised bridge at the nose.
head=[(124,0,6,-3,10),(128,0,19,-4,23),(136,0,29,-4,33),
      (147,0,35,-5,39),(159,0,38,-5,42),(170,0,37,-5,42),
      (181,0,34,-5,40),(189,0,32,-5,39),(195,0,30,-3,37),
      (199,0,29,0,34),(204,0,26,4,30),(211,0,20,11,22),
      (217,0,13,17,15),(221,0,6,21,9),(222,0,2,23,4)]
def face_depth(x,y,z):
    if z<=0: return 0
    return {181:1,189:4,195:8,199:4,204:1.5,211:1}.get(y,0)*max(0,1-abs(x)/10)
loft(head,'head',projected(head,168,923),sides=32,roundness=.91,sculpt=face_depth)
for d in [-1,1]:
    loft([(164,d*34,3,3,8),(171,d*34,6,4,10),(185,d*33,5,3,8),
          (205,d*30,4,8,6),(224,d*26,1,14,1)],'head',
         lambda u,v,y,z:(149+u*8,145+v*5),sides=8)
    loft([(140,29*d,4,-8,5),(160,d*35,4,-3,8),(177,d*45,.4,1,1)],'head',
         lambda u,v,y,z:(185+u*9,141+v*4),sides=8)
loft([(110,-8,.5,-9,1),(121,0,6,-15,8),(131,2,9,-16,12)],'head',sample(155,145),sides=8)
# High tied ponytail with a short articulated root and separate pointed locks.
loft([(124,0,7,-39,11),(133,0,14,-41,17),(145,0,13,-41,18),(152,0,7,-41,10)],'head',sample(444,146))
loft([(128,0,11,-41,6),(131,0,15,-41,7),(144,0,14,-41,7),(149,0,9,-41,5)],'head',sample(446,137))
def locks(u,v,y,zone):
    return 924-u*17,136+(y-116)*.57
loft([(115,4,3,-57,3),(119,3,12,-60,11),(128,0,20,-61,18),(144,1,23,-65,20),
      (164,5,20,-73,18),(181,3,16,-79,14),(201,-6,9,-85,8),(211,-16,1,-91,1)],'tail',locks)
for d in [-1,1]:
    loft([(125,d*7,6,-58,7),(141,d*16,11,-63,12),(158,d*17,12,-69,13),
          (179,d*14,10,-76,10),(197,d*21,6,-86,6),(207,d*29,1,-94,1)],'tail',locks,sides=10)
    loft([(117,d*10,1,-80,1),(126,d*13,9,-66,10),(142,d*11,13,-64,13)],'tail',locks,sides=8)

# A separate rounded shell and raised pocket keep the bag's profile at side view.
bag=[(252,0,26,-43,10),(257,0,38,-48,16),(268,0,46,-53,22),
     (287,0,50,-55,25),(327,0,52,-55,26),(365,0,51,-54,26),
     (380,0,46,-53,23),(389,0,34,-50,16),(391,0,20,-49,12)]
def bag_uv(u,v,y,zone):
    if zone=='front': return 887+u*5,311+v*8
    return 923-u*next(row[2] for row in bag if row[0]==y)*.93,y
loft(bag,'chest',bag_uv,roundness=.69,sides=24)
loft([(321,0,25,-77,5),(326,0,37,-79,8),(335,0,39,-80,10),(370,0,39,-80,10),
      (379,0,33,-78,7)],'chest',lambda u,v,y,z:(923-u*36,y),roundness=.57)
loft([(239,0,10,-43,4),(245,0,15,-44,6),(259,0,15,-45,7)],'chest',sample(890,268),roundness=.6)

for d,s in [(1,'.L'),(-1,'.R')]:
    def mirrored(rows): return [(y,d*x,w,z,r) for y,x,w,z,r in rows]
    sleeve=mirrored([(245,52,8,0,12),(251,55,13,0,20),(261,57,16,0,23),
                     (274,60,17,0,24),(296,64,19,-1,23),(317,70,20,-2,21),
                     (331,76,19,-3,19),(342,80,18,-3,21),(353,82,19,-2,20),
                     (374,87,21,0,21),(384,90,20,1,20),(393,92,15,2,16),
                     (397,92,12,3,13),(411,92,12,3,12),(413,92,10,3,11)])
    def sleeve_uv(u,v,y,zone):
        if zone in ('side','inner'):
            if y<260: return 432+v*7,260
            centre=436 if y<339 else 436-(y-339)*.21
            return centre-v*19,min(410,y)
        return projected(sleeve,168,923)(u,v,y,zone)
    sleeve_uv.profile=True
    loft(sleeve,'sleeve',sleeve_uv,s,sides=16)
    palm=mirrored([(407,92,8,3,9),(416,92,10,3,10),(432,94,10,3,11),(441,95,8,3,9)])
    loft(palm,'hand'+s,projected(palm,168,923),s,sides=12)
    for i in range(4):
        z=-4+i*4.8
        loft(mirrored([(435,94,3.8,z,2.8),(447,93,3.6,z,2.35),
                       (459-abs(1-i)*2,89,2.45,z+1,2.1),(462-abs(1-i)*2,88,1.3,z+1,1.4)]),
             'grip',sample(263,434),s,sides=8)
    loft(mirrored([(421,88,5,7,4),(433,84,4,11,4),(443,85,3,12,3)]),
         'hand'+s,sample(261,423),s,sides=8)

    leg=mirrored([(386,28,27,0,27),(404,30,30,-1,32),(424,31,30,-1,32),
                  (443,32,28,0,30),(481,33,24,3,25),(511,34,20,4,21),
                  (523,34,21,5,21),(532,35,19,4,19),(543,36,21,2,20),
                  (561,37,21,-2,21),(587,38,18,-3,18),(599,39,18,-3,17),
                  (603,39,21,-2,19),(617,39,20,-2,18),(621,39,17,-2,16)])
    loft(leg,'jeans',projected(leg,168,923),s,sides=16)
    loft(mirrored([(613,39,11,-2,12),(634,39,10,-2,11),(650,39,11,-2,12)]),
         'shin'+s,sample(205,629),s,sides=12)
    shoe=mirrored([(635,39,9,-2,11),(641,39,14,-1,16),(650,39,15,2,20),
                   (658,40,16,9,28),(667,41,18,18,38),(673,41,19,20,41),
                   (677,41,19,20,42),(683,41,19,20,42),(686,41,18,20,40)])
    def shoe_uv(u,v,y,zone):
        if zone=='back':
            centre=923-43*d
            return centre-u*(10 if y<=648 else 15),min(y,680)
        if zone in ('side','inner'):
            centre={635:429,641:430,650:427,658:418,667:410}.get(y,409)
            extent={635:8,641:10,650:18,658:28,667:39}.get(y,41)
            return centre-v*extent,min(max(645,y),681)
        return 168+43*d+u*16,min(y,682)
    shoe_uv.profile=True
    loft(shoe,'foot'+s,shoe_uv,s,sides=16,roundness=.71)
loft([(377,0,50,0,24),(399,0,57,0,28),(417,0,51,0,25),(431,0,25,0,12)],
     'hips',lambda u,v,y,z:((168 if z=='front' else 923)+u*42,y),sides=18)

# Single skinned draw, using standard GLB arrays and local bind matrices.
buf=bytearray()
views=[];accessors=[]
def view(data):
    buf.extend(b'\0'*(-len(buf)%4))
    views.append(dict(buffer=0,byteOffset=len(buf),byteLength=len(data)))
    buf.extend(data)
    return len(views)-1
def acc(values, kind, fmt='f', bounds=False):
    pack=struct.Struct('<'+str(len(values[0]))+fmt).pack
    index=view(b''.join(pack(*v) for v in values))
    a=dict(bufferView=index,componentType={'f':5126,'B':5121,'H':5123}[fmt],type=kind,count=len(values))
    if bounds:
        a.update(min=list(map(min,zip(*values))),max=list(map(max,zip(*values))))
    accessors.append(a)
    return len(accessors)-1
inverse=acc([(1,0,0,0, 0,1,0,0, 0,0,1,0, -x,-y,-z,1) for x,y,z in points],'MAT4')
attrs=dict(POSITION=acc(positions,'VEC3',bounds=True),NORMAL=acc(normals,'VEC3'),
           TEXCOORD_0=acc(tex,'VEC2'),JOINTS_0=acc(joints,'VEC4','B'),WEIGHTS_0=acc(weights,'VEC4'))
primitive=dict(indices=acc([(i,) for i in indices],'SCALAR','H'),attributes=attrs,material=0)
nodes.append(dict(name='Meher',mesh=0,skin=0))
image=view(atlas)
buf.extend(b'\0'*(-len(buf)%4))
doc=dict(asset=dict(version='2.0',generator='Last Seen / Meher'), scene=0,scenes=[dict(nodes=[0,len(nodes)-1])],
         nodes=nodes, skins=[dict(joints=list(joint.values()),skeleton=0,inverseBindMatrices=inverse)],
         meshes=[dict(name='Meher',primitives=[primitive])],
         images=[dict(bufferView=image,mimeType='image/png')],textures=[dict(source=0)],
         materials=[dict(name='Varsity',doubleSided=True,pbrMetallicRoughness=dict(
             baseColorTexture=dict(index=0),metallicFactor=0,roughnessFactor=1))],
         buffers=[dict(byteLength=len(buf))],bufferViews=views,accessors=accessors)
info=json.dumps(doc,separators=(',',':')).encode()
info+=b' '*(-len(info)%4)
out=Path('public/models/meher.glb')
out.write_bytes(struct.pack('<4sIII4s',b'glTF',2,28+len(info)+len(buf),len(info),b'JSON')+info+
                struct.pack('<I4s',len(buf),b'BIN\0')+buf)
print(out, out.stat().st_size, 'bytes',len(positions),'vertices',len(indices)//3,'triangles',len(joint),'joints')
