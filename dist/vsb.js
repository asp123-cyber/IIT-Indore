import {kit,iron,oak,chalk,aluminium} from './fittings.js'
import {frame,vsb,vsbLounge,rise} from './layout.js'
import {loungeInterior} from './halls.js'
const pair=[-1,1],red=0xa5313a,navy=0x16445a,cream=0xf4eee1,pi=Math.PI
// The local origin is the junction in the middle of the corridor. +z faces the steps.
export const lifts=[[-6,-7.5],[-3.8,-7.5],[19.6,1.55],[21.8,1.55],[-21.8,1.55],[-19.6,1.55]]
export const stairs=[[-26,-22],[26,-22],[-26,22],[26,22],[2,-7.95]]
export const rooms=[]
for(const a of pair)for(const b of pair)for(let j=0;j<5;j++)
 rooms.push([b*(1.8+3.3*(j+.5)),a*1.55,a>0?pi:0,3.3,4.45])
for(const s of pair)for(const side of pair)for(const end of pair){
 const n=side===s&&end<0?3:2
 for(let j=0;j<n;j++)rooms.push([s*26+side*1.6,end*(6+13*(j+.5)/n),side*pi/2,13/n,5.4])
}
function sign(k,i,x,y,z,w=.65,h=.33){
 const u=i%16*32,v=240+Math.floor(i/16)*16
 k.face(x,y,z,w,h,chalk,30,[u,v,u+32,v+16])
}
function room(k,w,d,id){
 const {face,solid,Q,floor}=k
 for(const s of pair){
  const x=s*(w/4+.32),span=w/2-.64
  face(x,.64,0,span,3.65,cream)
  face(x,.64,.009,span,.87,0xcbdad4)
  solid(x,0,span,.07,4)
  face(.651*s,.64,.02,.075,2.49,oak)
 }
 face(0,3.04,0,1.3,1.25,cream)
 face(0,3,.021,1.42,.11,oak)
 sign(k,id,0,3.21,.027,.76,.41)
 const x=w/2
 Q([.008-x,.64,0],[.008-x,.64,-d],[.008-x,4.29,-d],[.008-x,4.29,0],chalk)
 solid(-x,-d/2,.07,d,4)
 Q([x,.64,0],[x,.64,-d],[x,4.29,-d],[x,4.29,0],chalk)
 solid(x,-d/2,.07,d,4)
 face(0,.64,-d,w,3.65,chalk,19,[0,0,129,128])
 solid(0,-d,w,.06,4)
 // Recessed door leaf, bed, pillow and desk.
 Q([-.64,.65,0],[-.91,.65,-1.04],[-.91,3,-1.04],[-.64,3,0],oak)
 floor(x-.63,-d+1.47,1.03,2.06,1.11,0x64869e)
 face(x-.63,.64,-d+2.5,1.03,.47,oak)
 Q([x-1.145,.64,-d+.44],[x-1.145,1.11,-d+.44],[x-1.145,1.11,-d+2.5],[x-1.145,.64,-d+2.5],0x536f86)
 floor(x-.63,-d+.76,.79,.43,1.13,chalk)
 solid(x-.63,-d+1.47,1,2,1.2)
 floor(.66-x,-d+.54,1.18,.86,1.43,oak)
 face(.66-x,.64,-d+.94,1.16,.78,0x854f38)
 solid(.66-x,-d+.54,1.16,.86,1.45)
}
function lift(k,id){
 k.face(0,.64,0,2.09,3.63,iron)
 for(const s of pair)k.face(.413*s,.64,.016,.804,2.56,aluminium)
 k.face(.93,1.62,.03,.099,.24,0xffc969,31)
 sign(k,266+id,0,3.39,.03)
 k.solid(0,-.86,2.1,1.72,4)
 for(const s of pair)k.sub(s*1.04,-.85,pi/2).face(0,.64,0,1.7,3.64,iron)
 k.face(0,.64,-1.7,2.07,3.65,iron)
}
function water(k){
 k.B(0,.65,0,.92,1.43,.57,aluminium)
 k.face(0,1.33,.29,.71,.59,navy)
 for(const i of pair)k.face(.17*i,1.6,.304,.09,.14,i>0?red:chalk)
 k.B(0,1.28,.37,.84,.06,.23,iron)
 k.solid(0,0,.9,.69,2.1)
}
function flight(k,level){
 for(let i=0;i<10;i++){
  const y=.64+i*rise/20,x=1.7+i*.352
  if(level<6){
   k.floor(x,-.84,.36,1.61,y+rise/20,0x989b99)
   k.sub(x-.176,-.84,pi/2).face(0,y,0,1.61,rise/20,iron)
  }
  if(level>0){
   k.floor(x,.84,.36,1.61,.64-i*rise/20,0xb3b4ae)
   k.sub(x+.176,.84,pi/2).face(0,.64-(i+1)*rise/20,0,1.61,rise/20,iron)
  }
 }
 if(level<6){
  k.floor(5.79,0,1.54,3.36,.64+rise/2,0xaaa79e)
  k.rod([1.6,1.55,-.04],[5.1,3.38,-.04],.061,iron)
 }
 k.sub(4,1.78,0).face(0,.64,0,5,3.65,chalk)
 k.sub(4,-1.78,0).face(0,.64,0,5,3.65,chalk)
 k.solid(4.25,0,4.5,3.6,4)
}
function ends(k,n){
 for(const [x,z] of stairs.slice(0,4)){
  const e=k.sub(x,z,0)
  flight(e,n)
  e.face(-4,.64,0,4.8,2.41,0xa3c7d3)
  e.solid(-4,0,4.8,.11,3)
  for(const s of pair){
   e.sub(-1.6,s*2,pi/2).face(0,.64,0,2.01,3.65,cream)
   e.solid(-1.6,s*2,.1,2.01,4)
   e.B(-5.83,.66,s*1.42,.98,.8,1.3,aluminium)
   e.floor(-5.83,s*1.42,.71,1,1.47,chalk)
  }
  sign(e.sub(-1.52,0,-pi/2),272,0,3,.01,1.28,.55)
  e.face(0,.64,Math.sign(z)*2.98,14,3.65,chalk,18)
  e.solid(0,Math.sign(z)*2.98,14,.1,4)
  water(e.sub(0,Math.sign(z)*2.48,z>0?pi:0))
 }
}
function mess(k){
 const {B,floor,solid,face}=k
 floor(0,-6,17.9,12,.64,cream)
 for(const s of pair){
  B(8.89*s,.1,-6,.18,4,12,chalk,18)
  solid(8.89*s,-6,.18,12,4)
  face(5.18*s,.64,0,7.43,3.65,chalk,18)
  solid(5.18*s,0,7.43,.1,4)
  for(const z of [-2.3,-5.4,-8.5]){
   const x=4.78*s
   B(x,.64,z,5,.77,.82,0xe8bc58)
   for(const t of pair){
    B(x,.65,z+t*.91,4.8,.46,.44,red)
    solid(x,z,5,2.27,1.5)
   }
   B(x,4,z,2.2,.08,.28,chalk,31)
  }
 }
 B(0,.65,-11,13,1.12,.9,aluminium);solid(0,-11,13,1,2)
 face(0,.64,-12,18,3.65,chalk,18);solid(0,-12,18,.1,4)
 sign(k,273,0,3.28,.1,2.9,.78)
}
export function buildVSB(lib){
 const k=kit(lib,vsb.site),{B,solid,face,floor,sub}=k
 lib.obstacles.push([...k.at(0,0),70,52])
 for(const [x,z,w,d,h] of [[0,0,39,12,26.6],[-26,0,14,50,26.6],[26,0,14,50,26.6],[0,-15,18,14,8.1],[0,8,22,4,4.6]]){
  lib.roofs.push({frame:frame(...k.at(x,z),vsb.site.a),w,d,h})
  B(x,h-.46,z,w+.46,.29,d+.42)
 }
 for(const s of pair){
  for(const x of [33]){
   sub(x*s,0,-s*pi/2).face(0,0,0,50,26.14,chalk,19,[0,0,512,512])
   solid(x*s,0,.06,50,26)
  }
  B(26*s,26.4,21,6,1.54,5)
  for(const end of pair){
   const wing=sub(26*s,25.04*end,end<0?pi:0)
   for(let j=0;j<7;j++){
    wing.face(0,.64+j*rise,0,14,rise,chalk,18,[0,0,512,128])
    if(j%2)for(const a of pair){
     wing.B(a*4.1,j*rise+.59,.6,3.4,.3,1.31,red)
     for(let i=-5;i<=5;i++)wing.face(a*4.1+i*.319,j*rise+.87,1.21,.045,1,iron)
     wing.face(a*4.1,j*rise+1.84,1.21,3.38,.085,red)
    }
   }
  }
 }
 // Leave a passage through the inner wing walls.
 for(let n=0;n<=6;n++){
  lib.storey(n,rise*n);lib.interior(true)
  const slab=(x,z,w,d)=>{
   floor(x,z,w,d,.64,cream)
   floor(x,z,w,d,4.25,chalk)
  }
  for(const s of pair){
   slab(26*s,0,14,40.4)
   for(const end of pair){
    slab(26*s-2.75,22*end,8.5,3.6)
    slab(26*s,24.4*end,14,1.2)
   }
   for(const z of [-19,19]){
    for(const a of pair){
     face(26*s+4.3*a,.64,z,5.4,3.65,chalk)
     solid(26*s+4.3*a,z,5.4,.06,4)
    }
   }
   for(const z of [-16,-8,0,8,16])floor(26*s,z,.22,2.35,4.19,chalk,31)
   for(const end of pair){
    sub(19*s,end*15.5,pi/2).face(0,.64,0,19,3.65,chalk,19)
    solid(19*s,end*15.5,.08,19,4)
   }
   for(const z of [-5.96,5.96]){
    for(const a of pair)face(26*s+4.3*a,.64,z,5.4,3.65,chalk,18)
    for(const a of pair)solid(26*s+4.3*a,z,5.4,.09,4)
   }

   floor(s*21,0,6,2,.649,0xe6deca)
  }
  floor(0,0,38,12,.64,cream);floor(0,0,38,12,4.25,chalk)
  slab(-3.25,-8,13.5,4)
  slab(9.37,-8,1.26,4)
  for(const side of pair){
   sub(33*side,0,pi/2).face(0,.64,0,12,3.6,chalk,18)
   for(const dir of pair){
    const x=side*18.67
    sub(x,4*dir,pi/2).face(0,.64,0,4,3.65,chalk)
    solid(x,4*dir,.17,4,4)
   }
  }
  if(!n){
   for(const [x,z] of stairs)floor(x+4.17,z,5.31,3.6,.64,iron)
  }
  for(const s of pair)floor(0,s*1.2,46,.056,.656,navy)
  for(let i=-20;i<=20;i+=5)floor(i,0,1.84,.31,4.19,chalk,31)
  rooms.forEach(([x,z,a,w,d],i)=>room(sub(x,z,a),w,d,38*n+i))
  lifts.forEach(([x,z],i)=>lift(sub(x,z,i>1?pi:0),i))
  ends(k,n)
  flight(sub(2,-7.95,0),n)
  if(!n)mess(kit(lib,vsbLounge))
  if(n===1){
   loungeInterior(lib,{index:24},kit(lib,vsbLounge))
   solid(0,-22,3.2,.13,4);face(0,.64,-22,3.3,3.36,chalk)
   sign(k,274,0,3.14,-9.85,3,.71)
  }
  if(n>1){face(0,.64,-10,20,1.15,cream);solid(0,-10,20,.12,2)}
  if(n){face(0,.64,6,3.6,1.03,chalk);solid(0,6,3.6,.1,1.7)}
  lib.interior(false);lib.lod()
 }
 lib.storey()
 floor(0,8,20,4.3,.64,cream)
 B(0,4.17,8,21,.28,4.4)
 for(const s of pair){
  B(9.8*s,.14,9.7,.41,4,.45)
  solid(9.8*s,9.7,.41,.45,4)
 }
 B(-5,.64,7.4,3,.88,.88,oak);solid(-5,7.4,3,.88,1.5)
 face(-5,.91,7.86,1.25,.31,chalk,40,[256,160,512,216])
 B(5,.64,7.4,4,.47,.91,navy);B(5,1.1,7.02,4,.58,.22,navy);solid(5,7.4,4,1,1.74)
 B(0,.08,11,6.6,.56,2)
 for(let i=0;i<5;i++)B(0,.06,12.2+.4*i,6.62,.49-.096*i,.41,0x909498)
 k.Q([3,.65,10],[11,.15,10],[11,.15,12],[3,.65,12],cream)
 k.rod([3,1.59,12],[11,1.09,12],.065,iron)
 face(0,3.7,10.32,6.3,1.21,chalk,37,[0,192,512,256])
}

