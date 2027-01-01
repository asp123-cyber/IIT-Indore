import fs from 'node:fs'
import assert from 'node:assert/strict'
import {build} from '../dist/world.js'
import {createHunt,distance,center,bearing} from '../dist/hunt.js'
import {vsb} from '../dist/layout.js'
import {vsbPose} from '../dist/vsb.js'
const file=name=>fs.readFileSync('dist/'+name)
const api=(await WebAssembly.instantiate(file('render.wasm'),{})).instance.exports
const world=build(api,JSON.parse(file('campus.json')),new Int16Array(file('terrain.bin').buffer),new Uint8Array(file('actors.bin')).buffer)
assert(world.count+world.templates<api.triangleCapacity())
let seed=0
const g=createHunt(world,()=>seed)
assert.equal(g.enemies.length,5)
assert.equal(new Set(g.enemies.map(e=>e.speed)).size,2)
for(const e of g.enemies)assert(g.nav.range(e)>0)
const first=g.room
seed=.999;g.restart();assert.notEqual(first,g.room)
for(const id of [1,2,3,4,6,7,8,9,11,12,13,14,16,17,18,19]){
 const [x,z]=vsb.site.at(...vsbPose(0,'R'+id))
 assert(g.nav.range({x,z})>0,'Reachable room '+id)
}
g.status='playing'
for(let i=0;i<600;i++)g.advance(.08,0,0,false,false)
assert.equal(g.status,'lost')
g.restart();g.status='playing'
const p=g.player
// Reach the weapon through the entrance, corridor and open room door.
const [u,v]=vsb.site.inverse(g.pickup.x,g.pickup.z)
for(const [a,b] of [[0,0],[u,0],[u,v]]){
 const [x,z]=vsb.site.at(a,b)
 p.yaw=bearing(p,{x,z})
 for(let i=0;i<120&&distance(p,{x,z})>.15;i++)g.advance(.04,1,0,true,false)
 assert(distance(p,{x,z})<=.15,'Walk to '+[a,b]+' reached '+vsb.site.inverse(p.x,p.z))
}
assert(g.armed)
for(let i=0;i<1100&&g.status==='playing';i++){
 const e=g.enemies.filter(e=>e.hp&&g.nav.sight(p,e)).sort((a,b)=>distance(p,a)-distance(p,b))[0]
 if(e){p.yaw=bearing(p,e);p.pitch=-.08}
 g.advance(.055,0,0,false,true)
}
console.log(g.status,g.hp,g.elapsed,g.enemies.map(e=>[e.hp,g.nav.range(e)]))
assert.equal(g.status,'won')
g.restart();assert.equal(g.hp,100);assert(!g.armed)
g.status='playing';g.elapsed=280
assert(distance(center,g.player)<9)
g.advance(.1,0,0,false,false);assert.equal(g.radius,9)
Object.assign(g.player,g.pickup)
g.advance(.1,0,0,false,false);assert(g.hp<100)
console.log('Survival checks passed')
