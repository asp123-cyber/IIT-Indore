import {grandstandStep,seatHeight,seatFloor} from './athletics.js'
import {transport} from './transport.js'
import {lectureY,lectureStep,lectureSurface,lectureView} from './lecture.js'
import {seminarViews} from './seminar.js'
import {nalandaStep,nalandaViews} from './nalanda.js'
import {academicSites,levelY,bays,podStep,stairCentre} from './academic.js'
import {libraryDisplay,libraryY,libraryStep,inLibrary,libraryRooms,libraryPose} from './library.js'
import {isSuite,suiteFloors,suiteY,suiteStairHeight,suitePose} from './suites.js'
import {fresco,lrc,vsb,vsbLounge,rise,wingEnd} from './layout.js'
import {vsbPose,vsbFloor,stairHeight,lifts,stairs,inOpenView} from './vsb.js'
import {sportsViews} from './sports.js'
import {suiteFloor,mph,messSite,deckHeight,arcadeLevel,halls,residenceAt,walkLevel,inRoom,areaPose,shadePose,cafes,row} from './layout.js'
import {accelerate} from './gpu.js'
import {drift} from './air.js'
import {build,clamp,smooth} from './world.js'
import {textures} from './materials.js'
import {places,anchors,firstCafe} from './places.js'
const $=id=>document.getElementById(id)
const {sin,cos,hypot,atan2,abs,max,min,PI}=Math
export async function boot(){
 const buildId=document.querySelector('meta[name=simrol-build]')?.content||'simrol20'
 const version=window.campusAssets?'':'?v='+buildId
 async function coreAsset(name,parse){
  for(let attempt=0;attempt<2;attempt++){
   const controller=new AbortController()
   const timer=setTimeout(()=>controller.abort(),15000)
   try{
    const response=await (window.inlineAsset?window.inlineAsset(name):fetch(name+version,{
     signal:controller.signal,cache:attempt?'reload':'default'
    }))
    if(!response.ok||Number(response.headers.get('content-length'))>4194304)throw Error('Invalid asset: '+name)
    const bytes=await response.arrayBuffer()
    if(!bytes.byteLength||bytes.byteLength>4194304)throw Error('Invalid length: '+name)
    return parse?await parse(bytes):bytes
   }catch(error){if(attempt||window.inlineAsset)throw error}
   finally{clearTimeout(timer)}
  }
 }
 let [wasm,geo,dem]=await Promise.all([
  coreAsset('render.wasm',bytes=>WebAssembly.instantiate(bytes,{})),
  coreAsset('campus.json',bytes=>JSON.parse(new TextDecoder().decode(bytes))),
  coreAsset('terrain.bin')])
 let api=wasm.instance.exports,canvas=$('view'),g,gpu,info={},quality=2,scaleGPU=1,frames=[],then=0
 await textures(api)
 const query=new URLSearchParams(location.search)
 for(const key of ['place','room','floor','sport','light','quality']){
  const value=query.get(key)
  if(value!==null&&!/^-?\d{1,5}$/.test(value))query.delete(key)
 }
 for(const key of ['zone','view','mode','pod','renderer','environment']){
  if(query.has(key)&&!/^[A-Za-z0-9_-]{1,48}$/.test(query.get(key)))query.delete(key)
 }
 const inGame=query.get('mode')==='survival'||(!location.search&&!!$('gameTrack'))
 const [actorData,actors,game]=inGame?await Promise.all([
  coreAsset('actors.bin'),import('./actors.js'),import('./survival.js')
 ]):[]
 let style=inGame?'zombie':'normal'
 if(inGame)try{style=localStorage.getItem('simrol-survival-style')||style}catch{}
 let environment=(query.get('environment')||style)==='zombie'?'zombie':'normal'
 const world=build(api,geo,new Int16Array(dem),actorData,actors?.actorRig)
 let match
 try{
  const saved=query.get('quality')??localStorage.getItem('simrol-quality')
  if(saved!==null&&/^[0-3]$/.test(saved))quality=Number(saved)
 }catch{}
 async function makeRenderer(candidate){
   const sheet=new Image()
   sheet.src=window.campusAssets?'data:image/jpeg;base64,'+window.campusAssets['surfaces.jpg']:'media/surfaces.jpg'
   let surfaces
   try{
    await sheet.decode()
    const atlas=document.createElement('canvas')
    atlas.width=2048;atlas.height=512
    surfaces=atlas.getContext('2d',{willReadFrequently:true})
    surfaces.drawImage(sheet,0,0)
    if(inGame){
     try{
      const r=await (window.inlineAsset?window.inlineAsset('ground.webp'):window.fetch('media/cast/ground.webp'))
      const detail=await createImageBitmap(await r.blob())
      surfaces.micro=detail
     }catch{console.warn('Using standard pavement material')}
    }
   }catch{console.warn('Using generated surface maps')}
   return accelerate(candidate,api,world,inGame&&query.get('renderer')!=='webgl',surfaces)
 }
 // Probe on a separate canvas so unsupported drivers leave a clean 2D context.
 if(query.get('renderer')!=='wasm'){
  const candidate=canvas.cloneNode()
  try{
   gpu=await makeRenderer(candidate)
   canvas.replaceWith(candidate);canvas=candidate
  }catch(e){console.warn('Using software rendering',e.message)}
 }
 // Keep automatic GPU recovery local to this load. A manual refresh
 // should probe WebGL again. Respect explicit renderer overrides.
 if(query.get('recovery')==='1'){
  const u=new URL(location.href)
  u.searchParams.delete('recovery');u.searchParams.delete('renderer')
  history.replaceState(history.state,'',u)
 }
 if(!gpu)g=canvas.getContext('2d',{alpha:false})
 let cam={x:0,y:0,z:0,yaw:0,pitch:0},mode='fly',idx=0,light=1,time=0,fov=54,targetFov=54
 let nearCenter=[140,-110],origin=[140,-110],transition=null,last=0,wake=1,moveTime=0,detail=0,tour=false,wait=0
 let update=()=>{}
 let keys=new Set(),stick={x:0,y:0}
 const bake=()=>{nearCenter=origin=[cam.x,cam.z];if(!gpu)api.bake(world.count,...origin,light)}
 let deck=0,area=false,feature=''
 function frameView([x,y,z,X,Y,Z],angle){
  rides.reset()
  transition=null;area=false;tour=false;keys.clear()
  Object.assign(cam,{x,y,z,yaw:atan2(Z-z,X-x),pitch:atan2(Y-y,hypot(Z-z,X-x))})
  fov=targetFov=angle;bake();disturb();update()
 }
 let vsbLevel=0,suiteLevel=0,libraryLevel=0
 const displayLibrary=libraryDisplay(api,world.ranges,gpu?.refreshLibrary)
 let libraryView='',orbit
 function closeInspection(){
  if(!libraryView)return
  libraryView='';orbit=null;displayLibrary('',0)
 }
 function rotateLibrary(dx,dy){
  orbit.a-=dx;orbit.b=clamp(orbit.b+dy,.08,1.56)
  const {a,b,r,h}=orbit
  const [x,y,z]=lrc.point(sin(a)*cos(b)*r,h+sin(b)*r,cos(a)*cos(b)*r-2)
  const [u,v]=lrc.at(0,-2)
  Object.assign(cam,{x,y,z,yaw:atan2(v-z,u-x),pitch:-b})
  disturb()
 }
 function inspectLibrary(view,n=libraryLevel){
  rides.reset()
  if(!['isolate','section','open','explode','orbit'].includes(view))return visitLibrary(n)
  sport=-1;idx=1;deck=0;vsbLevel=suiteLevel=0;feature='';mode='fly'
  libraryLevel=n;libraryView=view;transition=null;area=false;tour=false;keys.clear()
  displayLibrary(view,n)
  const [h,r,b,a]={
   isolate:[libraryY(n),44,1.24,.13],section:[10,53,.27,.13],
   open:[15,49,1.11,-.27],explode:[24,69,.45,.41],orbit:[10,66,.36,.53]
  }[view]
  orbit={h,r,a,b}
  fov=targetFov=innerWidth<innerHeight?84:65
  rotateLibrary(0,0);bake();update()
 }
 function visitLibrary(n,where){
  if(!Number.isInteger(n)||!libraryRooms[n])return
  closeInspection()
  if(where==='entry')n=0
  const [u,v]=lrc.inverse(cam.x,cam.z)
  if(!where&&mode==='walk'&&abs(abs(u)-4.42)<1.7&&v>8&&v<11.8)where=u>0?'liftR':'liftL'
  if(![...libraryRooms[n],'entry','left','right','liftL','liftR'].includes(where))where=libraryRooms[n][0]
  deck=0;feature='';mode='walk';sport=-1;idx=1;vsbLevel=0;suiteLevel=0;libraryLevel=n
  frameView(libraryPose(n,where),where==='atrium'?79:74)
 }
 function visitVSB(level,where){
  if(!Number.isInteger(level)||level<0||level>6)return
  if(!where){
   const [a,b]=vsb.site.inverse(cam.x,cam.z)
   const near=(items,r)=>items.findIndex(([x,z])=>hypot(x-a,z-b)<r)
   const l=near(lifts,2.4),t=near(stairs,2.7)
   where=inOpenView(a,b)?(a<0?'westView':'view'):l>=0?'L'+(l+1):t>=0?'S'+(t+1):'middle'
  }
  if(where==='entry'||where==='mess'||where==='lobby')level=0
  if(where==='common')level=1
  const [a,b,c,d]=vsbPose(level,where)
  deck=0;feature='';mode='walk';sport=-1;idx=24;vsbLevel=level;suiteLevel=0
  const y=where==='entry'?1.81:2.32+level*rise
  const tilt=where.startsWith('S')?(level===6?-.31:.065):where==='entry'?.13:where.startsWith('L')?.14:where.startsWith('R')?.035:where==='common'?-.115:(where==='view'||where==='westView')?-.138:-.075
  const dest=vsb.site.point(c,y+Math.tan(tilt)*hypot(c-a,d-b),d)
  frameView([...vsb.site.point(a,y,b),...dest],where.startsWith('W')?92:where.startsWith('R')?82:76)
 }
 function visitSuite(level,where,target=idx){
  const h=residenceAt(isSuite(target)?target:27)
  if(!h||!Number.isInteger(level)||level<0||level>=suiteFloors(h))return
  if(!where){
   const [a,b]=h.site.inverse(cam.x,cam.z)
   const near=(items,r)=>items.findIndex(([x,z])=>hypot(x-a,z-b)<r)
   const p=h.plan,l=near(p.lifts,2.5),t=near(p.stairs,2.8)
   const unit=p.units.find(([,x,z,r])=>{
    const depth=r?Math.sign(r)*(a-x):z-b
    return depth>=-1.4&&depth<=11.6&&abs(r?b-z:a-x)<6
   })
   where=l>=0?'L'+(l+1):t>=0?'S'+(t+1):unit?'U'+unit[0]:
         abs(a)>=p.inner?(a<0?'left':'right'):b<=p.bridge?'rear':'common'
  }
  if(where==='entry')level=0
  const [a,b,c,d]=suitePose(level,where,h)
  deck=0;feature='';mode='walk';sport=-1;idx=h.index;vsbLevel=0;suiteLevel=level
  const y=where==='entry'?1.81:suiteY(level)+1.68
  const tilt=where.startsWith('S')?(level===suiteFloors(h)-1?-.28:.06):where==='entry'?.11:where.startsWith('L')?.12:where.startsWith('U')?.035:-.04
  const dest=h.site.point(c,y+Math.tan(tilt)*hypot(c-a,d-b),d)
  frameView([...h.site.point(a,y,b),...dest],where.startsWith('U')?84:76)
 }
 let sport=-1
 function visitSport(n){
  if(!sportsViews[n])return
  vsbLevel=0;suiteLevel=0;deck=0;feature='';mode='walk';sport=n
  idx=sportsViews[n].place;academicIndex=-1
  const [x,z,X,Y,Z]=sportsViews[n].p
  frameView([x,sportsViews[n].eye??world.floor(x,z)+(n===10?.87:1.68),z,X,Y,Z],72)
 }
 const campuses=academicSites(geo)
 let academicIndex=-1,academicFloor=0
 function xInAcademic(){
  if(cam.x<295||cam.x>480||cam.z< -165||cam.z>100)return false
  academicIndex=campuses.findIndex(q=>{
   const [u,v]=q.inverse(cam.x,cam.z)
   return q.lecture?lectureSurface(cam.x,cam.z)!=null:abs(u)<q.w/2&&abs(v)<q.d/2
  })
  return academicIndex>=0
 }
 function visitVenue(index,zone){
  const views=index===6?seminarViews:nalandaViews
  if(!Object.hasOwn(views,zone))return
  const view=views[zone]
  closeInspection();sport=academicIndex=-1;feature=''
  academicFloor=libraryLevel=deck=vsbLevel=suiteLevel=0
  idx=index;mode='walk'
  frameView(view,zone==='balcony'?84:zone==='keyboard'?66:76)
 }
 function visitAcademic(i,n=0,room=-1){
  const q=campuses[i]
  if(!q||!Number.isInteger(n)||n<0||n>(q.lecture?3:2))return
  closeInspection();libraryLevel=deck=vsbLevel=suiteLevel=0
  sport=-1;feature='';mode='walk';idx=q.lecture?4:3
  academicIndex=i;academicFloor=n
  if(q.lecture){
   if(room===-3&&!n){academicIndex=-1;return frameView([360.5,1.84,111.13,363.81,.97,108.1],78)}
   if(room===-2&&!n)return frameView([384,1.84,111,384,4.3,98],76)
   return frameView(lectureView(n,room),79)
  }
  const y=levelY(n)+1.68,b=bays(q,n)[room]
  const p=q.point
  if(room===9){
   const x=stairCentre(q)+(n===2?1.3:-1.3)
   frameView([...p(x,y,1.3),...p(x,y+(n===2?-2:.48),-6)],79)
  }
  else if(b)frameView([...p(b.x,y,b.side*3.05),...p(b.x,y-.39,b.side*6)],80)
  else if(room===8)frameView([...p(-q.w/2+6.5,y,0),...p(-q.w/2+3,y,0)],73)
  else frameView([...p(1,y,0),...p(-12,y-.5,0)],78)
 }
 function visitDining(n){
  sport=-1;vsbLevel=0;suiteLevel=0
  idx=n>=3?firstCafe+7:7
  feature='';mode='walk';deck=n<3?n:0
  if(n===5){idx=7;feature='mph';return frameView([...mph.point(4,1.8,25),...mph.point(-2,4,11)],80)}
  const p=messSite.point,y=1.85+deck*deckHeight
  if(n===4)frameView([...p(-37.4,6.62,26),...p(-31,5.9,12)],72)
  else if(n===3)frameView([...p(-32,2,40),...p(-32,2,15)],80)
  else if(n===0)frameView([...p(0,y,32),...p(0,1.75,21)],70)
  else frameView([...p(5.4,y,19),...p(-3,y-.62,-4)],68)
 }
 function showFeature(type){
  const court=residenceAt(idx)?.court
  if(type==='court'&&!court)return
  if(feature===type){jump(idx,false);return}
  vsbLevel=0;suiteLevel=0;feature=type;mode='fly'
  if(type==='court'){
   const small=idx===22,short=idx===10
   frameView([...court.point(small?4.4:short?4.9:6.1,small?10:8,small?8.8:11.6),...court.point(0,0,0)],innerWidth<innerHeight?82:68)
  }else frameView(shadePose,innerWidth<innerHeight?85:54)
 }
 // Pin the camera to the actual table or running deck while the game overlay is open.
 function station(table){
  const h=residenceAt(idx)
  if(!inRoom(h,cam))return
  const before={...cam},angle=fov,oldFeature=feature
  const local=table?[-5.4-2.49*cos(.1),-8.12-2.49*sin(.1)]:[5.52-.46*sin(.24),(h.plan?-7.93:-9.27)+.46*cos(.24)]
  const [x,z]=(h===vsb?vsbLounge:h.door).at(...local)
  const y=(table?2.35:2.55)+(h===vsb?vsbLevel*rise:suiteLevel?suiteY(suiteLevel)-.64:0),a=h.door.a+(table?.1:.24-PI/2)
  feature=''
  frameView([x,y,z,x+cos(a),y+Math.tan(table?-.384:-.36),z+sin(a)],table?60:68)
  const redraw=()=>{paint(false);wake=0;detail=1}
  redraw()
  return {redraw,restore(){
   feature=oldFeature;Object.assign(cam,before);fov=targetFov=angle
   bake();disturb();update()
  }}
 }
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
   rides.reset()
   if(academicIndex>=0)animate=false
   academicIndex=-1;academicFloor=0
   feature=''
   sport=-1
   if(libraryView||libraryLevel||vsbLevel||suiteLevel)animate=false
   closeInspection()
   libraryLevel=0
   vsbLevel=0;suiteLevel=0
   if(deck||inRoom(residenceAt(idx),cam))animate=false
   deck=0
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
  rides.reset()
  if(libraryView)return m==='walk'?visitLibrary(libraryLevel):jump(1,false)
  const court=residenceAt(idx)?.court
  if(feature==='court'&&m==='walk'&&court){
   mode='walk';feature=''
   const z=idx===22?8.35:10.4
   frameView([...court.point(0,1.81,z),...court.point(0,1,0)],63)
   return
  }
  if(feature==='shade'&&m==='walk'){
   mode=m;feature=''
   frameView([...row.point(45,1.82,22.7),...row.point(65,1.65,22.7)],65)
   return
  }
  if(m===mode&&!transition)return
  stop()
  if(m==='fly'){
   mode=m
   if(academicIndex>=0||idx===1||idx===5||idx===6||vsbLevel||suiteLevel||sport>=0||deck||idx===7||idx===firstCafe+7||inRoom(residenceAt(idx),cam))return jump(idx,false)
   const b={...cam,y:max(cam.y+14,world.ceiling(cam.x,cam.z)+4),pitch:-.21}
   if(reduced.matches)Object.assign(cam,b)
   else transition={a:{...cam},b,t:performance.now(),duration:700,lift:0}
  }else{
   mode=m
   let x=cam.x,z=cam.z
   if(idx===3||idx===4)return visitAcademic(idx===4?5:0,0,idx===4?-2:-1)
   if(idx===5||idx===6)return visitVenue(idx,'entry')
   if(idx===1)return visitLibrary(0,'entry')
   if(idx===11)return visitSport(0)
   if(idx===24)return visitVSB(0,'entry')
   if(isSuite(idx))return visitSuite(0,'entry',idx)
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
  feature='';stop();keys.clear();mode='walk'
  if(h===vsb)return visitVSB(1,inRoom(h,cam)?"entry":"common")
  if(h.plan&&suiteLevel)return visitSuite(suiteLevel,inRoom(h,cam)?"entry":"common",idx)
  if(inRoom(h,cam))jump(idx,false)
  else{
   const [x,z]=h.door.at(-1.1,-10.3)
   Object.assign(cam,{x,z,y:world.floor(x,z)+1.68,yaw:h.door.a+atan2(6.8,2.1),pitch:-.115})
   fov=targetFov=73;bake();disturb();update()
  }
 }
 let leapTime=0,leapHeight=0
 function leap(){
  if(mode==='walk'&&!tour&&!transition&&!orbit&&!leapTime&&(!rides.stage||rides.stage==='near')){
   leapTime=.001;disturb()
  }
 }
 function walkTo(x,z){
  if(cam.y-1.68<world.ground(cam.x,cam.z)+1.3&&!world.pathClear(x,z,leapHeight,cam))return
  const seated=(sport===11||sport===12)&&cam.y===seatHeight
  const terrace=grandstandStep(x,z,seated?seatFloor:cam.y-1.68)
  if(terrace!==undefined){
   if(terrace!==null){cam.x=x;cam.z=z;cam.y=terrace+1.68}
   return
  }
  const surface=lectureSurface(x,z)
  if(academicIndex===5||surface!=null){
   if(surface==null){
    if(academicFloor)return
    academicIndex=-1;update()
   }else{
    const old=cam.y-1.68,step=lectureStep(x,z,old)
    const y=step??(academicFloor?lectureY(academicFloor):surface)
    if(step===null||abs(y-old)>.29||!world.clear(x,z,academicFloor))return
    cam.x=x;cam.z=z;cam.y=y+1.68
    const next=Math.round((y-lectureY(0))/4.14)
    if(academicIndex!==5||academicFloor!==next){
     academicIndex=5;idx=4;academicFloor=next;update()
    }
    return
   }
  }
  if(academicIndex>=0){
   const q=campuses[academicIndex],[u,v]=q.inverse(x,z)
   const prev=cam.y-1.68,step=podStep(q,u,v,prev)
   if(step===null||!world.clear(x,z,academicFloor))return
   if(step!==undefined){
    cam.x=x;cam.z=z;cam.y=step+1.68
    const next=Math.round((step-.18)/4.14)
    if(next!==academicFloor){academicFloor=next;update()}
    return
   }
   if(Math.abs(prev-levelY(academicFloor))>.28)return
   if(abs(u)<q.w/2&&abs(v)<q.d/2){
    cam.x=x;cam.z=z;cam.y=levelY(academicFloor)+1.68;return
   }
   if(academicFloor)return
   academicIndex=-1;update()
  }
  const auditorium=nalandaStep(x,z,cam.y-1.68,world.keyboards)
  if(auditorium!==undefined){
   if(auditorium===null||abs(auditorium+1.68-cam.y)>.4||!world.clear(x,z))return
   cam.x=x;cam.z=z;cam.y=auditorium+1.68;return
  }
  if(libraryLevel||abs(x-lrc.x)<31&&abs(z-lrc.z)<29){
   const [u,v]=lrc.inverse(x,z),indoor=inLibrary(u,v)
   if(libraryLevel&&!indoor)return
   if(indoor){
    const old=cam.y-1.68,height=libraryStep(u,v,old)
    if(height===null)return
    const y=height??libraryY(libraryLevel)
    if(abs(y-old)>.35||!world.clear(x,z,libraryLevel))return
    const next=clamp(Math.round((y-libraryY(0))/(libraryY(1)-libraryY(0))),0,4)
    cam.x=x;cam.z=z;cam.y=y+1.68
    if(next!==libraryLevel){libraryLevel=next;update()}
    return
   }
  }
  const [a,b]=vsb.site.inverse(x,z)
  if(vsbLevel||abs(a)<34&&abs(b)<wingEnd+1){
   const old=cam.y-1.68
   const stair=stairHeight(a,b,old)
   if(stair===null)return
   if(stair!==undefined){
    vsbLevel=clamp(Math.round((stair-.64)/rise),0,6)
    cam.x=x;cam.z=z;cam.y=stair+1.68
    return
   }
   if(vsbLevel&&!vsbFloor(a,b,vsbLevel))return
   if(abs(old-.64-vsbLevel*rise)>.32&&old>.88)return
   if(!world.clear(x,z,vsbLevel))return
   cam.x=x;cam.z=z;cam.y=vsbLevel?2.32+vsbLevel*rise:world.floor(x,z)+1.68
   return
  }
  const sh=halls.find(h=>{
   if(!h.plan)return false
   const [u,v]=h.site.inverse(x,z)
   return suiteLevel?idx===h.index:abs(u)<h.w/2&&abs(v)<h.d/2
  })
  if(sh){
   const [u,v]=sh.site.inverse(x,z)
   const old=cam.y-1.68
   const stair=suiteStairHeight(u,v,old,sh)
   if(stair===null)return
   if(stair!==undefined){
    const lv=stair<4.25?(stair-.64)/3.61:1+(stair-4.25)/3.26
    suiteLevel=clamp(Math.round(lv),0,suiteFloors(sh)-1)
    cam.x=x;cam.z=z;cam.y=stair+1.68
    return
   }
   if(suiteLevel&&!suiteFloor(u,v,suiteLevel,sh))return
   if(abs(old-suiteY(suiteLevel))>.36&&old>.88)return
   if(!world.clear(x,z,suiteLevel))return
   cam.x=x;cam.z=z;cam.y=suiteLevel?suiteY(suiteLevel)+1.68:world.floor(x,z)+1.68
   return
  }
  const [u,v]=messSite.inverse(x,z)
  if(deck&&(abs(u)>23.85||v< -35||v>33.12))return
  const level=deck?undefined:arcadeLevel(u,v,cam.y-1.68)
  if(level===null||(level===undefined&&!world.clear(x,z)))return
  cam.x=x;cam.z=z;cam.y=(level??world.floor(x,z)+deck*deckHeight)+1.68
 }
 function travel(dx,dz,dh){
  if(mode==='walk'){
   if(!dx&&!dz)return
   const n=Math.ceil(hypot(dx,dz)/.23)||1
   for(let j=0;j<n;j++){
    walkTo(cam.x+dx/n,cam.z)
    walkTo(cam.x,cam.z+dz/n)
   }
  }else {
   let x=cam.x+dx,z=cam.z+dz
   if(world.ceiling(x,z)<cam.y-1.3){cam.x=x;cam.z=z}
   cam.y=clamp(cam.y+dh,max(world.ground(cam.x,cam.z)+2,world.ceiling(cam.x,cam.z)+1.6),1050)
  }
  cam.x=clamp(cam.x,-865,1620);cam.z=clamp(cam.z,-857,1190)
 }
 function refresh(owner){
   if(gpu)gpu.refreshMoving(owner)
   else{
    const parts=owner.parts||owner.stops.flatMap(stop=>stop.panels)
    api.moved(parts[0].begin/20,parts.at(-1).end/20)
   }
 }
 const rides=transport({world,cam,keys,stick,disturb,refresh,zoom:value=>{fov=targetFov=value},
  arrive({bank,n}){
   idx=bank.place;feature='';sport=-1
   academicIndex=idx===4?5:bank.pod
   academicFloor=academicIndex>=0?n:0
   libraryLevel=idx===1?n:0;deck=idx===7?n:0
   vsbLevel=idx===24?n:0;suiteLevel=isSuite(idx)?n:0
   bake();disturb();update()
  }
 })
 const action=(now,dt)=>{
  if(match){
   match.advance(dt)
   const goal=match.game.aim?(match.game.weapon?.kind==='rapid'?39:match.game.weapon?.capacity?46:58):match.game.running?70:58
   fov+=reduced.matches?goal-fov:(goal-fov)*(1-Math.exp(-14*dt))
   return
  }
  if(leapTime){
   leapTime+=dt
   if(leapTime>=.76||mode!=='walk'||transition||tour||orbit||(rides.stage&&rides.stage!=='near'))leapTime=0
   const phase=leapTime/.76
   leapHeight=3.8*phase*(1-phase)
   disturb()
  }
  if(rides.advance(dt,mode==='walk'&&!tour&&!transition&&!orbit))return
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
  if(orbit){
   if(keys.size||stick.x||stick.y){
    const held=(a,b)=>Number(keys.has(a)||keys.has(b))
    rotateLibrary(dt*(held('KeyD','ArrowRight')-held('KeyA','ArrowLeft')+stick.x),
     dt*(held('KeyW','ArrowUp')-held('KeyS','ArrowDown')-stick.y))
   }
   return
  }
  if(keys.size||stick.x||stick.y){
   manual()
   const k=(a,b)=>(keys.has(a)?1:0)-(keys.has(b)?1:0)
   cam.yaw+=k('ArrowRight','ArrowLeft')*dt*1.48;cam.pitch=clamp(cam.pitch+k('ArrowUp','ArrowDown')*dt*1.3,-1.53,1.51)
   let step=dt*(mode==='walk'?(walkLevel(cam.x,cam.z)===.64?2.1:4.6):19+cam.y*.33)*(keys.has('ShiftLeft')||keys.has('ShiftRight')?2.5:1)
   let f=k('KeyW','KeyS')-stick.y,r=k('KeyD','KeyA')+stick.x
   travel(step*(f*cos(cam.yaw)-r*sin(cam.yaw)),step*(f*sin(cam.yaw)+r*cos(cam.yaw)),step*k('KeyE','KeyQ'))
   const [vx,vz]=vsb.site.inverse(cam.x,cam.z)
   const hall=mode==='walk'&&(vsbFloor(vx,vz,vsbLevel)?vsb:halls.find(h=>(h.plan&&suiteFloor(...h.site.inverse(cam.x,cam.z),suiteLevel,h))||inRoom(h,cam)))
   if(mode==='walk'&&academicIndex>=0)return
   if(mode==='walk'&&xInAcademic()){
    idx=academicIndex===5?4:3;academicFloor=0;update();return
   }
   if(mode==='walk'&&inLibrary(...lrc.inverse(cam.x,cam.z))){
    if(idx!==1){idx=1;update()}
   }else if(hall){
    if(idx!==hall.index){idx=hall.index;update()}
   }else if(mode==='walk'&&world.inSeminar(cam.x,cam.z)){
    if(idx!==6){idx=6;update()}
   }else if(mode==='walk'&&cam.x>446&&cam.x<489&&cam.z>135&&cam.z<165){
    // The forecourt lies closer to the Seminar Hall pin than Nalanda's centre.
    if(idx!==5){idx=5;update()}
   }else if(hypot(cam.x-anchors[idx][0],cam.z-anchors[idx][1])>65){
    let nearest=idx,best=105
    places.forEach((p,i)=>{if(i===21)return;let d=hypot(anchors[i][0]-cam.x,anchors[i][1]-cam.z);if(d<best){nearest=i;best=d}})
    if(nearest!==idx){sport=-1;area=false;feature='';idx=nearest;update()}
   }
  }
 }
 const air=gpu||inGame?null:drift(canvas,api),reduced=matchMedia('(prefers-reduced-motion: reduce)')
 reduced.addEventListener('change',disturb)
 let recovering=false,frameErrors=0
 // A JS draw error is not a lost WebGL context. Keep the match and the
 // renderer alive, retry transient failures, pause on a repeated fault.
 function renderFailure(error){
  if(!match){recover();return}
  if(gpu.gl.isContextLost())return
  const gl=gpu.gl
  gl.depthRange(0,1);gl.depthMask(true);gl.disable(gl.BLEND)
  gl.disable(gl.POLYGON_OFFSET_FILL);gl.bindVertexArray(null)
  if(++frameErrors===1)console.error('Survival draw failed',error)
  if(frameErrors>=3){
   frameErrors=0
   match.suspend('Rendering paused. Resume to retry this match.')
  }
 }
 async function restoreMatch(){
  if(!recovering)return
  try{
   const next=await makeRenderer(canvas)
   const {createCast}=await import('./cast.js')
   const cast=await createCast(next.gl,version)
   gpu=next;world.cast=cast
   match.redraw()
   frameErrors=0;recovering=false
   match.suspend('Graphics restored. Resume your match.')
   disturb()
  }catch(error){
   console.error('WebGL restore failed',error)
   match.suspend('Graphics unavailable. Reload to restart.',true)
  }
 }
 function recover(){
  if(recovering)return
  recovering=true
  const url=new URL(location.href)
  if(idx===1&&mode==='walk')url.searchParams.set('floor',libraryLevel)
  url.searchParams.set('renderer','wasm');url.searchParams.set('recovery','1');url.searchParams.set('place',idx)
  url.searchParams.set('mode',inGame?'survival':area?'area':inRoom(residenceAt(idx),cam)?'room':mode);url.searchParams.set('light',light)
  location.replace(url)
 }
 const actorStart=inGame?world.movers.find(m=>m.owner.actor).begin/20:0
 if(!gpu&&inGame)api.actorLayer(actorStart)
 let samples=[],movingLimit=inGame?560:732,lastRipple=0,buffer,stillMotion=false,focal=1,idleInterval=100
 let easeY=0,fastWindows=0
 // Change allocation only after sustained pressure. Do not repeatedly
 // reallocate all render targets around a single dropped frame.
 function adapt(frame){
  if(frame>250||frame<2){frames.length=0;return}
  frames.push(frame)
  if(frames.length<24)return
  const median=frames.sort((a,b)=>a-b)[12]
  frames.length=0
  fastWindows=median<19?fastWindows+1:0
  if(median>32)scaleGPU=max(.6,scaleGPU-(median>48?.16:.08))
  if(fastWindows===3){scaleGPU=min(1,scaleGPU+.08);fastWindows=0}
 }
 function paint(moving){
  let t=performance.now()
  const wide=[1080,1440,1920,2560][quality],tall=[760,960,1250,1600][quality]
  let scale=min(devicePixelRatio*(moving?1:1.26),(moving?movingLimit:min(1920,wide))/innerWidth,(moving?max(510,movingLimit*.68):min(1250,tall))/innerHeight)
  if(gpu){
   const frame=t-then;then=t
   if(moving&&info.moving)adapt(frame)
   scale=min(devicePixelRatio*[.85,1,1.15,1.42][quality],wide/innerWidth,tall/innerHeight)
   if(moving)scale*=scaleGPU
  }
  let w=max(2,2*Math.floor(innerWidth*scale*.5)),h=max(2,2*Math.floor(innerHeight*scale*.5))
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  if(!gpu&&hypot(cam.x-origin[0],cam.z-origin[1])>205&&(!moving||inGame))bake()
  else if(!gpu&&!moving&&hypot(cam.x-nearCenter[0],cam.z-nearCenter[1])>26){nearCenter=[cam.x,cam.z];api.contact(...nearCenter)}
  // Keep the lens tied to CSS pixels. Integer render-size rounding must
  // not move the horizon when switching resolution.
  const focus=focal=h*(innerWidth<innerHeight?max(innerWidth/innerHeight,.76):1)*.5/Math.tan(fov*PI/360)
  const visitor=match?.game.player||cam
  if(world.slideDoors(visitor.x,visitor.z)){
   if(gpu)gpu.refreshDoors()
   else if(inGame)api.actorLayer(actorStart)
  }
  const eye=easeY||leapHeight?{...cam,y:cam.y+easeY+leapHeight}:cam
  const d=hypot(cam.x-115,cam.z+113,cam.y)
  const ahead=cos(cam.yaw)*(115-cam.x)+sin(cam.yaw)*(-113-cam.z)
  let reflects=d<(gpu?1530:706)&&(ahead> -56 || cam.pitch<-.73 || w/focus>2.3)
  // Indoors reuse the lake reflection pass for the polished floor on this storey.
  if(mode==='walk'&&(world.inFoyer(cam.x,cam.z)||(world.inSeminar(cam.x,cam.z)&&cam.y<1.85)))reflects=2
  if(idx===1&&mode==='walk'&&abs(cam.y-libraryY(libraryLevel)-1.68)<.02&&inLibrary(...lrc.inverse(cam.x,cam.z)))reflects=2
  if(mode==='walk'&&abs(cam.y-2.32-vsbLevel*rise)<.01&&vsbFloor(...vsb.site.inverse(cam.x,cam.z),vsbLevel))reflects=2
  if(match)reflects=false
  if(gpu){
   try{
    const result=gpu.frame(eye,quality,light,reduced.matches?0:time,focus,moving,reflects,environment==='zombie')
    frameErrors=0
    info={renderer:'WebGL2',quality,moving,...result}
   }catch(e){renderFailure(e)}
   return
  }
  api.frame(w,h,eye.x,eye.y,eye.z,cos(eye.yaw),sin(eye.yaw),cos(eye.pitch),sin(eye.pitch),focus,time,reflects,+moving)
  const data=new Uint8ClampedArray(api.memory.buffer,api.address(-3),w*h*4)
  buffer=new ImageData(data,w,h)
  g.putImageData(buffer,0,0);stillMotion=(d<180&&ahead>0)||api.geometry()>0
  info={renderer:'WASM',quality,moving,width:w,height:h,triangles:world.count+api.geometry()}
  let cost=performance.now()-t
  if(moving){
   samples.push(cost)
   if(samples.length>=(inGame?6:12)){
    const ms=samples.sort((a,b)=>a-b)[samples.length/2]
    if(ms>54)movingLimit=max(480,movingLimit-96)
    if(ms<26&&(!inGame||match.game.moving||match.game.riding))movingLimit=min(1280,movingLimit+96)
    samples=[]
   }
  }
  if($('stats'))$('stats').textContent=(world.count+api.geometry())+' triangles · '+w+'×'+h+' · '+round(cost)+' ms · '+[cam.x,cam.y,cam.z].map(round).join(', ')
 }
 const round=Math.round
 function tick(now){
  let dt=clamp((now-last)*.001,.001,inGame?.35:.115);last=now
  if(!recovering&&!document.hidden&&!document.querySelector('dialog[open]')&&(!match||match.game.status==='playing'||wake)){
   const oldY=cam.y,walking=mode==='walk'&&!transition&&!tour&&!orbit&&!reduced.matches
   action(now,dt);time=now*.001
   // Smooth only the rendered eye on steps. Keep floor tests, lift
   // landings and the collision body at the exact simulated height.
   const rise=oldY-cam.y
   if(inGame||!walking||abs(rise)>.44||(rides.stage&&rides.stage!=='near'))easeY=0
   else easeY=clamp(easeY+rise,-.23,.23)*Math.exp(-19*dt)
   if(easeY){
    if(abs(easeY)<.001)easeY=0
    wake=1
   }
   let moving=now-moveTime<(gpu?420:230)
   if(wake||(!moving&&!detail)){
    paint(moving);wake=0;detail=+!moving;update(true);lastRipple=now
   }else if(gpu&&!reduced.matches&&now-lastRipple>=[94,66,41,32][quality]){
    paint(moving);lastRipple=now
   }else if(!gpu&&stillMotion&&detail&&now-lastRipple>idleInterval&&!reduced.matches){
    const start=performance.now()
    api.ripple(time);g.putImageData(buffer,0,0)
    lastRipple=performance.now();idleInterval=clamp((lastRipple-start)*.85,44,350)
   }
   air?.(cam,focal,time,light,detail||!moving)
  }
  requestAnimationFrame(tick)
 }
 const state={leap,rides,visitVenue,visitAcademic,campuses,get academicIndex(){return academicIndex},get academicFloor(){return academicFloor},inspectLibrary,get libraryView(){return libraryView},visitLibrary,get libraryLevel(){return libraryLevel},visitVSB,get vsbLevel(){return vsbLevel},visitSuite,get suiteLevel(){return suiteLevel},visitSport,get sport(){return sport},visitDining,get deck(){return deck},geo,cam,world,station,showFeature,get feature(){return feature},keys,stick,control,jump,disturb,manual,stop,travel,visitRoom,
  get area(){return area},
  toggleArea(){jump(idx,true,false,!area)},
  get environment(){return environment},
  setEnvironment(name){
   environment=name==='zombie'?'zombie':'normal'
   if(inGame){
    try{localStorage.setItem('simrol-survival-style',environment)}catch{}
    if(query.has('environment')){
     const u=new URL(location.href);u.searchParams.set('environment',environment)
     history.replaceState(history.state,'',u)
    }
   }
   document.body.classList.toggle('stormFallback',!gpu&&environment==='zombie')
   disturb()
  },
  get info(){return info},get quality(){return quality},
  setQuality(q){
   if(!Number.isInteger(q)||q<0||q>3)return
   quality=q;frames=[];scaleGPU=1;fastWindows=0
   if(!inGame)try{localStorage.setItem('simrol-quality',String(q))}catch{}
   disturb();update()
  },
  get idx(){return idx},get light(){return light},get mode(){return mode},get tour(){return tour},
  lighting(id){light=id;bake();disturb();update()},
  play(){tour=!tour;if(tour){mode='fly';jump(idx+1,true,true)}update()},
  look(dx,dy){if(rides.look(dx,dy))return;manual();if(orbit)return rotateLibrary(dx,dy);cam.yaw+=dx;cam.pitch=clamp(cam.pitch+dy,-1.53,1.52)},
  zoom(delta){manual();targetFov=clamp(targetFov+delta,23,83)},
  listen(fn){update=fn;fn()},
 }
 const start=Number(query.get('place'))
 if(query.get('mode')==='walk'||query.get('mode')==='room')mode='walk'
 if(/^[0-2]$/.test(query.get('light')))light=Number(query.get('light'))
 jump(Number.isInteger(start)&&start>=0&&start<places.length?start:0,false,false,query.get('mode')==='area')
 const sceneMode=query.get('mode')
 if((idx===3||idx===4)&&(query.has('floor')||sceneMode==='walk'))
  visitAcademic(idx===4?5:Math.max(0,'ABCDE'.indexOf(query.get('pod')||'A')),Number(query.get('floor'))||0,Number(query.get('room')??(idx===4&&!query.has('floor')?-2:-1)))
 if((idx===5||idx===6)&&(sceneMode==='walk'||query.has('zone')))visitVenue(idx,query.get('zone')||'entry')
 if(idx===4&&query.get('zone')==='parking')visitAcademic(5,0,-3)
 if(idx===1&&query.has('floor'))visitLibrary(+query.get('floor'),query.get('zone'))
 if(idx===1&&query.has('view'))inspectLibrary(query.get('view'))
 if((idx>=11&&idx<=13)&&query.has('sport'))visitSport(Number(query.get('sport')))
 if(sceneMode==='dining'&&idx===7)visitDining(clamp(Math.trunc(Number(query.get('floor'))||0),0,5))
 if(sceneMode==='room')visitRoom()
 if(sceneMode==='walk'){
  const zone=query.get('zone')
  if(idx===1&&zone==='portico'&&!libraryLevel){
   const [x,z]=lrc.at(-.9,-35)
   frameView([x,world.floor(x,z)+1.68,z,...lrc.point(0,3,-22)],80)
  }
  if(cafes[idx-firstCafe]?.site===fresco){
   if(zone==='inside')frameView([...fresco.point(.1,2.18,-.56),...fresco.point(.53,1.72,-6.48)],76)
   if(zone==='fruit')frameView([...fresco.point(-8.61,1.82,.06),...fresco.point(-5.55,1.55,-2.45)],71)
  }
  if(idx===22&&zone==='lounge'){
   const {door}=residenceAt(idx)
   frameView([...door.point(-5.63,2.32,-3.46),...door.point(-8.26,1.96,-4.36)],78)
  }
 }
 if(idx===24&&sceneMode!=='room'&&query.has('floor'))visitVSB(+query.get('floor'),query.get('zone')||'middle')
 if(isSuite(idx)&&sceneMode!=='room'&&query.has('floor'))visitSuite(+query.get('floor'),query.get('zone')||'common',idx)
 if(sceneMode==='court'||(sceneMode==='shade'&&(idx===9||idx===29)))showFeature(sceneMode)

 if(inGame){
  if(gpu){
   try{
    const {createCast}=await import('./cast.js')
    world.cast=await createCast(gpu.gl,version)
   }catch(e){console.warn('Detailed actors unavailable, keeping the fallback rigs',e)}
  }
  mode='walk';idx=24;fov=targetFov=74
  match=game.survival(world,cam,keys,stick,refresh,disturb,state)
  state.match=match;bake()
 }
 time=performance.now()*.001
 if(inGame)info={renderer:gpu?'WebGL2':'WASM',quality}
 else paint(false)
 if(gpu){
  if(match){
   canvas.addEventListener('webglcontextlost',event=>{
    event.preventDefault()
    recovering=true
    match.suspend('Restoring graphics. Your match is paused.',true)
   })
   canvas.addEventListener('webglcontextrestored',restoreMatch)
  }else canvas.addEventListener('webglcontextlost',recover,{once:true})
  const err=gpu.gl.getError()
  if(err){console.warn('WebGL startup error',err);if(!match)recover()}
 }
 detail=1;wake=0;lastRipple=performance.now()
 document.body.classList.toggle('stormFallback',!gpu&&environment==='zombie')
 window.simrol=state
 requestAnimationFrame(tick)
 return state
}
