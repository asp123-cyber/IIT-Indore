// Dedicated skinned pass. The campus triangle pool stays unchanged, even when
// several full-resolution rigs are in view. Bone rows are compact affine maps.
const vertex=`#version 300 es
precision highp float;
layout(location=0) in vec3 pos;
layout(location=1) in vec3 nor;
layout(location=2) in vec3 uvPart;
layout(location=3) in vec4 joints;
layout(location=4) in vec4 weights;
// A complete pose belongs to a single draw. 80 joints x 3 rows plus
// camera and transform uniforms fit the WebGL2 minimum of 256 vectors.
uniform vec4 rows[240];
uniform vec3 eye,forwardDir,rightDir,upDir,origin;
uniform vec2 slope,axis;
uniform float nearClip;
uniform bool reversed;
uniform vec3 size;
uniform float recoil,duck;
out vec3 N,P,tex;
mat3x4 bone(int i){
 return mat3x4(rows[3*i],rows[3*i+1],rows[3*i+2]);
}
vec3 orient(vec3 p){return vec3(axis.y*p.x-axis.x*p.y,p.z,-axis.x*p.x-axis.y*p.y);}
void main(){
 mat3x4 skin=bone(int(joints.x))*weights.x+bone(int(joints.y))*weights.y+
             bone(int(joints.z))*weights.z+bone(int(joints.w))*weights.w;
 vec3 v=vec4(pos,1.)*skin;
 v.y+=recoil*v.z*v.z*.1;
 v.z*=1.-duck;
 P=origin+orient(v*size);
 N=normalize(orient((vec4(nor,0.)*skin)/size));
 tex=uvPart;
 vec3 d=P-eye;float z=dot(forwardDir,d);
 gl_Position=vec4(dot(d,rightDir)/slope.x,dot(d,upDir)/slope.y,reversed?nearClip:z*(1.+nearClip/3000.)-2.*nearClip,z);
}`
const fragment=`#version 300 es
precision highp float;
in vec3 N,P,tex;
uniform sampler2D diffuseMap,surfaceMap;
uniform vec3 sun,eye,tint;
uniform bool undead,prop,sunset;
uniform int light;
uniform float hurt,fade,flash;
out vec4 color;
void main(){
 vec2 uv=fract(tex.xy);
 if(!undead&&!prop)uv=tex.z<.5?uv*vec2(2./3.,1.):uv*vec2(1./3.,.5)+vec2(2./3.,tex.z>1.5?.5:0.);
 vec4 cloth=texture(diffuseMap,uv);
 if(cloth.a<.44||fade>fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584)))))discard;
 vec3 n=normalize(N),look=normalize(eye-P);
 float specular=.24;
 if(!undead){
  vec3 map=texture(surfaceMap,uv).rgb;
  vec2 gradX=dFdx(uv),gradY=dFdy(uv);
  vec3 a=cross(dFdy(P),n),b=cross(n,dFdx(P));
  vec3 t=a*gradX.x+b*gradY.x,bt=a*gradX.y+b*gradY.y;
  vec2 bump=map.rg*2.-1.;
  n=normalize(n+(bump.x*t+bump.y*bt)*.66*inversesqrt(max(1e-12,max(dot(t,t),dot(bt,bt)))));
  specular=map.b;
 }
 float facing=max(dot(n,sun),0.),rim=pow(1.-abs(clamp(dot(n,look),-1.,1.)),3.);
 vec3 ambient=mix(vec3(.48,.45,.46),vec3(.8,.86,.94),n.y*.5+.5);
 vec3 sky=light==2?vec3(.42,.52,.74):vec3(1.);
 vec3 direct=light==1?vec3(.67,.47,.26):light==2?vec3(.28,.32,.5):vec3(.59,.55,.5);
 vec3 albedo=cloth.rgb*tint;
 vec3 c=albedo*(ambient*sky+direct*facing);
 c+=direct*specular*pow(max(0.,dot(n,normalize(look+sun))),26.)*.48+sky*rim*.075;
 // Cool sky reflection and a grazing highlight on worn metal.
 float edge=specular*rim*(.24+.76*max(0.,n.y));
 c+=edge*vec3(.26,.37,.51);
 c+=flash*flash*vec3(.74,.32,.09)*(.17+.83*specular);
 if(sunset){
  float d=length(eye-P);
  c*=vec3(.66,.49,.405);
  c+=vec3(1.,.43,.134)*(.46*rim+.29*facing)*(1.-max(0.,dot(n,look)));
  c=mix(c,vec3(.69,.344,.164),1.-exp(-.013*d));
 }
 c=mix(c,vec3(.74,.13,.08),hurt*.38);
 color=vec4(c,1.);
}`
// Small world-space quads depth-tested against the same ground as the feet.
// Scatter is seeded by the impact and never changes with camera motion.
const markVS=`#version 300 es
precision highp float;
uniform vec3 eye,forwardDir,rightDir,upDir,center;
uniform vec2 slope,extent;
uniform float nearClip;
uniform bool reversed;
out vec2 q;
void main(){
 q=vec2((gl_VertexID&1)==0?-1.:1.,gl_VertexID<2?-1.:1.);
 vec3 d=center+vec3(q.x*extent.x,.054,q.y*extent.y)-eye;
 float z=dot(forwardDir,d);
 gl_Position=vec4(dot(d,rightDir)/slope.x,dot(d,upDir)/slope.y,reversed?nearClip:z*(1.+nearClip/3000.)-2.*nearClip,z);
}`
const markFS=`#version 300 es
precision highp float;
in vec2 q;
uniform float strength,seed;
out vec4 color;
void main(){
 float r=length(q);
 if(seed<0.){
  float a=1.-smoothstep(0.,1.,r);
  color=vec4(.039,.027,.05,strength*a);
 }else{
  float angle=atan(q.y,q.x)+seed;
  float edge=.22+.08*cos(angle*7.)+.052*sin(angle*13.);
  float a=1.-smoothstep(edge,edge+.06,r);
  for(int i=0;i<10;i++){
   float t=seed+float(i)*2.4;
   vec2 delta=q-vec2(sin(t),cos(t))*(.32+.49*fract(t*.73));
   float s=.025+.08*fract(t*3.31);
   a=max(a,1.-smoothstep(s-.02,s+.02,length(delta)));
  }
  color=vec4(.32,.055,.045,strength*a);
 }
}`
function marks(gl,shader,params,g,actors){
 const {u,p}=shader
 gl.useProgram(p);gl.bindVertexArray(null)
 gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false)
 for(const id of ['eye','forwardDir','rightDir','upDir'])gl.uniform3fv(u[id],params[id])
 gl.uniform2fv(u.slope,params.slope);gl.uniform1f(u.nearClip,params.nearClip)
 gl.uniform1i(u.reversed,+params.reversed)
 let count=0
 function stamp(x,y,z,w,d,amount,seed){
  gl.uniform3f(u.center,x,y,z);gl.uniform2f(u.extent,w,d)
  gl.uniform1f(u.strength,amount);gl.uniform1f(u.seed,seed)
  gl.drawArrays(gl.TRIANGLE_STRIP,0,4);count+=2
 }
 for(const e of actors){
  const human=e===g.player,y=g.floor(e),size=e.type==='heavy'?.86:.67
  const amount=human?1-g.jump*.78:e.hp?1:max(0,1-(e.fallen-.95)*2)
  stamp(e.x,y,e.z,size,size,.52*min(1,amount),-1)
 }
 for(const e of g.enemies){
  const hit=e.mark
  if(!hit||g.elapsed-hit.t>11||(hit.x-params.eye[0])**2+(hit.z-params.eye[2])**2>34**2)continue
  const dt=g.elapsed-hit.t,r=.34*min(1,dt*4)
  if(r>.002)stamp(hit.x,hit.y,hit.z,r,r*.84,min(.77,(11-dt)*.36),e.id)
 }
 gl.depthMask(true);gl.disable(gl.BLEND)
 return count
}
function program(gl,vs,fs){
 const p=gl.createProgram()
 for(const [kind,src] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
  const shader=gl.createShader(kind)
  gl.shaderSource(shader,src);gl.compileShader(shader)
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader))
  gl.attachShader(p,shader);gl.deleteShader(shader)
 }
 gl.linkProgram(p)
 if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p))
 const u={}
 for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i++){
  const name=gl.getActiveUniform(p,i).name;u[name]=gl.getUniformLocation(p,name)
 }
 return {p,u}
}

