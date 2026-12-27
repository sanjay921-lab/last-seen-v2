"""Local preview conversion for Girl.blend. Run from project root. See README for rights."""
from blend import Blend
from pathlib import Path
import math, struct, json, subprocess

root=Path('tmp/model')
source=Blend(root/'Girl.blend')
doc={'asset':{'version':'2.0','generator':'Last Seen local fitting test'},
     'scene':0,'scenes':[{'nodes':[]}],'nodes':[],'meshes':[], 'bufferViews':[], 'accessors':[],
     'materials':[], 'images':[], 'textures':[], 'skins':[]}
buf=bytearray()

def view(data):
    while len(buf)%4: buf.append(0)
    doc['bufferViews'].append(dict(buffer=0,byteOffset=len(buf),byteLength=len(data)))
    buf.extend(data)
    return len(doc['bufferViews'])-1

def acc(values,typ='VEC3',fmt='f',bounds=False):
    code={'f':5126,'H':5123,'B':5121}[fmt]
    pack=struct.Struct('<'+str(len(values[0]))+fmt).pack
    v=view(b''.join(pack(*t) for t in values))
    item=dict(bufferView=v,componentType=code,count=len(values),type=typ)
    if bounds:
        item.update(min=list(map(min,zip(*values))),max=list(map(max,zip(*values))))
    doc['accessors'].append(item)
    return len(doc['accessors'])-1

def material(name,hexcode,texture=None):
    rgb=[(x/255)**2.2 for x in bytes.fromhex(hexcode)]
    pbr=dict(baseColorFactor=rgb+[1],metallicFactor=0,roughnessFactor=0.93)
    if texture:
        path=root/'tEXTURE'/texture
        data=subprocess.check_output([
            'ffmpeg','-v','error','-i',str(path),'-vf','scale=256:256','-q:v','5','-f','mjpeg','-frames:v','1','-'])
        doc['images'].append(dict(bufferView=view(data),mimeType='image/jpeg'))
        doc['textures'].append(dict(source=len(doc['images'])-1))
        pbr['baseColorTexture']={'index':len(doc['textures'])-1}
    doc['materials'].append(dict(name=name,pbrMetallicRoughness=pbr,doubleSided=True))
    return len(doc['materials'])-1

skin=material('skin','dc956d')
mats={'body':skin,'Head':skin,
      'hair':material('umber','392532'),'scarf':material('marigold','ffae31'),
      'Top':material('jacket','c53b2d'),'bot':material('denim','577189','bot color.jpg')}
def yup(v): return v[0],v[2],-v[1]
bones={b.name[4:]:yup(b.arm_head) for b in source.objects('Bone') if b.name.startswith('DEF-')}
joints={}
points=[]
def bone(name,point,parent=None):
    i=joints[name]=len(points)
    points.append(point)
    origin=(0,0,0)
    if parent is None: doc['scenes'][0]['nodes'].append(i)
    else:
        index=joints[parent]
        doc['nodes'][index].setdefault('children',[]).append(i)
        origin=points[index]
    doc['nodes'].append(dict(name=name,translation=[x-y for x,y in zip(point,origin)]))
bone('hips',bones['spine'])
bone('chest',bones['spine.002'],'hips')
bone('head',bones['spine.004'],'chest')
for side in ('.L','.R'):
    for name,parent in [('thigh','hips'),('shin','thigh'+side),('foot','shin'+side),('upper_arm','chest'),('forearm','upper_arm'+side)]:
        bone(name+side,bones[name+side],parent)
inv=acc([(1,0,0,0, 0,1,0,0, 0,0,1,0, -x,-y,-z,1) for x,y,z in points],'MAT4')
doc['skins'].append(dict(joints=list(joints.values()),skeleton=0,inverseBindMatrices=inv))

def weights(name,pos):
    x,h,z=pos
    s='.L' if x>0 else '.R'
    a=abs(x)
    def mix(first,second,v,center,radius):
        t=min(1,max(0,(v-center+radius)/(2*radius)))
        t=t*t*(3-2*t)
        return (joints[first],joints[second],0,0),(1-t,t,0,0)
    if name in ('hair','Head','eyes','boca','ceja'): return mix('head','chest',0,1,.1)
    if name=='scarf': return mix('chest','head',h,1.34,.07)
    if h>1.12 and a>.078:
        if a>.235: return mix('upper_arm'+s,'forearm'+s,a,.349,.072)
        return mix('chest','upper_arm'+s,a,.126,.06)
    if h>=1.17: return mix('chest','head',h,1.29,.064)
    if h>.93: return mix('hips','chest',h,1.01,.08)
    if h>.7: return mix('thigh'+s,'hips',h,.835,.092)
    if h>.25: return mix('shin'+s,'thigh'+s,h,.533,.078)
    return mix('foot'+s,'shin'+s,h,.08,.05)

