// Contact sheet inputs, rendered offscreen using exactly the runtime rasterizer.
import fs from 'node:fs'
import {createRequire} from 'node:module'
import {build} from '../dist/world.js'
import {textures} from '../dist/materials.js'
import {places} from '../dist/places.js'
const {createCanvas,Image,ImageData}=createRequire(import.meta.url)('@napi-rs/canvas')
globalThis.document={createElement:()=>createCanvas(512,512)}
globalThis.Image=class extends Image {
 set src(path){super.src=fs.readFileSync('dist/'+path)}
}
const file=path=>fs.readFileSync('dist/'+path)
const api=(await WebAssembly.instantiate(file('render.wasm'),{})).instance.exports
const geo=JSON.parse(file('campus.json')),dem=new Int16Array(file('terrain.bin').buffer)
const world=build(api,geo,dem)
await textures(api)
const w=Number(process.env.WIDTH)||416,h=Math.round(w*(process.env.PORTRAIT?2.015:.625)),out=process.argv[2]||'proofs'
fs.mkdirSync(out,{recursive:true})
let canvas=createCanvas(w,h),g=canvas.getContext('2d')
for(let [i,p] of places.entries()){
 if(process.env.SHOT!==undefined&&!process.env.SHOT.split(',').map(Number).includes(i))continue
 let [x,y,z,u,v,t]=process.env.PORTRAIT&&i===0?[31,18,-133,228,3,-102]:p[2];y+=world.ground(x,z);v+=world.ground(u,t)
 let [a,b]=p[3],p1=world.clear(a,b),p2=world.ceiling(x,z)<y
 if(!p1||!p2)console.log(i,p[0],{walk:p1,fly:p2})
 if(process.env.WALK){[x,z,u,v,t]=p[3];y=world.floor(x,z)+1.68;v+=world.ground(u,t)}
 let yaw=Math.atan2(t-z,u-x),pitch=Math.atan2(v-y,Math.hypot(u-x,t-z))
 api.bake(world.count,x,z,Number(process.env.LIGHT)||0)
 api.frame(w,h,x,y,z,Math.cos(yaw),Math.sin(yaw),Math.cos(pitch),Math.sin(pitch),h*(process.env.PORTRAIT?.7457:.9813),2,Math.hypot(x-115,z+113,y)<706)
 let rgba=new Uint8ClampedArray(api.memory.buffer,api.address(-3),w*h*4)
 g.putImageData(new ImageData(rgba,w,h),0,0)
 fs.writeFileSync(out+'/'+String(i).padStart(2,'0')+'.jpg',canvas.toBuffer('image/jpeg',95))
}
