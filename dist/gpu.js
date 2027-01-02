import {weatherMap,abandoned} from './environment.js'
import {groves} from './groves.js'
import {shaders} from './shaders.js'
import {random} from './materials.js'

const {floor,ceil,round,sin,cos,hypot,min,max,abs,sqrt}=Math
const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a]
const dot=([x,y,z],[a,b,c])=>x*a+y*b+z*c
const unit=v=>{const l=hypot(...v);return v.map(a=>a/l)}
const suns=[[-.65,.86,.54],[-.933,.184,.363],[-.93,.114,.36]].map(unit)
const sunset=unit([-.892,.335,.452])
function camera(cam){
 const c=cos(cam.yaw),s=sin(cam.yaw),a=cos(cam.pitch),b=sin(cam.pitch)
 return {eye:[cam.x,cam.y,cam.z],forwardDir:[a*c,b,a*s],rightDir:[-s,0,c],upDir:[-b*c,a,-b*s]}
}
function cascade(center,sun,radius,size){
 const x=unit(cross(sun,[0,1,0])),y=cross(x,sun),z=sun.map(v=>-v)
 const rows=[x,y,z].map((axis,i)=>{
  const scale=i===2?radius+120:radius
  // Anchor shadow texels to the campus when the cache follows the camera.
  const step=2*radius/size,d=dot(center,axis)
  return [...axis,i===2?-d:-round(d/step)*step].map(v=>v/scale)
 })
 return new Float32Array([0,1,2,3].flatMap(i=>[...rows.map(r=>r[i]),+(i===3)]))
}

// Static vertices use 32 bytes: position, UV, RGBA8 (A is the surface
// index), tone and a signed normal. Compute normals before projection so
// thin triangles don't change lighting as their screen footprint shifts.
const stride=8
function normals(data,bytes,begin,end){
 for(let i=begin;i<end;i+=3*stride){
  const ax=data[i+8]-data[i],ay=data[i+9]-data[i+1],az=data[i+10]-data[i+2]
  const bx=data[i+16]-data[i],by=data[i+17]-data[i+1],bz=data[i+18]-data[i+2]
  const x=ay*bz-az*by,y=az*bx-ax*bz,z=ax*by-ay*bx
  const scale=127/(sqrt(x*x+y*y+z*z)||1)
  for(let j=(i+7)*4;j<(i+24)*4;j+=32){
   bytes[j]=round(x*scale);bytes[j+1]=round(y*scale);bytes[j+2]=round(z*scale)
  }
 }
}
// Weld only neighbouring painted panels. Keep creases, moving door seams
// and glass edges sharp. Reuse the same welds when a dent bends the body.
function paintWelds(data,bytes){
 const points=new Map(),welds=[]
 for(let i=0;i<data.length;i+=stride){
  if(abs(data[i+6]-.918)>.0001)continue
  const key=[data[i],data[i+1],data[i+2]].map(t=>round(t*10000)).join(',')
  const j=(i+7)*4
  if(!points.has(key))points.set(key,[])
  const groups=points.get(key)
  const group=groups.find(([k])=>bytes[j]*bytes[k]+bytes[j+1]*bytes[k+1]+bytes[j+2]*bytes[k+2]>127*127*.62)
  if(group){if(group.length===1)welds.push(group);group.push(j)}
  else groups.push([j])
 }
 return welds
}
function polish(welds,bytes){
 for(const group of welds){
  let x=0,y=0,z=0
  for(const j of group){x+=bytes[j];y+=bytes[j+1];z+=bytes[j+2]}
  const scale=127/(sqrt(x*x+y*y+z*z)||1)
  for(const j of group){
   bytes[j]=round(x*scale);bytes[j+1]=round(y*scale);bytes[j+2]=round(z*scale)
  }
 }
}