tris=0
for obj in source.objects('Object'):
    name=obj.id.name[2:]
    if name not in mats: continue
    mesh=obj.data
    assert not mesh.dvert and obj.size==(1,1,1) and obj.loc==(0,0,0)
    vert=mesh.mvert.array(mesh.totvert)
    loops=mesh.mloop.array(mesh.totloop)
    uv=mesh.mloopuv.array(mesh.totloop)
    positions=[]; normals=[]; tex=[]; keys={}; indices=[]; groups=[]; influence=[]
    for poly in mesh.mpoly.array(mesh.totpoly):
        polyidx=[]
        for i in range(poly.loopstart,poly.loopstart+poly.totloop):
            vi=loops[i].v
            u,v=uv[i].uv
            key=(vi,u,v)
            if key not in keys:
                keys[key]=len(positions)
                pos=yup(vert[vi].co)
                # Tuck the loose end of the scarf under the satchel.
                if name=='scarf' and pos[1]<1.28:
                    pos=(pos[0],pos[1],max(pos[2],-.103))
                positions.append(pos)
                n=yup(vert[vi].no)
                length=math.hypot(*n) or 1
                normals.append(tuple(x/length for x in n))
                tex.append((u,1-v))
                ids,w=weights(name,pos)
                groups.append(ids); influence.append(w)
            polyidx.append(keys[key])
        # The clothed body has a complete underlying mesh. Cull covered triangles
        # so cloth won't flicker when bending. Feet are covered by fitted shoes.
        if name=='body':
            x,h,z=(sum(t)/len(polyidx) for t in zip(*(positions[k] for k in polyidx)))
            if (abs(x)<.56 and h<1.28) or (abs(x)<.586 and h>1.1): continue
        for i in range(2,len(polyidx)):
            indices.extend([(polyidx[j],) for j in (0,i-1,i)])
    if not indices: continue
    used=sorted(set(i for i, in indices))
    remap={vi:i for i,vi in enumerate(used)}
    indices=[(remap[k],) for k, in indices]
    positions,normals,tex,groups,influence=([a[i] for i in used] for a in (positions,normals,tex,groups,influence))
    attrs=dict(POSITION=acc(positions,bounds=True),NORMAL=acc(normals),TEXCOORD_0=acc(tex,'VEC2'),
               JOINTS_0=acc(groups,'VEC4','B'),WEIGHTS_0=acc(influence,'VEC4'))
    if name in ('Top','hair','Head'):
        def shading(point):
            x,h,z=point
            if name=='Top':
                factor=.67+.29*math.sin((h-.76)*5.5)+.08*math.cos(50*h+x*27)
                if abs(x)>.56 or h<.82: factor=.34
                if .845<h<.862: return (1,.69,.324)
            elif name=='hair':
                factor=.43+.48*max(0,math.sin((h-1.33)*9))+.08*math.cos(x*155)
            else:
                factor=.76+.22*math.cos((h-1.42)*13)
            return (factor,factor,factor)
        attrs['COLOR_0']=acc(list(map(shading,positions)))
    tris+=len(indices)//3
    prim=dict(attributes=attrs,indices=acc(indices,'SCALAR','H'),material=mats[name])
    doc['scenes'][0]['nodes'].append(len(doc['nodes']))
    doc['nodes'].append(dict(mesh=len(doc['meshes']),skin=0,name='outfit.'+name))
    doc['meshes'].append(dict(name=name,primitives=[prim]))
while len(buf)%4: buf.append(0)
doc['buffers']=[{'byteLength':len(buf)}]
info=json.dumps(doc,separators=(',',':')).encode()
info+=b' '*(-len(info)%4)
result=struct.pack('<4sIII4s',b'glTF',2,28+len(info)+len(buf),len(info),b'JSON')+info+struct.pack('<I4s',len(buf),b'BIN\0')+buf
out=Path('tmp/model/legacy-student.glb')
out.parent.mkdir(exist_ok=True,parents=True)
out.write_bytes(result)
print(out,len(result),'bytes',tris,'triangles',len(points),'joints')
