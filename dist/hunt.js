import {createPursuit,distance,bearing,offset} from './pursuit.js'
import {expedition} from './expedition.js'

export {distance,bearing,offset}
export const difficulties=['Easy','Normal','Hard','Nightmare']
export const populations=[200,300,500,1000]
export const supplies={
 pulse:{name:'M9 pistol',capacity:16,damage:2,delay:.26,range:50},
 rapid:{name:'M4 · AUTO',capacity:36,damage:2,delay:.105,range:65},
 heavy:{name:'M500 shotgun',capacity:6,damage:6,delay:.86,range:31},
 health:{name:'Health kit'},cell:{name:'Ammo box'},shield:{name:'Shield'},
 boost:{name:'Stamina boost'},repair:{name:'Repair kit'}
}
const {min,max,hypot,sin,cos,atan2,abs}=Math
const stages=[[0,1],[180,1],[360,.75],[540,.5],[720,.25],[900,.1],[990,0]]
// Interpolate center and radius together. Every circle contains the final
// clearing, and no point that has left the safe zone ever becomes safe again.
export function safeZone(bounds,final){
 const {minX,maxX,minZ,maxZ}=bounds,x=(minX+maxX)/2,z=(minZ+maxZ)/2
 const radius=hypot(maxX-minX,maxZ-minZ)/2+2
 const rings=stages.map(([time,fraction])=>{
  const r=max(40,radius*fraction),k=(radius-r)/(radius-40)
  return {x:x+(final.x-x)*k,z:z+(final.z-z)*k,radius:r,time}
 })
 const zone={initial:rings[0],final:rings.at(-1),rings,update}
 function update(t){
  let phase=0
  while(phase<rings.length-1&&t>=rings[phase+1].time)phase++
  const a=rings[phase],b=rings[phase+1]||a,k=(t-a.time)/(b.time-a.time||1)
  zone.x=a.x+(b.x-a.x)*k;zone.z=a.z+(b.z-a.z)*k
  zone.radius=a.radius+(b.radius-a.radius)*k
  zone.phase=phase;zone.remaining=max(0,b.time-t)
  zone.next=rings[phase===0?2:phase+1]||a
  return zone
 }
 return update(0)
}