// Convert the existing WASM stream once. Group by 64 m cell and draw range,
// keeping water separate. The original crossed tree faces stay in WASM only.
function chunks(api,world){
 const f=new Float32Array(api.memory.buffer,api.address(-1),world.count*20)
 const u=new Uint32Array(f.buffer,f.byteOffset,f.length),batches=new Map()
 const begin=world.ranges[0].first*20,end=world.ranges.at(-1).first*20
 let count=0,leaf=0,moving=0
 for(let i=0;i<f.length;i+=20){
  let k=u[i+16]|0
  if(k>=5&&k<=14)continue
  const far=sqrt(f[i+18]),cell=far<60?12:64
  const x=floor(f[i]/cell),z=floor(f[i+2]/cell)
  const glazing=k===54||k===57
  let key=glazing?'glazing:'+x+':'+z:k<0?'water':(x+z*1024)+':'+far+':'+(k===1)
  const library=i>=begin&&i<end
  while(leaf<world.leaves.length&&i>=world.leaves[leaf].end)leaf++
  const door=leaf<world.leaves.length&&i>=world.leaves[leaf].begin
  if(door)key=glazing?'doorGlass':'doors'
  while(moving<world.movers.length&&i>=world.movers[moving].end)moving++
  const part=world.movers[moving]
  const owner=part&&i>=part.begin?part.owner:null
  if(owner)key='moving:'+owner.key+':'+glazing
  if(library)key='library:'+key
  if(!batches.has(key))batches.set(key,{indices:[],owner,library,door,far,water:k<0,glazing,land:k===1})
  batches.get(key).indices.push(i);count++
 }
 const vertices=new Float32Array(count*3*stride),words=new Uint32Array(vertices.buffer),bytes=new Int8Array(vertices.buffer)
 let j=0
 const groups=[...batches.values()].sort((a,b)=>a.water-b.water||a.land-b.land||b.far-a.far)
 for(const group of groups){
  const start=j
  group.first=j/stride
  let x0=Infinity,z0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity,z1=-Infinity
  for(let i of group.indices){
   const col=u[i+15]
   for(let a=i;a<i+15;a+=5){
    const x=f[a],y=f[a+1],z=f[a+2]
    x0=min(x0,x);x1=max(x1,x);y0=min(y0,y);y1=max(y1,y);z0=min(z0,z);z1=max(z1,z)
    vertices[j++]=x;vertices[j++]=y;vertices[j++]=z
    vertices[j++]=f[a+3];vertices[j++]=f[a+4]
    words[j++]=(col&0xffffff)|((u[i+16]+8)<<24)
    vertices[j++]=f[i+17];j++
   }
  }
  normals(vertices,bytes,start,j)
  if(group.library||group.door||group.owner){
   group.source=new Uint32Array(group.indices)
   if(group.owner?.pose&&!group.glazing){
    const local=bytes.subarray(start*4,j*4)
    group.welds=paintWelds(vertices.subarray(start,j),local)
    polish(group.welds,local)
   }
   group.data=vertices.slice(start,j)
  }
  group.count=(j-start)/stride;delete group.indices
  group.x=(x0+x1)/2;group.z=(z0+z1)/2;group.y=(y0+y1)/2
  group.radius=.5*hypot(x1-x0,y1-y0,z1-z0)
  if(group.door||group.owner)group.radius+=1.25
  if(group.library)group.normalRadius=group.radius
 }
 return {vertices,groups}
}
function draws(groups,cam,view,tx,ty,shadow,mirror){
 const mx=sqrt(1+tx*tx),my=sqrt(1+ty*ty),list=[]
 const [cx,cy,cz]=view.eye
 for(let g of groups){
  if(g.water||g.glazing||g.owner?.hidden)continue
  const x=g.x-cx,y=g.y-cy,z=g.z-cz,r=g.radius
  if(shadow){
   if(g.land||g.owner?.speed||abs(x)>shadow+r+120||abs(z)>shadow+r+120)continue
  }else{
   if(x*x+y*y+z*z>(min(g.far,mirror?990:6100)+r)**2)continue
   if(mirror&&g.y+r<.295)continue
   const [a,b,c]=view.forwardDir,d=a*x+b*y+c*z
   if(d< -r||abs(view.rightDir[0]*x+view.rightDir[2]*z)>tx*d+mx*r||
     abs(view.upDir[0]*x+view.upDir[1]*y+view.upDir[2]*z)>ty*d+my*r)continue
  }
  const prev=list[list.length-1]
  if(prev&&prev.first+prev.count===g.first)prev.count+=g.count
  else list.push({first:g.first,count:g.count})
 }
 return list
}
// Finite differences of the source albedo act as local slopes. Roughness
// stores the microfacet distribution width, independently of tint.
function normalRoughness(src,k){
 const out=new Uint8Array(512*512*4),power=[.58,.044,.61,.72,1.09,.88][k]
 const rough=[191,43,162,139,197,168][k]
 for(let y=0;y<512;y++)for(let x=0;x<512;x++){
  const i=y*512+x,o=i*4
  const h=(a,b)=>src[4*((b&511)*512+(a&511))+1]
  const dx=h(x+1,y)-h(x-1,y),dy=h(x,y+1)-h(x,y-1)
  out[o]=min(255,max(0,128+dx*power));out[o+1]=min(255,max(0,128+dy*power))
  out[o+2]=max(28,min(237,rough+(src[o]-128)*.24));out[o+3]=255
 }
 return out
}
function noise(){
 const r=random(817),bytes=new Uint8Array(256*256*4)
 for(let i=0;i<bytes.length;i++)bytes[i]=r()*256
 // A periodic low pass gives the surface continuous first derivatives.
 for(let step of [4,1024]){
  const a=bytes.slice()
  for(let i=0;i<a.length;i++){
   const axis=step===4?1023:262143
   const at=n=>a[(i&~axis)|((i+n*step)&axis)]
   bytes[i]=(at(-2)+2*at(-1)+3*at(0)+2*at(1)+at(2))/9
  }
 }
 return bytes
}

