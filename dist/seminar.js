import {frame} from './layout.js'
import {kit} from './fittings.js'
import {glassGate,keyboard} from './nalanda.js'

const {abs,ceil,floor,cos,sin,PI}=Math
const ivory=0xfbf5e9,oak=0x996b50,brass=0xc8ad7a,night=0x192338,steel=0xabb6c0
const base=.18,rise=.15,rows=9,first=5.05,last=first+rows
const back=18,landing=15.48,top=base+rows*rise,half=7.5
// The local -z axis looks into the building from the curved courtyard.
export const lobby=frame(452.7,99.4,Math.atan2(.6,.8))
function hall(name,hindi,x,z,turn=0,door=0){
 const site=frame(...lobby.at(x,z),lobby.a+turn)
 return {name,hindi,site,door,portal:frame(...site.at(door,back),site.a)}
}
export const seminars=[
 hall('Maitreyi','मैत्रेयी',-7.5,-27.3,0,4.95),
 hall('Gargi','गार्गी',7.5,-27.3,0,-4.95),
 hall('Kalidas','कालिदास',-28.4,-1.4,-PI/2),
 hall('Sandipani','सांदीपनि',28.4,-1.4,PI/2)
]
export const seminarViews={
 entry:[438.7,1.795,112.4,442.21,3,107.065],
 lobby:[...lobby.point(0,1.845,8.8),...lobby.point(0,2.16,-9.3)]
}
for(const {site,name} of seminars)
 seminarViews[name.toLowerCase()]=[...site.point(0,top+1.68,14.8),...site.point(0,2.88,1)]

export function seminarFloor(X,Z){
 for(const {site} of seminars){
  const [x,z]=site.inverse(X,Z)
  if(abs(x)>half||z<0||z>back)continue
  if(z<=3)return base+3*rise
  if(z<4.2&&abs(x)<1.6)return base+rise*ceil((4.2-z)/.4)
  if(z<first)return base
  if(z<last)return base+rise*(1+floor(z-first))
  if(z<=landing)return top
  return base+rise*ceil((back-z)*rows/(back-landing))
 }
}

// Continuous glazing, with only two openings in the whole frontage.
export function seminarFront(k,w,i){
 const {B,C,face,solid}=k,gate=i===25||i===26
 if(gate)glassGate(k,w,.18)
 else solid(0,0,w,.32,9.7)
 const n=ceil(w/1.24),start=gate?4.1:0
 for(let j=0;j<n;j++){
  const x=w*((j+.5)/n-.5)
  face(x,start,0,w/n,8.53-start,0x427ea3,57)
  B(x-w/(2*n),start,0,.066,8.53-start,.105,night)
 }
 for(const y of (gate?[4.08,8.48]:[.18,4.08,8.48]))
  B(0,y,0,w,.082,.115,night)
 C(-w/2,0,-.44,.31,8.55,0x938575,12)
 solid(-w/2,-.44,.62,.62,9.7)
 if(i>=27)keyboard(k,w)
}

// Atlas 26 retains the LHC strip above four bilingual plaques.
export function teachingSigns(g){
 g.save()
 g.textAlign='center';g.textBaseline='middle'
 g.fillStyle='#f5f0e9';g.fillRect(0,0,512,128)
 g.font='bold 42px Arial';g.fillStyle='#253950'
 g.save();g.translate(256,64);g.scale(1,2);g.fillText('LECTURE HALL COMPLEX',0,0,482);g.restore()
 seminars.forEach(({name,hindi},i)=>{
  const y=128+i*96
  g.fillStyle='#f2eee0';g.fillRect(0,y,512,96)
  g.shadowColor='#fff';g.shadowOffsetY=2;g.fillStyle='#996418'
  g.font='bold 35px sans-serif';g.fillText(hindi+' सभागार',256,y+26,490)
  g.font='bold 39px Arial';g.fillText(name+' Seminar Hall',256,y+68,490)
 })
 g.restore()
}

