import {halls,residenceAt,walkLevel,inRoom,areaPose} from './layout.js'
import {accelerate} from './gpu.js'
import {drift} from './air.js'
import {build,clamp,smooth} from './world.js'
import {textures} from './materials.js'
import {places,anchors,firstCafe} from './places.js'
const $=id=>document.getElementById(id)
const {sin,cos,hypot,atan2,abs,max,min,PI}=Math
export async function boot(){
 let [wasm,geo,dem]=await Promise.all([
  fetch('render.wasm').then(t=>t.arrayBuffer()).then(t=>WebAssembly.instantiate(t,{})),
  fetch('campus.json').then(t=>t.json()),fetch('terrain.bin').then(t=>t.arrayBuffer())])
 let api=wasm.instance.exports,canvas=$('view'),g,gpu,info={},quality=2,scaleGPU=.86,frames=[],then=0
 await textures(api)
 const world=build(api,geo,new Int16Array(dem))
 const query=new URLSearchParams(location.search)
 try{
  const saved=query.get('quality')??localStorage.getItem('simrol-quality')
  if(saved!==null&&/^[0-3]$/.test(saved))quality=Number(saved)
 }catch{}
 // Probe on a separate canvas so unsupported drivers leave a clean 2D context.
 if(query.get('renderer')!=='wasm'){
  const candidate=canvas.cloneNode()
  try{
   gpu=accelerate(candidate,api,world)
   canvas.replaceWith(candidate);canvas=candidate
  }catch(e){console.warn('Using software rendering',e.message)}
 }
 if(!gpu)g=canvas.getContext('2d',{alpha:false})
 let cam={x:0,y:0,z:0,yaw:0,pitch:0},mode='fly',idx=0,light=1,time=0,fov=54,targetFov=54
 let nearCenter=[140,-110],origin=[140,-110],transition=null,last=0,wake=1,moveTime=0,detail=0,tour=false,wait=0
 let update=()=>{}
 let keys=new Set(),stick={x:0,y:0}
 const bake=()=>{nearCenter=origin=[cam.x,cam.z];if(!gpu)api.bake(world.count,...origin,light)}
 let area=false
 function pose(i){
  let p=area?areaPose(i-firstCafe):places[i][2],x,y,z,X,Y,Z
  if(i===0&&innerWidth<innerHeight*.85)p=[31,18,-133,228,3,-102]
  if(mode==='fly'){
   ;[x,y,z,X,Y,Z]=p
   y+=world.ground(x,z);Y+=world.ground(X,Z)
  }else{
   ;[x,z,X,Y,Z]=places[i][3]
   if(!world.clear(x,z)){
    let found=false
    for(let d=1;d<75&&!found;d++)for(let n=0;n<24;n++){
     let a=x+d*sin(n*.262),b=z+d*cos(n*.262)
     if(world.clear(a,b)){x=a;z=b;found=true;break}
    }
   }
   y=world.floor(x,z)+1.68;Y+=world.ground(X,Z)
  }
  return {x,y,z,yaw:atan2(Z-z,X-x),pitch:atan2(Y-y,hypot(Z-z,X-x))}
 }
 function disturb(){wake=1;detail=0;moveTime=performance.now()}
 function stop(){
  tour=false
  if(transition){
   transition=null
   if(mode==='walk'&&cam.y>world.floor(cam.x,cam.z)+2)mode='fly'
   if(mode==='fly')cam.y=max(cam.y,world.ceiling(cam.x,cam.z)+1.7,world.ground(cam.x,cam.z)+2)
  }
  update()
 }
 function jump(i,animate=true,automatic=false,overview=false){
   if(inRoom(residenceAt(idx),cam))animate=false
   area=overview&&i>=firstCafe
   if(area)mode='fly'
   if(!automatic)tour=false
   keys.clear()
   idx=(i+places.length)%places.length
   fov=targetFov=54
   const goal=pose(idx),d=hypot(goal.x-cam.x,goal.z-cam.z)
   if(animate&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
    let diff=goal.yaw-cam.yaw
    goal.yaw=cam.yaw+atan2(sin(diff),cos(diff))
    transition={a:{...cam},b:goal,t:performance.now(),duration:automatic?clamp(1730+d*3.3,2100,4250):clamp(760+d*2.6,940,2350),lift:clamp(d*.33,12,135)}
   }else {Object.assign(cam,goal);transition=null;bake()}
   wait=performance.now()+4600;disturb();update()
 }
 function control(m){
  if(m===mode&&!transition)return
  stop()
  if(m==='fly'){
   mode=m
   if(inRoom(residenceAt(idx),cam))return jump(idx,false)
   const b={...cam,y:max(cam.y+14,world.ceiling(cam.x,cam.z)+4),pitch:-.21}
   if(reduced.matches)Object.assign(cam,b)
   else transition={a:{...cam},b,t:performance.now(),duration:700,lift:0}
  }else{
   mode=m
   let x=cam.x,z=cam.z
   if(idx>=firstCafe||residenceAt(idx)||!world.clear(x,z)||cam.y>125||hypot(x-114.9,z+112.8)<58||(idx===0&&cam.y>10))jump(idx)
   else{
    const b={...cam,y:world.floor(x,z)+1.68,pitch:clamp(cam.pitch,-.1,.24)}
    if(reduced.matches)Object.assign(cam,b)
    else transition={a:{...cam},b,t:performance.now(),duration:750,lift:0}
   }
  }disturb();update()
 }
 function manual(){
  if(transition||tour)stop()
  disturb()
 }
 function visitRoom(){
  const h=residenceAt(idx)
  if(!h)return
  stop();keys.clear();mode='walk'
  if(inRoom(h,cam))jump(idx,false)
  else{
   const [x,z]=h.door.at(-1.1,-10.3)
   Object.assign(cam,{x,z,y:world.floor(x,z)+1.68,yaw:h.door.a+atan2(6.8,2.1),pitch:-.115})
   fov=targetFov=73;bake();disturb();update()
  }
 }
 function travel(dx,dz,dh){
  if(mode==='walk'){
   const n=Math.ceil(hypot(dx,dz)/.23)||1
   for(let j=0;j<n;j++){
    if(world.clear(cam.x+dx/n,cam.z))cam.x+=dx/n
    if(world.clear(cam.x,cam.z+dz/n))cam.z+=dz/n
   }
   cam.y=world.floor(cam.x,cam.z)+1.68
  }else {
   let x=cam.x+dx,z=cam.z+dz
   if(world.ceiling(x,z)<cam.y-1.3){cam.x=x;cam.z=z}
   cam.y=clamp(cam.y+dh,max(world.ground(cam.x,cam.z)+2,world.ceiling(cam.x,cam.z)+1.6),1050)
  }
  cam.x=clamp(cam.x,-865,1620);cam.z=clamp(cam.z,-857,1190)
 }
 const action=(now,dt)=>{
  if(transition){
   let {a,b,t,duration,lift}=transition,p=clamp((now-t)/duration,0,1),m=smooth(p)
   for(let k in cam)cam[k]=a[k]+(b[k]-a[k])*m
   cam.y+=4*m*(1-m)*lift
   if(lift>0&&p<1)cam.y=max(cam.y,world.ceiling(cam.x,cam.z)+1.4,world.ground(cam.x,cam.z)+1.5)
   if(p>=1){transition=null;wait=now+4500}
   disturb()
  }else if(tour&&now>wait)jump(idx+1,true,true)
  if(tour&&!transition&&!reduced.matches)targetFov=50.5+3.5*smooth((wait-now-1200)/3300)
  if(abs(targetFov-fov)>.015){
   fov=reduced.matches?targetFov:fov+(targetFov-fov)*(1-Math.exp(-14*dt))
   disturb()
  }
  if(keys.size||stick.x||stick.y){
   manual()
   const k=(a,b)=>(keys.has(a)?1:0)-(keys.has(b)?1:0)
   cam.yaw+=k('ArrowRight','ArrowLeft')*dt*1.48;cam.pitch=clamp(cam.pitch+k('ArrowUp','ArrowDown')*dt*1.3,-1.53,1.51)
   let step=dt*(mode==='walk'?(walkLevel(cam.x,cam.z)===.64?2.1:4.6):19+cam.y*.33)*(keys.has('ShiftLeft')||keys.has('ShiftRight')?2.5:1)
   let f=k('KeyW','KeyS')-stick.y,r=k('KeyD','KeyA')+stick.x
   travel(step*(f*cos(cam.yaw)-r*sin(cam.yaw)),step*(f*sin(cam.yaw)+r*cos(cam.yaw)),step*k('KeyE','KeyQ'))
   const hall=mode==='walk'&&halls.find(h=>inRoom(h,cam))
   if(hall){
    if(idx!==hall.index){idx=hall.index;update()}
   }else if(hypot(cam.x-anchors[idx][0],cam.z-anchors[idx][1])>65){
    let nearest=idx,best=105
    places.forEach((p,i)=>{if(i===21)return;let d=hypot(anchors[i][0]-cam.x,anchors[i][1]-cam.z);if(d<best){nearest=i;best=d}})
    if(nearest!==idx){area=false;idx=nearest;update()}
   }
  }
 }
 const air=gpu?null:drift(canvas,api),reduced=matchMedia('(prefers-reduced-motion: reduce)')
 reduced.addEventListener('change',disturb)
 let recovering=false
 function recover(){
  if(recovering)return
  recovering=true
  const url=new URL(location.href)
  url.searchParams.set('renderer','wasm');url.searchParams.set('place',idx)
  url.searchParams.set('mode',area?'area':inRoom(residenceAt(idx),cam)?'room':mode);url.searchParams.set('light',light)
  location.replace(url)
 }
 let samples=[],movingLimit=732,lastRipple=0,buffer,stillMotion=false,focal=1,idleInterval=100
 function paint(moving){
  let t=performance.now()
  const wide=[1080,1440,1920,2560][quality],tall=[760,960,1250,1600][quality]
  let scale=min(devicePixelRatio*(moving?1:1.26),(moving?movingLimit:min(1920,wide))/innerWidth,(moving?max(510,movingLimit*.68):min(1250,tall))/innerHeight)
  if(gpu){
   const frame=t-then;then=t
   if(moving&&frame<160&&frame>2){
    frames.push(frame)
    if(frames.length>=10){
     const mean=frames.sort((a,b)=>a-b)[5]
     scaleGPU=clamp(scaleGPU+(mean>31?-.1:mean<19?.045:0),.48,1)
     frames.length=0
    }
   }
   scale=min(devicePixelRatio*[.85,1,1.15,1.42][quality],wide/innerWidth,tall/innerHeight)
   if(moving)scale*=scaleGPU
  }
  let w=max(2,2*Math.floor(innerWidth*scale*.5)),h=max(2,2*Math.floor(innerHeight*scale*.5))
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  if(!gpu&&hypot(cam.x-origin[0],cam.z-origin[1])>205&&!moving)bake()
  else if(!gpu&&!moving&&hypot(cam.x-nearCenter[0],cam.z-nearCenter[1])>26){nearCenter=[cam.x,cam.z];api.contact(...nearCenter)}
  const focus=focal=(innerWidth<innerHeight?max(w,h*.76):h)*.5/Math.tan(fov*PI/360)
  const d=hypot(cam.x-115,cam.z+113,cam.y)
  const ahead=cos(cam.yaw)*(115-cam.x)+sin(cam.yaw)*(-113-cam.z)
  let reflects=d<(gpu?1530:706)&&(ahead> -56 || cam.pitch<-.73 || w/focus>2.3)
  if(gpu){
   try{
    const result=gpu.frame(cam,quality,light,reduced.matches?0:time,focus,moving,reflects)
    info={renderer:'WebGL2',quality,moving,...result}
   }catch(e){console.warn('GPU frame failed',e);recover()}
   return
  }
  api.frame(w,h,cam.x,cam.y,cam.z,cos(cam.yaw),sin(cam.yaw),cos(cam.pitch),sin(cam.pitch),focus,time,reflects,+moving)
  const data=new Uint8ClampedArray(api.memory.buffer,api.address(-3),w*h*4)
  buffer=new ImageData(data,w,h);g.putImageData(buffer,0,0);stillMotion=(d<180&&ahead>0)||api.geometry()>0
  info={renderer:'WASM',quality,moving,width:w,height:h,triangles:world.count+api.geometry()}
  let cost=performance.now()-t
  if(moving){
   samples.push(cost)
   if(samples.length>=5){
    let ms=samples.reduce((a,b)=>a+b)/samples.length
    if(ms>53)movingLimit=max(480,movingLimit-120)
    if(ms<28)movingLimit=min(1280,movingLimit+100)
    samples=[]
   }
  }
  if($('stats'))$('stats').textContent=(world.count+api.geometry())+' triangles · '+w+'×'+h+' · '+round(cost)+' ms · '+[cam.x,cam.y,cam.z].map(round).join(', ')
 }
 const round=Math.round
 function tick(now){
  let dt=clamp((now-last)*.001,.001,.115);last=now
  if(!document.hidden&&!document.querySelector('dialog[open]')){
   action(now,dt);time=now*.001
   let moving=now-moveTime<110
   if(wake||(!moving&&!detail)){
    paint(moving);wake=0;detail=+!moving;update(true);lastRipple=now
   }else if(gpu&&!reduced.matches&&now-lastRipple>=[94,66,41,32][quality]){
    paint(false);lastRipple=now
   }else if(!gpu&&stillMotion&&detail&&now-lastRipple>idleInterval&&!reduced.matches){
    const start=performance.now()
    api.ripple(time);g.putImageData(buffer,0,0)
    lastRipple=performance.now();idleInterval=clamp((lastRipple-start)*.85,44,350)
   }
   air?.(cam,focal,time,light,detail||!moving)
  }
  requestAnimationFrame(tick)
 }
 const state={geo,cam,world,keys,stick,control,jump,disturb,manual,stop,travel,visitRoom,
  get area(){return area},
  toggleArea(){jump(idx,true,false,!area)},
  get info(){return info},get quality(){return quality},
  setQuality(q){
   if(!Number.isInteger(q)||q<0||q>3)return
   quality=q;frames=[];scaleGPU=.86
   try{localStorage.setItem('simrol-quality',String(q))}catch{}
   disturb();update()
  },
  get idx(){return idx},get light(){return light},get mode(){return mode},get tour(){return tour},
  lighting(id){light=id;bake();disturb();update()},
  play(){tour=!tour;if(tour){mode='fly';jump(idx+1,true,true)}update()},
  look(dx,dy){manual();cam.yaw+=dx;cam.pitch=clamp(cam.pitch+dy,-1.53,1.52)},
  zoom(delta){manual();targetFov=clamp(targetFov+delta,23,83)},
  listen(fn){update=fn;fn()},
 }
 const start=Number(query.get('place'))
 if(query.get('mode')==='walk'||query.get('mode')==='room')mode='walk'
 if(/^[0-2]$/.test(query.get('light')))light=Number(query.get('light'))
 jump(Number.isInteger(start)&&start>=0&&start<places.length?start:0,false,false,query.get('mode')==='area')
 if(query.get('mode')==='room')visitRoom()
 time=performance.now()*.001;paint(false)
 if(gpu){
  canvas.addEventListener('webglcontextlost',recover,{once:true})
  const err=gpu.gl.getError()
  if(err){console.warn('WebGL error',err);recover()}
 }
 detail=1;wake=0;lastRipple=performance.now()
 window.simrol=state
 requestAnimationFrame(tick)
 return state
}
