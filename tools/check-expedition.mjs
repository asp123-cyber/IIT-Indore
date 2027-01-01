import assert from 'node:assert/strict'
import fs from 'node:fs'
import {build} from '../dist/world.js'
import {createPursuit} from '../dist/pursuit.js'
import {expedition} from '../dist/expedition.js'
import {vsb,halls,lrc,rise,frame} from '../dist/layout.js'
import {stairs} from '../dist/vsb.js'
import {suiteY} from '../dist/suites.js'
import {libraryY} from '../dist/library.js'
import {academicSites,levelY,stairCentre} from '../dist/academic.js'
import {lectureY} from '../dist/lecture.js'

const file=n=>fs.readFileSync('dist/'+n)
const api=(await WebAssembly.instantiate(file('render.wasm'),{})).instance.exports
const world=build(api,JSON.parse(file('campus.json')),new Int16Array(file('terrain.bin').buffer))
const {nav}=createPursuit(world)
const sounds=[]
const g={nav,stats:{vehicles:0},repairs:0,enemies:[],elapsed:0,shake:0,notify(){},
 sound:id=>sounds.push(id),defeat:e=>{e.hp=0}}
const refreshed=new Set(),trip=expedition(world,g,c=>refreshed.add(c.key)),cam={}
function set(x,z,yaw=0){
 g.player={x,z,yaw,pitch:0,level:0}
 trip.advance(0)
}
function advance(seconds){
 for(let i=0;i<Math.round(seconds*20);i++){
  g.elapsed+=.05;trip.advance(.05)
  if(g.riding){
   trip.camera(cam)
   assert(Number.isFinite(cam.x+cam.y+cam.z+cam.yaw+cam.pitch))
  }
 }
}

// Run the complete door, seat and exit animation in every parking bay.
for(const c of world.cars){
 for(const [u,v] of [[-1.49,.35],[1.49,.35],[0,2.83],[0,-2.83]]){
  set(...c.pose.at(u,v))
  if(nav.clear(g.player)&&trip.vehicle()){
   if(g.car===c)break
   trip.reset()
  }
 }
 assert(g.car===c,c.key+' inaccessible')
 advance(.4)
 assert(c.door>.85)
 advance(.55)
 assert(g.riding&&c.door<.001)
 assert(trip.vehicle())
 advance(.95)
 assert(!g.riding&&!g.car&&nav.clear(g.player))
 assert(refreshed.has(c.key))
}
assert.equal(g.stats.vehicles,world.cars.length)

// Use a real flat section of terrain to exercise the swept contact at
// maximum speed, a near miss, reversing and damage to an occupied car.
const car=world.cars[0],home=car.pose
car.pose=frame(0,0,.4)
assert(world.fits(car,car.pose))
set(...car.pose.at(-1.6,.35))
assert(trip.vehicle())
advance(1)
const views=new Set()
for(let i=0;i<3;i++){
 trip.camera(cam);views.add(cam.y);trip.cycle()
}
assert.equal(views.size,3)
const enemy=(u,v)=>{
 const [x,z]=car.pose.at(u,v)
 return {x,z,hp:6,type:'heavy'}
}
g.enemies=[enemy(.3,3),enemy(1.7,3)]
car.speed=20
trip.advance(.115,1,0,false,true)
assert.deepEqual(g.enemies.map(e=>e.hp),[0,6])
assert(car.splatter&&g.shake&&sounds.includes('impact'))
g.enemies=[enemy(.3,-2.7)]
car.speed=-5
trip.advance(.1,-1,0)
assert(g.enemies[0].hp>0&&g.enemies[0].hp<6&&g.enemies[0].hit>0&&car.splatRear)
g.damageCar(7);assert(!car.stalled)
g.damageCar(100);assert(car.stalled)
g.repairs=1
assert(trip.interact()&&!car.stalled&&car.hp===100&&!car.splatter&&!g.repairs)
g.damageCar(100)
trip.advance(149);assert(car.stalled)
trip.advance(2);assert(!car.stalled&&car.hp===100)
trip.reset()
assert(!g.riding&&car.pose===home&&car.speed===0)

// Every working lift should open, close and land the player on clear ground.
for(const bank of world.elevators){
 const {site,stops}=bank,top=stops.at(-1)
 const d=[2.15,1.8,1.45].find(d=>world.clear(...site.at(0,d)))
 set(...site.at(0,d),site.a-Math.PI/2)
 assert.equal(g.liftStops.length,stops.length,bank.key)
 for(const dest of [top,stops[0]]){
  g.player.yaw=site.a-Math.PI/2
  assert(trip.interact(dest.n),bank.key+' to '+dest.n)
  advance(.45);assert(stops[g.player.level].open>.99)
  advance(5)
  assert(!g.riding&&nav.clear(g.player)&&stops.every(s=>!s.open),bank.key)
  assert.equal(g.player.level,dest.n)
  assert.equal(trip.floor(g.player),dest.y)
  assert(refreshed.has(bank.key))
 }
}

// Ground to first floor and back along each distinct kind of staircase.
function stairsRoundTrip(path,y){
 set(...path[0])
 for(const expected of [1,0]){
  for(const [x,z] of path.slice(1)){
   const p=g.player
   trip.move(x-p.x,z-p.z)
   assert(Math.hypot(p.x-x,p.z-z)<.01,'Stair blocked near '+[x,z]+' at '+[p.x,p.z])
  }
  assert.equal(g.player.level,expected)
  assert(Math.abs(trip.floor(g.player)-y(expected))<.01)
  path.reverse()
 }
}
for(const [x,z,a] of stairs){
 const site=frame(...vsb.site.at(x,z),vsb.site.a+a)
 stairsRoundTrip([[0,-.83],[5.81,-.83],[5.81,.83],[0,.83]].map(p=>site.at(...p)),n=>.64+n*rise)
}
for(const h of halls)if(h.plan)for(const [x,z] of h.plan.stairs){
 stairsRoundTrip([[-.95,.4],[-.95,4.8],[.95,4.8],[.95,.4]].map(([u,v])=>h.site.at(x+u,z+v)),suiteY)
}
for(const q of academicSites(world.geo))if(!q.lecture){
 const x=stairCentre(q)
 stairsRoundTrip([[x-1.3,-1],[x-1.3,-7.2],[x+1.3,-7.2],[x+1.3,-1]].map(p=>q.at(...p)),levelY)
}
stairsRoundTrip([[378.5,97],[378.5,90.8],[381.1,90.8],[381.1,97]],lectureY)
stairsRoundTrip(Array.from({length:101},(_,i)=>{
 const t=.8-.016*i
 return lrc.at(6.8*Math.cos(t),6.8*Math.sin(t)-1.5)
}),libraryY)
console.log('Survival fleet, impacts, repairs, cameras, lifts and stairs passed')