function entrance(k,{portal,door},index){
 const {B,solid,lib}=k
 for(const s of [-1,1]){
  const span=half-s*door-1.22,x=door+s*(1.22+span/2)
  B(x,0,back,span,8.53,.46,ivory);solid(x,back,span,.46,9)
  B(x,0,back+.24,span,.26,.04,0x423934)
  B(door+s*1.22,0,back,.08,2.92,.49,night)
  // Slide into the wall pockets as the visitor approaches either side.
  lib.doorLeaf(portal,s,()=>{
   const x=door+s*.6,blue=0x123967
   B(x,.16,back,1.19,1.22,.084,blue)
   B(x,2.16,back,1.19,.7,.084,blue)
   for(const d of [-1,1])B(x+d*.406,1.38,back,.378,.78,.084,blue)
   k.face(x,1.38,back,.44,.78,0xabc5cd,54)
   for(const d of [-1,1]){
    B(door+s*.112,1.14,back+d*.09,.035,.43,.05,steel)
    for(const y of [1.17,1.51])B(door+s*.112,y,back+d*.065,.036,.035,.09,steel)
   }
  })
 }
 B(door,2.86,back,2.44,5.67,.46,ivory)
 B(door,2.85,back,2.51,.105,.5,night)
 B(door,2.96,back+.26,2.68,.61,.09,brass)
 const v=128+96*index
 k.face(door,2.978,back+.31,2.64,.57,0xffffff,26,[0,v,512,v+96])
 B(door+1.53,1.28,back+.26,.1,.18,.07,night)
 B(door+1.53,1.43,back+.3,.074,.02,.02,0xff453b)
}

function seat(k,x,z,y){
 const {B,Q,face}=k
 B(x,y+.04,z+.12,.48,.36,.21,0x38363a)
 B(x,y+.34,z-.045,.6,.135,.52,0x202229)
 B(x,y+.38,z+.218,.61,.67,.114,0x30282a)
 face(x,y+.49,z+.159,.52,.48,0x12161c)
 face(x,y+.49,z+.277,.52,.48,0x1c1f25)
 face(x,y+.99,z+.28,.083,.034,ivory)
 B(x-.326,y+.02,z,.052,.58,.45,steel)
 Q([x-.35,y+.625,z-.32],[x-.14,y+.625,z-.32],[x-.14,y+.625,z+.04],[x-.35,y+.625,z+.04],0xd9cfbd)
}

