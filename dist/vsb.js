import {kit,iron,chalk,aluminium} from './fittings.js'
import {frame,vsb,vsbLounge,rise,link,outsideLink} from './layout.js'
import {loungeInterior,visvesvaraya} from './halls.js'
import {bedroom,dado,sign,entrance} from './residence.js'
const pair=[-1,1],red=0xa5313a,cream=0xf4eee1,pi=Math.PI
// Lift coordinates are the door plane and the direction of its outward normal.
const liftWidth=2.17,bankCentre=link.end+liftWidth
const inner=bankCentre-liftWidth/2,outerLift=bankCentre+liftWidth/2
export const lifts=[[-3.1,-link.half-liftWidth/2,-pi/2],[-3.1,-link.half-1.5*liftWidth,-pi/2],
 [inner,-3.86,0],[outerLift,-3.86,0],[-inner,-3.86,0],[-outerLift,-3.86,0]]
export const stairs=[[-26,-22,0],[26,-22,0],[-26,22,0],[26,22,0],[2.82,-2.25,-pi/2]]
// Keep the original door numbers and sign atlas slots, including across the gap.
export const rooms=new Map()
let number=0
// Keep the middle nine metres clear from the front doors through to the mess.
for(const a of pair)for(const b of pair)for(let j=0;j<5;j++)
 rooms.set(++number,[b*(4.5+2.9*(j+.5)),a*1.35,a>0?pi:0,2.9,4.65])
