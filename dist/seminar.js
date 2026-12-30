import {frame} from './layout.js'
import {kit} from './fittings.js'
import {auditoriumSeat,glassGate,keyboard} from './nalanda.js'

// Approximate rooms inside the surveyed shell. Each frame starts at the
// screen wall, with the audience facing local -z and the lobby behind it.
export const seminars=[
 {name:'Gargi',site:frame(431.5,71),accent:0x17625e},
 {name:'Maitreyi',site:frame(451.5,71),accent:0x24548c},
 {name:'Kalidas',site:frame(471.5,76),accent:0x803343}
]
const ivory=0xfff5dc,oak=0xaf7041,brass=0xdca864,night=0x181e2d,red=0xad2826
const base=.18,rise=.18,rows=10,pitch=1.09,first=6.6,last=first+rows*pitch
const back=23.5,landing=20,top=base+rows*rise
const {abs,floor,min,PI}=Math
export const seminarViews={
 entry:[445,1.795,119.9,451,3,113.8],
 lobby:[455,1.86,115,451,3,95]
}
for(const {site,name} of seminars)
 seminarViews[name.toLowerCase()]=[...site.point(0,top+1.68,18.85),...site.point(0,3.4,1)]

export function seminarFloor(X,Z){
 if(X<421.5||X>481.5||Z<71||Z>99.5)return
 for(const {site} of seminars){
  const [x,z]=site.inverse(X,Z)
  if(abs(x)>10||z<0||z>back)continue
  if(z<=4)return base+4*rise
  if(z<5.6&&abs(x)<1.8)return base+rise*Math.ceil((5.6-z)/.4)
  if(z<first)return base
  if(z<last)return base+rise*min(rows,1+floor((z-first)/pitch))
  if(z<=landing)return top
  return base+rise*Math.ceil((back-z)*rows/(back-landing))
 }
}

// The last two glass bays carry the keyboard installations. Keep the
// entrances on the next two bays so neither set of treads blocks a door.
export function seminarFront(k,w,i){
 const {B,C,face,solid}=k
 const gate=i===25||i===26
 if(gate)glassGate(k,w,.18)
 else{
  face(0,0,0,w,4.1,0xffffff,54)
  solid(0,0,w,.32,9.7)
 }
 const n=Math.ceil(w/2.3)
 for(let j=0;j<n;j++){
  const x=w*((j+.5)/n-.5)
  face(x,4.1,0,w/n,4.43,0xffffff,54)
  const start=gate?4.1:0
  B(x-w/(2*n),start,0,.063,8.53-start,.105,night)
 }
 for(const y of (gate?[4.08,6.48,8.48]:[.18,3.42,4.08,6.48,8.48]))
  B(0,y,0,w,.082,.115,night)
 C(-w/2,0,-.44,.31,8.55,0x938575,12)
 solid(-w/2,-.44,.62,.62,9.7)
 if(i>=27)keyboard(k,w)
}

// Atlas 26 shares one sign texture between the LHC and the three halls.
export function teachingSigns(g){
 const names=['LECTURE HALL COMPLEX',...seminars.map(h=>h.name.toUpperCase()+'  •  SEMINAR HALL')]
 g.save()
 names.forEach((name,i)=>{
  g.fillStyle=i?'#17353c':'#f5f0e9';g.fillRect(0,i*128,512,128)
  g.font='bold 42px Arial';g.textAlign='center';g.textBaseline='middle'
  g.fillStyle=i?'#fff0c6':'#253950'
  g.save();g.translate(256,i*128+64);g.scale(1,2);g.fillText(name,0,0,482);g.restore()
 })
 g.restore()
}