async function asset(file,version){
 for(let attempt=0;attempt<2;attempt++){
  try{
   const r=await (window.inlineAsset?window.inlineAsset(file):
    fetch('media/cast/'+file+version,{cache:attempt?'reload':'default'}))
   if(!r.ok)throw Error('Cast asset '+file+' '+r.status)
   return await (file.endsWith('.bin')?r.arrayBuffer():createImageBitmap(await r.blob()))
  }catch(error){if(attempt||window.inlineAsset)throw error}
 }
}
async function load(gl,name,version){
 const [data,base,detail]=await Promise.all([asset(name+'.bin',version),asset(name+'.webp',version),
  name==='infected'?null:asset(name+'-map.webp',version)])
 const size=new DataView(data).getUint32(0,true)
 const m=JSON.parse(new TextDecoder().decode(new Uint8Array(data,4,size)))
 const offset=4+size,tail=data.byteLength-2*m.indices
 m.arms=m.joints.map((name,i)=>/ (UpperArm|Forearm|Hand|Finger)/.test(name)?i:-1).filter(i=>i>=0)
 for(const key of ['idle','crouch'])if(m.clips[key]?.[3])m[key]=Float32Array.from(m.clips[key][3].flat(2))
 const field=name==='field',stride=field?32:m.ranges?16:68
 m.skin=new Float32Array(data,offset+stride*m.vertices,(tail-offset-stride*m.vertices)/4)
 m.vao=gl.createVertexArray();gl.bindVertexArray(m.vao)
 for(const [target,values] of [[gl.ARRAY_BUFFER,new Uint8Array(data,offset,m.vertices*stride)],
    [gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(data,tail)]]){
  gl.bindBuffer(target,gl.createBuffer());gl.bufferData(target,values,gl.STATIC_DRAW)
 }
 for(const [i,n,start] of [[0,3,0],[1,3,3],[2,3,6],[3,4,9],[4,4,13]]){
  if(m.ranges&&i>2)break
  gl.enableVertexAttribArray(i)
  if(field)gl.vertexAttribPointer(i,i===2?2:n,gl.FLOAT,false,stride,start*4)
  else if(m.ranges)gl.vertexAttribPointer(i,i===2?2:n,gl.SHORT,true,stride,start*2)
  else gl.vertexAttribPointer(i,n,gl.FLOAT,false,stride,start*4)
 }
 gl.bindVertexArray(null)
 function upload(img){
  const tex=gl.createTexture()
  gl.activeTexture(gl.TEXTURE0+13);gl.bindTexture(gl.TEXTURE_2D,tex)
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img)
  gl.generateMipmap(gl.TEXTURE_2D);img.close()
  return tex
 }
 m.base=upload(base);m.detail=detail?upload(detail):m.base
 return m
}