function room(lib,h,index){
 const k=kit(lib,h.site)
 const {B,face,solid,floor:tile,sub}=k
 const stone=0xe9dfce
 tile(0,first/2,15,first,base,stone)
 tile(0,(last+landing)/2,15,landing-last,top,stone)
 tile(0,back/2,15,back,6.35,ivory)
 for(let j=0;j<rows;j++){
  const y=base+(j+1)*rise,z=first+j+.5,tread=(back-landing)/rows
  for(const [mid,d] of [[z,1],[back-(j+.5)*tread,tread]]){
   B(0,0,mid,14.96,y,d,0xa39688)
   tile(0,mid,14.96,d,y+.005,stone)
   tile(0,mid-(d/2-.03)*(mid>landing?-1:1),14.96,.053,y+.009,0x514747)
  }
  for(const bank of [-1,0,1]){
   const count=bank?5:6,x=bank*4.9
   solid(x,z,count*.68,.55,1.1+y)
   for(let i=0;i<count;i++)seat(k,x+(i-(count-1)/2)*.68,z,y)
  }
 }
 B(0,0,.14,15,8.53,.28,night);solid(0,.14,15,.28,9)
 B(0,.8,.35,9.6,4.64,.21,0x090e16)
 face(0,.94,.47,9.32,4.36,0xfffdf7)
 B(0,0,1.62,14.96,.63,2.76,oak)
 tile(0,1.63,14.96,2.74,.636,0xf3be81,49,5,1)
 for(let i=0;i<3;i++)B(0,0,4-i*.4,3.2,base+rise*(i+1),.4,oak)
 // Presenter console and inset touch display.
 B(-3.48,.63,2.19,1.52,.96,.69,ivory);solid(-3.48,2.19,1.52,.69,1.8)
 B(-3.48,1.59,2.19,1.62,.075,.79,0xe8e0d3)
 B(-3.48,1.66,2.21,.85,.38,.08,night)
 face(-3.48,1.69,2.255,.78,.32,0x2266b4)
 for(const s of [-1,1]){
  solid(s*4.55,3,5.9,.09,.63)
  for(let j=0;j<13;j++){
   const x=s*(4.93+j*.202),z=.78+.14*cos(j*2.16)
   B(x,.63,z,.235,5.52,.43,[0x731326,0x922938,0x481223][j%3])
  }
  solid(s*6.1,.67,2.6,1,7)
  for(let j=0;j<3;j++)B(s*5.98,4.02+j*.45,1.36,.56,.41,.49,night)
  const wall=sub(s*7.46,back/2,s*PI/2)
  wall.B(0,0,0,back,8.53,.08,ivory)
  wall.solid(0,0,back,.08,9)
  wall.B(0,0,.07,back,2.16,.09,0xc49d70)
  wall.B(0,2.16,.08,back,.07,.09,0x574437)
  for(let j=0;j<12;j++){
   const x=(j-5.5)*1.5
   for(let row=0;row<3;row++)
    wall.face(x,2.23+row*1.37,.066,1.498,1.37,[0xd7d0b9,0x9faaa9,0x254964,0x345975,0x887c73][(j*7+row*row+index)%5])
   if(j%3===0)wall.B(x-.65,0,.11,.23,6.35,.17,0x6c4d3e)
  }
 }
 // Rear acoustic treatment sits above the door header.
 for(let j=0;j<10;j++){
  const x=(j-4.5)*1.5
  if(j%3===0)B(x-.48,1.42,back-.29,.22,4.93,.14,0x694832)
  for(let i=0;i<2;i++)
   face(x,3.04+i*1.63,back-.25,1.494,1.62,[0xc7bbab,0x345975,0xa6afb0,0x1e4461,0xe1d8c2][(j+i*3)%5])
 }
 entrance(k,h,index)
 for(let j=0;j<41;j++)B((j-20)*.35,5.49,.91,.36,.64,.3,j%2?0x811328:0x651224)
 for(let j=0;j<6;j++){
  const z=1.5+j*3
  B(0,6.21,z,14.94,.12,.22,0xebdac2)
  for(let i=-2;i<=2;i++)tile(i*2.68,z,.35,.23,6.193,ivory,31)
 }
}