function room(lib,{site,accent},index){
 const k=kit(lib,site)
 const {B,face,solid,floor:tile,sub}=k
 // Raked floor, rear crossover and the steps up from the foyer.
 tile(0,first/2,20,first,base,red)
 tile(0,(last+landing)/2,20,landing-last,top,red)
 tile(0,back/2,20,back,8.28,ivory)
 for(let j=0;j<rows;j++){
  const y=base+(j+1)*rise
  const z=first+(j+.5)*pitch
  B(0,0,z,19.9,y,pitch,oak)
  tile(0,z,19.9,pitch,y+.005,red)
  const tread=(back-landing)/rows
  B(0,0,back-(j+.5)*tread,19.9,y,tread,oak)
  tile(0,back-(j+.5)*tread,19.9,tread,y+.005,accent)
  for(const s of [-1,1]){
   tile(s*2.84,z,1.24,pitch,y+.013,accent)
   face(s*2.84,y-.115,z-pitch/2-.012,.21,.052,ivory,31)
  }
  // Small offsets curve the rows while keeping all feet on the tread.
  for(const bank of [-1,0,1]){
   const count=bank?7:6,x=bank*5.9
   solid(x,z,count*.68,.52,1.1+y)
   for(let i=0;i<count;i++){
    const u=x+(i-(count-1)/2)*.68
    auditoriumSeat(k,u,z+.085-.0028*u*u,y)
   }
  }
 }
 // Wide, unmarked projection screen with a matte black surround.
 B(0,0,.14,20,8.4,.28,night);solid(0,.14,20,.28,9)
 B(0,3.9,.35,12.98,5.97,.21,0x090e16)
 face(0,1.08,.47,12.58,5.58,0xfffdf7)
 B(0,0,2.12,19.9,.9,3.76,oak)
 tile(0,2.15,19.9,3.7,.91,0xf3be81,49,5,1)
 for(let i=0;i<4;i++){
  const y=base+rise*(i+1)
  B(0,0,5.4-i*.4,3.6,y,.4,oak)
  tile(0,5.4-i*.4,3.6,.4,y+.008,0xe0ae70)
 }
 for(const s of [-1,1]){
  solid(s*5.9,4,8.2,.09,.91)
  // Maroon curtain folds and suspended speaker stacks.
  for(let j=0;j<16;j++){
   const x=s*(6.63+j*.202),z=.95+.17*Math.cos(j*2.16)
   B(x,.9,z,.235,6.63,.58,[0x7f1126,0xa32b31,0x541222][j%3])
  }
  solid(s*8.1,.77,3.25,1.2,8)
  for(let j=0;j<3;j++)B(s*7.72,5.55+j*.55,1.75,.7,.5,.66,night)
  // Acoustic panels and sconces flank each bank.
  const wall=sub(s*9.95,back/2,s*PI/2)
  wall.B(0,0,0,back,8.5,.1,ivory)
  wall.solid(0,0,back,.1,9)
  for(let j=0;j<8;j++){
   const x=(j-3.5)*2.92
   const c=[accent,0xc74d30,0xe5b461,0x305284][j%4]
   wall.face(x,3.21,.062,2.91,4.67,c)
   const d=j%2?1.45:-1.45
   lib.tri(wall.P(x-d,3.21,.075),wall.P(x+d,7.88,.075),wall.P(x+d,3.21,.075),j%2?0x315177:0x912f35,0,.94)
   wall.B(x-1.45,0,.092,.067,8.28,.12,oak)
   if(j%2)wall.face(x,3.32,.125,.14,.78,ivory,31)
  }
  // Brass-edged lobby portals leave an unobstructed centre aisle.
  B(s*5.93,0,back,8.14,8.55,.18,ivory)
  solid(s*5.93,back,8.14,.18,9)
  B(s*1.89,0,back,.18,4.6,.43,accent)
  B(s*1.9,0,back+.24,.05,4.55,.04,brass)
  for(let j=0;j<13;j++)B(s*(2.64+j*.51),.18,back+.16,.18,7.92,.18,oak)
  for(let j=0;j<5;j++)B(s*1.71,base+j*rise*2,back-.7*j,.05,1.05,.05,0xb4bec2)
  k.rod([s*1.71,1.2,back],[s*1.71,3,landing],.05,0xb4bec2)
 }
 B(0,4.42,back,3.72,4.11,.18,ivory)
 B(0,4.49,back+.41,7.14,1.22,.32,brass)
 face(0,4.56,back+.59,7,1.08,0xffffff,26,[0,128*(index+1),512,128*(index+2)])
 for(let j=0;j<52;j++)B((j-25.5)*.37,6.88,1.12,.4,.96,.33,j%2?0x811328:0x651224)
 for(let j=0;j<7;j++){
  const z=2.5+j*3.1
  B(0,8.1,z,19.9,.17,.29,0xebdac2)
  for(let i=-3;i<=3;i++)tile(i*2.68,z,.33,.22,8.085,ivory,31)
 }
}

export function buildSeminars(lib,outline){
 // Retain the surveyed perimeter, including its angled glazed frontage.
 lib.obstacles.push([451,96,69,56])
 lib.lod(122);lib.interior('seminar')
 for(let i=1;i<outline.length;i++){
  const tri=[[452,95],outline[i-1],outline[i]]
  for(const y of [.165,8.51]){
   const vertices=tri.map(([x,z])=>[x,y,z,x/3,z/3])
   lib.tri(...vertices,y<1?0xe2d7c9:0xf8edde,y<1?46:0,.93)
  }
 }
 const k=kit(lib,frame(0,0))
 // Close off the narrow service voids behind the three rooms.
 for(const [x,z,d] of [[421.5,95.55,2.1],[481.5,110.5,22]]){
  k.B(x,0,z,.22,8.55,d,ivory);k.solid(x,z,.22,d,9)
 }
 for(const [x,z,n] of [[453,97,4],[464,103,5],[469,109,4],[470,115,3],[469,121,2]]){
  for(let j=0;j<n;j++)k.floor(x-j*5,z,1.84,.29,8.46,ivory,31)
 }
 for(const [i,h] of seminars.entries()){
  lib.roofs.push({frame:frame(h.site.x,h.site.z+back/2),w:20,d:back,h:9.7})
  room(lib,h,i)
 }
 lib.interior(false);lib.lod()
}