// A stair has two parallel flights, one half-landing and a return onto the same corridor.
export function stairHeight(x,z,old){
 for(const [a,b] of stairs){
  const u=x-a,v=z-b
  if(u<1.45||u>7.2||Math.abs(v)>1.86)continue
  if(Math.abs(v)>1.56||u>6.31||Math.abs(v)<.1&&u<5.04)return null
  const t=Math.max(0,Math.min(.5,(u-1.55)/7.04))
  const f=v<0?t:-t,level=Math.round((old-.64)/rise-f)+f
  const height=.64+rise*level
  if(level<0||level>6||Math.abs(height-old)>.32)return null
  return height
 }
}
export function vsbFloor(x,z,n){
 if(Math.abs(x)>33||Math.abs(z)>25)return false
 if(Math.abs(x)>=19||Math.abs(z)<=6)return true
 if(Math.abs(x)<9.85&&z>=-10&&z<0)return true
 return n===1&&Math.abs(x)<8.9&&z>=-22&&z< -10
}
export function vsbPose(n,where){
 let [x,z,X,Z]=[0,0,16,0]
 if(where==='entry')return [0,17,0,0]
 if(where==='mess')return [0,-11,0,-21]
 if(where==='common')return [-1.1,-20.3,1,-13.5]
 if(where==='left'||where==='right')return [where==='left'?-26:26,16,where==='left'?-26:26,-17]
 if(where.startsWith('L')){
  const i=Number(where.slice(1))-1
  if(lifts[i]){[X,Z]=lifts[i];x=i<2?X+.86:X;z=Z+(i<2?.83:-2.24)}
 }
 if(where.startsWith('S')){
  const i=Number(where.slice(1))-1
  if(stairs[i]){[x,z]=stairs[i];X=x+5;z+=n===6?.84:-.84;Z=z}
 }
 if(where.startsWith('R')){
  const r=rooms[Number(where.slice(1))-1]
  if(r){const [a,b,angle]=r;return [a-1.46*Math.sin(angle),b+1.46*Math.cos(angle),a,b]}
 }
 return [x,z,X,Z]
}