function rotunda(lib,outline){
 const {B,C,solid,Q,floor:tile,sub}=kit(lib,lobby)
 // Broken concentric stone bands, with a matching recessed ceiling.
 function ring(r,w,y,color,gap=0){
  for(let j=0;j<4;j++){
   const start=j*PI/2+gap/r,end=(j+1)*PI/2-gap/r
   const at=(i,d)=>[d*cos(start+(end-start)*i/20),y,d*sin(start+(end-start)*i/20)]
   for(let i=0;i<20;i++)Q(at(i,r),at(i+1,r),at(i+1,r+w),at(i,r+w),color)
  }
 }
 for(let i=0;i<7;i++)ring(1.52+i*.62,.27,.174,0x837e76,i===6?0:.18)
 ring(7.3,.13,.174,0x716b65)
 ring(6.26,.98,6.14,0xede5d7)
 ring(6.25,.04,6.135,brass)
 for(let i=0;i<8;i++){
  const a=(i+.5)*PI/4+(i===5?-.22:i===6?.22:0),x=6.8*cos(a),z=6.8*sin(a)
  C(x,0,z,.365,6.2,0x504439,16)
  C(x,2.54,z,.37,2.55,0xc5af84,16)
  C(x,3.8,z,.373,.028,0x665547,16)
  C(x,.17,z,.39,.085,night,16)
  solid(x,z,.73,.73,8.53)
 }
 for(const [radius,n] of [[2.75,10],[5.41,18],[8.28,24]]){
  for(let i=0;i<n;i++){
   const x=radius*cos(i*2*PI/n),z=radius*sin(i*2*PI/n)
   C(x,6.22,z,.17,.045,0xbeb4a2,10)
   // A shallow disc facing down.
   for(let j=0;j<10;j++){
    const p=t=>lobby.point(x+.135*cos(t*PI/5),6.215,z+.135*sin(t*PI/5))
    lib.tri(lobby.point(x,6.215,z),p(j),p(j+1),ivory,31,.95)
   }
  }
 }
 tile(0,1.4,20.8,21.4,6.26,ivory)
 // Recess the paired front doors behind a lintel with air outlets.
 B(0,4.04,-8.52,9.42,2.24,1.12,ivory)
 tile(0,-8.52,9.42,1.13,4.033,ivory)
 for(const s of [-1,1]){
  B(s*4.65,0,-8.52,.32,6.26,1.18,ivory);solid(s*4.65,-8.52,.32,1.18,8)
  tile(s*2.55,-8.47,.35,.25,4.025,ivory,31)
  for(const u of [1.06,2.1]){
   const p=(r,t)=>lobby.point(u*s+r*cos(t*PI/8),5.1+r*sin(t*PI/8),-7.94)
   for(let i=0;i<16;i++){
    lib.quad(p(.16,i),p(.16,i+1),p(.24,i+1),p(.24,i),0xb7aea2)
    lib.tri(lobby.point(u*s,5.1,-7.94),p(.16,i),p(.16,i+1),0x252321,0,.9)
   }
  }
  // Angled wall returns keep the space between rooms closed.
  const w=sub(s*7.52,-6.9,s*.36)
  w.B(0,0,0,6.04,6.28,.22,ivory);w.solid(0,0,6.04,.22,8)
  w.B(0,0,.12,6.04,.26,.04,0x473e36)
  for(const x of [-1.55,1.55]){
   w.B(x,1.22,.12,1.18,1.18,.07,0xb9b5ab)
   w.face(x,1.3,.16,1.02,1.02,0x414143)
   for(let j=-3;j<=3;j++){
    w.B(x+j*.13,1.3,.17,.019,1.02,.025,steel)
    w.B(x,1.8+j*.13,.17,1.02,.016,.025,steel)
   }
  }
  // End the glazed galleries at the outside walls of the side halls.
  const [u,v]=lobby.inverse(...outline[s<0?22:28])
  const d=Math.hypot(u-s*28.4,v-6.1)
  const end=sub((u+s*28.4)/2,(v+6.1)/2,Math.atan2(v-6.1,u-s*28.4))
  end.B(0,0,0,d-.12,8.53,.18,ivory);end.solid(0,0,d,.18,9)
  for(let j=0;j<3;j++)tile(s*(13+6*j),9,1.84,.29,8.46,ivory,31)
 }
}

export function buildSeminars(lib,outline){
 lib.obstacles.push([451,96,69,56])
 lib.lod(122);lib.interior('seminar')
 for(let i=1;i<outline.length;i++){
  for(const y of [.165,8.51]){
   const vertices=[[452,95],outline[i-1],outline[i]].map(([x,z])=>[x,y,z,x/3,z/3])
   lib.tri(...vertices,y<1?0xf2e1c6:0xf8edde,y<1?46:0,.93)
  }
 }
 rotunda(lib,outline)
 for(const [i,h] of seminars.entries())room(lib,h,i)
 lib.interior(false);lib.lod()
}
