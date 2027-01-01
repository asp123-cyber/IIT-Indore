import {shaft,liftDoors} from './mobility.js'
import {frame} from './layout.js'
import {kit} from './fittings.js'
// Indicative interiors. Footprints come from the campus survey, not room plans.
export function academicSites(geo){
 const list=geo.lots.filter(([,name])=>/^POD 1[A-E]$/.test(name)).sort((a,b)=>a[1].localeCompare(b[1])).map(([,name,p])=>{
  const bounds=i=>[Math.min(...p.map(q=>q[i])),Math.max(...p.map(q=>q[i]))]
  const [l,r]=bounds(0),[t,b]=bounds(1)
  return {...frame((l+r)/2,(t+b)/2,.038),name,w:r-l-3,d:b-t-3}
 })
 list.push({...frame(384,78,0),name:'Lecture Hall Complex',w:52,d:40,lecture:true})
 return list
}
export const labels=['POD 1A','POD 1B','POD 1C','POD 1D','POD 1E','Faculty office','Hardware lab','Computer lab','Electronics lab','Research lab','Lecture room','Lift']
export function bays(site,n){
 const r=site.w/2-3.4
 return [-1,1].flatMap(side=>[-1,1].flatMap(dir=>[0,1].map(i=>{
  const b=(r-2-(side<0&&dir>0?5.2:0))/2
  const lab=site.name==='POD 1E'?7:site.name==='POD 1B'?6:8
  const id=side===1?5:i===0&&dir===-1?lab:[6,7,8,9][(n+i+(dir===1?2:0))%4]
  return {side,x:dir*(2+b*(i+.5)),b,id}
 })))
}
export const levelY=n=>.18+n*4.14
// Two 12-riser flights share a level landing. The previous height selects
// the nearest flight in the stacked stairwell, including on descent.
export const stairCentre=q=>q.w/2-6
export function podStep(q,u,v,previous){
 return stairStep(u-stairCentre(q),-v-2.5,previous,2)
}
export function stairStep(x,run,previous,last){
 if(Math.abs(x)>2.6||run<=0)return
 if(run>5.87||run<3.84&&Math.abs(x)<.23)return null
 const rise=Math.min(1,run/3.84)*2.07
 const first=levelY(0)+(x<0?rise:4.14-rise)
 const h=first+4.14*Math.round((previous-first)/4.14)
 return h<.18-.001||h>levelY(last)+.001||Math.abs(previous-h)>.22?null:h
}
export function stairs(k,n,last=2,y=levelY(n)){
 const rail=0x205354
 if(n===0||n===last){
  const u=n===0?1.3:-1.3
  k.B(u,y,-2.59,2.6,1.05,.14,rail)
  k.solid(u,-2.59,2.6,.14,1.05)
 }
 if(n===last)return
 k.B(0,y+1.82,-7.51,5.2,.25,2.34,0xd8d0bc)
 for(const side of [-1,1]){
  const x=side*1.3,base=j=>y+(side<0?j:24-j)*2.07/12
  for(let j=0;j<12;j++){
   const top=base(j+(side<0?1:0)),z=-2.5-j*.32
   k.floor(x,z-.16+side*.025,2.59,.27,top,0xd7c8af)
   k.floor(x,z-(side<0?.025:.295),2.59,.05,top,rail)
   k.face(x,top-2.07/12,z-(side>0?.32:0),2.59,2.07/12,0xb69e82)
   for(const edge of [x-1.295,x+1.295]){
    k.Q([edge,top,z],[edge,top,z-.32],[edge,base(j+1)-.25,z-.32],[edge,base(j)-.25,z],0xd7c8af)
   }
  }
  const underside=(x,j)=>[x,base(j)-.25,-2.5-j*.32]
  k.Q(underside(x-1.295,0),underside(x+1.295,0),underside(x+1.295,12),underside(x-1.295,12),0xefe8d9)
  k.face(x,base(0)-.25,-2.5,2.59,.25,0xd8d0bc)
  for(const edge of [side*.1,side*2.43]){
   k.rod([edge,base(0)+.97,-2.5],[edge,base(12)+.97,-6.34],.075,rail)
   for(let j=0;j<=12;j+=3)k.B(edge,base(j),-2.5-j*.32,.052,.98,.052,rail)
  }
 }
}
export function academic(lib,site,index){
 const {B,solid,face,floor,sub}=kit(lib,site),{w,d}=site
 const ink=0x233943,teal=0x226966,oak=0xba8459,cream=0xfff9ed
 const r=w/2-3.4,D=d/2-.42,H=2.5
 lib.roofs.push({frame:site,w,d,h:27})
 lib.obstacles.push([site.x,site.z,w,d])
 const plaque=(k,x,y,z,id,width=2.3)=>k.face(x,y,z,width,width/10,0xffffff,25,[0,id*42,512,id*42+42],1)
 plaque({face},0,3.28,d/2+.08,index,6)
 // Repeated partitions share a single collision plan on every level.
 lib.lod(145);lib.interior(true)
 for(let n=0;n<3;n++){
  const y=levelY(n)
  const wall=(x,z,a,b,c=cream,h=4)=>{
   B(x,y,z,a,h,b,c)
   if(!n)solid(x,z,a,b,12.6)
  }
  const slab=(height,color,open)=>{
   if(!open)return floor(0,0,w,d,height,color)
   const cut=r-5.2
   floor((cut-w/2)/2,0,cut+w/2,d,height,color)
   floor((cut+w/2)/2,(d/2-H)/2,w/2-cut,d/2+H,height,color)
  }
  slab(y,0xe4ded1,n>0)
  slab(y+3.98,cream,n<2)
  floor(0,0,2*r,2*H-.14,y+.012,0xadc4bf)
  {
   const stair=sub(stairCentre(site),0,0)
   // The guards close opposite flights on the ground and top floors.
   lib.storey(n);stairs(stair,n);lib.storey(null)
   wall(r-5.2,-(D+H)/2,.16,D-H)
   floor(stairCentre(site),-1.8,4,.32,y+3.92,0xfff7e4,31)
  }
  for(const s of [-1,1]){
   if(s>0)wall(r,0,.18,D*2)
   else{
    for(const t of [-1,1])B(-r,y,t*(D+1.32)/2,.18,4,D-1.32,cream)
    if(!n)solid(-r,0,.18,D*2,12.6)
   }
   wall(s*2,s*(D+H)/2,.18,D-H)
   wall(s*2,-s*(D+H)/2,.18,D-H)
   for(const t of [-1,1])wall(s*(r+2-(s>0&&t<0?5.2:0))/2,t*(D+H)/2,.16,D-H)
   floor(0,(H-.36)*s,r*2,.07,y+.02,teal)
   if(s<0||n)wall(0,s*D,2*r,.16,0xe3ece9)
   if(s>0&&!n)for(const a of [-1,1])wall(a*(r+1.8)/2,D,r-1.8,.16)
  }
  // Lift at the left end, with floor selection in the navigation bar.
  const lift=sub(-r+.14,0,-Math.PI/2)
  shaft(lift,y,2.65,4,.65,1.96,2.69,ink)
  liftDoors(lift.sub(0,.055,0),y,1.96,2.69,3,index)
  plaque(lift,0,y+2.78,.08,11,1.8)
  for(const {side:s,x,b,id} of bays(site,n)){
   const k=sub(x,H*s,s<0?0:Math.PI),a=(b-2)/2
   for(const t of [-1,1])wall(x+t*(a+2)/2,H*s,a,.16)
   k.B(0,y+2.75,0,2.32,1.24,.2,teal)
   plaque(k,0,y+2.92,.13,id,2.2)
   for(const t of [-1,1])k.B(t*1.03,y,0,.09,2.76,.22,teal)
   k.face(0,y+.06,-D+H+.14,b-.24,3.75,0xf2eee4)
   k.face(0,y+1.23,-D+H+.17,b*.7,1.72,0x578099,2)
   floor(x,H*s,1.86,1.86,y+3.94,0xfff6dd,31)
   const depth=D-H
   // Recessed light strips, timber sill and low storage along the rear wall.
   for(const j of [-1,1])k.floor(j*b*.24,-depth*.52,2.1,.27,y+3.93,0xfffae3,31)
   k.B(0,y+1.16,-depth+.28,b*.74,.065,.32,oak)
   k.face(0,y+.12,-depth+.18,b*.74,.98,0x8c674a)
   for(let i=-3;i<4;i++){
    k.face(i*b*.103,y+.17,-depth+.2,b*.098,.87,0xd4b587)
    k.face(i*b*.103,y+.88,-depth+.22,.27,.045,ink)
   }
   for(const t of [-1,1]){
    const u=t*b*.25
    if(!n)solid(x+u,s*(H+depth*.58),b*.37,2.3,1)
    k.B(u,y+.78,-depth*.63,b*.37,.09,.94,oak)
    for(const q of [-1,1])k.B(u+q*b*.16,y,-depth*.63,.09,.78,.83,ink)
    k.B(u,y+.41,-depth*.63+1,.65,.09,.61,teal)
    k.B(u,y,-depth*.63+1.24,.64,1,.09,ink)
    if(id===6||id===8){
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
