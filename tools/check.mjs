import fs from 'node:fs'
import {build} from '../dist/world.js'
const file=path=>fs.readFileSync('dist/'+path)
let api=(await WebAssembly.instantiate(file('render.wasm'),{})).instance.exports
let geo=JSON.parse(file('campus.json')),dem=new Int16Array(file('terrain.bin').buffer)
console.time('world');let world=build(api,geo,dem);console.timeEnd('world');console.log({static:world.count,templates:world.templates,plants:world.plants,solids:world.solids.length})
console.time('bake');api.bake(world.count,116,-113,0);console.timeEnd('bake')
for(let d of [480,720,1200,1800]){
 console.time('render '+d);for(let i=0;i<3;i++)api.frame(d,d*.6,55,12,-106,1,0,.997,-.07,d*.75,i*.1,1)
 console.timeEnd('render '+d)
}
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {groves} from '../dist/groves.js'
// Campus data and scene regression checks. Round trig outputs to avoid last-bit CPU differences.
const hash=x=>createHash('sha256').update(x).digest('hex')
const rounded=x=>hash(JSON.stringify(x,(k,n)=>typeof n==='number'?Math.round(n*1e6)/1e6:n))
assert.equal(hash(file('campus.json')),'da7a7d363c59610cd0503485cb1f43f4af80b26419f4789b3c869433a923679c')
assert.equal(hash(file('terrain.bin')),'581c1b9c7594c15d98a8532bb8e88e2e950ed2cd24040bd271d7c512d6b26117')
assert.equal(hash(file('places.js').toString().replaceAll('\r','')),'089c65d4ae7e9ef00dc3d5df18c363d8f90f3c3f6e540153518a1ed63e37ff0a')
assert.equal(world.meshes.length,30)
assert.equal(world.instances.length,world.plants)
assert.ok(!world.clear(47,-33),'Fountain collision')
assert.equal(rounded(world.instances),'55843f5d28a7098af0c8bbd4ef607f2459f50106fc46c91adfae9950d62d84fe')
assert.equal(rounded(world.solids),'1b7c87f68a20e5fa908348b20a5f12f79a79e3af012142a004d6ae1193e02d9e')
import {academicSites,bays,stairCentre,podStep,levelY} from '../dist/academic.js'
assert.equal(academicSites(geo).length,6)
assert(!world.clear(384,60)&&!world.clear(410,177),'Closed rear elevations')
for(const side of [-.85,0,.85]){
 route(384+side,109,384+side,82)
 route(382,109.9+side,404,109.9+side)
 route(408+side,101,408+side,111)
}
route(384,102,408,101)
route(404,110,424,116)
route(424,116,440,130)
route(440,130,450,153)
import {nalandaStep,nalandaViews} from '../dist/nalanda.js'
import {lobby,seminars,seminarViews} from '../dist/seminar.js'
for(const [name,[x,y,z]] of Object.entries(seminarViews)){
 assert(world.clear(x,z),name+' arrival')
 assert(Math.abs(world.floor(x,z)+1.68-y)<.02,name+' eye height')
}
function seminarRoute(points){
 let [x,z]=points[0],y=world.floor(x,z)
 for(const [X,Z] of points.slice(1)){
  const n=Math.ceil(Math.hypot(X-x,Z-z)/.1)
  for(let i=1;i<=n;i++){
   const u=x+(X-x)*i/n,v=z+(Z-z)*i/n,h=world.floor(u,v)
   assert(world.clear(u,v),'Seminar passage '+[u,v])
   assert(Math.abs(h-y)<.2,'Seminar step '+[u,v,y,h])
   y=h
  }
  x=X;z=Z
 }
}
assert.deepEqual(seminars.map(h=>h.name),['Maitreyi','Gargi','Kalidas','Sandipani'])
for(const path of [
 [[445,119.9],[450.69,113.8],lobby.at(7,10),lobby.at(0,9)],
 [[438.7,112.4],[442.21,107.065],lobby.at(0,9)]
]){
 assert(!world.inSeminar(...path[0])&&world.inSeminar(...path.at(-1)))
 seminarRoute([...path,lobby.at(0,0)])
}
// All surveyed edges must block the walker except the two gate openings.
const shell=geo.lots.find(([,name])=>name.startsWith('Seminar Hall'))[2]
for(let j=1;j<shell.length;j++){
 const [x,z]=shell[j-1],[X,Z]=shell[j]
 for(let i=0;i<=100;i++){
  if((j===25||j===26)&&Math.abs(i-50)<18)continue
  assert(!world.clear(x+(X-x)*i/100,z+(Z-z)*i/100),'Glazing or wall gap '+[j,i])
 }
}
assert.equal(world.leaves.length,10)
for(const {site,door,portal} of seminars){
 const {at}=site
 for(const side of [-1,1]){
  const a=side*2.62
  seminarRoute([lobby.at(0,0),at(door,20),at(door,14.8),at(a,14.8),at(a,4.58),at(0,4.58),at(0,2.6)])
  assert(!world.clear(...at(0,12.6)),'Seat bank collision')
  assert(!world.clear(...at(door+side*1.5,18)),'Hall wall')
 }
 assert(world.slideDoors(portal.x,portal.z))
 assert.equal(world.leaves.filter(l=>l.amount===1&&l.portal===portal).length,2)
 assert(world.slideDoors(...at(0,14.8)))
 assert(world.leaves.every(l=>l.amount===0))
}
assert.equal(world.keyboards.length,2)
for(const {site} of world.keyboards){
 let y=.165
 for(let j=0;j<4;j++){
  const [x,z]=site.at(0,2.36-.56*j)
  assert(world.clear(x,z))
  const height=world.floor(x,z)
  assert(Math.abs(height-y-.27)<.01,'Keyboard tread')
  y=height
 }
}
for(const [name,[x,y,z]] of Object.entries(nalandaViews)){
 assert(world.clear(x,z),name)
 const level=nalandaStep(x,z,y-1.68,world.keyboards)
 assert(Math.abs((level??world.floor(x,z))+1.68-y)<.01,name+' eye height')
}
// Test both approaches and the full loop through the auditorium, including
// the two intersecting levels at the balcony and the central stage stairs.
{
 const local=(u,v)=>[399+(v-u)*Math.SQRT1_2,162-(v+u)*Math.SQRT1_2]
 const path=[[476,152.5],[466,152.5],[466,143],[459,143],[453,136.35],[445.5,139.4],
  ...[[-6,50],[0,50],[0,30],[4.8,30],[4.8,8],[0,8],[0,2],[0,8],[15.8,8],[15.8,37.6],[4.8,37.6],[4.8,25.7],[0,25.7]].map(p=>local(...p))]
 let y=.115
 function follow(points){
  for(let j=1;j<points.length;j++){
   const [a,b]=points[j-1],[c,d]=points[j]
   for(let i=1;i<=250;i++){
    const x=a+(c-a)*i/250,z=b+(d-b)*i/250
    const step=nalandaStep(x,z,y,world.keyboards)
    assert(world.clear(x,z)&&step!==null,'Nalanda passage '+[x,z])
    const height=step??world.floor(x,z)
    assert(Math.abs(height-y)<.4,'Nalanda discontinuity '+[x,z])
    y=height
   }
  }
 }
 follow(path)
 assert.equal(y,6.3)
 follow(path.reverse())
 assert(Math.abs(y-.115)<.01)
 assert.equal(nalandaStep(...local(0,24.9),6.3),null,'Balcony rail')
 assert.equal(nalandaStep(...local(0,10.8)),null,'Seat back')
 assert(!world.clear(473.75,159.55),'Fountain on the lawn')
 assert(world.clear(463.1,162.7),'Former fountain site')
 for(const z of [151,152.5,154])route(467,z,476,z)
 route(459,145.6,447,148.45)
 route(453,136.35,445.5,139.4)
}

