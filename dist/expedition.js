import {blocked,slide} from './contact.js'
// Survival shares the campus' floor profiles, lift panels and vehicle physics.
// Floor probes use the foot height before jumping, never the rendered camera.
import {academicSites,levelY,podStep} from './academic.js'
import {grandstandStep} from './athletics.js'
import {arcadeLevel,deckHeight,halls,lrc,messSite,rise,suiteFloor,vsb,wingEnd} from './layout.js'
import {lectureStep,lectureSurface,lectureY} from './lecture.js'
import {inLibrary,libraryStep,libraryY} from './library.js'
import {nalandaStep} from './nalanda.js'
import {suiteFloors,suiteStairHeight,suiteY} from './suites.js'
import {stairHeight,vsbFloor} from './vsb.js'
import {drive,moveCar,nearby,openDoors} from './mobility.js'
import {motor} from './engine.js'

const {PI,sin,cos,atan2,hypot,abs,round,min,max}=Math
const clamp=(x,l=-1,h=1)=>max(l,min(h,x))
const smooth=t=>t*t*(3-2*t)
const suites=halls.filter(h=>h.plan)
const views=['Chase','Wide','Cockpit']
const noStops=[]
const recovery=150

function walking(world,g){
 const pods=academicSites(world.geo).filter(p=>!p.lecture)
 // Keep sub-step height independent of jump, crouch and rendering offsets.
 let standing,fx,fz,feet
 function stand(x,z,y,level=0){
  standing=g.player
  standing.x=fx=x;standing.z=fz=z;standing.level=level;feet=y
 }
 function floor(p){
  return p===standing&&p.x===fx&&p.z===fz?feet:world.floor(p.x,p.z)
 }
 const probe={x:0,z:0,level:0}
 function step(x,z){
  const p=g.player,old=floor(p),n=p.level||0
  if(!n&&!world.pathClear(x,z,g.jump||0,p))return
  if(blocked(g,x,z,floor))return
  // These profiles include the guards and the turns on the two flights.
  // The ground collision map alone would seal the upper landings.
  const terrace=grandstandStep(x,z,old)
  if(terrace!==undefined){
   if(terrace!==null)stand(x,z,terrace)
   return
  }
  if(abs(x-vsb.site.x)<47&&abs(z-vsb.site.z)<47){
   const [u,v]=vsb.site.inverse(x,z)
   if(abs(u)<=34&&abs(v)<=wingEnd+1){
    const y=stairHeight(u,v,old)
    if(y===null)return
    if(y!==undefined)return stand(x,z,y,clamp(round((y-.64)/rise),0,6))
    if(n&&!vsbFloor(u,v,n)||old>.88&&abs(old-.64-n*rise)>.32)return
    return walk(n?.64+n*rise:world.floor(x,z),n)
   }
  }
  for(const h of suites){
   if(abs(x-h.site.x)>55||abs(z-h.site.z)>55)continue
   const [u,v]=h.site.inverse(x,z)
   if(abs(u)>h.w/2||abs(v)>h.d/2)continue
   const y=suiteStairHeight(u,v,old,h)
   if(y===null)return
   if(y!==undefined){
    const level=y<4.25?(y-.64)/3.61:1+(y-4.25)/3.26
    return stand(x,z,y,clamp(round(level),0,suiteFloors(h)-1))
   }
   if(n&&!suiteFloor(u,v,n,h)||old>.88&&abs(old-suiteY(n))>.36)return
   return walk(n?suiteY(n):world.floor(x,z),n)
  }
  const lecture=lectureSurface(x,z)
  if(lecture!=null){
   const stair=lectureStep(x,z,old),y=stair??(n?lectureY(n):lecture)
   if(stair===null||abs(y-old)>.29)return
   return walk(y,round((y-lectureY(0))/4.14))
  }
  for(const q of pods){
   if(abs(q.x-x)>q.w||abs(q.z-z)>q.d)continue
   const [u,v]=q.inverse(x,z)
   if(abs(u)>=q.w/2||abs(v)>=q.d/2)continue
   const stair=podStep(q,u,v,old),y=stair??levelY(n)
   if(stair===null||abs(y-old)>.28)return
   return walk(y,round((y-levelY(0))/4.14))
  }
  if(abs(x-lrc.x)<31&&abs(z-lrc.z)<29){
   const [u,v]=lrc.inverse(x,z)
   if(inLibrary(u,v)){
    const stair=libraryStep(u,v,old),y=stair??libraryY(n)
    if(stair===null||abs(y-old)>.35)return
    return walk(y,clamp(round((y-libraryY(0))/(libraryY(1)-libraryY(0))),0,4))
   }
  }
  if(n){
   const [u,v]=messSite.inverse(x,z)
   if(abs(u)<=23.85&&v>=-35&&v<=33.12)return walk(.17+n*deckHeight,n)
   return // never step straight off an upper floor
  }
  const hall=nalandaStep(x,z,old,world.keyboards)
  if(hall===null||hall!==undefined&&abs(hall-old)>.4)return
  const arcade=arcadeLevel(...messSite.inverse(x,z),old)
  if(arcade===null)return
  if(arcade!==undefined)return stand(x,z,arcade)
  walk(hall??world.floor(x,z),0)

  function walk(y,level){
   probe.x=x;probe.z=z;probe.level=level
   if(g.nav.clear(probe,true))stand(x,z,y,level)
  }
 }
 const goal={x:0,z:0}
 function move(dx,dz){
  const p=g.player,count=Math.ceil(hypot(dx,dz)/.13)
  for(let i=0;i<count;i++){
   slide(g,dx/count,dz/count,floor,goal)
   const x=p.x,z=p.z
   step(goal.x,goal.z)
   if(x===p.x&&z===p.z&&goal.x!==x&&goal.z!==z){
    step(goal.x,z);step(p.x,goal.z)
   }
  }
 }
 return {stand,move,floor}
}

