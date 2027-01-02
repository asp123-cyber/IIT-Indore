import fs from 'node:fs'
import assert from 'node:assert/strict'
import {build} from '../dist/world.js'
import {actorRig} from '../dist/actors.js'
import {createHunt,distance,bearing,offset} from '../dist/hunt.js'
import {vsb} from '../dist/layout.js'
import {vsbPose} from '../dist/vsb.js'
const file=name=>fs.readFileSync('dist/'+name)
const api=(await WebAssembly.instantiate(file('render.wasm'),{})).instance.exports
const world=build(api,JSON.parse(file('campus.json')),new Int16Array(file('terrain.bin').buffer),new Uint8Array(file('actors.bin')).buffer,actorRig)
assert(world.count+world.templates<api.triangleCapacity())
let seed=53
const g=createHunt(world,()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296))
console.log({triangles:world.count+world.templates,capacity:api.triangleCapacity(),wasm:api.memory.buffer.byteLength,navigation:g.nav.bytes})
for(const id of [1,2,3,4,6,7,8,9,11,12,13,14,16,17,18,19]){
 const [x,z]=vsb.site.at(...vsbPose(0,'R'+id))
 assert(g.nav.reachable({x,z}),'Reachable room '+id)
}
for(let i=0;i<12;i++){
 const old=g.zone.final,last=g.enemies[3]
 g.restart(i%4)
 assert.equal(g.enemies.length,[200,300,500,1000][i%4])
 assert.equal(new Set(g.enemies.map(e=>e.x+','+e.z)).size,g.enemies.length)
 assert(g.enemies.every(e=>distance(e,g.player)>=13))
 assert.equal(g.loot.length,35-i%4*5)
 assert(distance(old,g.zone.final)>1&&distance(last,g.enemies[3])>1)
 assert.equal(new Set(g.enemies.map(e=>e.type)).size,4)
 for(const a of [...g.enemies,...g.loot,g.zone.final])assert(g.nav.reachable(a))
 for(const x of [-865,1620])for(const z of [-857,1190])assert(distance(g.zone,{x,z})<=g.zone.radius)
 let prev=g.zone.initial
 for(let t=0;t<=990;t+=15){
  const q=g.zone.update(t)
  assert(distance(q,prev)+q.radius<=prev.radius+1e-6)
  prev={...q}
 }
 assert.equal(g.zone.radius,40)
}
g.status='playing'
const p=g.player,a=g.loot[0]
p.yaw=bearing(p,a)
for(let i=0;i<80&&distance(p,a)>1;i++)g.advance(.04,1,0,true)
g.interact()
assert.equal(g.weapon.kind,'pulse')
assert(g.stamina<100)
g.leap();g.advance(.04);assert(g.jump>0)
assert(!g.nav.clear({x:115,z:-113}))
g.damagePlayer(100);assert.equal(g.hp,100)
g.elapsed=18;g.damagePlayer(10);assert(g.hp<100)
g.fire();assert.equal(g.weapon.energy,15)
g.recharge()
for(let i=0;i<25;i++)g.advance(.05)
assert.equal(g.weapon.energy,16)
g.elapsed=991;Object.assign(p,{x:-300,z:400})
const hp=g.hp
g.advance(.05);assert(g.hp<hp)
g.hp=0;g.advance(.05);assert.equal(g.status,'lost')
g.restart();assert(!g.weapon&&g.hp===100&&g.elapsed===0)
g.status='playing'
for(const e of g.enemies.slice(1))g.defeat(e)
const e=g.enemies[0]
Object.assign(e,offset(g.player,g.player.yaw,4))
g.interact()
Object.assign(g.player,{x:g.loot[0].x,z:g.loot[0].z});g.interact()
g.player.yaw=bearing(g.player,e)
for(let i=0;i<100&&g.status==='playing';i++)g.advance(.04,0,0,false,true)
assert.equal(g.status,'won')
console.log('Survival checks passed')