assert(world.inFoyer(400,110)&&!world.inFoyer(384,110))
assert(!world.instances.some(([,x,,z])=>world.inFoyer(x,z)),'Keep the foyer clear of trees')
for(const site of academicSites(geo).slice(0,5)){
 const clear=(x,z)=>assert(world.clear(...site.at(x,z)),site.name+' '+x+','+z)
 for(let z=0;z<site.d/2+1;z+=.25)clear(0,z)
 for(let x=-site.w/2+5;x<site.w/2-5;x+=.25)clear(x,0)
 for(const b of bays(site,0))for(let z=0;z<site.d/2-1;z+=.25)clear(b.x,b.side*z)
}
import {lectureY,lectureView,lectureStep,rooms} from '../dist/lecture.js'
assert.equal(rooms.filter(Boolean).length,7)
assert.equal(rooms[4],null)
for(let n=0;n<4;n++){
 const path=(x,z,X,Z)=>{
  for(let i=0;i<=100;i++)assert(world.clear(x+(X-x)*i/100,z+(Z-z)*i/100,n),'LHC route '+[n,x,z,X,Z,i])
 }
 for(let j=-1;j<=(n?12:11);j++){
  const [x,y,z]=lectureView(n,j)
  assert(world.clear(x,z,n)&&Math.abs(y-lectureY(n)-1.68)<.001,'LHC arrival '+[n,j])
 }
 path(361,82,405,82)
 path(385,82,385,99)
 path(361.8,82,361.8,62.5)
 path(362,62.5,402,62.5)
 path(401,62.5,401,82)
 path(363.7,82,363.7,75)
 for(const {x,w,back,front} of rooms.filter(Boolean)){
  path(x,front+1,x,back+2.5)
  path(x,back+2.5,x-w/2+1.52,back+2.5)
  path(x-w/2+1.52,back+2.5,x-w/2+1.52,back-1)
  assert(!world.clear(x+1.5,back+5,n),'LHC desk')
 }
 if(n){
  path(361,99,407,99)
  assert(!world.clear(384,100.24,n),'Balcony railing')
 }else assert(!world.clear(387.5,98,n),'Ground channel gate')
}
for(const [from,to] of [[0,1],[1,2],[2,3],[3,2],[2,1],[1,0]]){
 let y=lectureY(from)
 const points=[[378.5,97],[378.5,90.8],[381.1,90.8],[381.1,97]]
 if(from>to)points.reverse()
 for(let j=1;j<points.length;j++)for(let i=0;i<=60;i++){
  const [x,z]=points[j].map((p,m)=>p*i/60+points[j-1][m]*(1-i/60))
  assert(world.clear(x,z,Math.round((y-lectureY(0))/4.14)),'Lecture stairs '+[from,x,z])
  const step=lectureStep(x,z,y)
  assert.notEqual(step,null)
  y=step??lectureY(Math.round((y-lectureY(0))/4.14))
 }
 assert.equal(y,lectureY(to))
}
import {revs} from '../dist/engine.js'
import {frame} from '../dist/layout.js'
import {nearby,openDoors,drive,moveCar,service} from '../dist/mobility.js'
assert.equal(world.elevators.length,45)
const stream=new Float32Array(api.memory.buffer,api.address(-1),world.count*20)
// Probe the actual triangle stream. Two coplanar faces can alternate between
// frames even when each face looks correct in a still image.
function horizontalLayers(x,y,z){
 let hits=0
 const edge=(i,j)=>(stream[i]-x)*(stream[j+2]-z)-(stream[i+2]-z)*(stream[j]-x)
 for(let i=0;i<stream.length;i+=20){
  if(Math.abs(stream[i+1]-y)>.0001||stream[i+1]!==stream[i+6]||stream[i+1]!==stream[i+11])continue
  const a=edge(i,i+5),b=edge(i+5,i+10),c=edge(i+10,i)
  if(Math.min(a,b,c)>0||Math.max(a,b,c)<0)hits++
 }
 return hits
}
assert.equal(horizontalLayers(379.21,17,92.4),1,'LHC top landing ceiling')
assert.equal(horizontalLayers(375.3,3.466,-187.1),1,'Single POD shade canopy')
for(const bank of world.elevators){
 const {stops,site,place}=bank
 const count=({1:5,3:3,4:4,7:3,24:7})[place]??residenceAt(place).plan.floors
 assert.equal(stops.length,count)
 for(const stop of stops){
  const d=[2.15,1.8,1.45].find(d=>world.clear(...site.at(0,d),stop.n))
  assert(d,'No landing '+[place,stop.n])
  const [x,z]=site.at(0,d)
  assert.equal(nearby(world,{x,z,y:stop.y+1.68,yaw:site.a-Math.PI/2})===stop,true,'Call button '+[place,stop.n])
  const part=stop.panels[0],before=stream.slice(part.begin,part.end)
  openDoors(stop,1)
  assert.notDeepEqual(stream.slice(part.begin,part.end),before)
  openDoors(stop,0)
  assert.deepEqual(stream.slice(part.begin,part.end),before)
 }
}
for(let n=0;n<4;n++){
 assert(world.clear(364,73,n)&&world.clear(364,85.9,n))
 assert(!world.clear(364,86.5,n))
}
assert.equal(world.cars.length,28)
for(const car of world.cars){
 const start=car.pose
 assert(world.fits(car,start)&&!world.clear(start.x,start.z),car.key+' parking')
 assert([[-1.49,.35],[1.49,.35],[0,2.83],[0,-2.83]].some(p=>{
  const [x,z]=start.at(...p)
  return world.clear(x,z)&&nearby(world,{x,z,y:1.84})===car
 }),'Car inaccessible '+car.key)
 car.door=.92;moveCar(car)
 for(const {begin,end} of car.parts)for(let i=begin;i<end;i+=20)
  for(let j=i;j<i+15;j+=5)assert(Number.isFinite(stream[j]+stream[j+1]+stream[j+2]))
 let free=0
 for(const dir of [-1,1]){
  for(let i=0;i<80;i++)drive(car,dir,0,false,.025,world)
  free=Math.max(free,Math.hypot(car.pose.x-start.x,car.pose.z-start.z))
  for(let j=0;j<15;j++)drive(car,0,0,true,.1,world)
  assert.equal(car.speed,0)
  assert(world.fits(car,car.pose))
  Object.assign(car,{pose:start,roll:0,steer:0,door:0,y:0,slip:0,stalled:false,impact:0,dent:null,parked:0,skid:false,brakeLights:false})
 }
 assert(free>3,car.key+' cannot leave the parking bay')
 moveCar(car)
}

