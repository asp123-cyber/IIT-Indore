import fs from 'node:fs'
import assert from 'node:assert/strict'
import {build} from '../dist/world.js'
import {actorRig} from '../dist/actors.js'
import {createHunt,distance,bearing,offset} from '../dist/hunt.js'
const file=name=>fs.readFileSync('dist/'+name)
const api=(await WebAssembly.instantiate(file('render.wasm'),{})).instance.exports
const world=build(api,JSON.parse(file('campus.json')),new Int16Array(file('terrain.bin').buffer),new Uint8Array(file('actors.bin')).buffer,actorRig)
assert(world.count+world.templates<api.triangleCapacity())
let seed=53
const g=createHunt(world,()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296))
for(const n of [1,3]){
 g.restart(n);g.equipRifle();g.status='playing'
 const h=g.player
 for(let i=0;i<40;i++){
  const point=offset(h,i*2.39996,2+i*.175)
  if(g.nav.clear(point))Object.assign(g.enemies[i],point)
 }
 const costs=[]
 let closest=Infinity
 for(let t=0;t<1800&&g.status==='playing';t++){
  h.yaw+=.017
  const now=performance.now()
  g.advance(1/60,1,Math.cos(t/80),true,t%260<205)
  costs.push(performance.now()-now)
  for(const e of g.enemies)if(e.hp&&Math.abs(e.x-h.x)<3){
   const d=distance(h,e)
   closest=Math.min(closest,d)
   assert(d>.78,'contact failed at '+d)
  }
 }
 costs.sort((a,b)=>a-b)
 console.log({n:g.enemies.length,closest,kills:g.stats.kills,seconds:g.elapsed,simulationMedianMs:costs[Math.floor(costs.length/2)],simulation95Ms:costs[Math.floor(costs.length*.95)]})
}
