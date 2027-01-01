// Kenney Animated Characters Retro. One pose cache feeds the CPU and WebGL renderers.
export function actorRig(lib,buffer){
 const size=new DataView(buffer).getUint32(0,true)
 const {faces,vertices,clips}=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,4,size)))
 const offset=4+size+size%2,index=new Uint16Array(buffer,offset,faces*3)
 const colors=new Uint8Array(buffer,offset+faces*6,faces*12)
 const data=new Int16Array(buffer,offset),scratch=new Float32Array(vertices*3)
 const nil=[0,-30,0]
 function moving(id,draw){
  const owner={key:'survival'+id,actor:true,speed:1}
  const part=lib.record(owner,draw)
  owner.parts=[part]
  return {owner,part}
 }
 const bodies=[0,1,2,3,1,2].map((skin,i)=>moving(i,()=>{
  for(let j=0;j<faces;j++){
   const a=(skin*faces+j)*3
   lib.tri(nil,nil,nil,colors[a]*65536+colors[a+1]*256+colors[a+2],0,1.21)
  }
 }))
 function pose(id,clip,t,x,y,z,angle,scale,refresh){
  const body=bodies[id]
  if(!clip&&body.hidden)return
  body.hidden=!clip
  const [base,n,seconds]=clips[clip||'idle']
  const phase=clip==='death'?Math.min(n-1,t*n/seconds):t*n/seconds%n
  const i=Math.floor(phase),f=phase-i,a=base/2+i*vertices*3,b=base/2+(i+1)%n*vertices*3
  const c=Math.cos(angle),s=Math.sin(angle),k=clip?scale*.001:0
  for(let j=0;j<scratch.length;j+=3){
   const u=(data[a+j]*(1-f)+data[b+j]*f)*k,v=(data[a+j+2]*(1-f)+data[b+j+2]*f)*k
   scratch[j]=x+c*v+s*u
   scratch[j+1]=y+(data[a+j+1]*(1-f)+data[b+j+1]*f)*k
   scratch[j+2]=z+s*v-c*u
  }
  const write=body.part.write
  for(let j=0,p=0;j<index.length;j++,p+=j%3?5:10){
   const q=3*index[j]
   write(p,scratch[q],scratch[q+1],scratch[q+2])
  }
  refresh(body.owner)
 }
 const pickup=moving('pickup',()=>{
  lib.box(0,0,0,.78,.19,.19,0x163348)
  lib.box(.05,.04,0,.55,.12,.21,0x71ffff,31)
  lib.box(-.18,-.22,0,.15,.23,.13,0xffab41)
  lib.box(-.06,.19,0,.26,.09,.12,0x305465)
  lib.box(.4,-.02,0,.09,.23,.23,0xffb131)
  lib.band(0,0,.46,.5,-.56,-.56,0xffc253,31,24)
 })
 function blaster(x,y,z,t,refresh,held=false){
  const {write,source}=pickup.part
  const c=Math.cos(t),s=Math.sin(t)
  for(let i=0;i<source.length;i+=20)for(let j=i;j<i+15;j+=5)
   write(j,x+source[j]*c-source[j+2]*s,held&&i>=50*20?-9:y+source[j+1]+.84+(held?0:.06*Math.sin(t*3)),z+source[j]*s+source[j+2]*c)
  refresh(pickup.owner)
 }
 const edge=moving('edge',()=>{
  for(let i=0;i<128;i++)lib.quad(nil,nil,nil,nil,0x41f9ff,31)
 })
 function ring(x,z,r,refresh){
  const {write}=edge.part
  for(let i=0;i<128;i++){
   const a=i*Math.PI/64,b=a+.043
   for(const [j,t,h] of [[0,a,0],[5,b,0],[10,b,1],[20,a,0],[25,b,1],[30,a,1]])
    write(i*40+j,x+r*Math.cos(t),.13+h*.77,z+r*Math.sin(t))
  }
  refresh(edge.owner)
 }
 return {pose,blaster,ring}
}