const {hypot,sin,cos,min,max,PI}=Math
const tint={walker:[1,.95,.87],runner:[1.12,.72,.57],heavy:[.83,1,.76],shadow:[.44,.59,.71]}
// Bake contact-driven motion once, in the imported rig's local metres.
// The original sprint contains two lunges and clamps the lowest foot to
// the floor on every sample. Use a neutral passing pose and rigid joint
// rotations so thighs, shins and forearms retain their lengths.
export function bakeStride(m){
 const n=m.bones*12,base=(m.clips.walk[0]+7)*n
 const rest=m.skin.slice(base,base+n)
 const joint=name=>m.joints.indexOf(name)
 const sides=['L','R'].map((s,i)=>({
  offset:i*.5,thigh:joint('thigh.'+s),shin:joint('shin.'+s),
  foot:joint('lk_foot.'+s),heel:joint('heel.'+s),
  arm:joint('upper_arm.'+s),elbow:joint('forearm.'+s),end:joint('finger_ring.01.'+s)
 }))
 const count=40,first=m.skin.length/n
 const bank=new Float32Array(m.skin.length+count*n*2)
 bank.set(m.skin);m.skin=bank
 for(const run of [false,true]){
  const start=first+(run?count:0),length=run?2.42:1.18,plant=run?.34:.56
  m.clips[run?'run':'walk']=[start,count,run?.64:.8]
  for(let i=0;i<count;i++){
   const phase=i/count,pose=bank.subarray((start+i)*n,(start+i+1)*n)
   pose.set(rest)
   // Rotate a chain around a pivot, then place the pivot at its new location.
   function rotate(lo,hi,y,z,angle,ty=y,tz=z){
    const c=cos(angle),s=sin(angle)
    for(let k=lo*12;k<=hi*12;k+=12)for(let j=k+4;j<k+8;j++){
     const pos=j===k+7,Y=pose[j]-(pos?y:0),Z=pose[j+4]-(pos?z:0)
     pose[j]=c*Y-s*Z+(pos?ty:0);pose[j+4]=s*Y+c*Z+(pos?tz:0)
    }
   }
   const beat=4*PI*(phase-plant/2)
   const bob=(run?-.095:-.045)-(run?.047:.021)*cos(beat)
   const lean=(run?.24:.115)+.033*sin(beat)
   rotate(0,28,0,.94,lean,0,.94+bob)
   for(const leg of sides){
    const f=(phase+leg.offset)%1,q=max(0,(f-plant)/(1-plant))
    // Linear stance cancels forward travel. The return follows a smooth
    // curve with a brief flight interval during running.
    const y=length*(f-plant/2-q*q*(3-2*q))
    const lift=run?.29*sin(PI*q)**1.35:.135*sin(PI*q)**2
    const hip=.94+bob,ankle=.1+lift
    const bend=Math.acos(min(1,hypot(y,hip-ankle)/.85))
    const thigh=Math.atan2(y,hip-ankle)-bend
    const ky=.425*sin(thigh),kz=hip-.425*cos(thigh)
    rotate(leg.thigh,leg.thigh,0,.94,thigh+.1,0,hip)
    rotate(leg.shin,leg.shin,-.04,.52,thigh+2*bend-.13,ky,kz)
    rotate(leg.foot,leg.heel,.013,.1,.21*sin(2*PI*q),y,ankle-(leg.offset?0:.019))
    const swing=sin(2*PI*(f-plant/2)),bias=leg.offset?.08:-.08
    const arm=-(run?.52:.31)*swing-(run?.32:.2)+bias
    const sy=-.56*sin(lean),sz=hip+.56*cos(lean)
    rotate(leg.arm,leg.end,sy,sz,arm)
    const ey=sy+.35*sin(arm+lean),ez=sz-.35*cos(arm+lean)
    rotate(leg.elbow,leg.end,ey,ez,run?-.98+bias:-.45+bias)
   }
  }
 }
}