// Approach, evade during windup, then stand within reach for one swipe.
g.restart(0);g.status='playing';g.elapsed=20
for(const other of g.enemies.slice(1))g.defeat(other)
const attacker=g.enemies[0],hero=g.player
Object.assign(attacker,offset(hero,hero.yaw,1),{wait:0,angle:hero.yaw+Math.PI})
g.advance(.04)
assert(attacker.swing>0&&g.hp===100)
for(let i=0;i<12;i++)g.advance(.04,-1)
assert.equal(g.hp,100,'dodged attack')
Object.assign(attacker,offset(hero,hero.yaw,1),{wait:0,swing:0})
for(let i=0;i<15;i++)g.advance(.04)
assert(g.hp<100)
for(let i=0;i<10;i++)g.advance(.04,1,0,true)
assert(distance(attacker,hero)>.72,'sprinting cannot pass through attacker')
for(const other of g.enemies.slice(0,5))Object.assign(other,offset(hero,hero.yaw,1),{hp:3,hit:.5})
for(let i=0;i<6;i++)g.advance(.04)
for(const x of g.enemies.slice(0,5)){
 assert(distance(x,hero)>.72)
 for(const y of g.enemies.slice(0,5))if(x!==y)assert(distance(x,y)>.65)
}
console.log('Dodge, contact timing and crowd separation passed')

// With a stationary camera, clearing and redrawing a new pose must match a
// fresh terrain render byte for byte, including silhouettes against the sky.
g.restart(3);g.status='playing'
const hero2=g.player
const eye={...offset(hero2,hero2.yaw,-3),yaw:hero2.yaw,y:g.floor(hero2)+2.1,pitch:-.16}
api.bake(world.count,eye.x,eye.z,0)
const first=world.movers.find(m=>m.owner.actor).begin/20
api.actorLayer(first)
const paint=()=>{
 api.frame(360,216,eye.x,eye.y,eye.z,Math.cos(eye.yaw),Math.sin(eye.yaw),Math.cos(eye.pitch),Math.sin(eye.pitch),150,0,0,1)
 return new Uint32Array(api.memory.buffer,api.address(-3),360*216).slice()
}
const pose=()=>world.actors.draw(g,eye,o=>api.moved(o.parts[0].begin/20,o.parts[0].end/20))
pose()
const before=paint()
g.advance(.05,0,1,true)
pose()
const after=paint()
assert(after.some((v,i)=>v!==before[i]),'Moving character must change the frame')
api.actorLayer(first)
const reference=paint()
assert(after.every((v,i)=>v===reference[i]),'Cached scene matches a new render')
console.log('WASM actor replay passed')

// More than 100 candidates inside a single view used to overflow both the
// contact links and the fixed animation slots. Stress the late-game layout.
g.restart(3);g.status='playing'
for(let i=0;i<g.enemies.length;i++){
 const a=i%40-19.5,b=6+Math.floor(i/40)
 Object.assign(g.enemies[i],offset(offset(g.player,g.player.yaw,b),g.player.yaw+Math.PI/2,a*.75))
}
g.advance(.016)
world.actors.draw(g,eye,()=>{})
assert.equal(g.left,1000)
assert(g.enemies.every(e=>Number.isFinite(e.x+e.z)))
console.log('1,000-member simulation and crowded render passed')

