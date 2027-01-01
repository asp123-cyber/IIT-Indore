"""Bake the Kenney retro animations to a shared quantized vertex stream.
Run from the project root with numpy, scipy and Pillow installed."""
import json,struct
from pathlib import Path
import numpy as np
from scipy.spatial.transform import Rotation
from PIL import Image

def load(name):
    b=Path('Assets/Animations',name+'.glb').read_bytes()
    n=struct.unpack_from('<I',b,12)[0]
    g=json.loads(b[20:20+n])
    def access(i):
        a=g['accessors'][i]
        v=g['bufferViews'][a['bufferView']]
        return np.frombuffer(b,{5126:'<f4',5123:'<u2',5121:'u1',5125:'<u4'}[a['componentType']],
            a['count']*{'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}[a['type']],
            28+n+v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(a['count'],-1)
    return g,access

g,read=load('idle')
skin=g['skins'][0]
bones=[g['nodes'][i]['name'] for i in skin['joints']]
bind=read(skin['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1)
mesh=g['meshes'][0]['primitives'][0]
idx=read(mesh['indices']).reshape(-1,3)
attr={k:read(v) for k,v in mesh['attributes'].items()}
points=attr['POSITION']
verts=np.c_[points,np.ones(len(points))]
uv=attr['TEXCOORD_0'][idx].mean(axis=1)
stream=bytearray(idx.astype('<u2').tobytes())
for name in ['human-masculine','zombie-masculine','zombie-feminine','shadow-creature']:
    im=np.asarray(Image.open('Assets/Skins/'+name+'.png').convert('RGB'))
    rgb=im[(uv[:,1]*len(im)).astype(int)%len(im),(uv[:,0]*im.shape[1]).astype(int)%im.shape[1]]
    stream.extend(rgb.tobytes())
clips={}
for name in ['idle','walk','run','attack','death','shoot']:
    doc,access=load(name)
    nodes=doc['nodes']
    anim=doc['animations'][-1]
    tracks=[]
    for channel in anim['channels']:
        dst=channel['target']
        sample=anim['samplers'][channel['sampler']]
        tracks.append((dst['node'],dst['path'],access(sample['input']).ravel(),access(sample['output'])))
    length=max(t[-1] for _,_,t,_ in tracks)
    frames=round(length*16)
    clips[name]=[len(stream),frames,round(float(length),4)]
    for time in np.linspace(0,length,frames,endpoint=name=='death'):
        for i,k,t,v in tracks:
            j=np.searchsorted(t,time)
            if 0<j<len(t):
                f=(time-t[j-1])/(t[j]-t[j-1])
                a,b=v[j-1],v[j]
                if k=='rotation' and a@b<0:b=-b
                nodes[i][k]=(1-f)*a+f*b
            else:nodes[i][k]=v[min(j,len(t)-1)]
        transforms={}
        def walk(i,m):
            node=nodes[i]
            a=np.eye(4)
            a[:3,:3]=Rotation.from_quat(node.get('rotation',[0,0,0,1])).as_matrix()*node.get('scale',[1,1,1])
            a[:3,3]=node.get('translation',[0,0,0])
            m=m@a
            transforms[node['name']]=m
            for j in node.get('children',[]):walk(j,m)
        for i in doc['scenes'][0]['nodes']:walk(i,np.eye(4))
        mats=np.stack([transforms[k] for k in bones])@bind
        pos=np.einsum('nkij,nj,nk->ni',mats[attr['JOINTS_0']],verts,attr['WEIGHTS_0'])[:,:3]*.485
        if name!='death':pos[:,2]-=transforms['Hips'][2,3]*.485
        pos[:,1]-=pos[:,1].min()
        if time==0:print(name,pos.min(0).round(2),pos.max(0).round(2),'toes',transforms['LeftToes'][2,3])
        stream.extend(np.rint(pos*1000).astype('<i2').tobytes())
meta=json.dumps(dict(faces=len(idx),vertices=len(points),clips=clips),separators=(',',':')).encode()
Path('dist/actors.bin').write_bytes(struct.pack('<I',len(meta))+meta+bytes(len(meta)%2)+stream)
