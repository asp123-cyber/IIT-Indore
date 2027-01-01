import {shaft,liftDoors,car} from './mobility.js'
import {frame} from './layout.js'
import {kit,iron,aluminium,rack} from './fittings.js'
import {levelY,stairs,stairStep} from './academic.js'

const {abs,PI,cos,sin,hypot,atan2}=Math
const cream=0xf5f1e6,blue=0x224669,brass=0xd7b578,wood=0x603e32,ash=0x556472,stone=0xdad6c9
const pair=[-1,1],height=4.14,stairX=379.8,start=95.7
export const lectureY=n=>levelY(n)+.4
// Campus coordinates, in metres. The four centre rooms share a bowed corridor.
// Each front chord supplies both the door frame and the viewpoint.
const arc=[77.2,78.65,79.1,78.65,77.2]
export const rooms=Array.from({length:8},(_,i)=>{
 if(i===4)return null // LH 5 is the recessed lift bank on every floor.
 const wing=i>=4,w=wing?(i<6?8.6:9):8
 const x=wing?(i<6?364.3+(i-4)*w:394.5+(i-6)*w):371+8*i
 const front=wing?98:(arc[i]+arc[i+1])/2,back=wing?85:65
 const slope=wing?0:(arc[i+1]-arc[i])/w
 return {x,w,front,back,slope}
})
export function lectureSurface(x,z){
 if(x<356||x>408||z<60||z>101.8||x<360&&z>85)return
 if(z<=100.3)return lectureY(0)
 return .16+.14*Math.ceil((101.8-z)/.5)
}
export function lectureStep(x,z,y){
 if(z<start-6.2||abs(x-stairX)>2.6)return
 const step=stairStep(x-stairX,start-z,y-.4,3)
 return step==null?step:step+.4
}
export const lectureStops=['Lift','Stairs','Rear gallery','Washrooms & cooler','Balcony']
export function lectureView(n,id){
 if(id===4)id=8
 const y=lectureY(n)+1.68,h=rooms[id]
 if(h)return [h.x,y,h.front-1.3,h.x,y-.42,h.back]
 const [x,z,X,Z,dy]=({
  8:[363.65,82.85,364.3,86.4,-.26],
  9:[stairX+(n===3?1.3:-1.3),97,stairX,91,n===3?-1.7:1],
  10:[376,62.5,391,60,-.28],
  11:[365,69,360,64,-.38],
  12:[384,99,402,100,-.57]
 })[id]||[385,90,383,77,-.28]
 return [x,y,z,X,y+dy,Z]
}

