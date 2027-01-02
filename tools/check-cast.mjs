// Run the production JS draw path with the real rig and weapon files.
// Stub only image decoding and GPU commands, leaving all transforms live.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {createCast} from '../dist/cast.js'
import {supplies} from '../dist/hunt.js'
globalThis.window={inlineAsset:async name=>{
 const path='dist/media/cast/'+name
 return fs.existsSync(path)?new Response(fs.readFileSync(path)):new Response(null,{status:404})
}}
globalThis.createImageBitmap=async()=>({close(){}})
let draws=0,depth
const gl=new Proxy({
 getShaderParameter:()=>true,getProgramParameter:()=>true,
 getActiveUniform:()=>({name:'rows[0]'}),getUniformLocation:()=>1,
 depthRange:(a,b)=>depth=[a,b],drawElements:()=>draws++
},{get(o,k){
 if(k in o)return o[k]
 if(k.startsWith('uniform'))return (_, ...args)=>{
  for(const arg of args)if(typeof arg!=='boolean')assert(typeof arg==='number'?Number.isFinite(arg):Array.from(arg).every(Number.isFinite),k)
 }
 return /^[A-Z]/.test(k)?1:()=>({})
}})
const cast=await createCast(gl)
assert(cast.field)
const player={x:0,z:0,y:0,angle:0,phase:0}
const enemy={id:1,type:'walker',x:2,z:0,angle:Math.PI,phase:0}
const g={player,enemies:[enemy],floor:()=>0,elapsed:0,damage:0,swing:0,jump:0,cooldown:0}
let frames=0
for(const first of [true,false])for(const skin of [0,1])for(const kind of ['rapid','pulse','heavy','bat'])
for(const ratio of [16/9,9/16,1])for(const light of [0,1,2,2,0])for(const decay of [true,false])
for(const aim of [false,true])for(const reversed of [false,true]){
 Object.assign(g,{first,skin,aim,weapon:{kind,...supplies[kind]}})
 for(const step of ['ready','fire','hit','kill','reload']){
  g.elapsed+=.04
  g.flash=step==='fire'||step==='hit'?.12:0
  g.reload=step==='reload'?.35:0;g.reloadLength=1
  Object.assign(enemy,{hp:step==='kill'?0:3,fallen:.12,hit:step==='hit'?.3:0,mark:{x:2,z:0,y:0,t:g.elapsed-.03}})
  cast.begin(g)
  if(!first)cast.actors.push(player)
  cast.actors.push(enemy)
  const before=draws
  cast.draw({light,decay,reversed,nearClip:.05,slope:[ratio*.6,.6],eye:[0,1.58,0],forwardDir:[1,0,0],rightDir:[0,0,1],upDir:[0,1,0],sun:[1,0,0]})
  assert(draws>=before+3)
  if(first){
   assert.deepEqual(depth,[0,1])
   if(g.flash&&kind!=='bat')assert(Number.isFinite(g.muzzleX+g.muzzleY))
  }
  frames++
 }
}
console.log(frames,'weapon render frames passed')