export function accelerate(canvas,api,world,hardwareOnly=false,surfaces){
 const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false,powerPreference:'high-performance'})
 if(!gl||gl.getParameter(gl.MAX_TEXTURE_SIZE)<4096)throw Error('WebGL2 unavailable')
 if(hardwareOnly){
  const ext=gl.getExtension('WEBGL_debug_renderer_info')
  if(ext&&/SwiftShader|llvmpipe|Software Rasterizer/i.test(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)))
   throw Error('Software GPU detected')
 }
 const array=gl.TEXTURE_2D_ARRAY,tex=gl.TEXTURE_2D,fb=gl.FRAMEBUFFER
 const clip=gl.getExtension('EXT_clip_control')
 const viewDepth=clip?gl.DEPTH_COMPONENT32F:gl.DEPTH_COMPONENT24
 const multi=gl.getExtension('WEBGL_multi_draw')
 const programs={}
 for(let [name,sources] of Object.entries(shaders)){
  const program=gl.createProgram()
  const stages=sources.map((src,i)=>{
   const shader=gl.createShader(i?gl.FRAGMENT_SHADER:gl.VERTEX_SHADER)
   gl.shaderSource(shader,src);gl.compileShader(shader);gl.attachShader(program,shader)
   return shader
  })
  gl.linkProgram(program)
  programs[name]={program,stages}
 }
 const units={atlas:0,relief:1,panorama:2,waves:3,nearMap:4,farMap:5,reflected:6,bed:7,scene:8,zBuf:9,glow:10,pools:11,weather:12}
 for(const [name,{program,stages}] of Object.entries(programs)){
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))
    throw Error(name+' '+gl.getProgramInfoLog(program)+stages.map(s=>gl.getShaderInfoLog(s)).join('\n'))
  stages.forEach(s=>gl.deleteShader(s))
  const locations=[]
  gl.useProgram(program)
  for(let i=0;i<gl.getProgramParameter(program,gl.ACTIVE_UNIFORMS);i++){
   const {name,type}=gl.getActiveUniform(program,i),loc=gl.getUniformLocation(program,name)
   if(name in units)gl.uniform1i(loc,units[name])
   else locations.push([name,type,loc])
  }
  programs[name]={program,locations}
 }
 function use(name,params){
  const {program,locations}=programs[name]
  gl.useProgram(program)
  for(const [id,type,loc] of locations){
   const value=params[id]
   if(value==null)throw Error('Missing uniform '+name+'.'+id)
   if(type===gl.FLOAT_VEC3)gl.uniform3fv(loc,value)
   else if(type===gl.FLOAT_VEC2)gl.uniform2fv(loc,value)
   else if(type===gl.FLOAT_MAT4)gl.uniformMatrix4fv(loc,false,value)
   else if(type===gl.FLOAT)gl.uniform1f(loc,value)
   else gl.uniform1i(loc,+value)
  }
 }
 function texture(name,target=tex,mips=false,loop=false,nearest=false){
  let obj=gl.createTexture()
  gl.activeTexture(gl.TEXTURE0+units[name]);gl.bindTexture(target,obj)
  const filter=nearest?gl.NEAREST:gl.LINEAR
  gl.texParameteri(target,gl.TEXTURE_MIN_FILTER,mips?gl.LINEAR_MIPMAP_LINEAR:filter)
  gl.texParameteri(target,gl.TEXTURE_MAG_FILTER,filter)
  gl.texParameteri(target,gl.TEXTURE_WRAP_S,loop?gl.REPEAT:gl.CLAMP_TO_EDGE)
  gl.texParameteri(target,gl.TEXTURE_WRAP_T,loop?gl.REPEAT:gl.CLAMP_TO_EDGE)
  return obj
 }
 const pixels=(i,size=512*512)=>new Uint8Array(api.memory.buffer,api.address(i),size*4)
 texture('panorama',tex,true,true)
 gl.texParameteri(tex,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
 gl.texImage2D(tex,0,gl.RGBA8,4096,1024,0,gl.RGBA,gl.UNSIGNED_BYTE,pixels(-2,4096*1024));gl.generateMipmap(tex)
 texture('waves',tex,true,true)
 gl.texImage2D(tex,0,gl.RGBA8,256,256,0,gl.RGBA,gl.UNSIGNED_BYTE,noise());gl.generateMipmap(tex)
 texture('atlas',array,true,true)
 gl.texStorage3D(array,10,gl.RGBA8,512,512,60)
 const layer=(k,data)=>gl.texSubImage3D(array,0,0,0,k,512,512,1,gl.RGBA,gl.UNSIGNED_BYTE,data)
 for(let k=1;k<=59;k++)if(k!==57&&k!==54&&k!==31&&(k<42||k>=46))layer(k,pixels(k))
 gl.generateMipmap(array)
 texture('relief',array,true,true)
 gl.texStorage3D(array,10,gl.RGBA8,512,512,surfaces?.micro?8:6)
 ;[1,2,3,4,32,36].forEach((id,k)=>{
  const slot=[0,-1,1,2,-1,-1][k]
  if(!surfaces||slot<0)return layer(k,normalRoughness(pixels(id),k))
  const map=surfaces.getImageData(512*slot,0,512,512).data
  const ao=surfaces.getImageData(1536,0,512,512).data
  for(let i=0;i<map.length;i+=4){
   // OpenGL normal maps have +Y up, this engine uses top-down UVs and subtracts slopes.
   map[i]=255-map[i];map[i+3]=ao[i+slot]
  }
  layer(k,new Uint8Array(map.buffer))
 })
 gl.generateMipmap(array)

 const micro=!!surfaces?.micro
 if(micro){
  surfaces.drawImage(surfaces.micro,0,0);surfaces.micro.close()
  for(let i=0;i<2;i++)layer(6+i,new Uint8Array(surfaces.getImageData(512*i,0,512,512).data.buffer))
  gl.generateMipmap(array)
 }

 // Resize only when the selected resolution or preset changes.
 const targets={}
 function target(name,w,h,depth=false,onlyDepth=false){
  const old=targets[name]
  if(old&&old.w===w&&old.h===h)return old
  if(old){
   gl.deleteFramebuffer(old.fbo);gl.deleteTexture(old.color)
   if(old.depth)gl.deleteTexture(old.depth)
   if(old.rb)gl.deleteRenderbuffer(old.rb)
  }
  const t=targets[name]={w,h,fbo:gl.createFramebuffer()}
  gl.bindFramebuffer(fb,t.fbo)
  if(!onlyDepth){
   t.color=texture(name)
   gl.texImage2D(tex,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null)
   gl.framebufferTexture2D(fb,gl.COLOR_ATTACHMENT0,tex,t.color,0)
  }else{gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE)}
  if(depth||onlyDepth){
   t.depth=texture(onlyDepth?name:'zBuf',tex,false,false,!onlyDepth)
   const floatDepth=clip&&!onlyDepth
   gl.texImage2D(tex,0,floatDepth?gl.DEPTH_COMPONENT32F:gl.DEPTH_COMPONENT24,w,h,0,gl.DEPTH_COMPONENT,floatDepth?gl.FLOAT:gl.UNSIGNED_INT,null)
   if(onlyDepth){
    gl.texParameteri(tex,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE)
    gl.texParameteri(tex,gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL)
   }
   gl.framebufferTexture2D(fb,gl.DEPTH_ATTACHMENT,tex,t.depth,0)
  }else if(name==='reflected'){
   t.rb=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,t.rb)
   gl.renderbufferStorage(gl.RENDERBUFFER,viewDepth,w,h)
   gl.framebufferRenderbuffer(fb,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,t.rb)
  }
  if(gl.checkFramebufferStatus(fb)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Incomplete framebuffer '+name)
  return t
 }
 function bind(t){
  gl.bindFramebuffer(fb,t?.fbo||null);gl.viewport(0,0,t?.w||canvas.width,t?.h||canvas.height)
 }
 // Ultra resolves coverage before water refraction and the post pass. Use
 // the intersection of supported sample counts and cap additional storage.
 const samplesFor=format=>gl.getInternalformatParameter(gl.RENDERBUFFER,format,gl.SAMPLES)
 const colorSamples=samplesFor(gl.RGBA8),depthSamples=samplesFor(viewDepth)
 const samples=[4,2].find(n=>colorSamples.includes(n)&&depthSamples.includes(n))
 let ms
 function multisample(w,h,enabled){
  if(ms&&(!enabled||w!==ms.w||h!==ms.h)){
   gl.deleteFramebuffer(ms.fbo);gl.deleteRenderbuffer(ms.color);gl.deleteRenderbuffer(ms.depth)
   ms=null
  }
  if(!enabled||!samples||ms||w*h*samples>10500000)return ms
  ms={w,h,fbo:gl.createFramebuffer()}
  bind(ms)
  for(const [key,format,attachment] of [['color',gl.RGBA8,gl.COLOR_ATTACHMENT0],['depth',viewDepth,gl.DEPTH_ATTACHMENT]]){
   const rb=ms[key]=gl.createRenderbuffer()
   gl.bindRenderbuffer(gl.RENDERBUFFER,rb)
   gl.renderbufferStorageMultisample(gl.RENDERBUFFER,samples,format,w,h)
   gl.framebufferRenderbuffer(fb,attachment,gl.RENDERBUFFER,rb)
  }
  if(gl.checkFramebufferStatus(fb)!==gl.FRAMEBUFFER_COMPLETE)return multisample(w,h,false)
  return ms
 }
 function buffer(vertices,usage=gl.STATIC_DRAW){
  const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf)
  gl.bufferData(gl.ARRAY_BUFFER,vertices,usage)
  return buf
 }
 function mesh(m,instance){
  m.vao=gl.createVertexArray();gl.bindVertexArray(m.vao);m.buffer=buffer(m.vertices)
  function attr(i,n,stride,offset,divisor=0){
   gl.enableVertexAttribArray(i)
   gl.vertexAttribPointer(i,n,gl.FLOAT,false,stride*4,offset*4);gl.vertexAttribDivisor(i,divisor)
  }
  const step=instance?10:stride
  attr(0,3,step,0);attr(1,2,step,3)
  if(instance){
   attr(2,3,10,5);attr(3,2,10,8)
   m.stream=buffer(m.instances,gl.STREAM_DRAW);attr(4,4,8,0,1);attr(5,4,8,4,1)
  }else{
   gl.enableVertexAttribArray(2);gl.vertexAttribPointer(2,4,gl.UNSIGNED_BYTE,true,32,20)
   attr(3,1,stride,6)
   gl.enableVertexAttribArray(6);gl.vertexAttribPointer(6,3,gl.BYTE,true,32,28)
  }
  m.faces=m.vertices.length/(3*step)
  m.vertices=null
 }
 texture('weather',tex,true,true)
 gl.texImage2D(tex,0,gl.RGBA8,1024,1024,0,gl.RGBA,gl.UNSIGNED_BYTE,weatherMap())
 gl.generateMipmap(tex)
 let props
 const terrain=chunks(api,world),plants=groves(world,api)
 // Survival can have many small moving meshes. Use a direct lookup rather
 // than scanning the campus batches once per character on each frame.
 const animated=new Map()
 if(world.actors)for(const group of terrain.groups)if(group.owner?.actor){
  if(!animated.has(group.owner))animated.set(group.owner,[])
  animated.get(group.owner).push(group)
  group.colors=new Uint32Array(group.data.buffer)
 }
 const first=new Int32Array(terrain.groups.length),counts=new Int32Array(first.length)
 const glazing=terrain.groups.filter(g=>g.glazing)
 const lake=terrain.groups.find(g=>g.water)
 const lamps=gl.createVertexArray()
 gl.bindVertexArray(lamps);buffer(new Float32Array(world.lights.flat()))
 gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,12,0)
 const jets=gl.createVertexArray()
 texture('pools')
 const size=2048,pool=new Uint8Array(size*size)
 for(const [x,,z] of world.lights){
  const u=round(x+940),v=round(z+836)
  for(let j=-10;j<=10;j++)for(let i=-10;i<=10;i++){
   if(u+i<0||u+i>=size||v+j<0||v+j>=size)continue
   const idx=u+i+(v+j)*size
   pool[idx]=min(255,pool[idx]+255*Math.exp(-(i*i+j*j)*.053))
  }
 }
 gl.texImage2D(tex,0,gl.R8,size,size,0,gl.RED,gl.UNSIGNED_BYTE,pool)
 mesh(terrain,false);plants.models.forEach(m=>mesh(m,true))
 const empty=gl.createVertexArray()
 const full=()=>{gl.bindVertexArray(empty);gl.drawArrays(gl.TRIANGLES,0,3)}
 let snapshot={},cache=[],mirrorKey=''
 const coverage=gl.createQuery(),queryType=gl.ANY_SAMPLES_PASSED_CONSERVATIVE
 let pending=null,hiddenFrom=null
 const maxSize=gl.getParameter(gl.MAX_TEXTURE_SIZE)
 const effective=world.instances.reduce((n,[id])=>n+plants.models[id].faces,terrain.faces)
 function frame(cam,quality,light,seconds,focus,moving,reflect,decay=false){
  if(decay&&!props){props=abandoned(world);mesh(props,false)}
  const surge=decay&&seconds?max(0,Math.sin(seconds*.283)-.9985)*430:0
  const flash=surge*(.72+.28*Math.cos(seconds*34))
  const w=canvas.width,h=canvas.height,tx=w/(2*focus),ty=h/(2*focus),sun=decay&&light===1?sunset:suns[light]
  const view=camera(cam),q=quality
  // Elevate the near plane at altitude so the thin kerbs, pool and track
  // stay separated from the terrain in a 24-bit depth buffer.
  const ground=world.ground(cam.x,cam.z),altitude=max(0,cam.y-ground-75)
  const nearClip=clip?.12:max(.16,min(35,altitude*.06))
  const mirrorY=reflect===2?cam.y-1.68:.3
  const common={...view,micro,decay,flash,mirrorY,nearClip,reversed:!!clip,light,sun,seconds,quality,slope:[tx,ty],mirror:false,viewport:[w,h],delta:[1/w,1/h]}
  // Do not bake a moving vehicle into the two long-lived sun maps.
  const driver=world.cars.find(car=>car.speed)
  common.carCenter=driver?[driver.pose.x,driver.y+.16,driver.pose.z]:[0,-1000,0]
  common.carAxis=driver?[driver.pose.c,driver.pose.s]:[1,0]
  const counters={triangles:0,trees:0,tufts:0,passes:0,effective}
  function draw(cam,pass,params,level){
   const shadow=pass==='shadow',mirror=pass==='reflection'
   const list=draws(terrain.groups,cam,params,tx,ty,cam.shadowRadius,mirror)
   use(shadow?'solids':'terrain',params)
   gl.bindVertexArray(terrain.vao)
   for(let i=0;i<list.length;i++){
    const item=list[i]
    if(multi){first[i]=item.first;counts[i]=item.count}
    else gl.drawArrays(gl.TRIANGLES,item.first,item.count)
    if(pass==='main')counters.triangles+=item.count/3
   }
   if(multi&&list.length)multi.multiDrawArraysWEBGL(gl.TRIANGLES,first,0,counts,0,list.length)
   if(decay){
    gl.bindVertexArray(props.vao)
    for(const b of props.groups){
     const dx=b.x-cam.x,dz=b.z-cam.z
     if(dx*dx+dz*dz>(shadow?cam.shadowRadius:65+level*25)**2)continue
     if(!shadow&&dx*params.forwardDir[0]+dz*params.forwardDir[2] < -3&&cam.y<4)continue
     gl.drawArrays(gl.TRIANGLES,b.first,b.count)
     if(pass==='main')counters.triangles+=b.count/3
    }
   }
   const models=plants.visible(cam,level,tx,ty,pass)
   use(shadow?'canopy':'trees',params)
   for(const m of models){
    gl.bindVertexArray(m.vao);gl.bindBuffer(gl.ARRAY_BUFFER,m.stream)
    gl.bufferData(gl.ARRAY_BUFFER,m.instances.subarray(0,m.count*8),gl.STREAM_DRAW)
    gl.drawArraysInstanced(gl.TRIANGLES,0,m.faces*3,m.count)
    if(pass==='main'){
     counters.triangles+=m.faces*m.count
     if(m.ground)counters.tufts+=m.count
     else counters.trees+=m.count
    }
   }
   counters.passes++
  }
  // Sun maps are orthographic with conventional compare samplers.
  if(clip){
   clip.clipControlEXT(clip.LOWER_LEFT_EXT,clip.NEGATIVE_ONE_TO_ONE_EXT)
   gl.clearDepth(1);gl.depthFunc(gl.LESS)
  }
  gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1.45,2.)
  for(let i=0;i<2;i++){
   const size=min(maxSize,(i?[1024,1536,2048,3072]:[768,1280,2048,3072])[q])
   const extra=min(6,floor(altitude/100))
   const radius=i?386+extra*100:76+extra*35,center=cache[i]
   const ahead=min(1250,altitude/max(.38,-view.forwardDir[1]))
   const x=cam.x+view.forwardDir[0]*ahead,z=cam.z+view.forwardDir[2]*ahead,y=world.ground(x,z)+6
   if(!center||center.decay!==decay||center.light!==light||center.size!==size||center.radius!==radius||hypot(center.x-x,center.z-z)>radius*.28){
    const matrix=cascade([x,y,z],sun,radius,size)
    const t=target(i?'farMap':'nearMap',size,size,false,true)
    bind(t);gl.clear(gl.DEPTH_BUFFER_BIT)
    cache[i]={matrix,x,z,light,size,radius,decay}
    const rig={...cam,x,y,z,shadowRadius:radius}
    draw(rig,'shadow',{...common,eye:[x,y,z],shadowVP:matrix},q)
   }
  }
  gl.disable(gl.POLYGON_OFFSET_FILL)
  if(clip){
   clip.clipControlEXT(clip.LOWER_LEFT_EXT,clip.ZERO_TO_ONE_EXT)
   gl.clearDepth(0);gl.depthFunc(gl.GREATER)
  }
  common.localSun=cache[0].matrix;common.wideSun=cache[1].matrix
  common.texel=[1/cache[0].size,1/cache[1].size]
  common.shadowPitch=cache.map(c=>2*c.radius/c.size)
  const ratio=[.3,.41,.58,.8][q]
  const reflected=target('reflected',max(2,floor(w*ratio)),max(2,floor(h*ratio)))
  const scene=target('scene',w,h,true),bed=target('bed',ceil(w/2),ceil(h/2))
  const glow=target('glow',ceil(w/5),ceil(h/5))
  const main=multisample(w,h,q===3)||scene
  function render(t,cam,params,pass){
   bind(t);gl.clear(gl.DEPTH_BUFFER_BIT)
   gl.disable(gl.DEPTH_TEST);use('sky',params);full()
   gl.enable(gl.DEPTH_TEST)
   draw(cam,pass,params,q)
  }
  // A camera facing the lake from behind a building used to render a
  // second campus every frame. Read only completed GPU queries. Keep
  // testing the water itself, and discard old results after jumps/turns.
  if(pending&&gl.getQueryParameter(coverage,gl.QUERY_RESULT_AVAILABLE)){
   hiddenFrom=gl.getQueryParameter(coverage,gl.QUERY_RESULT)?null:pending
   pending=null
  }
  if(reflect===true&&hiddenFrom&&hypot(cam.x-115,cam.z+113)>100&&
     hypot(cam.x-hiddenFrom.x,cam.y-hiddenFrom.y,cam.z-hiddenFrom.z)<4&&
     dot(view.forwardDir,hiddenFrom.direction)>.995&&tx===hiddenFrom.tx&&ty===hiddenFrom.ty)reflect=false
  const key=[w,h,decay,light,q,focus,mirrorY,...Object.values(cam)].join(',')
  if(reflect&&(mirrorKey!==key||seconds-snapshot.reflectedAt>.12)){
   const rig={...cam,y:2*mirrorY-cam.y,pitch:-cam.pitch}
   // Keep the reflection target out of its own sampler during this pass.
   gl.activeTexture(gl.TEXTURE0+units.reflected);gl.bindTexture(tex,bed.color)
   render(reflected,rig,{...common,...camera(rig),mirror:true},'reflection')
   gl.bindTexture(tex,reflected.color)
   mirrorKey=key;snapshot.reflectedAt=seconds
  }
  render(main,cam,common,'main')
  if(world.cast)counters.triangles+=world.cast.draw(common)
  if(ms){
   gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,scene.fbo)
   gl.blitFramebuffer(0,0,w,h,0,0,w,h,gl.COLOR_BUFFER_BIT,gl.NEAREST)
   bind(scene)
  }
  gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,bed.fbo)
  gl.blitFramebuffer(0,0,w,h,0,0,bed.w,bed.h,gl.COLOR_BUFFER_BIT,gl.LINEAR)
  bind(main)
  use('water',{...common,hasMirror:reflect===true})
  const test=coverage&&!pending&&reflect!==2
  if(test)gl.beginQuery(queryType,coverage)
  gl.bindVertexArray(terrain.vao);gl.drawArrays(gl.TRIANGLES,lake.first,lake.count);counters.triangles+=lake.count/3
  if(test){
   gl.endQuery(queryType)
   pending={x:cam.x,y:cam.y,z:cam.z,direction:view.forwardDir,tx,ty}
  }
  if(glazing.length){
   gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false)
   use('terrain',common);gl.bindVertexArray(terrain.vao)
   for(const panes of glazing)if(!panes.owner?.hidden&&hypot(cam.x-panes.x,cam.z-panes.z)<500){
    gl.drawArrays(gl.TRIANGLES,panes.first,panes.count);counters.triangles+=panes.count/3
   }
   gl.depthMask(true);gl.disable(gl.BLEND)
  }
  if(decay||light===2||hypot(cam.x-47,cam.z+33)<235){
   gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE);gl.depthMask(false)
   if(decay||light===2){
    gl.bindVertexArray(lamps);use('lanterns',common);gl.drawArrays(gl.POINTS,0,world.lights.length)
   }
   if(hypot(cam.x-47,cam.z+33)<235){
    gl.bindVertexArray(jets);use('jets',{...common,fountain:world.fountain})
    gl.drawArrays(gl.POINTS,0,quality>=2?2800:1200)
   }
   gl.depthMask(true);gl.disable(gl.BLEND)
  }
  if(seconds&&cam.y<33){
   gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false)
   gl.bindVertexArray(empty);use('motes',common);gl.drawArrays(gl.POINTS,0,370)
   gl.depthMask(true);gl.disable(gl.BLEND)
  }
  if(ms){
   gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,scene.fbo)
   gl.blitFramebuffer(0,0,w,h,0,0,w,h,gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT,gl.NEAREST)
  }
  gl.disable(gl.DEPTH_TEST)
  const forward=dot(sun,view.forwardDir),distance=max(.001,forward)
  const solar=[.5+.5*dot(sun,view.rightDir)/(tx*distance),.5+.5*dot(sun,view.upDir)/(ty*distance)]
  const shafts=decay&&light!==1||light===2||!q||forward<.24?0:min(1,max(0,1.48-hypot(solar[0]-.5,solar[1]-.5)))
  bind(glow);use('glow',{...common,solar,shafts});full()
  bind(null);use('post',common);full()
  snapshot={...counters,reflectedAt:snapshot.reflectedAt,width:w,height:h,mirror:!!reflect,reversed:!!clip,samples:ms?samples:1}
  return snapshot
 }
 if(gl.getError()!==gl.NO_ERROR)throw Error('GPU resources unavailable')
 const f=new Float32Array(api.memory.buffer,api.address(-1),world.count*20)
 const u=new Uint32Array(f.buffer,f.byteOffset,f.length)
 // Only upload geometry that moved.
 function refresh(kind,owner){
  if(owner?.hidden)return
  gl.bindBuffer(gl.ARRAY_BUFFER,terrain.buffer)
  const groups=owner?.actor?animated.get(owner):terrain.groups
  for(const group of groups)if(owner?owner===group.owner:group[kind]){
   if(owner?.tracks)group.radius=3300
   if(owner?.actor){
    group.x=owner.x;group.y=owner.y;group.z=owner.z;group.radius=owner.radius
   }
   if(owner?.pose){group.x=owner.pose.x;group.z=owner.pose.z;group.y=owner.y+1;group.radius=4}
   const {data,source}=group
   let dy=0
   for(let j=0;j<source.length;j++)for(let i=0;i<3;i++){
    const src=source[j]+i*5,dst=(j*3+i)*stride
    data[dst]=f[src];data[dst+1]=f[src+1];data[dst+2]=f[src+2]
    if(group.colors)group.colors[dst+5]=(group.colors[dst+5]&0xff000000)|u[source[j]+15]
    dy=max(dy,abs(f[src+1]-group.y))
   }
   if(group.library)group.radius=max(group.normalRadius,dy+group.normalRadius)
   if(owner?.pose||owner?.tracks||owner?.actor){
    const bytes=new Int8Array(data.buffer)
    normals(data,bytes,0,data.length)
    if(group.welds)polish(group.welds,bytes)
   }
   gl.bufferSubData(gl.ARRAY_BUFFER,group.first*stride*4,data)
  }
  if(kind==='library'||owner?.pose&&!!owner.wasMoving!==!!owner.speed)cache=[]
  if(owner?.pose)owner.wasMoving=!!owner.speed
  mirrorKey=''
 }
 return {frame,gl,refreshMoving:owner=>refresh('owner',owner),refreshLibrary:()=>refresh('library'),refreshDoors:()=>refresh('door')}
}