function wall(k,x,z,w,d,col=cream){
 k.B(x,0,z,w,height,d,col)
 k.solid(x,z,w,d,height)
}
// Doors are held open, with inset vision lights and pulls on the blue leaves.
function doorway(k,w,id){
 const r=1.13
 for(const s of pair){
  const x=s*(w/2+r)/2,b=w/2-r
  wall(k,x,0,b+.01,.18)
  for(const t of pair)k.face(x,.04,t*.096,b,1.02,0x76879a)
  k.B(s*r,0,0,.09,2.65,.25,iron)
  const leaf=k.sub(s*r,0,s*1.34)
  const u=-s*.545
  leaf.B(u,0,0,1.09,1.25,.065,blue)
  leaf.B(u,2.04,0,1.09,.53,.065,blue)
  for(const e of pair)leaf.B(u+e*.38,1.25,0,.33,.79,.065,blue)
  leaf.face(u,1.25,0,.44,.79,0x9ecbdf,54)
  leaf.B(-s*.94,.92,.08,.04,.59,.05,brass)
  leaf.solid(u,0,1.09,.065,2.57)
 }
 k.B(0,2.6,0,2*r,height-2.618,.2,cream)
 k.B(0,2.57,0,2.36,.09,.24,iron)
 k.face(0,2.75,.116,1.02,.4,0xffffff,25,[51*id,420,51*(id+1),462],1)
 k.B(1.35,1.28,.12,.1,.2,.05,iron)
 k.face(1.35,1.43,.15,.08,.02,0xc62925,31)
}
function classroom(k,{w,front,back,slope},id){
 const d=front-back
 doorway(k.sub(0,d,atan2(slope,1)),w*hypot(1,slope),id)
 // Back doors open into the cross passage (wings) or the glass gallery.
 const offset=-(w/2-1.52)
 doorway(k.sub(offset,0,PI),3.04,id)
 wall(k,1.52,0,w-3.04,.18)
 wall(k,-w/2,(d-slope*w/2)/2,.16,d-slope*w/2)
 if(id===3||id===5||id===7)wall(k,w/2,(d+slope*w/2)/2,.16,d+slope*w/2)
 const {B,face,floor,solid,sub}=k
 const centre=1.34
 k.lib.lod(48)
 // Slatted teaching wall, chalkboard, retracted screen and lectern.
 B(centre,0,.16,w-3.08,4,.12,0xc79e73,49)
 for(let j=0;j<24;j++)face(centre+(j-11.5)*(w-3.2)/24,.04,.23,.014,3.94,0x795b47)
 B(centre,.97,.25,4.32,1.66,.058,aluminium)
 face(centre,1.025,.29,4.22,1.55,0x204742)
 B(centre,.95,.32,4.3,.05,.13,aluminium)
 B(centre,3.62,.34,4.14,.12,.16,iron)
 face(centre,2.94,.35,3.91,.7,0xf8f8ed)
 B(centre,2.9,.35,4.02,.045,.07,iron)
 floor(centre,1.42,w-3.1,2.6,.018,0xbb8350,49,2,1)
 B(-.38,0,1.51,.73,1.05,.57,ash)
 B(-.38,1.05,1.51,.89,.08,.64,wood)
 face(-.38,.25,1.81,.57,.61,cream)
 solid(-.38,1.51,.84,.64,1.15)
 B(.04,3.42,4.5,.49,.19,.48,cream)
 B(.04,3.6,4.5,.08,.4,.08,iron)
 // Long paired tabletops and benches leave a central aisle and side aisles.
 const span=w/2-1.84
 for(const s of pair){
  const u=s*(.84+span/2)
  for(let j=0;j<6;j++){
   const z=3.45+j*1.29
   B(u,.74,z,span,.075,.51,0x82533e,49,0,1,.33)
   face(u,.36,z+.23,span,.39,0x503329)
   floor(u,z+.62,span,.36,.47,wood)
   face(u,.43,z+.81,span,.46,0x503629)
   face(u,.865,z+.813,span,.035,0x986344)
   for(const t of pair){
    const side=sub(u+t*(span/2-.11),z,PI/2)
    for(const v of [-.14,.7])side.face(v,0,0,.07,v<0?.77:.89,iron)
    side.face(.28,0,0,.94,.058,iron)
   }
  }
  solid(u,6.95,span,7.63,.94)
  const side=sub(s*(w/2-.13),d/2,s*PI/2)
  side.face(0,.04,0,d-.6,1.1,0xd0ad85)
  for(const z of [-3,2.6])side.face(z,1.14,0,.91,2.85,0x9b4142)
  for(const z of [2.25,6,9.75]){
   floor(s*2.57,z,.78,.78,3.96,ash)
   floor(s*2.57,z,.695,.695,3.951,0xfaffff,31)
  }
  const fan=sub(s*1.73,6.6,0)
  fan.C(0,3.4,0,.114,.15,cream)
  fan.B(0,3.54,0,.04,.46,.04,cream)
  for(let j=0;j<3;j++)fan.B(.42*cos(j*2*PI/3),3.41,.42*sin(j*2*PI/3),.77,.035,.137,cream,0,j*2*PI/3)
 }
 for(let j=1;j<12;j++)floor(0,j,w-.21,.012,3.985,ash)
 for(let j=-5;j<=5;j++)floor(j*.66,6,.014,11.95,3.984,ash)
 // Repeater display above the entry and clerestory glazing.
 const rear=sub(0,d,atan2(slope,1)+PI)
 rear.B(0,2.73,.15,1.72,.98,.08,iron)
 rear.face(0,2.78,.2,1.62,.88,0x131e28)
 for(const s of pair){
  rear.face(s*2.48,2.83,.11,2.88,.75,0x96c3d5,2)
  rear.B(s*2.48,2.83,.13,.046,.75,.05,cream)
 }
 k.lib.lod(170)
}