const poses=new WeakMap()
export function animate(m,e,g,isPlayer){
 const t=g.elapsed
 let a=poses.get(e)
 if(!a||a.mesh!==m){
  const pose=new Float32Array(m.bones*12)
  a={mesh:m,x:e.x,z:e.z,phase:(e.phase||0)%1,last:t,pose,from:pose.slice()}
  poses.set(e,a)
 }
 // Reuse only distant bone poses. World position and rotation still
 // update every frame, and hits interrupt this budget immediately.
 if(!isPlayer&&e.hp&&!e.hit&&!e.swing&&a.clip&&t-a.last<e.poseInterval)return a.pose
 const running=isPlayer?g.running:(e.type==='runner'||e.type==='shadow')&&e.state!=='wandering'
 const moving=isPlayer?g.moving:e.moving
 const clip=isPlayer?(g.crouch?'crouch':moving?running?'run':'walk':'idle'):
  !e.hp?'collapse':e.hit>0?'idle':
   e.swing?e.armSide?'left':'right':moving?running?'run':'walk':'idle'
 const [start,count,duration]=m.clips[clip]
 const d=hypot(e.x-a.x,e.z-a.z)
 const scale=e.type==='heavy'?1.14:e.type==='runner'?.93:1
 if(moving&&d<2)a.phase=(a.phase+d/(isPlayer?(running?2.9:1.35):scale*(running?2.42:1.18)))%1
 a.x=e.x;a.z=e.z
 if(clip!==a.clip){
  a.changed=a.clip&&t-a.last<.2?t:t-1;a.from.set(a.pose);a.clip=clip
 }
 let frame=count*((t/duration+(isPlayer?0:e.id*.217))%1)
 if(!isPlayer&&!e.hp)frame=(count-1)*min(1,e.fallen/(e.type==='heavy'?.83:.72))
 else if(!isPlayer&&e.swing)frame=(count-1)*(e.swing<=.45?e.swing*.35/.45:.35+(e.swing-.45)*.65/.55)
 else if(moving&&clip!=='crouch')frame=a.phase*count
 const i=Math.floor(frame),f=frame-i,n=a.pose.length
 const lo=(start+i)*n,hi=(start+(i+1)%count)*n
 const mixTime=min(1,(t-a.changed)/(e.hit>0?.068:.16))
 const blend=mixTime*mixTime*(3-2*mixTime)
 for(let j=0;j<n;j++){
  const q=m.skin[lo+j]*(1-f)+m.skin[hi+j]*f
  a.pose[j]=a.from[j]+(q-a.from[j])*blend
 }
 // Recoil is additive above the pelvis. Never reset the feet or drag
 // the mesh through another full-body clip on every automatic hit.
 if(!isPlayer&&e.hp&&e.hit>0){
  const t=1-min(1,e.hit/.34),kick=sin(PI*t)*(.24-.15*t)
  const c=cos(kick),s=sin(kick)*(e.id%2?1:-1)
  for(let j=12;j<29*12;j+=12)for(let k=j;k<j+4;k++){
   const h=k===j+3?.98:0,x=a.pose[k],z=a.pose[k+8]-h
   a.pose[k]=c*x-s*z;a.pose[k+8]=s*x+c*z+h
   if(h)a.pose[k+4]+=kick*(j===12?.32:1)
  }
 }
 if(isPlayer&&g.weapon){
  const low=g.crouch?1:0
  for(const k of m.arms)for(let j=k*12;j<k*12+12;j++){
   a.pose[j]=m.idle[j]*(1-low)+m.crouch[j]*low
   if(j%12===7)a.pose[j]+=g.flash*.52
  }
 }
 a.last=t
 return a.pose
}