assert.deepEqual(new Set(world.cars.map(c=>c.model)),new Set(['sedan','suv','coupe']))
{
 const c=world.cars[0],initial={...c},road={fits:()=>true,ground:()=>0}
 // A hard side scrape should slide, while a direct collision can stall.
 const scrape={...initial,pose:frame(0,0,0),speed:20}
 drive(scrape,1,0,false,.032,{...road,fits:(_,p)=>p.x<0},true)
 assert(scrape.dent&&!scrape.stalled&&scrape.speed>10&&scrape.pose.x<0)
 const tap={...initial,speed:2}
 drive(tap,0,0,false,.02,{fits:()=>false})
 assert(tap.dent&&tap.dent.depth<.06&&!tap.stalled)
 for(const model of ['sedan','suv','coupe']){
  const idle=revs({model,speed:0},0,false,0)
  const up=revs({model,speed:8},1,false,0)
  assert(up.gear===1&&up.hz>idle.hz)
  assert(revs({model,speed:-3},-1,false,3).gear===0)
 }
 const body=c.parts[0],snapshot=()=>stream.slice(body.begin,body.end),clean=snapshot()
 c.speed=11
 for(let i=0;i<10;i++){
  drive(c,0,1,true,.035,road)
  world.tracks.mark(c,road.ground)
 }
 assert(c.brakeLights&&c.skid&&c.slip>.4&&c.pose.a>initial.pose.a)
 const track=world.tracks.owner.parts[0]
 assert(stream[track.begin+1]>.15)
 world.tracks.breakLine()
 c.pose=initial.pose;c.steer=c.slip=0
 drive(c,1,0,false,.025,{fits:()=>false})
 assert(!c.stalled&&c.dent&&c.dent.depth<.22&&c.speed===0,'Ordinary impact keeps engine running')
 const shallow=c.dent.depth
 drive(c,-1,0,false,.05,road)
 assert(c.speed<0,'Can reverse out after contact')
 c.speed=0
 for(let i=0;i<140;i++)drive(c,1,0,false,.03,road)
 const cruise=c.speed
 for(let i=0;i<120;i++)drive(c,1,0,false,.03,road,true)
 assert(c.speed>cruise*1.5)
 const boosted=c.speed
 drive(c,1,0,false,.03,road)
 assert(c.speed< boosted&&c.speed>boosted-1)
 assert(revs(c,1,true,2).rpm>revs(c,.25,false,2).rpm)
 c.pose=initial.pose
 drive(c,1,0,false,.025,{fits:()=>false},true)
 assert(c.stalled&&c.dent.depth>shallow&&c.impact>=15&&c.speed===0)
 assert(!drive(c,1,0,false,.05,road))
 c.roll=0;moveCar(c)
 assert.notDeepEqual(snapshot(),clean)
 assert(!service(c,c.parked+179999))
 assert(service(c,c.parked+180000))
 assert(!c.stalled&&!c.dent)
 assert.deepEqual(snapshot(),clean)
 Object.assign(c,initial)
}
const grove=groves(world,api)
for(const m of grove.models){
 assert.equal(m.vertices.length%30,0)
 assert.ok(m.vertices.every(Number.isFinite),'Invalid tree geometry')
}
for(let q=0;q<4;q++){
 const models=grove.visible({x:38,y:15.8,z:-152,yaw:.44,pitch:-.068},q,.89,.52)
 assert.ok(models.some(m=>m.vertices.length>30000),'Missing 3D trees')
 for(const m of models)assert.ok(m.instances.subarray(0,m.count*8).every(Number.isFinite))
}
import {mph,walkLevel,lrc,lrcDeck,messSite,arcadeLevel,deckHeight,halls,cafes,areaPose,shade,parking,walks,residenceAt} from '../dist/layout.js'
import {places,hostelPins,anchors,firstCafe} from '../dist/places.js'
assert(world.count>1100000&&world.count<1650000)
import {sportsViews,pavilion,masts} from '../dist/sports.js'
for(const {name,p:[x,z]} of sportsViews)assert(world.clear(x,z),name+' arrival')
function route(x,z,X,Z){
 for(let i=0;i<=300;i++)assert(world.clear(x+(X-x)*i/300,z+(Z-z)*i/300),'Walking route '+[x,z,X,Z,i])
}
assert.equal(masts.length,4)
for(const [x,z] of masts){
 assert(!world.clear(x,z)&&world.lights.some(([u,h,v])=>h>22&&Math.hypot(x-u,z-v)<1.5))
}
route(-94,-160,-94,-150) // Former nets are part of the open oval.
for(const x of [-7.1,-3.1])route(x,-105,x,-128)
assert(!world.clear(-5.1,-120)&&!world.clear(-3.1,-129))
route(...pavilion.at(0,1),...pavilion.at(0,-4.02))
route(...pavilion.at(0,-4.02),...sportsViews[10].p.slice(0,2))
for(let i=0;i<12;i++)assert(Math.abs(world.floor(...pavilion.at(0,-.225-.45*i))-(.115+(i+1)*.19))<.001)
assert(!world.clear(...pavilion.at(14,-5.45)))
import {gallery,volley,hockey,football,grandstandStep,seatFloor} from '../dist/athletics.js'
assert(football.x<gallery.x&&gallery.x<volley.x&&volley.z>hockey.z)
assert(!world.clear(...volley.at(0,0))&&world.clear(...volley.at(0,8)))
assert(!world.instances.some(([,x,,z])=>Math.abs(x+10)<18&&Math.abs(z+306)<12))
route(-15,-182,-15,-245)
route(-15,-245,-41,-262)
route(-41,-262,-41,-332)
route(-44,-321,-44,-343)
route(-44,-343,-41,-343)
route(-41,-343,-41,-410)
route(-41,-287,-10,-287)
route(-10,-287,-15,-305) // Pass beside the referee stand.
for(const side of [-1,1]){
 const step=(x,z,h)=>grandstandStep(...gallery.at(x,z),h)
 let h=.115
 for(let i=0;i<30;i++){
  h=step(0,side*(43.02-i*.36),h)
  assert(Math.abs(h-(.16+.18*(i+1)))<.001,'stadium stair '+i)
 }
 assert(Math.abs(step(0,0,h)-5.56)<.001)
 assert.equal(step(0,33,.115),undefined)
 assert.equal(step(7,15,h),null)
 for(let x=0;x<=3.13;x+=.1){
  h=step(side*x,6,h)
  assert(h!=null)
 }
 assert.equal(h,seatFloor)
 for(let x=3.13;x>0;x-=.1)h=step(side*x,6,h)
 for(let i=29;i>=0;i--)h=step(0,side*(43.02-i*.36),h)
 assert(Math.abs(h-.34)<.001)
 assert.equal(step(0,43.35*side,h),.16)
 assert(world.clear(...gallery.at(0,43.75*side)))
 route(...gallery.at(0,5*side),...gallery.at(4.35*side,5*side))
 route(...gallery.at(0,-5*side),...gallery.at(4.35*side,-5*side))
 assert(!world.clear(...gallery.at(4*side,10.57*side)))
}
route(-68,-178,-68,-210)
route(-68,-202,-33,-202)
route(-95,-210,-59,-210)
route(-59,-210,-59,-223)
route(-59,-223,-53,-223)
route(-29,-178,-29,-224)
route(-29,-224,-19,-224)
route(-95,-184,-95,-238)
import {roomsOn,stairs,lifts,vsbPose,vsbFloor,stairHeight} from '../dist/vsb.js'
import {vsb,vsbLounge,rise,inRoom,wingEnd,stairZ,signUV,liftSign} from '../dist/layout.js'
assert.deepEqual([stairs.length,lifts.length],[5,6])
for(let i=0;i<liftSign+10;i++){
 const [u,v,x,y]=signUV(i)
 assert(u>=0&&v>=240&&x<=512&&y<=512)
}
for(let n=0;n<=6;n++){
 const rooms=roomsOn(n)
 assert.equal(rooms.size,n?43:40)
 for(const id of [5,10,15,20])assert(!rooms.has(id))
 for(const id of [45,46,47])assert.equal(rooms.has(id),!!n)
 const free=(x,z)=>world.clear(...vsb.site.at(x,z),n)
 for(const [i,[x,z,a,,depth]] of rooms){
  assert(free(...vsbPose(n,'R'+i)),'Room navigation '+i)
  assert(!free(x+Math.sin(a)*depth,z-Math.cos(a)*depth),'Window barrier '+i)
  assert(free(x+Math.sin(a)*(depth-.7),z-Math.cos(a)*(depth-.7)),'Window approach '+i)
  for(let d=-2;d<=1.4;d+=.16)assert(free(x-Math.sin(a)*d,z+Math.cos(a)*d),'Room '+i+' floor '+n+' at '+d)
 }
 const view=vsbPose(n,'view')
 for(const key of ['R10','R20'])assert.deepEqual(vsbPose(n,key),view)
 assert(view[0]>19&&view[2]<17&&view[1]===0&&view[3]===0,'Open corridor view')
 for(const key of ['R5','R15'])assert.deepEqual(vsbPose(n,key),vsbPose(n,'westView'))
 for(const s of [-1,1]){
  for(const side of [-1,1])for(let x=16.2;x<19;x+=.18){
   assert(free(side*x,.78*s),'Clear passage '+[x,s,n])
   assert(!free(side*x,1.35*s),'Missing corridor grille '+[x,s,n])
   assert(!vsbFloor(side*x,2*s,n),'No floor outside grille')
  }
  assert(!free(19.51*s,-4.45),'Gap beside lift bank '+[s,n])
  assert(free(24*s,-4.45),'Space beyond lift bank '+[s,n])
 }
 assert(!free(-3.72,-1.85),'Gap beside central lifts')
 for(const x of [29.7,31,32.4])for(let z=-4;z<=4;z+=.1)assert(free(x,z),'Clear right landing '+[x,z,n])
 for(const key of ['lobby','view','westView','left','right','middle','L1','L2','L3','L4','L5','L6','S1','S2','S3','S4','S5','W1','W2','W3','W4'])assert(free(...vsbPose(n,key)),key+' floor '+n)
 for(let x=-26;x<26;x+=.2)assert(free(x,0),'Middle '+x)
 for(const s of [-1,1])for(let z=-stairZ;z<stairZ;z+=.2)assert(free(26*s,z),'Wing '+z)
 for(const s of [-1,1]){
  for(let t=26;t<32.56;t+=.12)assert(free(s*t,0),'Open view approach')
  assert(!free(s*33,0),'Outer grille')
  assert(free(-31,1.68*s),'Clear side of west overlook')
  if(n)assert(!free(1.5*s,3.8),'Front room partition')
  if(n>1)assert(free(-1.08+1.68*s,-9),'Clear rear overlook')
  for(const e of [-1,1]){
   const inside=(right,depth)=>free(s*(24.4-depth),e*stairZ-s*right)
   for(let d=-1.6;d<4.95;d+=.1)assert(inside(0,d),'Washroom aisle '+[s,e,n,d])
   for(const d of [3.15,4.65]){
    for(let x=-1.75;x<2.4;x+=.1)assert(inside(x,d),'Stall doorway '+[s,e,n,x,d])
    assert(!inside(-2.5,d),'Toilet fixture')
   }
   assert(!inside(0,5.4),'Frosted window')
   assert(!inside(-2.7,1.2)&&!inside(2.7,.66),'Basin and urinal')
   assert(!inside(1.4,3.9)&&!inside(-1.4,3.9),'Stall partitions')
   assert(free(s*26,e*(wingEnd-.65)),'End landing')
   assert(!free(s*26,e*wingEnd),'Solid end wall')
   assert(!free(s*30,e*wingEnd),'Stair grille')
  }
 }
 if(n)assert(!free(0,6),'Front room window')
 if(n>1)assert(!free(0,-10),'Rear grille')
 if(n===1){
  assert(free(...vsbPose(n,'common')))
  for(let z=1;z>-21;z-=.16)assert(free(0,z),'Lobby to common room '+z)
  for(const [x,z] of [[-2.57,-15.29],[3.09,-14.3],[8,-14.09],[-7.94,-13.19],[-5.4,-18.12],[5.52,-19.27]])assert(!free(x,z),'Lounge furniture '+x)
 }
 const [X,Z]=vsbLounge.at(0,-4)
 assert.equal(inRoom(vsb,{x:X,y:2.32+rise*n,z:Z}),n===1)
}
// Follow both lanes across every landing, including the rotated emergency staircase.
for(const [x,z,a] of stairs){
 const clear=(v,n)=>world.clear(...vsb.site.at(x+1.37*Math.cos(a)-v*Math.sin(a),z+1.37*Math.sin(a)+v*Math.cos(a)),n)
 assert(!clear(-.83,6)&&clear(.83,6),'Guard only the open side at the top')
 for(let n=0;n<6;n++)assert(clear(-.83,n),'Keep the ascending flight clear')
}
for(const [x,z,a] of stairs)for(let n=0;n<6;n++)for(const up of [true,false]){
 for(const lane of a===-Math.PI/2?[.83]:[.83,1.51,2.45]){
  const path=[[0,-lane],[5.81,-lane],[5.81,lane],[0,lane]]
  if(!up)path.reverse()
  let y=.64+(n+!up)*rise
  for(let j=1;j<path.length;j++)for(let i=1;i<=56;i++){
   const [u,v]=path[j-1].map((p,m)=>p+(path[j][m]-p)*i/56)
   const X=x+u*Math.cos(a)-v*Math.sin(a),Z=z+u*Math.sin(a)+v*Math.cos(a)
   let next=stairHeight(X,Z,y)
   if(next===undefined){
    const level=Math.round((y-.64)/rise)
    assert(world.clear(...vsb.site.at(X,Z),level),'Blocked stair threshold')
    next=.64+level*rise
   }
   assert(next!==null&&Math.abs(next-y)<.09,'Broken stair at '+[X,Z,y])
   y=next
  }
  assert.equal(y,.64+(n+up)*rise)
 }
}
assert(!world.clear(-110,-210),'Pool water')
assert.equal(geo.lots.length,47)
assert.equal(geo.roads.length,86)
assert.equal(places.length,39)
assert.equal(halls.length,8)
assert.equal(cafes.length,10)
for(const q of academicSites(geo).slice(0,5)){
 const mid=stairCentre(q)
 const path=[]
 for(let i=0;i<=50;i++)path.push([mid-1.3,-2.5-i*.1])
 for(let i=1;i<=26;i++)path.push([mid-1.3+i*.1,-7.5])
 for(let i=1;i<=50;i++)path.push([mid+1.3,-7.5+i*.1])
 for(const [from,to] of [[0,1],[1,2],[2,1],[1,0]]){
  let y=levelY(from)
  for(const [u,v] of from<to?path:[...path].reverse()){
   assert(world.clear(...q.at(u,v),Math.round((y-.18)/4.14)),q.name+' stair '+[from,u,v,y])
   const step=podStep(q,u,v,y)
   assert.notEqual(step,null)
   y=step??levelY(Math.round((y-.18)/4.14))
  }
  assert.equal(y,levelY(to))
 }
}
const coffeeSite=cafes[6].site
assert(world.clear(427,-74))
for(let u=-31;u<=0;u+=.1)assert(world.clear(...coffeeSite.at(u,7)),'Nescafe ramp '+u)
for(const [,x,,z] of world.instances){
 const [u,v]=coffeeSite.inverse(x,z)
 assert(!(u< -12&&u> -29.25&&Math.abs(v-7)<2),'Ramp greenery')
}
for(const {name,index,door,road,front,site} of halls){
 if(index===24){
  for(let z=road;z>=-19;z-=.2)assert(world.clear(...site.at(0,z)),'VSB entrance')
  continue
 }
 // Simulate the centre line from the road through the porch and both sides of the doorway.
 for(const x of [-.75,0,.75])for(let z=Math.max(11,road-front);z>=-11;z-=.15)
  assert(world.clear(...door.at(x,z)),name+' obstructed approach at '+x+', '+z)
 assert(world.clear(...door.at(-1.1,-10.3)),name+' room view obstructed')
 assert.equal(world.floor(...door.at(0,-6)),.64)
 assert(world.ceiling(...door.at(0,-6))>18)
 for(const pos of index===22?[[8.8,-6],[2.98,-1.5],[-5.4,-8.12],[-4.36,-2.13],[-8.1,-5.6],[5.55,-11.61]]:[[8.8,-6],[2.92,-3.91],[-5.4,-8.12],[-5.85,-1.07],[8.14,-5.6]])
  assert(!world.clear(...door.at(...pos)),name+' missing room collision '+pos)
 assert.deepEqual(places[index][3].slice(2),door.point(0,1.92,0))
}
assert(world.clear(532,-163)&&world.clear(501,-190),'Former kiosks should be clear')
assert(world.ceiling(...messSite.at(-41,40))>=14.2,'Raised arcade roof clearance')
assert.deepEqual(anchors[firstCafe+8],[509.85,-169.6])
// Allow for both the carriageway and the 1.8 m pavement on the three sides.
for(const [id,,path] of geo.roads){
 if(![987953069,1201592400,1201592401].includes(id))continue
 for(let j=1;j<path.length;j++){
  const [x,z]=path[j-1],[X,Z]=path[j],n=Math.ceil(Math.hypot(X-x,Z-z)*10)
  for(let i=0;i<=n;i++){
   const [u,v]=cafes[8].site.inverse(x+(X-x)*i/n,z+(Z-z)*i/n)
   const gap=Math.hypot(Math.max(0,Math.abs(u-.76)-3.31),Math.max(0,Math.abs(v-.61)-2.71))
   assert(gap>(id===987953069?3.65:2.7)+1.85,'Cafe encroaches on footway '+id)
  }
 }
}
for(const {site,i,name} of cafes){
 assert.deepEqual(anchors[firstCafe+i],site.at(0,0))
 if(i===9){
  const dah=residenceAt(26)
  assert(world.clear(...site.at(-8.61,.06)),'Fruit stall view')
  assert(site.inverse(dah.site.x,dah.site.z)[1]>40&&dah.site.inverse(site.x,site.z)[1]<-40)
  for(let v=8;v>=-7;v-=.1)assert(world.clear(...site.at(0,v)),'Store entrance '+v)
  assert.equal(world.floor(...site.at(0,-3)),.5)
  assert(!world.clear(...site.at(-2.5,-2.1))&&!world.clear(...site.at(2.4,0)))
  world.slideDoors(site.x,site.z)
  assert.equal(world.leaves.filter(l=>l.amount===1&&l.portal===site).length,2)
  world.slideDoors(...site.at(0,7))
 }else assert(!world.clear(site.x,site.z),name+' kiosk collision')
 const [x,y,z]=areaPose(i)
 assert(y>world.ceiling(x,z),name+' area view')
 const u=i===5?-2:0
 for(let v=3;v<=9;v+=.1)assert(world.clear(...site.at(u,v)),name+' counter approach')
}
import {shot} from '../dist/activities.js'
const cvr=residenceAt(8),hjb=residenceAt(23)
assert.equal(vsb.id,1595241771)
assert.equal(cvr.id,1369523315)
assert(cvr.court)
assert.deepEqual([cvr.w,cvr.d],[residenceAt(25).w,residenceAt(25).d])
const pm=residenceAt(22)
assert(world.clear(...pm.door.at(-5.63,-3.46)),'Lounge view')
assert(pm.door.inverse(648.2,-418.1)[1]>12,'PM-AJAY faces the western forecourt')
for(let v=-11;v<12;v+=.1)assert(world.clear(...pm.door.at(0,v)),'PM-AJAY entrance')
for(const {site,w} of walks)for(const x of [0,w*.45,-w*.45])
 assert(!world.fits(null,frame(...site.at(x,0),site.a)),'Pedestrian shade blocks vehicles')
