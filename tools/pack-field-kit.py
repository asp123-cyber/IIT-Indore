"""Run python tools/pack-field-kit.py with Blender 4.3 on PATH, Pillow and numpy.
3D Art, FPS weapons (CC BY-SA 3.0). Attribution and source in references.html.
Pack one draw range per item. Local +X is right, +Y forward, +Z up.
"""
from pathlib import Path
import sys,json,struct,subprocess,tempfile,zipfile,math
import numpy as np
root=Path(__file__).resolve().parents[1]
source=root/'asset2.0/Assets/Weapons'
out=root/'dist/media/cast'

def extract(folder):
    import bpy
    from mathutils import Vector
    meshes=[]
    def add(key,name,offset,scale,tex):
        o=bpy.data.objects[name]
        mesh=o.data
        mesh.calc_loop_triangles()
        normal=o.matrix_world.to_3x3().inverted().transposed()
        arr=[]
        for tri in mesh.loop_triangles:
            for j in tri.loops:
                v=mesh.vertices[mesh.loops[j].vertex_index]
                p=(o.matrix_world@v.co-Vector(offset))*scale
                n=(normal@(v.normal if tri.use_smooth else tri.normal)).normalized()
                a,b=mesh.uv_layers.active.data[j].uv
                arr.append([*p,*n,a,1-b])
        meshes.append([key,np.round(arr,6).tolist(),tex])
        if tex<4:
            img=bpy.data.images[['NewM9.tga','M4Carbine-Dif.tga','M4Magazine-Dif.tga','M500.tga'][tex]]
            (folder/(str(tex)+'.tga')).write_bytes(img.packed_file.data)
    add('pulse','M9 Pistol',(2,-.146,-.084),.52,0)
    add('rapid','M4 Carbine',(0,-.391,-.188),.47,1)
    add('rapid','M4 Magazine',(0,.123,.14),.47,2)
    add('heavy','Mossberg 500',(5,-.56,-.107),.49,3)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(next((source/'baseball_bat').glob('*.gltf'))))
    ob=next(o for o in bpy.data.objects if o.type=='MESH')
    add('bat',ob.name,(0,0,0),1,4)
    (folder/'mesh.json').write_text(json.dumps(meshes))