// Packed field kit uses a rigid transform for each attachment. The camera
// rig has its own near depth interval to keep the stock clear of walls.
const fieldVS=`#version 300 es
precision highp float;
layout(location=0) in vec3 pos;
layout(location=1) in vec3 nor;
layout(location=2) in vec2 uv;
uniform vec3 eye,forwardDir,rightDir,upDir,origin;
uniform mat3 basis;
uniform vec2 slope;
uniform float nearClip;
uniform bool reversed;
out vec3 P,N,tex;
void main(){
 P=origin+basis*pos;
 N=basis*nor;tex=vec3(uv,0.);
 vec3 d=P-eye;float z=dot(forwardDir,d);
 gl_Position=vec4(dot(d,rightDir)/slope.x,dot(d,upDir)/slope.y,reversed?nearClip:z*(1.+nearClip/3000.)-2.*nearClip,z);
}`
function fieldDraw(gl,shader,cast,params,bind){
 const {field:m,g}=cast,{p,u}=shader
 if(!m)return 0
 const hero=g.player,t=g.elapsed,a=hero.angle
 let total=0
 gl.useProgram(p);gl.bindVertexArray(m.vao)
 gl.uniform1f(u.flash,0)
 bind(13,m.base);bind(14,m.detail)
 for(const id of ['eye','forwardDir','rightDir','upDir','sun'])gl.uniform3fv(u[id],params[id])
 gl.uniform1i(u.prop,1);gl.uniform1i(u.reversed,+params.reversed)
 gl.uniform1i(u.diffuseMap,13);gl.uniform1i(u.surfaceMap,14);gl.uniform1i(u.light,params.light);gl.uniform1i(u.sunset,+(params.decay&&params.light===1))
 gl.uniform2fv(u.slope,params.slope);gl.uniform1f(u.nearClip,params.nearClip);gl.uniform3f(u.tint,1,1,1)
 const up=[0,1,0],right=a=>[-sin(a),0,cos(a)],fwd=a=>[cos(a),0,sin(a)]
 const add=(o,r,f,h,x,y,z)=>o.map((v,i)=>v+x*r[i]+y*f[i]+z*h[i])
 const draw=(id,o,r,f,h)=>{
  const [start,n]=m.ranges[id]
  gl.uniform3fv(u.origin,o);gl.uniformMatrix3fv(u.basis,false,[...r,...f,...h])
  gl.drawElements(gl.TRIANGLES,n,gl.UNSIGNED_SHORT,start*2);total+=n/3
 }
 for(const item of cast.gear){
  const b=t*1.4
  draw(item.kind,[item.x,g.floor(item)+.77+.04*sin(3*t),item.z],right(b),fwd(b),up)
 }
 if(g.riding)return total
 const o=[hero.x,hero.y+.024,hero.z]
 if(!g.first){
  const {pose,mesh}=poses.get(hero),j=mesh.joints.indexOf('Bip01 Spine2')*12
  const col=i=>add([0,0,0],right(a),fwd(a),up,-pose[j+i],-pose[j+i+4],pose[j+i+8])
  const neg=x=>x.map(v=>-v)
  draw('pack',add(o,right(a),fwd(a),up,-pose[j+3],-pose[j+7],pose[j+11]),neg(col(0)),neg(col(1)),col(2))
 }
 if(!g.weapon)return total
 const kind=g.weapon.kind,bat=kind==='bat',pistol=kind==='pulse',fp=g.first
 const reload=g.reload?sin(PI*g.reload/g.reloadLength):0
 const kick=g.flash/.12,arc=bat?sin(PI*g.swing/.62):0
 const pump=kind==='heavy'?max(0,sin(PI*max(0,min(1,(.62-g.cooldown)/.39)))):0
 const lift=bat?0:pistol?.109:kind==='rapid'?.195:.14
 const sway=(g.aim?.13:1)*(g.running?1.6:1)
 const bob=sway*(g.moving?.009*sin(hero.phase*13):.002*sin(t*3))
 const r=fp?params.rightDir:right(a),f=fp?params.forwardDir:fwd(a),h=fp?params.upDir:up
 const origin=fp?add(params.eye,r,f,h,(g.aim&&!bat?0:.162)+bob-arc*.17,.425-kick*.033,
  (g.aim&&!bat?-lift:-.208)+bob-reload*.094-pump*.022):
  add(o,r,f,h,.175,.41-g.flash*.52,(g.crouch?.69:1.27))
 const yaw=bat?.22-arc*.66:fp&&!g.aim?-.18:0
 const pitch=bat?.96-arc*.76:(fp&&!g.aim?.109:0)+kick*(pistol?.105:kind==='rapid'?.036:.136)-reload*.39
 const R=add([0,0,0],r,f,h,cos(yaw),-sin(yaw),0)
 const F=add([0,0,0],r,f,h,sin(yaw)*cos(pitch),cos(yaw)*cos(pitch),sin(pitch))
 const H=add([0,0,0],r,f,h,-sin(yaw)*sin(pitch),-cos(yaw)*sin(pitch),cos(pitch))
 // Flash and weapon must use the same projection, including portrait mode.
 const ratio=params.slope[0]/params.slope[1]
 const lensX=max(.64,ratio*.57),lensY=max(.57,.64/ratio)
 if(fp){
  gl.depthRange(params.reversed?.9:0,params.reversed?1:.1)
  gl.uniform1f(u.nearClip,.035)
  gl.uniform2f(u.slope,lensX,lensY)
  draw('glove',origin,R,F,H)
  if(!pistol&&!bat)draw('support',add(origin,R,F,H,-.028,.338-reload*.14-pump*.125,.007),R,F,H)
 }
 gl.uniform1f(u.flash,bat?0:kick)
 draw(kind,origin,R,F,H)
 if(fp){
  gl.depthRange(0,1)
  if(kick&&!bat){
   // Project the actual barrel tip through the separate viewmodel lens.
   const d=pistol?.214:kind==='rapid'?.688:.746,y=pistol?.08:.103
   const muzzle=add(origin,R,F,H,0,d,y).map((v,i)=>v-params.eye[i])
   const dot=v=>v[0]*muzzle[0]+v[1]*muzzle[1]+v[2]*muzzle[2]
   g.muzzleX=dot(r)/dot(f)/lensX
   g.muzzleY=-dot(h)/dot(f)/lensY
  }
 }
 return total
}

