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
assert.equal(hash(file('places.js').toString().replaceAll('\r','')),'f3790a7affd2b2954b238e5b9f4003f64b61482a7a426d7ee6bc578dcefd9252')
assert.equal(world.meshes.length,30)
assert.equal(world.instances.length,world.plants)
assert.ok(!world.clear(47,-33),'Fountain collision')
assert.equal(rounded(world.instances),'aad900d10e1d6d78e70b09dcf0e4bb660355f438be4409cf70a86e8574312dd9')
assert.equal(rounded(world.solids),'4880f454a19730250c143efaae6a2c02773ce3732a22b12bd10165b2f1ad0628')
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
import {halls,cafes,areaPose,shade,parking} from '../dist/layout.js'
import {places,hostelPins,anchors,firstCafe} from '../dist/places.js'
assert(world.count<487366&&world.count>365023)
assert.equal(geo.lots.length,47)
assert.equal(geo.roads.length,86)
assert.equal(places.length,38)
assert.equal(halls.length,8)
assert.equal(cafes.length,9)
for(const {name,index,door,road,front} of halls){
 // Simulate the centre line from the road through the porch and both sides of the doorway.
 for(const x of [-.75,0,.75])for(let z=Math.max(11,road-front);z>=-11;z-=.15)
  assert(world.clear(...door.at(x,z)),name+' obstructed approach at '+x+', '+z)
 assert(world.clear(...door.at(-1.1,-10.3)),name+' room view obstructed')
 assert.equal(world.floor(...door.at(0,-6)),.64)
 assert(world.ceiling(...door.at(0,-6))>18)
 for(const pos of [[8.8,-6],[2.92,-3.91],[-5.4,-8.12],[-5.85,-1.07],[8.14,-5.6]])
  assert(!world.clear(...door.at(...pos)),name+' missing room collision '+pos)
 assert.deepEqual(places[index][3].slice(2),door.point(0,1.92,0))
}
for(const {site,i,name} of cafes){
 assert.deepEqual(anchors[firstCafe+i],site.at(0,0))
 assert(!world.clear(site.x,site.z),name+' kiosk collision')
 const [x,y,z]=areaPose(i)
 assert(y>world.ceiling(x,z),name+' area view')
 const u=i===5?-2:0
 for(let v=3;v<=9;v+=.1)assert(world.clear(...site.at(u,v)),name+' counter approach')
}
assert(world.clear(...shade.at(0,0))&&world.ceiling(...shade.at(0,0))>3)
assert(world.clear(...parking.at(0,0))&&world.ceiling(...parking.at(5.42,0))>3)
assert.equal(world.solids.length,487)
assert(world.count+world.templates<520000&&world.templates>30000&&world.plants<40000)
for(const [i,[id]] of Object.entries(hostelPins)){
 const p=geo.lots.find(row=>row[0]===id)[2]
 for(const j of [0,1]){
  const dim=p.map(v=>v[j]),centre=(Math.min(...dim)+Math.max(...dim))/2
  assert(Math.abs(anchors[i][j]-centre)<.02)
 }
}
assert(!world.clear(115,-113)&&!world.clear(233,-112)&&world.clear(64,-113))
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
console.log('All 38 camera pairs, 8 walk-through hostels, 9 food stops, collision, water, lighting and animation replay checks passed.')