for(const x of [-16,-8,0,8,16])
 assert(world.fits(null,frame(...pm.site.at(x,29),pm.site.a+Math.PI/2)),'PM-AJAY driveway')
const canopy=walks.at(-1).site
for(const x of [-5.5,5.5]){
 assert(!world.clear(...canopy.at(x,3.1)),'Cycle parking by CVR')
 assert(world.clear(...canopy.at(x,1)),'Clear walking lane by cycles')
}
for(let x=-17;x<=17;x+=.25)assert(world.clear(...vsb.site.at(x,-23)),'VSB rear garden')
for(const j of [-12,0,12]){
 assert(!world.clear(...mph.at(-24,j)),'MPH west service block')
 assert(world.clear(...mph.at(24,j)),'MPH east end open')
}
assert(world.clear(...mph.at(4,25)))
for(let j=20;j>=0;j-=.25)assert(world.clear(...mph.at(0,j)),'MPH entry '+j)
assert(world.ceiling(...mph.at(0,0))>=12)
assert(!world.clear(...mph.at(9,16)))
assert.deepEqual([18.8,18,17.3,15].map(j=>Math.round(walkLevel(...mph.at(0,j))*100)),[27,42,57,73])
for(let v=44;v>=29;v-=.25)assert(world.clear(...messSite.at(0,v)),'Dining portico approach '+v)
for(const [u,v] of [[5.4,19],[0,32],[-32,40]])assert(world.clear(...messSite.at(u,v)),'Dining entry')
for(let v=42;v>=12.7;v-=.25)assert(world.clear(...messSite.at(-32,v)),'Amul aisle '+v)
for(let u=-32;u<=-15;u+=.25)assert(world.clear(...messSite.at(u,19)),'Dining side entry '+u)
let elevation=.54
for(let j=0;j<=200;j++){
 const t=1-Math.abs(j-100)/100
 elevation=arcadeLevel(-37.5-2.15*Math.sin(t*Math.PI),31+2.15*Math.cos(t*Math.PI),elevation)
 assert(Math.abs(elevation-(.54+t*deckHeight))<.001,'Amul stair '+j)
 if(j===100)for(let z=28.86;z>12;z-=.1)assert.equal(arcadeLevel(-37.4,z,elevation),.54+deckHeight)
}
assert.equal(arcadeLevel(-32,18,.54),undefined)
assert.equal(arcadeLevel(-32,28.5,.54+deckHeight),null)
const [lateral,forward]=vsb.door.inverse(hjb.door.x,hjb.door.z)
assert(Math.abs(lateral)<1.5&&Math.abs(forward-44)<1,'HJB must face the BH07 forecourt')
assert(Math.cos(vsb.site.a-hjb.site.a)<-.99)
const north=residenceAt(25),south=residenceAt(26)
const [across,gap]=north.door.inverse(south.door.x,south.door.z)
assert(Math.abs(across)<.01&&gap>28&&gap<30&&Math.cos(north.site.a-south.site.a)<-.9999)
for(let z=0;z<gap;z+=.1)assert(world.clear(...north.door.at(0,z)),'DAH gate-to-gate path')
for(let x=-4;x<=4;x+=.2)assert(!world.clear(...south.site.at(x,-20)),'No street-side DAH South gate')
assert.equal(halls.filter(h=>h.court).length,7)
for(const {court,door,index} of halls){
 if(!court)continue
 assert(!world.clear(...court.at(0,0)),'Net collision')
 assert(world.clear(...court.at(0,index===22?8.35:10.4)),'Court view')
 for(let v=-11;v>=-14.2;v-=.1)assert(world.clear(...door.at(0,v)),'Rear exit '+index)
}
assert(walks.reduce((sum,s)=>sum+s.w,0)>750)
for(const [x,z] of [[545,-427],[516,-354],[486,-278],[457,-205],[445,-186],[403,-186],[278,-276],[313.6,-361.3],[345.8,-437.1]]){
 assert(world.ceiling(x,z)<1,'Canopy blocks a junction '+[x,z])
}
for(const [x,z] of [[530,-390],[502,-319],[473,-245],[355,-188]]){
 assert(world.ceiling(x,z)>3&&world.clear(x,z),'Missing shade on hostel path '+[x,z])
}
for(const {site,w} of walks)for(let x=-w/2+.01;x<w/2;x+=.5){
 const p=site.at(x,0)
 assert(world.clear(...p)&&world.ceiling(...p)>3,'Covered walk route')
}
for(const duration of [.61,.99])for(const dir of [-1,1]){
 const ball=shot(-.62,.62,dir,duration)
 assert(ball(duration*.5).height>.18,'Ball must clear net')
 assert(Math.abs(ball(duration*.765).height-.029)<.001,'Table bounce')
 assert(ball(duration).height>.14&&Math.abs(ball(duration).z-.62)<.001)
}
assert(world.clear(...shade.at(0,0))&&world.ceiling(...shade.at(0,0))>3)
assert(world.clear(...parking.at(0,0))&&world.ceiling(...parking.at(5.42,0))>3)
assert.equal(world.solids.length,18915)
assert(world.count+world.templates<api.triangleCapacity()&&world.templates>30000&&world.plants<40000)
import {suiteFloors,suiteY,suiteStairHeight,suitePose} from '../dist/suites.js'
import {suiteFloor} from '../dist/layout.js'
assert(!residenceAt(24).plan)
for(const hall of halls.filter(h=>h.plan)){
 const p=hall.plan,count=suiteFloors(hall),id=hall.index
 assert.deepEqual([count,p.units.length,p.stairs.length,p.lifts.length],
  id===22?[6,2,2,4]:id===10?[9,4,4,4]:[id===27?6:5,6,4,4])
 for(let n=0;n<count;n++){
  const tag=hall.name+' floor '+n+' '
  const free=(x,z)=>suiteFloor(x,z,n,hall)&&world.clear(...hall.site.at(x,z),n)
  const keys=['common','left','right','rear',...p.lifts.map((_,i)=>'L'+(i+1)),
   ...p.stairs.map((_,i)=>'S'+(i+1)),...p.units.map(([slot])=>'U'+slot)]
  for(const key of keys)assert(free(...suitePose(n,key,hall)),tag+key)
  const mid=(p.inner+p.outer)/2
  for(let x=-mid;x<=mid;x+=.25){
   assert(free(x,p.front+1.3),tag+'front gallery '+x)
   if(n||!p.gap||Math.abs(x)>p.gap+.55)assert(free(x,(p.rear+p.bridge)/2),tag+'bridge '+x)
  }
  for(let z=p.start+.65;z<p.end-.65;z+=.23)for(const s of [-1,1])
   assert(free(s*mid,z),tag+'spine '+[s,z])
  for(const [slot,x,z,a] of p.units){
   const c=Math.cos(a),sn=Math.sin(a)
   const uf=(u,v)=>free(x+c*u-sn*v,z+sn*u+c*v)
   const set=tag+'set '+slot+' '
   if(!n)assert.equal(world.floor(...hall.site.at(x+4*sn,z-4*c)),.64)
   for(let v=1.2;v>=-10.8;v-=.2)if(v<-8.5||v>-6.3)assert(uf(0,v),set+'hall '+v)
   for(const u of [-.8,.8])for(let v=-5.5;v>=-9.3;v-=.2)assert(uf(u,v),set+'sofa aisle '+[u,v])
   for(let u=0;u>=-4.2;u-=.2)assert(uf(u,-2.55),set+'wardrobes '+u)
   for(const v of [-.9,-2.7])for(let u=0;u<=4.6;u+=.2)assert(uf(u,v),set+'washroom '+[u,v])
   for(const side of [-1,1])for(const v of [-5,-9.8])
    for(let d=0;d<=3.8;d+=.2)assert(uf(side*d,v),set+'bedroom '+[side,v,d])
   assert(!uf(0,-11.5)&&!uf(-5.6,-1.8)&&!uf(0,-7.4),set+'barriers')
  }
 }
 for(const [x,z] of p.stairs){
  assert(!world.clear(...hall.site.at(x-.95,z+.4),count-1),hall.name+' top-floor guard')
  assert(world.clear(...hall.site.at(x+.95,z+.4),count-1),hall.name+' top-floor descent')
  for(let n=0;n<count-1;n++)for(const up of [true,false]){
   const path=[[-.95,.4],[-.95,4.8],[.95,4.8],[.95,.4]]
   if(!up)path.reverse()
   let y=suiteY(n+(up?0:1))
   for(let j=1;j<path.length;j++)for(let i=1;i<=48;i++){
    const [u,v]=path[j-1].map((p,m)=>p+(path[j][m]-p)*i/48)
    let next=suiteStairHeight(x+u,z+v,y,hall)
    if(next===undefined){
     const lv=Math.round(y<4.25?(y-.64)/3.61:1+(y-4.25)/3.26)
     assert(world.clear(...hall.site.at(x+u,z+v),lv),hall.name+' stair threshold')
     next=suiteY(lv)
    }
    assert(next!==null&&Math.abs(next-y)<.12,hall.name+' broken stair '+[x,z,n,up,u,v])
    y=next
   }
   assert(Math.abs(y-suiteY(n+(up?1:0)))<.001)
  }
 }
}
for(const [i,[id]] of Object.entries(hostelPins)){
 const p=geo.lots.find(row=>row[0]===id)[2]
 for(const j of [0,1]){
  const dim=p.map(v=>v[j]),centre=(Math.min(...dim)+Math.max(...dim))/2
  assert(Math.abs(anchors[i][j]-centre)<.02)
 }
}
// The LRC is now hollow. Keep all five storeys in the original envelope,
// including thin lift trim that can otherwise pierce distant structures.
import {inLibrary,libraryDisplay,libraryStep,libraryY,libraryPose,libraryRooms,libraryPlan} from '../dist/library.js'
{
 const floors=world.ranges.filter(g=>Number.isInteger(g.id))
 assert.deepEqual(floors.map(g=>g.id),[0,1,2,3,4])
 const start=floors[0].first,stop=world.ranges.at(-1).first
 const stream=new Float32Array(api.memory.buffer,api.address(-1)+80*start,(stop-start)*20)
 for(let i=0;i<stream.length;i+=20)for(let j=i;j<i+15;j+=5){
  assert(Math.abs(stream[j]-lrc.x)<29&&Math.abs(stream[j+2]-lrc.z)<29&&stream[j+1]>0&&stream[j+1]<24,'LRC vertex outside envelope')
 }
 const display=libraryDisplay(api,world.ranges)
 const before=hash(stream)
 for(const view of ['isolate','section','explode','open']){
  display(view,2)
  assert.notEqual(hash(stream),before)
 }
 display('',0)
 assert.equal(hash(stream),before,'Closing model views restores geometry')
 assert.equal(libraryPlan.seatsPerRow*libraryPlan.seatRows,150)
 for(let z=16.4;z>=-19;z-=.09){
  assert(world.clear(...lrc.at(0,z)),'Blocked central aisle')
  assert.equal(world.floor(...lrc.at(0,z)),lrcDeck)
 }
 for(let n=0;n<5;n++){
  for(const id of [...libraryRooms[n],'liftL','liftR','left','right']){
   const [x,y,z]=libraryPose(n,id)
   assert(world.clear(x,z,n)&&Math.abs(y-libraryY(n)-1.68)<.001,'Library stop '+n+' '+id)
  }
  if(n)assert.equal(libraryStep(0,-1.5,libraryY(n)),null,'Upper atrium guard')
  if(n===4)continue
  for(const s of [-1,1])for(const dir of [1,-1]){
   const from=dir===1?n:n+1
   let y=libraryY(from)
   for(let i=0;i<=100;i++){
    const angle=dir*(.8-.016*i),x=s*6.8*Math.cos(angle),z=6.8*Math.sin(angle)-1.5
    const next=libraryStep(x,z,y)
    assert(next!=null&&Math.abs(y-next)<.08&&world.clear(...lrc.at(x,z),from),'LRC stair discontinuity')
    y=next
   }
   assert.equal(y,libraryY(from+dir))
  }
 }
}
// Lake portico. Follow the flat return aisles, then climb and descend
// each outside stair, including the transition to the first-floor passage.
{
 const route=(points,n=0)=>{
  let [x,z]=points[0],y=libraryY(n)
  for(const [X,Z] of points.slice(1)){
   const steps=Math.ceil(Math.hypot(X-x,Z-z)/.1)
   for(let i=1;i<=steps;i++){
    const u=x+(X-x)*i/steps,v=z+(Z-z)*i/steps
    const level=Math.round((y-lrcDeck)/3.9)
    const h=libraryStep(-u,-v,y)
    const next=h===undefined?libraryY(level):h
    assert(inLibrary(-u,-v)&&next!==null&&Math.abs(next-y)<.15&&world.clear(...lrc.at(-u,-v),level),'Lake route '+[u,v,y,next])
    y=next
   }
   x=X;z=Z
  }
  return y
 }
 assert(!world.clear(...lrc.at(0,-19.36)))
 assert(!world.clear(...lrc.at(0,-25.32)))
 for(const s of [-1,1]){
  for(let z=29;z>=25;z-=.1){
   const at=lrc.at(-s*2,-z)
   assert(world.clear(...at)&&Math.abs(world.floor(...at)-world.floor(...lrc.at(-s*2,.1-z)))<.04)
  }
  const bend=Array.from({length:25},(_,i)=>[s*12.39*Math.sin(i*.04),12+8.89*Math.cos(i*.04)])
  const walk=[[s*2,25.8],[s*2,22],...bend,[s*10,15.8]]
  if(s<0)assert.equal(route([...walk,[-22,15.8]]),lrcDeck)
  const pathToFront=[...walk,[s*9.75,14.76],[s*7.25,12.06],[0,12.06],[0,-15.4]]
  assert.equal(route(pathToFront),lrcDeck)
  assert.equal(route(pathToFront.reverse()),lrcDeck)
  const flight=Array.from({length:65},(_,i)=>{
   const t=.3+.79*i/64
   return [s*15.93*Math.sin(t),12+11.43*Math.cos(t)]
  })
  const path=[[0,22.9],...flight,[s*14,15.8],[0,15.8]]
  assert.equal(route(path),libraryY(1))
  assert.equal(route(path.reverse(),1),lrcDeck)
 }
}
// The east gate and both waiting areas are reachable from the street.
{
 const free=(x,z)=>world.clear(...lrc.at(x,z))
 for(const x of [-1.6,0,1.6]){
  let y=world.floor(...lrc.at(x,41))
  for(let z=41;z>=16.2;z-=.1){
   const next=world.floor(...lrc.at(x,z))
   assert(free(x,z)&&Math.abs(next-y)<.05,'LRC approach '+[x,z])
   y=next
  }
  assert.equal(y,lrcDeck)
 }
 for(const s of [-1,1]){
  for(let x=0;x<=14.8;x+=.1){
   assert(free(s*x,23.35),'LRC side landing '+[s,x])
   assert.equal(world.floor(...lrc.at(s*x,23.35)),lrcDeck)
  }
  for(const [x,z] of [[10.6,26],[13.3,25],[10.55,20.5],[2.42,20],[7,22]])
   assert(!free(s*x,z),'LRC fixture '+[s,x,z])
  for(let z=21.5;z<=25.1;z+=.1)assert(free(s*10.5,z),'LRC bag access')
 }
 assert(!free(16.04,22.52)&&free(15.64,24.1),'LRC vending access')
 for(const [,x,,z] of world.instances){
  const [u,v]=lrc.inverse(x,z)
  assert(Math.abs(u)>8||v<16||v>31,'Plant blocks LRC stairs')
 }
}
assert(!world.clear(115,-113)&&world.clear(233,-112)&&world.clear(64,-113))
for(let [name,,[x,y,z,u,v,t],[a,b,u2,v2,t2]] of places){
 assert.ok(world.clear(a,b),'Pedestrian pose inside solid at '+name)
 assert.ok(world.ceiling(x,z)<y+world.ground(x,z),'Blocked aerial pose at '+name)
 const yaw=Math.atan2(t-z,u-x),pitch=Math.atan2(v-y,Math.hypot(t-z,u-x))
 api.frame(254,150,x,y+world.ground(x,z),z,Math.cos(yaw),Math.sin(yaw),Math.cos(pitch),Math.sin(pitch),146,0,1)
 const buf=new Uint32Array(api.memory.buffer,api.address(-3),254*150)
 assert(buf.every(x=>(x>>>24)===255))
 assert(new Set(buf).size>20)
 const y2=world.floor(a,b)+1.68,look=Math.atan2(t2-b,u2-a),up=Math.atan2(v2+world.ground(u2,t2)-y2,Math.hypot(t2-b,u2-a))
 api.frame(254,150,a,y2,b,Math.cos(look),Math.sin(look),Math.cos(up),Math.sin(up),146,.5,1,0)
 assert(buf.every(x=>(x>>>24)===255)&&new Set(buf).size>20,'Invalid walk render '+name)
}
for(let mode of [0,1,2]){
 api.bake(world.count,38,-152,mode)
 const frame=fast=>api.frame(432,270,38,15.8,-152,.903,.43,.997,-.068,265,0,1,fast)
 frame(1);frame(0)
 assert(api.geometry()>5000)
 const actual=new Uint32Array(api.memory.buffer,api.address(-3),432*270)
 const snapshot=actual.slice()
 api.ripple(1.8)
 assert(actual.some((v,i)=>v!==snapshot[i]),'Idle update missing')
 api.ripple(0)
 assert(actual.every((v,i)=>v===snapshot[i]),'Animation left stale pixels')
}
console.log('All 39 camera pairs, 28 cars, 45 lifts, 28 lecture rooms, 4 seminar halls, Nalanda stage and balcony, 5 library floors, 8 walk-through hostels, 204 furnished sets, 10 food and shop stops, covered walk, courts, table tennis, collision, water, lighting and animation replay checks passed.')
