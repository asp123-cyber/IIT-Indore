"""Pack the supplied glTF pickups into one shared draw resource (numpy, scipy, Pillow)."""
from pathlib import Path
from PIL import Image
from scipy.spatial.transform import Rotation
import json,struct,zipfile,io
import numpy as np
src=Path('asset2.0/Assets')
out=Path('dist/media/cast')
base=Image.new('RGB',(1536,512));maps=base.copy()
geometry=[];elements=[];ranges={}
total=0
for slot,(kind,name,width) in enumerate([('health','medical_box',.47),('cell','ammo_box',.45),('repair','old_military_crate',.63)]):
    folder=src/'Props'/name
    doc=json.loads(next(folder.glob('*.gltf')).read_text())
    buf=(folder/doc['buffers'][0]['uri']).read_bytes()
    def read(idx):
        a=doc['accessors'][idx];v=doc['bufferViews'][a['bufferView']]
        assert 'byteStride' not in v and not v['buffer']
        n={'VEC3':3,'VEC2':2,'SCALAR':1}[a['type']]
        return np.frombuffer(buf,{5126:'<f4',5123:'<u2',5125:'<u4'}[a['componentType']],count=n*a['count'],
            offset=v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,n)
    groups=[];start=len(elements)
    for node in doc['nodes']:
        assert 'children' not in node and 'scale' not in node
        rot=Rotation.from_quat(node.get('rotation',[0,0,0,1]))
        for part in doc['meshes'][node['mesh']]['primitives']:
            a=part['attributes']
            pos=rot.apply(read(a['POSITION']))+node.get('translation',[0,0,0])
            normal=rot.apply(read(a['NORMAL']))
            uv=read(a['TEXCOORD_0']).copy()
            uv[:,0]=(uv[:,0]+slot)/3
            # glTF +Y up to the rig coordinate frame.
            v=np.zeros((len(pos),17))
            v[:,0:3]=pos[:,[0,2,1]];v[:,1]*=-1
            v[:,3:6]=normal[:,[0,2,1]];v[:,4]*=-1
            v[:,6:8]=uv;v[:,13]=1
            groups.append(v)
            elements.extend(read(part['indices']).flatten().astype(int)+total)
            total+=len(v)
    mesh=np.vstack(groups)
    p=mesh[:,:3];low=p.min(0);high=p.max(0)
    p-=(low+high)/2
    p*=width/max(high-low)
    geometry.append(mesh)
    ranges[kind]=[start,len(elements)-start]
    def tex(suffix):
        return Image.open(next((folder/'textures').glob('*_'+suffix+'_1k.jpg'))).convert('RGB').resize((512,512),Image.Resampling.LANCZOS)
    base.paste(tex('diff'),(512*slot,0))
    maps.paste(Image.merge('RGB',(*tex('nor_gl').split()[:2],Image.eval(tex('arm').getchannel(1),lambda x:255-x))),(512*slot,0))
assert total<65536
header=json.dumps(dict(bones=1,vertices=total,indices=len(elements),clips={},joints=[],ranges=ranges)).encode()
header+=b' '*(-len(header)%4)
with (out/'supplies.bin').open('wb') as f:
    f.write(struct.pack('<I',len(header)));f.write(header)
    f.write((np.clip(np.vstack(geometry)[:,:8],-1,1)*32767).round().astype('<i2').tobytes())
    f.write(np.eye(4,dtype='<f4')[:3].tobytes())
    f.write(np.array(elements,'<u2').tobytes())
base.save(out/'supplies.webp',quality=86)
maps.save(out/'supplies-map.webp',quality=87)
# Small-scale surface detail for the Survival road and pavement shaders.
atlas=Image.new('RGB',(1024,512))
for i,key in enumerate(['Asphalt033','Concrete034']):
    with zipfile.ZipFile(next((src/'Textures').glob(key+'*.zip'))) as z:
        def surface(channel):
            b=z.read(next(n for n in z.namelist() if n.endswith('_'+channel+'.jpg')))
            return Image.open(io.BytesIO(b)).resize((512,512),Image.Resampling.LANCZOS)
        atlas.paste(Image.merge('RGB',(*surface('NormalGL').convert('RGB').split()[:2],surface('Roughness').convert('L'))),(i*512,0))
atlas.save(out/'ground.webp',quality=95)