export function expedition(world,g,refresh=()=>{}){
 const {stand,move,floor}=walking(world,g)
 const home=world.cars.map(c=>({pose:c.pose,y:c.y}))
 const numbers=new Map(world.elevators.map(b=>[b,b.stops.map(s=>s.n)]))
 const engine=motor(),candidates=[]
 let phase='',time=0,view=0,pan=0,tilt=0,lag=0,started=false
 let source,destination,arrival,exitPoint
 const updateCar=c=>{moveCar(c);refresh(c)}
 function pause(){engine.stop();started=false}
 function play(){
  engine.setVolume(g.effects??1)
  if(!started&&typeof window!=='undefined'){engine.start();started=true}
 }
 function door(stop,t){
  if(stop.open===t)return
  openDoors(stop,t);refresh(stop.bank)
 }
 function clearHints(){
  g.liftStops=noStops;g.vehiclePrompt=g.liftPrompt=''
 }
 function reset(){
  pause();clearHints()
  phase='';time=view=pan=tilt=lag=0
  source=destination=arrival=exitPoint=null
  g.vehicleView=views[view];g.riding=false;g.car=null
  for(const [i,c] of world.cars.entries()){
   const changed=c.pose!==home[i].pose||c.door||c.dent||c.steer||c.brakeLights
   Object.assign(c,home[i],{speed:0,steer:0,slip:0,roll:0,skid:false,brakeLights:false,
    stalled:false,dent:null,impact:0,parked:0,door:0,hp:100,splatter:0,splatRear:false,repairIn:0,used:false})
   if(changed)updateCar(c)
  }
  for(const bank of world.elevators)for(const stop of bank.stops)door(stop,0)
  if(world.tracks.reset())refresh(world.tracks.owner)
 }
 function damageCar(value){
  const c=g.car
  if(!c||!c.hp||value<=0)return
  c.hp=max(0,c.hp-value);c.repairIn=recovery
  if(!c.hp){
   c.stalled=true;c.speed=c.slip=0;c.skid=c.brakeLights=false
   world.tracks.breakLine();pause();updateCar(c)
   g.notify(g.repairs?'Disabled · use a repair kit':'Disabled · exit or wait for repair')
  }
 }
 g.damageCar=damageCar
 function repair(c){
  Object.assign(c,{hp:100,stalled:false,dent:null,impact:0,splatter:0,repairIn:0,parked:0})
  updateCar(c)
  if(c===g.car){
   g.sound('repair',c.pose);g.notify('Vehicle restored')
   play()
  }
 }
 function service(dt){
  for(const c of world.cars){
   if(c.splatter)c.splatter=max(0,c.splatter-dt/25)
   if(!c.repairIn)continue
   if(c.speed)c.repairIn=recovery
   else if((c.repairIn-=dt)<=0)repair(c)
  }
 }

 // Check the outside of the car only. Its own padded footprint is solid
 // for walkers, so a line test to the driver's seat would always fail.
 function accessible(c,p){
  const [u,v]=c.pose.inverse(p.x,p.z)
  const d=max(abs(u)/1.32,abs(v)/2.52)
  for(let t=1;t>1/d;t-=.045){
   const [x,z]=c.pose.at(u*t,v*t)
   if(!g.nav.clear({x,z}))return false
  }
  return true
 }
 function near(){
  const p=g.player
  const target=nearby(world,{x:p.x,z:p.z,y:floor(p)+1.68,yaw:p.yaw})
  if(target?.bank){
   if(target.n===p.level)return target
  }else if(target&&!p.level&&accessible(target,p))return target
 }
 function prompts(){
  clearHints()
  if(phase==='drive'){
   g.vehiclePrompt='Exit '+g.car.model
   if(g.repairs&&(g.car.hp<100||g.car.dent))g.liftPrompt='Repair vehicle'
  }else if(!phase){
   const t=near()
   if(t?.bank){
    g.liftStops=numbers.get(t.bank)
    g.liftPrompt='Use lift'
   }else if(t)g.vehiclePrompt='Enter '+t.model
  }
 }
 function landing(stop){
  for(const d of [2.15,1.8,1.45,1.15]){
   const [x,z]=stop.bank.site.at(0,d)
   if(g.nav.clear({x,z,level:stop.n}))return d
  }
 }
 function interact(n){
  if(phase==='drive'&&g.repairs&&(g.car.hp<100||g.car.dent)){
   g.repairs--;repair(g.car);prompts()
   return true
  }
  if(phase)return false
  source=near()
  if(!source?.bank)return false
  const {stops}=source.bank
  destination=stops[n??(source.n+1)%stops.length]
  if(!destination||destination===source)return false
  arrival=landing(destination)
  if(!arrival){g.notify('Landing blocked');return false}
  clearHints();phase='lift';time=0;g.riding=true
  return true
 }
 // Show both landings through the moving doors. Change floors only while
 // the doors are closed, since the original campus has fixed lift cabins.
 function lift(){
  const site=source.bank.site,ride=.5+.25*abs(destination.n-source.n)
  const depart=1.25,arrive=depart+ride
  const stop=time<arrive?source:destination
  const t=time<arrive?time:time-arrive
  const amount=smooth(clamp(min(t,depart-t)/.36,0,1))
  door(stop,amount)
  if(time>=depart)door(source,0)
  const v=-stop.depth*.67,going=stop===source
  const progress=smooth(clamp((t-.36)/.53,0,1))
  const depth=going?2+(v-2)*progress:v+(arrival-v)*progress
  const [x,z]=site.at(0,depth)
  stand(x,z,stop.y,stop.n)
  g.player.yaw=site.a-PI/2+(going?smooth(clamp((t-.68)/.47,0,1)):1)*PI
  g.player.pitch=-.1
  if(time>=arrive+depart){
   door(stop,0);phase='';g.riding=false
   g.notify(destination.n?'Floor '+destination.n:'Ground floor')
  }
 }
 const exits=[[-1.79,.45],[-1.4,.14],[1.58,.34],[0,-2.9],[0,2.9],[-2,1.94],[2,-1.94]]
 function exit(c){
  let fallback
  for(const pair of exits){
   const [x,z]=c.pose.at(...pair),p={x,z}
   if(!g.nav.clear(p)||!accessible(c,p)||floor(p)-world.ground(x,z)>.29)continue
   if(!g.enemies.some(e=>e.hp&&hypot(e.x-x,e.z-z)<1.05))return p
   fallback=p
  }
  return fallback
 }
 function vehicle(){
  if(phase==='drive'){
   const c=g.car
   exitPoint=exit(c)
   if(!exitPoint){g.notify('Move to a clear spot');return false}
   c.speed=c.slip=0;c.skid=c.brakeLights=false
   world.tracks.breakLine();pause()
   clearHints();phase='exit';time=0
   return true
  }
  if(phase)return false
  const c=near()
  if(!c||c.bank)return false
  clearHints();phase='enter';time=pan=tilt=lag=0
  g.car=c;g.riding=true
  if(!c.stalled)play()
  return true
 }
 function seat(c){
  stand(c.pose.x,c.pose.z,c.y+.115)
  g.player.yaw=c.pose.a+PI/2+pan
  g.player.pitch=0
 }
 function board(c){
  const enter=phase==='enter',t=min(1,time/.86)
  c.door=.93*sin(PI*smooth(t))
  updateCar(c)
  if(t>=.5){
   if(enter)seat(c)
   else{
    const {x,z}=exitPoint
    stand(x,z,world.floor(x,z))
    g.player.yaw=atan2(c.pose.z-z,c.pose.x-x);g.player.pitch=-.18
   }
  }
  if(t===1){
   if(enter){
    phase='drive'
    if(!c.used){g.stats.vehicles++;c.used=true}
   }else{
    phase='';g.car=null;g.riding=false
   }
  }
 }

 // Broad phase once per frame, then circle vs oriented body at each
 // accepted 16 cm physics step. No tunnelling at boost speed or in reverse.
 function contact(c){
  const p=c.pose,speed=abs(c.speed)
  if(speed<.12)return
  for(const e of candidates){
   if(!e.hp||e.struckUntil>g.elapsed)continue
   const x=e.x-p.x,z=e.z-p.z,u=x*p.c+z*p.s,v=z*p.c-x*p.s
   const r=e.type==='heavy'?.47:.36
   if(max(0,abs(u)-.97)**2+max(0,abs(v)-2.09)**2>r*r)continue
   if(abs(floor(e)-c.y)>.75)continue
   e.mark={t:g.elapsed,x:e.x,y:floor(e),z:e.z}
   e.swing=0;e.knock=atan2(z,x);e.impulse=min(1.3,speed*.18)
   e.struckUntil=g.elapsed+.52;e.hit=.62;e.angle=atan2(-z,-x)
   const amount=clamp(Math.ceil(speed*.72),1,8)
   if(e.hp<=amount)g.defeat(e)
   else e.hp-=amount
   c.splatter=1;c.splatRear=v<0
   g.shake=max(g.shake,min(.27,.08+speed*.014))
   g.sound('impact',e)
  }
 }
 function driveFrame(dt,f,r,brake,run){
  const c=g.car,boost=!!run&&f>0&&!brake
  if(c.stalled)return
  play()
  candidates.length=0
  const range=3+dt*(abs(c.speed)+11*dt)
  if(c.speed||f)for(const e of g.enemies){
   if(e.hp&&!e.level&&abs(e.x-c.pose.x)<range&&abs(e.z-c.pose.z)<range)candidates.push(e)
  }
  const moved=drive(c,clamp(f),clamp(r),brake,dt,world,boost,candidates.length?contact:null)
  if(moved){
   if(world.tracks.mark(c,world.ground))refresh(world.tracks.owner)
   if(c.impact>1.1){
    engine.hit(c.impact);g.shake=max(g.shake,min(.4,c.impact/35))
    if(c.stalled)damageCar(c.hp)
    else if(c.impact>=1.45)damageCar(max(.5,(c.impact-1.45)*2.6))
   }
   updateCar(c)
  }
  lag+=(c.slip*.66+c.steer*c.speed*.017-lag)*(1-Math.exp(-8*dt))
  seat(c);engine.update(c,brake?0:f,boost)
 }
 function advance(dt,f=0,r=0,brake=false,run=false){
  time+=dt;service(dt)
  if(phase==='drive')driveFrame(dt,f,r,brake,run)
  else if(phase==='lift')lift()
  else if(phase)board(g.car)
  prompts()
 }

 function camera(cam){
  const c=g.car,p=g.player
  if(!c||phase==='enter'&&time<.43||phase==='exit'&&time>=.43){
   Object.assign(cam,{x:p.x,z:p.z,y:floor(p)+1.68,yaw:p.yaw,pitch:p.pitch})
   if(c){cam.yaw=atan2(c.pose.z-p.z,c.pose.x-p.x);cam.pitch=-.3}
   return
  }
  const q=c.pose,suv=c.model==='suv',head=q.a+PI/2+pan
  if(view!==2){
   const yaw=head-lag,wide=view===1
   const target=(wide?10:6.25)+abs(c.speed)*.041,dx=cos(yaw),dz=sin(yaw)
   let d=target
   // Stop before a wall, with a fallback to the cabin for tight parking.
   const start=1/max(abs(dx*q.c+dz*q.s)/1.32,abs(dz*q.c-dx*q.s)/2.52)
   for(let s=start+.02;s<=target+.2;s+=.2){
    if(!world.clear(q.x-dx*s,q.z-dz*s)){d=min(target,s-.3);break}
   }
   if(d>start+.5){
    Object.assign(cam,{x:q.x-d*dx,z:q.z-d*dz,y:c.y+(suv?1.97:1.57)+d*(wide?.31:.21),
     yaw,pitch:(wide?-.316:-.211)+tilt})
    return
   }
  }
  const [x,z]=q.at(-.414,-.085)
  Object.assign(cam,{x,z,y:c.y+(suv?1.565:c.model==='coupe'?1.346:1.396),yaw:head,pitch:(suv?-.254:-.23)+tilt})
 }
 function cycle(){
  if(phase!=='drive')return
  view=(view+1)%views.length;pan=tilt=lag=0;g.vehicleView=views[view]
 }
 function look(dx,dy){
  if(phase==='drive'){pan+=dx;tilt=clamp(tilt+dy,-.48,.56)}
 }
 reset()
 return {reset,interact,vehicle,advance,camera,cycle,look,move,floor,pause}
}