for(const s of pair)for(const side of pair)for(const end of pair){
 const n=side===s&&end<0?3:2
 for(let j=0;j<n;j++)rooms.set(++number,[s*26+side*1.6,end*(6+13*(j+.5)/n),side*pi/2,13/n,5.4])
}
// Remove one room on each side of the corridor without renumbering the others.
rooms.delete(10)
rooms.delete(20)
export function inOpenView(x,z){
 return x>=link.start&&x<=link.end+1&&Math.abs(z)<=link.half
}
function lift(k,id){
 // Continuous wall returns run to the room partitions behind each pair.
 const depth=id<2?1.4:2.14
 k.B(0,.64,-depth/2,liftWidth,rise,depth,cream)
 k.solid(0,-depth/2,liftWidth,depth,4)
 k.face(0,.64,.011,1.78,2.64,iron)
 k.face(0,.64,.021,1.53,2.49,0xffffff,52)
 k.face(.948,1.65,.027,.14,.37,iron)
 k.face(.948,1.83,.03,.073,.081,0xffbc45,31)
 k.face(0,3.37,.02,.97,.37,iron)
 sign(k,266+id,0,3.4,.03,.59,.30)
 k.floor(0,.104,1.75,.18,.661,aluminium)
}
const start=1.48,run=3.52,turn=start+run,back=6.57,wingHalf=3,coreHalf=1.64
const stairHalf=angle=>angle?coreHalf:wingHalf
const tread=run/10,step=rise/20
// Each storey owns both flights up to the next floor, including the half-landing.
function stairwell(k,n,half){
 const width=half-.02
 const {floor,sub,rod,face,solid,Q}=k
 // Wing flights run between the existing room and facade walls.
 if(half===coreHalf)for(const s of pair){
  dado(sub(0,s*half,s>0?pi:0),-s*(back+start)/2,0,back-start)
  solid((back+start)/2,s*half,back-start,.06,4)
 }
 sub(back,0,pi/2).face(0,.64,0,half*2,rise,cream)
 solid(back,0,.06,half*2,4)
 solid((back+start+.46)/2,0,back-start-.46,half*2,4)
 if(n===0)floor((back+start)/2,0,back-start,half*2,.64,0x817c73)
 if(n===6)return
 const mid=.64+rise/2,soffit=step+.12
 floor((turn+back)/2,0,back-turn,2*half,mid,0xd3c9bb,46)
 sub(turn,0,pi/2).face(0,mid-soffit,0,half*2,soffit,cream)
 floor((turn+back)/2,0,back-turn,2*half,mid-soffit,cream)
 for(const s of pair){
  const base=.64+(s>0?rise:0),z=s*(half+.02)/2
  for(let i=0;i<10;i++){
   const u=start+tread*i,h=base-s*(i+1)*step
   floor(u+tread/2,z,tread+.002,width,h,0xded7c9,46,.23,1)
   floor(u+.019,z,.036,width,h+.004,0x45413e)
   sub(u,z,pi/2).face(0,Math.min(h,h+s*step),0,width,step,0x766f68)
   // Anchor each post on its tread and terminate at the sloping handrail.
   if(i%2===0||i===9){
    const t=i+.5,at=start+tread*t,top=base-s*t*step+.96
    k.B(at,h,s*.055,.044,top-h,.044,aluminium)
    rod([at,top,s*(half-.13)],[at,top,s*half],.035,aluminium)
   }
  }
  // Keep the underside clear of the descending nosings, including at the lip.
  sub(start,0,pi/2).face(z,base-soffit,0,width,soffit,cream)
  Q([start,base-soffit,s*.02],[start,base-soffit,s*half],[turn,mid-soffit,s*half],[turn,mid-soffit,s*.02],cream)
  Q([start,base+.19,s*.02],[start,base-soffit,s*.02],[turn,mid-soffit,s*.02],[turn,mid+.19,s*.02],0xbcb6ac)
  for(let j=0;j<4;j++){
   const h=.34+j*.207
   rod([start,base+h,s*.055],[turn,mid+h,s*.055],j===3?.062:.026,aluminium)
  }
  rod([start,base+.96,s*(half-.13)],[turn,mid+.96,s*(half-.13)],.052,aluminium)
 }
 k.B(turn,mid,0,.065,1,.16,aluminium)
 floor(5.78,0,.22,1.26,mid+2.66,0xfff9e8,31)
}
// Only the narrow bridge needs side rails. Open landings have a perimeter grille.
const steel=0x334451
function safetyGrille(k,w){
 const {face,solid,sub}=k,height=3.31
 solid(0,0,w,.12,4)
 face(0,3.98,0,w,.31,cream)
 face(0,.64,0,w,.036,steel)
 face(0,3.94,0,w,.055,steel)
 // Round pipe profiles have a dark side and a narrow edge highlight.
 const bars=Math.round(w/.166)
 for(let i=0;i<=bars;i++){
  const x=w*(i/bars-.5)
  face(x,.67,0,.047,height,steel)
  face(x-.009,.67,.006,.009,height,0x869498)
  sub(x,0,pi/2).face(0,.67,0,.044,height,0x25313a)
 }
}
function sideRail(rail,depth){
 const postCount=Math.ceil(depth/.53)
 rail.solid(0,0,depth,.09,4)
 rail.face(0,.64,0,depth,.91,0xdad6cc,51)
 rail.face(0,.65,.01,depth,.12,iron)
 rail.floor(0,0,depth,.23,1.55,0x574d44)
 rail.rod([-depth/2,1.61,.135],[depth/2,1.61,.135],.068,aluminium)
 for(let j=0;j<=postCount;j++){
  const u=(j/postCount-.5)*depth
  rail.face(u,1.55,0,.05,2.70,steel)
  rail.face(u-.012,1.55,.006,.012,2.68,aluminium)
  rail.face(u,1.55,.135,.036,.076,iron)
 }
 for(let j=1;j<=11;j++){
  rail.face(0,1.55+j*.212,.024,depth,.024,0x68747a)
  rail.face(0,1.55+j*.212,.028,depth,.009,aluminium)
 }
}
function openLink(k){
 // Both screens run along the corridor. The walk to the lift lobby stays clear.
 for(const s of pair){
  const rail=k.sub(link.x,s*link.half,s>0?pi:0)
  sideRail(rail,link.length)
  for(const x of pair)rail.B(x*(link.length/2-.045),.64,0,.09,3.61,.10,steel)
  rail.face(0,.49,0,link.length,.15,iron)
  // Close the exposed wing ends, including the wall beside L3.
  const wall=k.sub(link.end,s*(6+link.half)/2,-pi/2)
  dado(wall,0,0,6-link.half)
  wall.solid(0,0,6-link.half,.06,4)
 }
 k.floor(link.x,0,link.length,2*link.half,.65,0xb7baba,46,link.length/1.8,1.5)
}
function wing(k,s){
 const {sub,solid,floor}=k
 // Lounge-sized landings at the lift and at the end of each wing.
 const outer=sub(33*s,0,s*pi/2)
 safetyGrille(outer,12)
 for(const end of pair){
  const a=sub(26*s,22*end,0)
  for(const t of pair){
   const side=a.sub(t*7,0,t*pi/2)
   dado(side,0,0,6)
   side.solid(0,0,6,.08,4)
   const x=26*s+4.3*t
   dado(sub(x,19*end,end<0?pi:0),0,0,5.4)
   solid(x,19*end,5.4,.06,4)
   dado(sub(x,6*end,end>0?pi:0),0,0,5.4)
   solid(x,6*end,5.4,.06,4)
  }
  const rot=end>0?pi:0
  safetyGrille(a.sub(-2.77,3*end,rot),8.46)
  dado(a.sub(4.23,3*end,rot),0,0,5.54)
  a.solid(4.23,3*end,5.54,.07,4)
  a.floor(-.3,0,1.32,.24,4.18,chalk,31)
 }
 for(const z of [-16,-10,-4,2,8,14])floor(26*s,z,.21,2.19,4.19,chalk,31)
 floor(26*s,0,.36,45,.653,0xffffff,47,1,32)
 for(const t of pair)floor(26*s+t*1.41,0,.122,38,.654,iron)
 floor(bankCentre*s,-1.62,.36,3.24,.654,0xffffff,47,1,3)
 sub(bankCentre*s,0,0).face(0,3.76,-3.80,3.51,.36,chalk,53,[0,464,512,512])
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
function slabs(k,n){
 // Every stair opening exactly matches the footprint of its two flights.
 function slab(x,z,w,d){
  k.floor(x,z,w,d,.64,0xf5f4ef,46,w/1.8,d/1.8)
  k.floor(x,z,w,d,4.25,chalk)
 }
 for(const s of pair){
  const x=26*s
  slab(x,0,14,44-2*wingHalf)
  for(const e of pair){
   slab(x+(start-7)/2,22*e,7+start,wingHalf*2)
   slab(x+(back+7)/2,22*e,7-back,wingHalf*2)
   if(n===6)k.floor(x+(back+start)/2,22*e,back-start,2*wingHalf,4.25,chalk)
  }
 }
 const half=coreHalf
 const [u,v]=stairs[4],front=v-start,rear=v-back
 slab((link.start-19)/2,(6+front)/2,19+link.start,6-front)
 slab(link.x,0,link.length,2*link.half)
 for(const s of pair){
  const edge=u+half*s
  const limit=s>0?link.start:19
  slab((edge+s*limit)/2,(front-6)/2,limit-s*edge,6+front)
  slab((edge+s*4.5)/2,(rear-6)/2,4.5-s*edge,-6-rear)
 }
 slab(0,(rear-10)/2,9,rear+10)
 if(n===6)k.floor(u,v-(start+back)/2,half*2,back-start,4.25,chalk)
}
export function buildVSB(lib){
 const k=kit(lib,vsb.site),{B,solid,face,floor,sub}=k
 lib.obstacles.push([...k.at(0,0),70,52])
 for(const [x,z,w,d,h] of [[-1.45,0,35.6,12,26.83],[link.x,0,link.length,3.1,26.83],[0,-8,9,4,26.83],[-26,0,14,50,26.85],[26,0,14,50,26.85],[0,-16,18,12,8.1],[0,8,9,4,4.6]]){
  lib.roofs.push({frame:frame(...k.at(x,z),vsb.site.a),w,d,h})
 }
 B(0,8.1,-16,18.28,.29,12.15)
 visvesvaraya(lib,k)
 for(let n=0;n<=6;n++){
  lib.storey(n,rise*n);lib.interior(true)
  slabs(k,n)
  for(const s of pair){
   wing(k,s)
   const side=sub(4.5*s,-8,s*pi/2)
   dado(side,0,0,4)
   side.solid(0,0,4,.08,4)
   for(const dir of pair)floor(s*11.75,1.21*dir,14.5,.13,.654,iron)
   sub(4.48*s,3.65,s*pi/2).face(0,.65,0,4.6,1.23,0xe1dbce,51)
  }
  openLink(k)
  floor(-1.5,0,55,.36,.655,0xffffff,47,40,1)
  floor(0,n>1?-3.5:-5,.36,n>1?7:10,.656,0xffffff,47,1,n>1?5:8)
  for(const x of [-26,-bankCentre,0,bankCentre,26])floor(x,0,.69,.69,.66,0xeeba55)
  for(let i=-18;i<=18;i+=4)floor(i,0,1.68,.19,4.19,chalk,31)
  floor(0,-5,.24,2.35,4.19,chalk,31)
  for(const [id,[x,z,a,w,d]] of rooms)bedroom(sub(x,z,a),w,d,38*n+id-1)
  lifts.forEach(([x,z,a],i)=>lift(sub(x,z,a),i))
  for(const [x,z,a] of stairs)stairwell(sub(x,z,a),n,stairHalf(a))
  if(!n)mess(kit(lib,vsbLounge))
  if(n===1){
   loungeInterior(lib,vsb,kit(lib,vsbLounge))
   solid(0,-22,3.2,.13,4);face(0,.64,-22,3.3,3.36,chalk)
   face(0,3.16,-9.85,3.65,.46,chalk,53,[0,418,512,464])
  }
  if(n>1)safetyGrille(sub(0,-10,0),9)
  if(n)safetyGrille(sub(0,6,pi),9)
  lib.interior(false);lib.lod()
 }
 lib.storey()
 entrance(k)
}
// A stair has two parallel flights, one half-landing and a return onto the same corridor.
export function stairHeight(x,z,old){
 for(const [a,b,angle] of stairs){
  const half=stairHalf(angle),u=angle?b-z:x-a,v=angle?x-a:z-b
  if(u<start||u>back+.42||Math.abs(v)>half+.42)continue
  if(Math.abs(v)>half-.31||u>back-.32||Math.abs(v)<.16&&u<turn+.18)return null
  const t=Math.max(0,Math.min(.5,(u-start)/(2*run)))
  const f=v<0?t:-t,level=Math.round((old-.64)/rise-f)+f
  const height=.64+rise*level
  if(level<0||level>6||Math.abs(height-old)>.32)return null
  return height
 }
}
export function vsbFloor(x,z,n){
 if(Math.abs(x)>33||Math.abs(z)>25||outsideLink(x,z))return false
 if(Math.abs(x)>=19||Math.abs(z)<=6)return true
 if(Math.abs(x)<4.5&&z>=-10&&z<0)return true
 return n===1&&Math.abs(x)<8.9&&z>=-22&&z< -10
}
export function vsbPose(n,where){
 let [x,z,X,Z]=[0,0,16,0]
 if(where==='entry')return [0,18,0,0]
 if(where==='lobby')return [0,5.3,0,-5]
 if(where==='view'||where==='R10'||where==='R20')return [link.end+.65,0,link.start,0]
 if(where==='mess')return [0,-11,0,-21]
 if(where==='common')return [-1.1,-20.3,1,-13.5]
 if(where==='left'||where==='right')return [where==='left'?-26:26,16,where==='left'?-26:26,-17]
 if(where.startsWith('L')){
  const i=Number(where.slice(1))-1
  if(lifts[i]){[X,Z]=lifts[i];x=X+(i<2?2.1:0);z=Z+(i<2?0:2.1)}
 }
 if(where.startsWith('S')){
  const i=Number(where.slice(1))-1
  if(stairs[i]){
   const [u,v,a]=stairs[i],lane=(n===6?1:-1)*(stairHalf(a)+.02)/2
   x=u-Math.sin(a)*lane;z=v+Math.cos(a)*lane
   X=x+Math.cos(a)*5;Z=z+Math.sin(a)*5
  }
 }
 if(where.startsWith('R')){
  const r=rooms.get(Number(where.slice(1)))
  if(r){
   const [a,b,angle]=r,s=Math.sin(angle),c=Math.cos(angle)
   return [a-1.46*s,b+1.46*c,a,b]
  }
 }
 return [x,z,X,Z]
}
