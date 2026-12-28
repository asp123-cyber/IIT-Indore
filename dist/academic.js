import {frame} from './layout.js'
import {kit} from './fittings.js'
// Indicative interiors. Footprints come from the campus survey, not room plans.
export function academicSites(geo){
 const list=geo.lots.filter(([,name])=>/^POD 1[A-E]$/.test(name)).sort((a,b)=>a[1].localeCompare(b[1])).map(([,name,p])=>{
  const bounds=i=>[Math.min(...p.map(q=>q[i])),Math.max(...p.map(q=>q[i]))]
  const [l,r]=bounds(0),[t,b]=bounds(1)
  return {...frame((l+r)/2,(t+b)/2,.038),name,w:r-l-3,d:b-t-3}
 })
 list.push({...frame(384,78,Math.PI),name:'Lecture Hall Complex',w:42,d:30,lecture:true})
 return list
}
export const labels=['POD 1A','POD 1B','POD 1C','POD 1D','POD 1E','Faculty office','Hardware lab','Computer lab','Electronics lab','Research lab','Lecture room','Lift']
export function bays(site,n){
 const r=site.w/2-3.4,b=(r-2)/2
 return [-1,1].flatMap(side=>[-1,1].flatMap(dir=>[0,1].map(i=>{
  const lab=site.name==='POD 1E'?7:site.name==='POD 1B'?6:8
  const id=site.lecture?10:side===1?5:i===0&&dir===-1?lab:[6,7,8,9][(n+i+(dir===1?2:0))%4]
  return {side,x:dir*(2+b*(i+.5)),b,id}
 })))
}
export const levelY=n=>.18+n*4.14
export function academic(lib,site,index){
 const {B,solid,face,floor,sub}=kit(lib,site),{w,d,lecture}=site
 const ink=0x233943,teal=0x226966,oak=0xba8459,cream=0xfff9ed
 const r=w/2-3.4,D=d/2-.42
 lib.roofs.push({frame:site,w,d,h:lecture?16.5:27})
 lib.obstacles.push([site.x,site.z,w,d])
 const plaque=(k,x,y,z,id,width=2.3)=>k.face(x,y,z,width,width/10,0xffffff,25,[0,id*42,512,id*42+42],1)
 if(!lecture)plaque({face},0,3.28,d/2+.08,index,6)
 // Repeated partitions share a single collision plan on every level.
 lib.lod(145);lib.interior(true)
 for(let n=0;n<3;n++){
  const y=levelY(n)
  const wall=(x,z,a,b,c=cream,h=4)=>{
   B(x,y,z,a,h,b,c)
   if(!n)solid(x,z,a,b,12.6)
  }
  floor(0,0,w,d,y,0xe4ded1)
  floor(0,0,w,d,y+3.98,cream)
  floor(0,0,2*r,3.86,y+.012,0xadc4bf)
  for(const s of [-1,1]){
   wall(s*r,0,.18,D*2)
   wall(s*2,s*(D+2)/2,.18,D-2)
   wall(s*2,-s*(D+2)/2,.18,D-2)
   for(const t of [-1,1])wall(s*(r+2)/2,t*(D+2)/2,.16,D-2)
   floor(0,1.64*s,r*2,.07,y+.02,teal)
   if(s<0||n)wall(0,s*D,2*r,.16,0xe3ece9)
   if(s>0&&!n)for(const a of [-1,1])wall(a*(r+1.8)/2,D,r-1.8,.16)
  }
  // Lift at the left end, with floor selection in the navigation bar.
  const lift=sub(-r+.14,0,-Math.PI/2)
  lift.B(0,y,0,2.65,3.12,.1,ink)
  for(const a of [-1,1])lift.B(.53*a,y,.08,1.03,2.72,.09,0xa0aeb3)
  plaque(lift,0,y+2.78,.08,11,1.8)
  for(const {side:s,x,b,id} of bays(site,n)){
   const k=sub(x,2*s,s<0?0:Math.PI),a=(b-2)/2
   for(const t of [-1,1])wall(x+t*(a+2)/2,2*s,a,.16)
   k.B(0,y+2.75,0,2.32,1.24,.2,teal)
   plaque(k,0,y+2.92,.13,id,2.2)
   for(const t of [-1,1])k.B(t*1.03,y,0,.09,2.76,.22,teal)
   k.face(0,y+.06,-D+2.14,b-.24,3.75,0xf2eee4)
   k.face(0,y+1.23,-D+2.17,b*.7,1.72,id===10?teal:0x578099,id===10?0:2)
   floor(x,2*s,1.86,1.86,y+3.94,0xfff6dd,31)
   const depth=D-2
   // Recessed light strips, timber sill and low storage along the rear wall.
   for(const j of [-1,1])k.floor(j*b*.24,-depth*.52,2.1,.27,y+3.93,0xfffae3,31)
   k.B(0,y+1.16,-depth+.28,b*.74,.065,.32,oak)
   k.face(0,y+.12,-depth+.18,b*.74,.98,0x8c674a)
   for(let i=-3;i<4;i++){
    k.face(i*b*.103,y+.17,-depth+.2,b*.098,.87,0xd4b587)
    k.face(i*b*.103,y+.88,-depth+.22,.27,.045,ink)
   }
   if(id===10){
    k.face(0,y+1.33,-depth+.2,b*.43,1.48,0xfffdf2)
    k.face(0,y+2.45,-depth+.22,b*.43,.36,teal)
   }
   for(const t of [-1,1]){
    const u=t*b*.25
    if(!n)solid(x+u,s*(2+depth*.58),b*.37,2.3,1)
    k.B(u,y+.78,-depth*.63,b*.37,.09,.94,oak)
    for(const q of [-1,1])k.B(u+q*b*.16,y,-depth*.63,.09,.78,.83,ink)
    k.B(u,y+.41,-depth*.63+1,.65,.09,.61,teal)
    k.B(u,y,-depth*.63+1.24,.64,1,.09,ink)
    if(id===10){
     k.B(u,y+.78,-depth*.32,b*.37,.09,.77,oak)
     k.B(u,y,-depth*.32+.56,b*.36,.78,.16,teal)
     if(!n)solid(x+u,s*(2+depth*.32-.24),b*.37,1.2,1)
    }else if(id===6||id===8){
     k.B(u,y+.87,-depth*.63,1.25,.64,.55,ink)
     k.face(u-.15,y+1,-depth*.63+.29,.77,.38,0x47b4ab,31)
     for(let j=0;j<3;j++)k.face(u+.41,y+.96+j*.17,-depth*.63+.3,.11,.08,0xffab38)
    }else{
     for(const j of id===7?[-.56,.56]:[0]){
      k.B(u+j,y+.86,-depth*.63,.09,.41,.1,ink)
      k.B(u+j,y+1.08,-depth*.63,.96,.57,.08,ink)
      k.face(u+j,y+1.12,-depth*.63+.05,.87,.48,0x439bbd)
      for(let line=0;line<4;line++)k.face(u+j-.15,y+1.47-line*.08,-depth*.63+.06,.37-line*.05,.018,cream)
      k.floor(u+j,-depth*.63+.32,.65,.2,y+.88,ink)
     }
    }
   }
  }
 }
 lib.interior(false);lib.lod()
}