// Strike at contact, not mouse-down. Turning away and swapping both cancel damage.
g.restart(0);g.status='playing';g.select(3)
for(const enemy of g.enemies.slice(1))g.defeat(enemy)
const victim=g.enemies[0],origin=g.player
function place(){
 Object.assign(victim,offset(origin,origin.yaw,1.3),{hp:6,wait:1,swing:0})
}
const reserve=g.cells;place();g.fire();g.recharge()
assert.equal(g.reload,0);assert.equal(g.stamina,90)
for(let i=0;i<5;i++)g.advance(.04)
assert.equal(victim.hp,6)
g.advance(.05);assert.equal(victim.hp,3);assert.equal(g.cells,reserve)
g.cooldown=0;place();g.fire();origin.yaw+=Math.PI
for(let i=0;i<6;i++)g.advance(.05)
assert.equal(victim.hp,6)
origin.yaw-=Math.PI;place();g.cooldown=0;g.fire()
Object.assign(g.loot[0],{x:origin.x,z:origin.z});g.interact()
assert.equal(g.swing,0);assert.equal(g.weapon.kind,'pulse')
g.cooldown=0;origin.pitch=Math.atan2(g.floor(victim)+1.62-origin.y-1.58,1.3)
g.fire();assert(g.critical);assert.equal(victim.hp,2);assert(g.kick>0)
const kick=g.kick;g.advance(.04);assert(g.kick<kick)
g.select(3);assert.equal(g.kick,0)
console.log('Bat impact, dodge, swap, precision hit and recoil passed')

// Rifle is always on key 2. The sidearm pickup must not replace its magazine.
g.restart(2);g.equipRifle();g.status='playing'
const cues=[]
g.sound=name=>cues.push(name)
assert.equal(g.slot,1)
for(let i=0;i<60;i++)g.advance(1/60,0,0,false,true)
const shots=cues.filter(name=>name==='rapid').length
assert(shots>=8&&shots<=10)
assert.equal(g.weapon.energy,36-shots)
Object.assign(g.loot[0],{x:g.player.x,z:g.player.z})
g.interact();assert.equal(g.weapon.kind,'pulse')
g.select(1);assert.equal(g.weapon.energy,36-shots)
g.recharge()
for(let i=0;i<24;i++)g.advance(.05)
assert.equal(g.weapon.energy,36)
console.log('M4 burst, shot cues, sidearm and reload passed')

// Test the actual skinned vertices, including both flight and contact.
const {bakeStride}=await import('../dist/cast.js')
const bytes=file('media/cast/infected.bin'),startOfMesh=4+bytes.readUInt32LE(0)
const model=JSON.parse(bytes.subarray(4,startOfMesh))
const xyz=new Float32Array(bytes.buffer,bytes.byteOffset+startOfMesh,model.vertices*17)
const data=bytes.subarray(startOfMesh+xyz.byteLength,bytes.length-model.indices*2)
model.skin=new Float32Array(data.buffer,data.byteOffset,data.length/4)
bakeStride(model)
for(const clip of ['walk','run']){
 const [first,count]=model.clips[clip]
 let airborne=0,contact=0
 for(let frame=first;frame<first+count;frame++){
  let low=Infinity,high=-Infinity
  for(let v=0;v<xyz.length;v+=17){
   let z=0
   for(let j=0;j<4;j++){
    const k=(frame*model.bones+xyz[v+9+j])*12+8,b=model.skin
    z+=xyz[v+13+j]*(xyz[v]*b[k]+xyz[v+1]*b[k+1]+xyz[v+2]*b[k+2]+b[k+3])
   }
   low=Math.min(low,z);high=Math.max(high,z)
  }
  assert(low>-.01&&high>1.4&&high<2)
  if(low>.03)airborne++
  if(low<.01)contact++
 }
 assert(contact>count/2)
 assert(clip==='walk'?airborne===0:airborne>=4)
}
console.log('Infected foot contact and running flight passed')

