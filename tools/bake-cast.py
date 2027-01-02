"""Run blender -b -t 4 --disable-autoexec -P tools/bake-cast.py from the repo.
Bake bone palettes, not FBX files or duplicate meshes, for the WebGL renderer.
"""
import bpy, json, math, struct, tempfile, zipfile
import numpy as np
from pathlib import Path
from mathutils import Matrix, Vector

root=Path(__file__).resolve().parents[1]
src=root/'asset2.0/Assets'
out=root/'dist/media/cast'
out.mkdir(parents=True, exist_ok=True)

def fbx(path):
    before=set(bpy.context.scene.objects)
    bpy.ops.import_scene.fbx(filepath=str(path),use_image_search=False)
    return next(o for o in bpy.context.scene.objects if o.type=='ARMATURE' and o not in before)

def aim(current,indices,low):
    # Two-bone reach with the elbow pole directed down and slightly out.
    # Keep the character's arm lengths even on shorter avatar rigs.
    for side,sign in [('R',-1),('L',1)]:
        prefix='Bip01 '+side+' '
        u,f,h=[indices[prefix+x] for x in ('UpperArm','Forearm','Hand')]
        shoulder,elbow,wrist=[current[j].translation.copy() for j in (u,f,h)]
        target=Vector((-.175,-.345,1.255) if side=='R' else (-.075,-.476,1.27))
        if low: target.z-=.58
        main=target-shoulder
        direction=main.normalized()
        a,b=(elbow-shoulder).length,(wrist-elbow).length
        d=min(a+b-.0005,main.length)
        target=shoulder+direction*d
        pole=Vector((sign*.55,.25,-1))
        pole=(pole-direction*pole.dot(direction)).normalized()
        mid=(a*a-b*b+d*d)/(2*d)
        bend=shoulder+direction*mid+pole*math.sqrt(max(0,a*a-mid*mid))
        for bone,start,end,p,q in [(u,shoulder,elbow,shoulder,bend),(f,elbow,wrist,bend,target)]:
            turn=(end-start).rotation_difference(q-p).to_matrix().to_4x4()
            current[bone]=Matrix.Translation(p)@turn@Matrix.Translation(-start)@current[bone]
        turn=(wrist-elbow).rotation_difference(Vector((0,-1,0))).to_matrix().to_4x4()
        grip=Matrix.Translation(target)@turn@Matrix.Translation(-wrist)
        for k,j in indices.items():
            if k.startswith(prefix+'Finger') or j==h:current[j]=grip@current[j]

