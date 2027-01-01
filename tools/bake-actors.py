"""Bake the Kenney retro animations to a shared quantized vertex stream.
Run from the project root with numpy, scipy and Pillow installed."""
import json,struct
from pathlib import Path
import numpy as np
from scipy.spatial.transform import Rotation
from PIL import Image


def reduce_mesh(points, faces, targets):
    """Collapse directed edges into existing vertices so every LOD can share
    the same quantized poses. A surviving face retains its original albedo.
    Reject flips and collapses that would tear the closed mesh."""
    p=points.astype(float)
    q=np.zeros((len(p),4,4))
    a,b,c=p[faces].transpose(1,0,2)
    n=np.cross(b-a,c-a)
    n/=np.linalg.norm(n,axis=1)[:,None]
    plane=np.c_[n,-np.sum(n*a,axis=1)]
    for col in faces.T:
        np.add.at(q,col,plane[:,:,None]*plane[:,None,:])
    ids=np.arange(len(faces))
    homogeneous=np.c_[p,np.ones(len(p))]
    for target in targets:
        while len(faces)>target:
            # Every undirected edge in this closed mesh occurs in both directions.
            src=faces.ravel()
            dst=np.roll(faces,1,axis=1).ravel()
            value=homogeneous[dst]
            err=np.einsum('ni,nij,nj->n',value,q[src],value)
            err+=.025*np.sum((p[src]-p[dst])**2,axis=1)
            for k in np.argsort(err,kind='stable'):
                i,j=src[k],dst[k]
                rows=(faces==i).any(axis=1)
                around=(faces==j).any(axis=1)
                if len(np.intersect1d(faces[rows],faces[around]))!=4:continue
                keep=faces[rows&~around]
                def normals(v):
                    a,b,c=p[v].transpose(1,0,2)
                    return np.cross(b-a,c-a)
                if (np.sum(normals(keep)*normals(np.where(keep==i,j,keep)),axis=1)<=1e-12).any():continue
                q[j]+=q[i]
                valid=~(rows&around)
                faces=np.where(faces[valid]==i,j,faces[valid])
                ids=ids[valid]
                break
            else:
                raise ValueError('Unable to reduce to '+str(target)+' faces')
        yield np.c_[faces,ids].astype('<u2')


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
# The UV seams have duplicate positions with identical skin weights.
# Sample each triangle first, then weld the seams for animation and LOD.
_,unique,remap=np.unique(points,axis=0,return_index=True,return_inverse=True)
for key in ('JOINTS_0','WEIGHTS_0'):
    assert np.array_equal(attr[key],attr[key][unique[remap]])
    attr[key]=attr[key][unique]
verts=verts[unique]
hands=np.flatnonzero(attr['JOINTS_0'][:,0]==bones.index('RightHandIndex1')).tolist()
arms=np.flatnonzero(np.isin(attr['JOINTS_0'][:,0],[i for i,k in enumerate(bones)
    if any(part in k for part in ['Arm','Shoulder','Hand'])])).tolist()
stream=bytearray()
lods=[]
for lod in reduce_mesh(points[unique],remap[idx],(len(idx),720,88)):
    lods.append([len(stream),len(lod)])
    stream.extend(lod.tobytes())
palette=len(stream)
skins=['human-masculine','human-feminine','zombie-masculine','zombie-feminine','shadow-creature']
for name in skins:
    im=np.asarray(Image.open('Assets/Skins/'+name+'.png').convert('RGB'))
    rgb=im[(uv[:,1]*len(im)).astype(int)%len(im),(uv[:,0]*im.shape[1]).astype(int)%im.shape[1]]
    stream.extend(rgb.tobytes())
clips={}
for name in ['idle','walk','run','attack','death','shoot','jump','crouch']:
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
    for time in np.linspace(0,length,frames,endpoint=name in ('death','crouch')):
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
meta=json.dumps(dict(faces=len(idx),vertices=len(unique),skins=skins,palette=palette,lods=lods,clips=clips,hands=hands,arms=arms),separators=(',',':')).encode()
Path('dist/actors.bin').write_bytes(struct.pack('<I',len(meta))+meta+bytes(len(meta)%2)+stream)