// Regression for the shoulder-camera clip. Use two overlapping targets
// in reverse order to ensure a centred rear target cannot steal the hit.
g.restart(1);g.status='playing';g.equipRifle()
const hero3=g.player,[close,far]=g.enemies
g.enemies=[far,close]
const advancePoint=d=>offset(hero3,hero3.yaw,d)
// Keep the rear target from closing the lane during the corpse-release test.
Object.assign(far,advancePoint(4),{hp:6,type:'heavy',speed:0})
Object.assign(close,offset(advancePoint(1.2),hero3.yaw+Math.PI/2,.16),{hp:1,type:'walker'})
assert.equal(g.target(),close)
g.fire()
assert.equal(close.hp,0);assert.equal(far.hp,6)
assert.equal(g.target(),far)
assert.equal(g.stats.kills,1)
Object.assign(close,advancePoint(1.2))
for(let i=0;i<8;i++)g.advance(.05,1,0,true)
assert(distance(hero3,close)>=.889,'upright kill retains contact')
const stopped={...hero3}
for(let i=0;i<5;i++)g.advance(.05,1,0,true)
assert(distance(stopped,hero3)>1,'grounded body releases contact')
assert.equal(g.stats.kills,1)
const {slide}=await import('../dist/contact.js')
const obstacle={x:2,z:0,hp:3,type:'walker'}
const test={player:{x:0,z:0},enemies:[obstacle]},out={}
slide(test,6,0,()=>0,out)
assert(Math.abs(out.x-1.11)<1e-5)
slide(test,3,.5,()=>0,out)
assert(distance(out,obstacle)>=.89&&out.z>.5,'glancing contact slides')
slide(test,6,0,o=>o===obstacle?3:0,out)
assert.equal(out.x,6)
console.log('Front hit, sprint through kill, glancing and separate floors passed')

for(const fps of [20,30,60,120]){
 g.restart(0);g.status='playing';g.equipRifle()
 for(let i=0;i<fps;i++)g.advance(1/fps,0,0,false,true)
 assert.equal(g.weapon.energy,26,'one second burst at '+fps)
}
const {animate}=await import('../dist/cast.js')
const indices=new Uint16Array(bytes.buffer,bytes.byteOffset+bytes.length-model.indices*2,model.indices)
const coords=new Float32Array(model.vertices*3)
const zombie={id:1,type:'runner',x:0,z:0,hp:4,hit:0,phase:.37,moving:true}
for(let i=0;i<180;i++){
 const time=i/60
 zombie.x=Math.min(time,1)*3.85
 zombie.moving=i<60
 zombie.swing=i>=60&&i<100?(i-60)/40:0
 zombie.hit=i>=100&&i<120?(120-i)/60:0
 if(i>=120){zombie.hp=0;zombie.fallen=(i-120)/60}
 const pose=animate(model,zombie,{elapsed:time},false)
 let top=-Infinity,low=Infinity
 for(let v=0;v<model.vertices;v++)for(let axis=0;axis<3;axis++){
  const a=v*17
  let q=0
  for(let j=0;j<4;j++){
   const k=xyz[a+9+j]*12+axis*4
   q+=xyz[a+13+j]*(xyz[a]*pose[k]+xyz[a+1]*pose[k+1]+xyz[a+2]*pose[k+2]+pose[k+3])
  }
  coords[v*3+axis]=q
  if(axis===2){top=Math.max(top,q);low=Math.min(low,q)}
 }
 assert(low>-.03&&top<2.4)
 if(i>=155)assert(top<.65,'collapse must stay down')
 for(let j=0;j<indices.length;j++){
  const a=indices[j]*3,b=indices[j%3===2?j-2:j+1]*3
  const length=Math.hypot(coords[a]-coords[b],coords[a+1]-coords[b+1],coords[a+2]-coords[b+2])
  assert(length<.36,'stretched triangle at frame '+i)
 }
}
console.log('Automatic cadence and animated mesh integrity passed')