export function createHunt(world,random=Math.random,refresh=()=>{}){
 const pursuit=createPursuit(world,random)
 const {nav,spawn,bounds}=pursuit
 const g={world,nav,bounds,skin:0,quality:1,effects:.65,sound:()=>{},jumpDuration:.76}
 const trip=expedition(world,g,refresh)
 let previousFinal
 function distribute(level){
  // The first pickup is always visible from the entrance, including on mobile.
  const p=g.player
  let start
  for(let i=0;i<12;i++){
   const point=offset(p,p.yaw+(random()-.5)*.43,4.2+random()*3.6)
   if(nav.clear(point)&&nav.sight(p,point)){start=point;break}
  }
  const loot=[{...(start||{x:p.x,z:p.z}),kind:'pulse'}]
  const kinds=['rapid','heavy','health','cell','shield','boost','repair','pulse','cell','health']
  const points=pursuit.points(34-level*5,loot,6)
  for(const point of points)loot.push({...point,kind:kinds[(loot.length-1)%kinds.length]})
  return loot
 }
 function restart(difficulty=g.difficulty??1){
  if(!Number.isInteger(difficulty)||!difficulties[difficulty])throw RangeError('Unknown difficulty')
  const p={...spawn,pitch:-.015,angle:spawn.yaw,level:0,phase:0}
  Object.assign(g,{difficulty,player:p,status:'ready',elapsed:0,hp:100,shield:0,stamina:100,boost:0,exhausted:false,
   moving:false,running:false,crouch:false,aim:false,jump:0,jumpTime:0,first:false,aimCamera:null,flash:0,damage:0,hit:0,shake:0,
   kick:0,swing:0,critical:false,finish:false,slots:[null,null,null,{kind:'bat',name:'Field bat',delay:.62,range:2.35,damage:3}],slot:0,weapon:null,cells:30,repairs:0,cooldown:0,reload:0,noise:0,loud:0,
   message:'',messageTime:0,near:null,step:0,heart:0,outside:false,warned:-1,
   stats:{kills:0,storm:0,distance:0,items:0,vehicles:0}})
  trip.reset()
  p.y=trip.floor(p)
  let final=pursuit.finalPoint()
  for(let i=0;i<12&&previousFinal&&distance(previousFinal,final)<65;i++)final=pursuit.finalPoint()
  previousFinal=final
  g.zone=safeZone(bounds,final)
  g.loot=distribute(difficulty)
  g.enemies=pursuit.populate(populations[difficulty],g.loot)
  g.left=g.enemies.length
 }
 function notify(message){g.message=message;g.messageTime=2.2}
 function equipRifle(){
  const def=supplies.rapid
  g.slots[1]={...def,kind:'rapid',energy:def.capacity}
  select(1)
 }
 function select(i){
  if(!g.slots[i]||g.riding)return
  if(i!==g.slot){g.swing=g.kick=g.flash=0}
  g.slot=i;g.weapon=g.slots[i];g.reload=0
 }
 function nearby(){
  const p=g.player
  if(g.riding||p.level)return null
  let best=null,range=2.15
  for(const a of g.loot){
   if(a.taken)continue
   const d=distance(p,a)
   if(d<range&&nav.sight(p,a)){best=a;range=d}
  }
  return best
 }
 function interact(n){
  if(g.status!=='playing')return
  const item=nearby()
  if(!item||n!==undefined)return trip.interact(n)
  const {kind}=item,def=supplies[kind]
  if(def.capacity){
   const index=g.slots.findIndex(w=>w?.kind===kind)
   if(index>=0){
    g.cells+=def.capacity;g.slots[index].energy=def.capacity;select(index)
   }else{
    const i=g.slots.indexOf(null)
    if(i<0)return notify('All three slots are full')
    g.slots[i]={kind,energy:def.capacity,...def};select(i)
   }
  }else if(kind==='health'){
   if(g.hp===100)return notify('Health is full')
   g.hp=min(100,g.hp+48)
  }else if(kind==='shield')g.shield=min(100,g.shield+60)
  else if(kind==='cell')g.cells+=48
  else if(kind==='boost'){g.stamina=100;g.boost=45;g.exhausted=false}
  else if(kind==='repair')g.repairs++
  item.taken=true;g.stats.items++;g.near=null
  g.sound('pickup');notify(def.name+' collected')
 }
 function recharge(){
  const w=g.weapon
  if(!w||!w.capacity||g.reload||g.riding||w.energy===w.capacity)return
  // A depleted reserve slows charging, but can never make a run unwinnable.
  g.reloadLength=g.reload=g.cells>0?(w.kind==='heavy'?1.55:1.05):3.2
  g.sound(w.kind==='heavy'?'pump':w.kind==='rapid'?'magazine':'recharge')
 }
 function defeat(e,cause){
  if(e.state==='defeated')return
  e.hp=0;e.state='defeated';e.fallen=0;e.moving=e.attack=false;e.swing=e.impulse=0
  if(cause==='storm')g.stats.storm++
  else{
   g.stats.kills++
   if(g.stats.kills%3===0)g.cells+=5
  }
 }
 function damagePlayer(value,source){
  if(g.elapsed<15)return
  const amount=value*[.68,.86,1,1.14][g.difficulty],blocked=min(amount,g.shield)
  g.shield-=blocked;g.hp=max(0,g.hp-amount+blocked)
  g.damage=.38;g.shake=max(g.shake,.16)
  g.player.hurtFrom=source?bearing(g.player,source):g.player.yaw
  g.sound('hurt')
 }
 // Project the shoulder crosshair onto the target plane. The camera
 // cannot grant a shot around a wall or at an enemy behind the survivor.
 function aimRay(){
  const p=g.player,cam=g.aimCamera
  const yaw=cam?cam.yaw:p.yaw,c=cos(yaw),s=sin(yaw)
  const dx=cam?cam.x-p.x:0,dz=cam?cam.z-p.z:0
  return {c,s,offset:dz*c-dx*s,back:-dx*c-dz*s,
   y:cam?cam.y:p.y+(g.crouch?1:1.58),slope:Math.tan(cam?cam.pitch:p.pitch+g.kick)}
 }
 function target(ray=aimRay()){
  const p=g.player,w=g.weapon
  if(!w||g.riding||p.level)return
  let best,score=Infinity,front=Infinity
  const range=w.range*w.range,help=g.aim?.008:.021
  for(const e of g.enemies){
   if(!e.hp)continue
   const x=e.x-p.x,z=e.z-p.z,d2=x*x+z*z
   if(d2>range)continue
   const along=x*ray.c+z*ray.s
   if(along<=0)continue
   if(w.kind==='bat'){
    if(along>.68*Math.sqrt(d2)&&d2<score&&abs(p.y-trip.floor(e))<1.3&&nav.sight(p,e)){best=e;score=d2}
    continue
   }
   const side=abs(z*ray.c-x*ray.s-ray.offset)
   const width=e.type==='heavy'?.46:e.type==='runner'?.32:.37
   if(side>width+.12+along*help||along>=front)continue
   const h=ray.y+ray.slope*(along+ray.back)-trip.floor(e)
   const height=e.type==='heavy'?2.09:e.type==='runner'?1.68:1.84
   if(h<-.08-along*help||h>height+.09+along*help)continue
   const direct=side<=width&&h>=0&&h<=height
   const weight=(side+abs(h-1.1)*.12)/(along+.5)+along*.003
   if(!direct&&(front<Infinity||weight>=score))continue
   if(!nav.sight(p,e))continue
   if(direct)front=along
   score=weight;best=e
  }
  return best
 }
 function strike(e,damage){
  e.hp=max(0,e.hp-damage);e.hit=.34;g.hit=.16
  e.knock=bearing(g.player,e);e.impulse=min(.46,.115*damage)*(e.type==='heavy'?.48:1)
  e.swing=0;e.mark={t:g.elapsed,x:e.x,y:trip.floor(e),z:e.z};g.sound('wound',e)
  if(!e.hp){g.finish=true;defeat(e)}
 }
 function fire(){
  const w=g.weapon,p=g.player
  if(g.status!=='playing'||!w||g.riding||g.cooldown>0||g.reload)return
  if(w.kind==='bat'){
   if(g.stamina<10)return
   g.stamina-=10;g.cooldown=g.swing=w.delay;g.sound('bat')
   return
  }
  if(!w.energy)return recharge()
  g.flash=.12;g.cooldown=w.delay;w.energy--;g.loud=.48
  g.sound(w.kind)
  const ray=aimRay(),e=target(ray)
  g.critical=g.finish=false
  if(e){
   const d=distance(p,e),x=e.x-p.x,z=e.z-p.z
   const scale=e.type==='heavy'?1.14:e.type==='runner'?.93:1
   const h=(ray.y+ray.slope*(x*ray.c+z*ray.s+ray.back)-trip.floor(e))/scale
   g.critical=h>=1.49&&h<=1.86&&abs(z*ray.c-x*ray.s-ray.offset)<.215*scale
   const power=w.kind==='heavy'&&d>13?3:w.damage
   strike(e,power*(g.critical?2:1))
  }
  if(w.kind==='heavy'){
   g.shake=.12
   if(!p.level)for(const other of g.enemies){
    if(!other.hp||other===e)continue
    const d=distance(p,other)
    const x=other.x-p.x,z=other.z-p.z,along=x*ray.c+z*ray.s
    if(d>w.range||along<=0||abs(z*ray.c-x*ray.s-ray.offset)>.15*along+.22)continue
    const h=ray.y+ray.slope*(along+ray.back)-trip.floor(other)
    if(abs(h-1)>.94+.07*d||!nav.sight(p,other))continue
    strike(other,d<10?3:d<20?2:1)
   }
  }
  g.kick=min(.085,g.kick+(w.kind==='heavy'?.067:w.kind==='rapid'?.018:.031)*(g.aim?.67:1)*(g.crouch?.76:1))
 }
 function swing(dt){
  if(g.riding){g.swing=0;return}
  const before=g.swing
  g.swing=max(0,before-dt)
  if(before>.38&&g.swing<=.38){
   const enemy=target()
   if(!enemy)return
   g.finish=g.critical=false
   strike(enemy,g.weapon.damage)
   g.sound('impact',enemy)
  }
 }
 function leap(){
  if(g.riding||g.jumpTime||g.stamina<14||g.crouch)return
  g.jumpTime=.001;g.stamina-=14
 }
 function walk(dt,f,r,run,crouch){
  const p=g.player
  g.crouch=crouch&&!g.jumpTime
  const forward=f*cos(p.yaw)-r*sin(p.yaw),side=f*sin(p.yaw)+r*cos(p.yaw)
  const length=hypot(f,r)
  if(g.stamina>24)g.exhausted=false
  g.running=length>.08&&run&&!g.exhausted&&!g.crouch&&!g.aim&&g.stamina>0
  const speed=g.crouch?2:g.running?7.6:g.aim?2.65:4.4
  const x=p.x,z=p.z,travel=dt*speed/max(1,length)
  trip.move(forward*travel,side*travel)
  const d=hypot(p.x-x,p.z-z)
  g.moving=d>dt*.15
  if(!g.moving)g.running=false
  const yaw=g.moving&&!g.aim&&!g.flash?atan2(side,forward):p.yaw
  p.angle+=atan2(sin(yaw-p.angle),cos(yaw-p.angle))*(1-Math.exp(-16*dt))
  g.stamina=min(100,max(0,g.stamina+dt*(g.running&&!g.boost?-12:g.jumpTime?0:10)))
  if(!g.stamina)g.exhausted=true
  if(g.jumpTime){
   g.jumpTime+=dt
   if(g.jumpTime>=g.jumpDuration)g.jumpTime=0
   const t=g.jumpTime/g.jumpDuration
   g.jump=3.8*t*(1-t)
  }else if((g.step+=d)>(g.running?1.85:1.55)){
   g.step=0;g.sound(g.running?'run':'step')
  }
  p.phase+=g.moving?d/speed:dt
 }
 function advance(dt,f=0,r=0,run=false,trigger=false,crouch=false,brake=false){
  if(g.status!=='playing')return
  const p=g.player,x=p.x,z=p.z
  g.elapsed+=dt
  g.zone.update(g.elapsed)
  if(g.zone.remaining>0&&g.zone.remaining<=15&&g.warned!==g.zone.phase){
   g.warned=g.zone.phase;g.sound('warning');notify('Zone changes in 15 seconds')
  }
  const overshoot=trigger&&g.cooldown>0&&!g.reload?max(0,dt-g.cooldown):0
  for(const k of ['flash','damage','hit','cooldown','shake','loud','boost','messageTime','heart'])g[k]=max(0,g[k]-dt)
  if(g.reload&&(g.reload=max(0,g.reload-dt))===0){
   const w=g.weapon,amount=min(w.capacity-w.energy,g.cells||Math.ceil(w.capacity/3))
   w.energy+=amount;g.cells=max(0,g.cells-amount)
  }
  if(!g.riding)walk(dt,f,r,run,crouch)
  else{
   g.moving=g.running=g.crouch=g.aim=false;g.jump=g.jumpTime=0
   g.stamina=min(100,g.stamina+dt*10)
  }
  trip.advance(dt,f,r,brake,run)
  p.y=trip.floor(p)+g.jump
  g.stats.distance+=hypot(p.x-x,p.z-z)
  g.near=nearby()
  if(g.weapon?.kind==="heavy"&&!g.riding&&!g.reload&&g.cooldown<=.62&&g.cooldown+dt>.62)g.sound("pump")
  g.kick*=Math.exp(-10*dt)
  if(g.swing)swing(dt)
  if(trigger){
   fire()
   // Keep automatic cadence independent of frame boundaries.
   if(g.weapon?.kind==='rapid'&&g.cooldown===g.weapon.delay)g.cooldown-=overshoot
  }
  g.noise=g.car?min(160,30+abs(g.car.speed)*6):g.loud?105:g.running?42:g.crouch?2:g.moving?11:0
  g.outside=distance(g.zone,p)>g.zone.radius
  if(g.outside)g.hp=max(0,g.hp-dt*(2+g.zone.phase*.7))
  if(g.hp<25&&!g.heart){g.heart=1.12;g.sound('heart')}
  pursuit.update(g,dt)
  let left=0,falling=false
  for(const e of g.enemies){
   if(e.hp)left++
   else if(e.fallen<.88)falling=true
  }
  g.left=left
  if(g.hp<=0){g.hp=0;g.status='lost'}
  else if(!left&&!falling)g.status='won'
 }
 Object.assign(g,{trip,floor:trip.floor,restart,equipRifle,advance,fire,target,defeat,select,interact,recharge,leap,notify,damagePlayer})
 restart()
 return g
}