def bake(name,model,clips):
    zombie=name=='infected'
    if zombie:
        bpy.ops.wm.open_mainfile(filepath=str(model),use_scripts=False)
        rig=bpy.data.objects['Armature']
    else:
        bpy.ops.wm.read_factory_settings(use_empty=True)
        rig=fbx(model)
    obj=max((o for o in bpy.context.scene.objects if o.type=='MESH'),key=lambda o:len(o.data.vertices))
    mesh=obj.data
    mesh.calc_loop_triangles()
    bones=list(rig.data.bones)
    indices={b.name:i for i,b in enumerate(bones)}
    bind=rig.matrix_world.copy()
    rest=[bind@b.matrix_local for b in bones]
    inverse=[m.inverted() for m in rest]
    pts=[]; weights=[]
    for v in mesh.vertices:
        pairs=sorted([(a.weight,indices[obj.vertex_groups[a.group].name]) for a in v.groups if a.weight],reverse=True)[:4]
        if not pairs:pairs=[(1,0)]
        total=sum(a for a,i in pairs)
        pairs+=[(0,0)]*(4-len(pairs))
        pts.append(tuple(obj.matrix_world@v.co))
        weights.append([(a/total,i) for a,i in pairs])
    verts={};tri=[]
    normal=obj.matrix_world.to_3x3().inverted().transposed()
    for t in mesh.loop_triangles:
        for loop in t.loops:
            j=mesh.loops[loop].vertex_index
            u,v=mesh.uv_layers.active.data[loop].uv
            m=0 if zombie else t.material_index
            key=(j,u,v,m)
            if key not in verts:
                n=(normal@mesh.vertices[j].normal).normalized()
                verts[key]=(len(verts),[*pts[j],*n,u,1-v,m,*[i for w,i in weights[j]],*[w for w,i in weights[j]]])
            tri.append(verts[key][0])
    assert len(verts)<65536
    # Evaluate the actual weighted foot positions to avoid floating or sinking.
    base=np.c_[np.array(pts),np.ones(len(pts))]
    groups=np.array(weights)
    bi=groups[:,:,1].astype(int); bw=groups[:,:,0]
    frames=[];meta={}
    scene=bpy.context.scene
    for label,clip,samples,loop in clips:
        if zombie:
            motion=rig
            rig.animation_data.action=bpy.data.actions[clip]
        else:
            motion=fbx(src/'Animations/Players'/clip)
        first,last=motion.animation_data.action.frame_range
        meta[label]=[len(frames),samples,(last-first)/scene.render.fps]
        for frame in np.linspace(first,last,samples,endpoint=not loop):
            scene.frame_set(int(frame),subframe=float(frame%1))
            # Rocketbox animation skeletons have different rest poses and
            # helper bones. Match world rotations and preserve avatar lengths.
            current=[]
            for i,b in enumerate(bones):
                bone=motion.pose.bones.get(b.name)
                if b.parent:
                    j=indices[b.parent.name]
                    inherited=current[j]@inverse[j]@rest[i]
                else: inherited=rest[i]
                if bone is None:mat=inherited
                else:
                    mat=motion.matrix_world@bone.matrix
                    if not zombie and b.parent:mat.translation=inherited.translation
                current.append(mat)
            if not zombie:
                # Root motion comes from the game's collision-resolved feet.
                center=current[0].translation.copy()
                for m in current:
                    m.translation-=Vector((center.x,center.y,0))
            scale=.232 if zombie else 1
            transforms=np.array([m@inv for m,inv in zip(current,inverse)])[:,:3]*scale
            height=(np.einsum('vki,vi->vk',transforms[bi,2],base)*bw).sum(1)
            transforms[:,2,3]-=height.min()
            frames.append(transforms)
            if not zombie and frame==first and label in ('idle','crouch'):
                aim(current,indices,label=='crouch')
                arms=np.array([m@inv for m,inv in zip(current,inverse)])[:,:3]
                arms[:,2,3]-=height.min()
                meta[label].append(arms.round(6).tolist())
    header=json.dumps(dict(bones=len(bones),vertices=len(verts),indices=len(tri),clips=meta,
        materials=[m.name for m in mesh.materials],joints=[b.name for b in bones])).encode()
    header+=b' '*(-len(header)%4)
    with (out/(name+'.bin')).open('wb') as f:
        f.write(struct.pack('<I',len(header)));f.write(header)
        f.write(np.array([v for i,v in verts.values()],'<f4').tobytes())
        f.write(np.array(frames,'<f4').tobytes())
        f.write(np.array(tri,'<u2').tobytes())
    print('BAKED',name,len(verts),len(frames),len(tri)//3,[m.name for m in mesh.materials])

with tempfile.TemporaryDirectory() as tmp:
    with zipfile.ZipFile(next((src/'Characters/Zombies').glob('*thin_zom.zip'))) as z:
        z.extract('new_thin_zombie.blend',tmp)
    bake('infected',Path(tmp)/'new_thin_zombie.blend',[
        ('idle','idle',20,True),('walk','walk',24,True),('stagger','walk2',24,True),
        ('run','run',18,True),('left','attack1_l',24,False),('right','attack1_r',24,False),
        ('wound','hurt',20,False),('flinch','hurt_l',20,False),
        ('fall','dead1',24,False),('collapse','dead2',20,False)])
for sex,name in [('Male','arjun'),('Female','mira')]:
    prefix=sex[0].lower()
    bake(name,src/f'Characters/Players/{sex}_Survivor_Rocketbox/{sex}_Adult_01.fbx',[
        ('idle','m_idle_breathe_01.max.fbx',28,True),
        ('walk','f_walk_neutral.max.fbx' if prefix=='f' else 'm_walk_neutral_01.max.fbx',24,True),
        ('run',prefix+'_run_fast_01.max.fbx',18,True),
        ('crouch',prefix+'_crouch_idle.max.fbx',18,True)])