// Put an attacker exactly halfway down the boom. The body should leave
// the shoulder view but stay active, and immediately return in first person.
const subject=g.player,shoulder=offset(offset(subject,subject.yaw,-2.36),subject.yaw+Math.PI/2,.60)
Object.assign(shoulder,{yaw:subject.yaw-.028,pitch:-.05,y:subject.y+1.72})
const [rear,front]=g.enemies
g.enemies=[rear,front]
Object.assign(rear,{x:(subject.x+shoulder.x)/2,z:(subject.z+shoulder.z)/2})
Object.assign(front,offset(shoulder,shoulder.yaw,4))
g.aimCamera=shoulder
world.cast={actors:[],begin(){this.actors.length=0}}
world.actors.draw(g,shoulder,()=>{})
assert(world.cast.actors.includes(front)&&!world.cast.actors.includes(rear))
assert.equal(g.target(),front)
assert(rear.hp>0)
g.first=true;g.aimCamera=null
world.actors.draw(g,subject,()=>{})
assert(world.cast.actors.includes(rear)&&rear.occlusion===0)
world.cast=null
console.log('Shoulder obstruction, crosshair and camera switch passed')

// Identical infected meshes regardless of quality, lighting and distance.
world.cast={actors:[],begin(){this.actors.length=0}}
g.first=false
g.enemies=Array.from({length:55},(_,i)=>({...front,...offset(subject,subject.yaw,3+i)}))
for(const quality of [0,1,2,3]){
 g.quality=quality
 world.actors.draw(g,shoulder,()=>{})
 assert(g.enemies.every(e=>world.cast.actors.includes(e)))
 assert.equal(g.enemies[0].poseInterval,0)
 assert(g.enemies.at(-1).poseInterval>0)
}
world.cast=null

const {mouseTrigger}=await import('../dist/survival.js')
let taps=0,held=false
const trigger=mouseTrigger(()=>taps++,v=>held=v)
const mouse=(timeStamp,clientX,buttons)=>trigger.update({timeStamp,clientX,clientY:20,buttons})
mouse(0,0,1);mouse(70,1,0)
assert.equal(taps,1);assert(!held)
mouse(100,0,1);mouse(130,20,1);trigger.tick(500);mouse(600,120,0)
assert.equal(taps,1);assert(!held)
mouse(700,0,1);trigger.tick(900);mouse(920,110,1)
assert(held);assert.equal(taps,2)
mouse(930,140,0);assert(!held)
mouse(940,140,2);mouse(950,50,2);assert.equal(taps,2)
mouse(960,55,3);assert(held);assert.equal(taps,3)
mouse(970,56,2);assert(!held)
mouse(980,0,1);trigger.reset();trigger.tick(1500)
assert(!held);assert.equal(taps,3)
console.log('Shared WebGL models and tap, drag, hold, aim and cancel passed')

// Exercise actual paths through planted clearings, not just the masks.
g.restart(1);g.status='playing';g.enemies=g.enemies.slice(0,1)
for(const shrub of [true,false]){
 const plant=world.vegetation.find(o=>{
  if(Number.isFinite(o.clearance)!==shrub||o.r>.72||o.x<0||o.x>640||o.z< -500||o.z>620)return false
  if(world.vegetation.some(q=>q!==o&&distance(q,o)<3))return false
  for(let d=-1.4;d<2.6;d+=.1)if(!world.clear(o.x+d,o.z))return false
  return true
 })
 assert(plant)
 const {x,z}=plant
 assert(!world.pathClear(x,z,0))
 assert.equal(world.pathClear(x,z,.94),shrub)
 assert(!g.nav.clear({x,z}))
 Object.assign(g.player,{x:x-1.35,z,y:world.floor(x-1.35,z),level:0,yaw:0})
 g.jump=g.jumpTime=0;g.stamina=100
 for(let i=0;i<22;i++)g.advance(.025,1)
 assert(g.player.x<x,'ground travel blocked')
 g.leap()
 for(let i=0;i<32;i++)g.advance(.025,1)
 assert.equal(g.jump,0)
 if(shrub)assert(g.player.x>x+plant.r,'jump clears bush')
 else assert(g.player.x<x,'jump cannot pass through trunk')
}
console.log('Tree and shrub contact and jump landing passed')