export async function createCast(gl,version=''){
 const shader=program(gl,vertex,fragment),ground=program(gl,markVS,markFS)
 const [infected,arjun,mira]=await Promise.all(['infected','arjun','mira'].map(n=>load(gl,n,version)))
 bakeStride(infected)
 const {p,u}=shader
 const tex=gl.TEXTURE_2D
 function bind(slot,texture){gl.activeTexture(gl.TEXTURE0+slot);gl.bindTexture(tex,texture)}
 const fieldShader=program(gl,fieldVS,fragment)
 const cast={actors:[],items:[],gear:[],begin(g){this.g=g;this.actors.length=this.items.length=this.gear.length=0},draw}
 try{cast.field=await load(gl,'field',version)}catch{console.warn('Using standard equipment')}
 load(gl,'supplies',version).then(model=>cast.supplies=model).catch(()=>console.warn('Using standard supply boxes'))
 function draw(params){
  const {g,actors}=cast
  if(!g)return 0
  const patches=marks(gl,ground,params,g,actors)
  gl.useProgram(p)
  for(const field of ['eye','forwardDir','rightDir','upDir','sun'])gl.uniform3fv(u[field],params[field])
  gl.uniform2fv(u.slope,params.slope)
  gl.uniform1f(u.nearClip,params.nearClip);gl.uniform1i(u.reversed,+params.reversed)
  gl.uniform1i(u.light,params.light);gl.uniform1i(u.sunset,+(params.decay&&params.light===1))
  gl.uniform1i(u.diffuseMap,13);gl.uniform1i(u.surfaceMap,14)
  gl.uniform1i(u.prop,0)
  let last=null,total=patches
  for(const e of actors){
   const player=e===g.player,m=player?(g.skin?mira:arjun):infected
   const pose=animate(m,e,g,player)
   if(m!==last){
    gl.bindVertexArray(m.vao);bind(13,m.base);bind(14,m.detail);last=m
   }
   gl.uniform4fv(u['rows[0]'],pose)
   const a=e.angle??e.yaw,h=player?1:e.type==='heavy'?1.14:e.type==='runner'?.93:1
   gl.uniform2f(u.axis,cos(a),sin(a))
   gl.uniform3f(u.origin,e.x,(player?e.y+.024:g.floor(e)+.009),e.z)
   gl.uniform3f(u.size,e.type==='heavy'?1.21:h,h,h)
   gl.uniform3fv(u.tint,player?[.63,.57,.48]:tint[e.type])
   gl.uniform1i(u.undead,+!player)
   const pulse=player?g.damage:e.hit
   gl.uniform1f(u.hurt,max(0,(pulse-.22)*3))
   gl.uniform1f(u.duck,player&&g.jump?.075*g.jump:0)
   gl.uniform1f(u.flash,player&&g.flash?g.flash*6:0)
   gl.uniform1f(u.recoil,player?g.damage*2+g.flash:0)
   gl.uniform1f(u.fade,player?0:max(e.occlusion||0,e.hp?0:min(1,(e.fallen-1.05)*2.9)))
   gl.drawElements(gl.TRIANGLES,m.indices,gl.UNSIGNED_SHORT,0)
   total+=m.indices/3
  }
  if(cast.items.length){
   const m=cast.supplies
   gl.bindVertexArray(m.vao);bind(13,m.base);bind(14,m.detail)
   gl.vertexAttrib4f(3,0,0,0,0);gl.vertexAttrib4f(4,1,0,0,0)
   gl.uniform4fv(u['rows[0]'],m.skin,0,12)
   gl.uniform1i(u.undead,0);gl.uniform1i(u.prop,1)
   gl.uniform3f(u.size,1,1,1);gl.uniform3f(u.tint,1,1,1)
   for(const key of ['recoil','duck','hurt','flash','fade'])gl.uniform1f(u[key],0)
   const a=g.elapsed*1.4
   gl.uniform2f(u.axis,cos(a),sin(a))
   for(const item of cast.items){
    gl.uniform3f(u.origin,item.x,g.floor(item)+.78+.04*sin(g.elapsed*3),item.z)
    const [start,n]=m.ranges[item.kind]
    gl.drawElements(gl.TRIANGLES,n,gl.UNSIGNED_SHORT,start*2);total+=n/3
   }
  }
  total+=fieldDraw(gl,fieldShader,cast,params,bind)
  gl.bindVertexArray(null)
  return total
 }
 return cast
}