function services(k){
 const {B,face,solid}=k
 for(const s of pair){
  const x=s<0?358.5:405.5
  for(const z of [60,69,78])wall(k,x,z,5,.17)
  for(const [i,z] of [64.5,73.5].entries()){
   doorway(k.sub(x-s*2.5,z,s*PI/2),9,8+i)
   for(const t of pair){
    B(x,0,z+t*2,3.4,2.22,.12,stone)
    solid(x,z+t*2,3.4,.12,2.22)
   }
   B(x+s*1.87,.73,z,.94,.2,3.06,cream)
   B(x+s*2.35,1.2,z,.065,1.14,2.87,0x94afbc,2)
   for(const t of pair)B(x+s*1.83,.935,z+t*.71,.54,.04,.76,aluminium)
   solid(x+s*1.87,z,1,3.06,1)
   k.floor(x,z,.52,2,3.96,cream,31)
  }
  const u=x-s*5.8
  B(u,0,60.69,1.43,1.41,.85,aluminium)
  face(u,.8,61.13,1.27,.45,iron)
  B(u,1.4,60.69,1.47,.11,.89,blue)
  for(const t of pair)B(u+.37*t,1.02,61.19,.065,.18,.14,aluminium)
  solid(u,60.69,1.44,.94,1.51)
 }
 // Set the paired doors 1.4 m behind the old classroom line, facing the concourse.
 solid(364.3,92.2,8.6,11.6,height)
 B(364.3,0,93.2,8.6,height,9.6,cream)
 for(const x of [360.5,368.1])B(x,0,87.4,1,height,2,cream)
 for(const x of [362.65,365.95]){
  const lift=k.sub(x,86.39,PI)
  shaft(lift,0,3.3,height,2.02,2.08,2.67,cream)
  lift.B(0,2.68,.02,2.36,.34,.05,iron)
  liftDoors(lift.sub(0,.066,0),0,2.08,2.67,4)
  lift.face(0,2.75,.08,1.48,.2,0xffffff,25,[0,462,512,504])
  lift.B(1.39,1.1,.06,.15,.33,.08,iron)
  lift.face(1.39,1.25,.11,.075,.08,0xc0ef7f,31)
  lift.floor(0,.32,2.7,.5,.014,ash)
  lift.floor(0,.92,1.45,.32,3.95,cream,31)
  k.face(x,1.15,98.02,2.56,1.7,blue,2)
  for(const y of [1.06,2.85])B(x,y,98.09,2.8,.09,.24,cream)
 }
 B(366.3,.82,76.5,.85,.085,2.25,wood)
 for(const s of pair)B(366.3,0,76.5+s*.98,.77,.82,.08,iron)
 solid(366.3,76.5,.85,2.25,1)
}
function deck(k,n){
 const {B,floor,solid}=k
 // Split both the slab and the ceiling at the dog-leg stairwell.
 function slab(y,cut,col,tex){
  const panel=(a,b,c,d)=>floor((a+b)/2,(c+d)/2,b-a,d-c,y,col,tex,(b-a)/4,(d-c)/4)
  panel(356,408,60,85)
  if(!cut)return panel(360,408,85,98)
  panel(360,377.2,85,98)
  panel(382.4,408,85,98)
  panel(377.2,382.4,85,89.53)
  panel(377.2,382.4,start,98)
 }
 slab(0,n>0,stone,46)
 slab(4,n<3,cream,0)
 stairs(k.sub(stairX,98.2,0),n,3,0)
 wall(k,382.4,92.55,.18,6.24)
 wall(k,stairX,89.5,5.2,.18)
 for(const x of [372,398])floor(x,82,19,.18,.012,ash)
 for(const z of [62.5,82])for(let x=364;x<404;x+=4)floor(x,z,1.48,.49,3.97,cream,31)
 for(const z of [87,92,96])floor(385.6,z,1.36,.42,3.97,cream,31)
 for(const s of pair)B(385.6+s*1.6,0,90,.17,.014,15.8,0x977854)
 for(const x of [377.2,390])B(x,0,98,.36,height,.44,cream)
 for(const x of [360,408])wall(k,x,91.5,.2,13)
 wall(k,358,85,4,.2)
 for(const x of [356,408])wall(k,x,72.5,.22,25)
 // Real see-through glass panels, with independent mullions and collision.
 for(let x=361;x<403;x+=2){
  k.face(x+1,.19,60,2,3.62,0x90bac9,54)
  B(x,0,60,.084,height,.18,ash)
 }
 for(const y of [0,3.81])B(382,y,60,42,y?.31:.33,.21,cream)
 B(382,1,60.08,42,.064,.09,ash)
 solid(382,60,42,.18,height)
}
function balcony(k,n){
 const {B,solid}=k
 B(384,n?-.18:-.58,99.15,48,n?.18:.58,2.3,stone)
 B(384,-.18,97.91,48,.15,.18,stone)
 if(n){
  for(const [x,z,w,a] of [[384,100.24,48,0],[360,99.15,2.3,PI/2],[408,99.15,2.3,PI/2]]){
   const edge=k.sub(x,z,a)
   edge.B(0,0,0,w,.21,.15,cream)
   for(const y of [.52,.79,1.08])edge.B(0,y,0,w,.061,.073,ash)
   for(let j=0;j<=Math.ceil(w/2);j++)edge.B(w*(j/Math.ceil(w/2)-.5),0,0,.067,1.1,.067,iron)
   edge.solid(0,0,w,.14,1.13)
  }
  return
 }
 // Ground-only folding channel gate, parked at either side of the clear opening.
 for(const s of pair){
  for(let i=0;i<10;i++){
   const x=384+s*(3+i*.119)
   B(x,0,98,.048,3.27,.105,iron)
   for(let j=0;j<4;j++){
    const a=x+(j%2?-.108:.108)*s
    k.rod([x,j*.8,98.08],[a,(j+1)*.8,98.08],.035,aluminium)
   }
  }
  solid(384+3.54*s,98,1.2,.14,3.28)
  const edge=s<0?377.2:390,end=384+4.16*s
  B((edge+end)/2,0,98,abs(edge-end),3.37,.15,0x9fbad0,54)
  solid((edge+end)/2,98,abs(edge-end),.15,3.37)
  B(end,0,98,.15,3.38,.19,iron)
 }
 B(384,3.26,98,8.48,.13,.21,iron)
 B(383.6,3.37,98,12.8,.71,.33,cream)
 B(384,3.56,100.3,10.6,.91,.24,blue)
 k.face(384,3.63,100.43,10.38,.78,0xffffff,26,[0,0,512,128],1)
}
function approach(lib,k){
 k.floor(384,106.85,49,10.7,.16,0xe2d9c9,46,12,3)
 // Two short-stay bays at the west edge leave the main approach open.
 k.floor(364.5,108,6,5.5,.171,0x7d8386)
 for(const x of [361.5,364.5,367.5])k.floor(x,108,.086,5.5,.18,cream)
 for(let i=0;i<3;i++){
  k.B(384,.16,101.55-i*.5,48,.14*(i+1),.5,stone)
  k.floor(384,101.74-i*.5,48,.052,.305+i*.14,ash)
 }
 for(const x of [372,396])k.floor(x,106.9,.19,10.2,.169,ash)
 k.floor(384,111.47,48,.19,.17,ash)
 lib.lod(135)
 rack(k,374.7,104.5,6)
 car(k.sub(363,108,0),0xffaa16,'coupe')
 car(k.sub(366,108,PI),0x39464b,'suv')
 // Existing striped bays at the north end of Nalanda Parking.
 for(const [i,tint] of [0xf4eee4,0x2d526b].entries())
  car(k.sub(361.4,154.1+i*3,PI/2),tint)
 lib.lod()
}
export function buildLecture(lib){
 const k=kit(lib,frame(0,0)),roof=lectureY(4)
 lib.roofs.push({frame:frame(382,80),w:52,d:40,h:roof})
 lib.obstacles.push([382,86,52,52])
 approach(lib,k)
 k.B(382,0,72.5,52,.56,25,stone)
 k.B(384,0,91.5,48,.56,13,stone)
 for(let n=0;n<4;n++){
  lib.storey(n,lectureY(n))
  balcony(k,n)
  lib.interior(true)
  deck(k,n)
  lib.lod(170)
  rooms.forEach((room,i)=>room&&classroom(k.sub(room.x,room.back,0),room,i))
  services(k)
  lib.interior(false);lib.lod()
 }
 lib.storey()
 // The top storey has its own lit ceiling at roof - .14. Start the
 // structural roof above it and butt the two slabs at the 85 m seam.
 k.B(382,roof-.10,72.4,52.46,.46,25.2,cream)
 k.B(384,roof-.10,92.775,48.46,.46,15.55,cream)
}