def pack(folder):
    from PIL import Image
    sheets=[Image.open(folder/(str(i)+'.tga')).convert('RGB') for i in range(4)]
    sheets.append(Image.open(next((source/'baseball_bat/textures').glob('*diff*'))))
    # Tiled woven canvas. Vary the weave and add abrasion around seams.
    rng=np.random.default_rng(70)
    y,x=np.indices((512,512))
    noise=rng.normal(0,8,x.shape)+6*np.sin(x*1.89)+6*np.sin(y*1.57)+4*np.sin((x+y)*.85)
    for col in [(94,78,57),(49,44,39),(147,120,82),(33,31,31),(156,146,125),(189,53,24),(61,56,49)]:
        sheets.append(Image.fromarray(np.clip(np.array(col)+noise[:,:,None],0,255).astype('uint8')))
    base=Image.new('RGB',(2048,1536))
    detail=Image.new('RGB',base.size)
    for i,img in enumerate(sheets):
        pos=((i%4)*512,(i//4)*512)
        patch=img.resize((512,512),Image.Resampling.LANCZOS)
        base.paste(patch,pos)
        lum=np.array(patch.convert('L'),float)
        gy,gx=np.gradient(lum)
        gloss=112 if i<4 or i==9 else 30
        maps=np.stack([128-gx,128+gy,gloss+.27*lum],axis=2)
        detail.paste(Image.fromarray(np.clip(maps,0,255).astype('uint8')),pos)
    base.save(out/'field.webp',quality=94)
    detail.save(out/'field-map.webp',quality=88)
    ranges={};indices=[];verts={}
    def emit(key,v,tile):
        if key not in ranges:ranges[key]=[len(indices),0]
        assert sum(ranges[key])==len(indices)
        for row in v:
            x,y,z,nx,ny,nz,u,w=row
            point=(x,y,z,nx,ny,nz,(tile%4+.003+.994*u)/4,(tile//4+.003+.994*w)/3)
            indices.append(verts.setdefault(point,len(verts)))
            ranges[key][1]+=1
    for name,rows,tile in json.loads((folder/'mesh.json').read_text()):
        if name=='bat':
            v=np.array(rows);pts=v[:,:3];ns=v[:,3:6]
            pts-=pts.mean(axis=0)
            _,_,axes=np.linalg.svd(pts,full_matrices=False)
            pts[:]=pts@axes.T;ns[:]=ns@axes.T
            if np.std(pts[pts[:,0]<0,1])>np.std(pts[pts[:,0]>0,1]):pts[:,0]*=-1;ns[:,0]*=-1
            pts[:,0]-=pts[:,0].min()+.12
            pts[:]=pts[:,[1,0,2]];ns[:]=ns[:,[1,0,2]]
            rows=v
        emit(name,rows,tile)
    # Bevelled pouches, stitched webbing and first-person gloves.
    def pad(key,center,dims,tile,r=.008,tilt=0):
        h=np.array(dims)*.5
        r=min(r,min(h)*.95)
        c,s=math.cos(tilt),math.sin(tilt)
        rot=np.array([[1,0,0],[0,c,-s],[0,s,c]])
        for axis in range(3):
            for sign in [-1,1]:
                def sample(u,v):
                    p=np.roll([sign,u,v],axis)*h
                    a=np.clip(p,r-h,h-r)
                    n=(p-a)/np.linalg.norm(p-a)
                    return [*(center+rot@(a+r*n)),*(rot@n),u*.5+.5,v*.5+.5]
                grid=[-1,-.76,.76,1]
                for i in range(3):
                    for j in range(3):
                        a,b,d,e=[sample(grid[i+x],grid[j+y]) for x,y in [(0,0),(1,0),(1,1),(0,1)]]
                        emit(key,[a,b,d,a,d,e],tile)
    def bag(x,y,z,w,d,h,t=5,r=.014):pad('pack',(x,y,z),(w,d,h),t,r)
    bag(0,-.182,1.275,.346,.215,.523,6,.05)
    bag(0,-.211,1.296,.324,.193,.478,5,.046)
    bag(0,-.296,1.218,.282,.102,.272,11,.03)
    bag(0,-.293,1.426,.31,.079,.133,5,.022)
    bag(0,-.338,1.429,.087,.012,.049,6)
    bag(0,-.347,1.432,.061,.009,.012,10)
    for z in [1.13,1.17,1.21,1.25,1.29]:bag(0,-.35,z,.25,.012,.019,5)
    for sign in [-1,1]:
        x=sign*.102
        bag(x,-.35,1.275,.032,.021,.416,6)
        bag(x,-.365,1.336,.048,.018,.061,8)
        bag(x,-.375,1.338,.034,.01,.024,7)
        bag(x,-.196,1.515,.039,.22,.027,6)
        bag(x*1.75,-.172,1.164,.09,.132,.222,5,.03)
        bag(x*1.75,-.187,1.258,.096,.156,.071,6)
        bag(x*1.38,-.023,1.43,.051,.285,.058,6)
        bag(x*1.38,.099,1.297,.049,.05,.285,6)
        bag(x*1.42,-.026,1.103,.039,.29,.045,6)
    bag(0,-.193,1.545,.144,.028,.042,8)
    for key,sign in [('glove',1),('support',-1)]:
        def hand(x,y,z,w,d,h,t,tilt=0):pad(key,(sign*x,y,z),(w,d,h),t,.021,tilt)
        hand(.026,-.046,-.022,.085,.091,.111,8)
        hand(.053,-.173,-.094,.119,.263,.124,6,.52)
        hand(.04,-.102,-.051,.119,.063,.128,8,.52)
        hand(.041,-.115,-.052,.123,.019,.136,11,.52)
        hand(.05,-.032,-.006,.042,.076,.074,11)
        for j in range(4):
            hand(.013,.026,.017-j*.023,.072,.052,.024,8 if j%2 else 6)
        hand(-.027,-.018,.018,.032,.092,.039,6,-.39)
    assert len(verts)<65536
    header=json.dumps(dict(bones=1,vertices=len(verts),indices=len(indices),clips={},joints=[],ranges=ranges)).encode()
    header+=b' '*(-len(header)%4)
    with (out/'field.bin').open('wb') as f:
        f.write(struct.pack('<I',len(header)));f.write(header)
        f.write(np.array(list(verts),'<f4').tobytes())
        f.write(np.array(indices,'<u2').tobytes())
    print(len(verts),ranges)

if '--python' in sys.argv:
    extract(Path(sys.argv[-1]))
else:
    with tempfile.TemporaryDirectory(dir=root.parent) as folder:
        with zipfile.ZipFile(next(source.glob('*fpsweapons.zip'))) as z:
            z.extract('FPSWeapons.blend',folder)
        subprocess.run(['blender','-b','-t','3','--disable-autoexec',str(Path(folder)/'FPSWeapons.blend'),'--python-exit-code','1','--python',__file__,'--',folder],check=True)
        pack(Path(folder))
