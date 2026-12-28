// Furnishings in room coordinates. The door is centred at z=0 and the view is towards -z.
import {iron,oak,aluminium,chalk} from './fittings.js'
import {rise} from './layout.js'
const sides=[-1,1],pi=Math.PI,ivory=0xf7f3e9,ink=0x273238,trim=0x54443b
const fabrics=[0x3d7583,0x5475a0,0xad593d,0x526e64,0xd19b4c,0x655b79]
const wood=0x915534
export function dado(k,x,z,w){
 k.face(x,.64,z,w,rise,ivory)
 k.face(x,.65,z+.007,w,1.23,0xe1dbce,51)
 k.face(x,1.87,z+.012,w,.033,trim)
 k.face(x,.64,z+.013,w,.105,ink)
}
export function sign(k,i,x,y,z,w=.65,h=.33){
 const u=i%16*32,v=240+Math.floor(i/16)*16
 k.face(x,y,z,w,h,chalk,30,[u,v,u+32,v+16])
}
// Solid edges around a real opening. The grille has its own walk barrier.
function windowBay(k,w,d,id){
 const {face,Q,solid,floor}=k,z=-d,half=Math.min(1.44,w*.412)
 const finish=Math.floor(id%38/3)%2?0x585454:0x91a641
 const sill=1.49,head=3.68
 solid(0,z,w,.08,4)
 face(0,.64,z,w,.85,ivory)
 face(0,head,z,w,4.29-head,ivory)
 face(0,sill,z,half*2,head-sill,0xd3eef8,54)
 for(const s of sides){
  face(s*(w/2+half)/2,sill,z,w/2-half,head-sill,ivory)
  Q([s*half,sill,z],[s*half,head,z],[s*half,head,z-.32],[s*half,sill,z-.32],finish)
  face(s*half,sill,z-.32,.095,head-sill,finish)
  face(half*s,sill,z+.035,.092,head-sill,aluminium)
 }
 floor(0,z-.16,half*2+.12,.34,head,finish)
 face(0,head-.06,z-.32,half*2+.12,.11,finish)
 floor(0,z-.06,half*2+.16,.49,sill,aluminium)
 face(0,sill-.06,z+.18,half*2+.16,.07,0xb2a89a)
 for(const y of [sill,head-.06,head-.49])face(0,y,z+.035,2*half,.064,aluminium)
 face(0,sill,z+.04,.061,head-sill,aluminium)
 for(let j=1;j<=11;j++)face(0,sill+j*.18,z-.064,2*half,.022,0x59666c)
 k.lib.lod(48)
 // Gathered curtains leave the centre of the pane clear.
 for(const s of sides)for(let j=0;j<5;j++){
  const x=s*(half+.13-j*.083)
  const a=z+.13+j%2*.072,b=z+.13+(j+1)%2*.072
  Q([x,1.59,a],[x,3.81,a],[x-s*.084,3.81,b],[x-s*.084,1.59,b],j%2?0xb5b2a3:0xe3d9c2,50)
 }
 face(0,3.82,z+.16,2*half+.48,.041,trim)
 k.lib.lod()
}
function study(k,full,shade){
 const {B,face,floor,solid}=k
 B(0,1.38,.31,1.19,.065,.61,ivory,49)
 for(const x of [-.54,.54])face(x,.65,.53,.067,.74,ink)
 B(.38,.67,.27,.33,.7,.49,wood)
 for(let i=0;i<3;i++)face(.38,.72+i*.22,.52,.30,.19,ivory,49)
 solid(0,.31,1.19,.62,1.44)
 // Tucked-in study stool.
 B(-.16,1.05,.65,.39,.07,.36,shade)
 for(const x of [-.32,0])for(const z of [.51,.79]){
  face(x,.65,z,.035,.41,iron)
  k.sub(x,z,pi/2).face(0,.65,0,.035,.41,iron)
 }
 if(!full)return
 floor(-.17,.31,.41,.29,1.454,iron)
 face(-.17,1.45,.17,.42,.267,iron)
 face(-.17,1.47,.177,.394,.236,0xffffff,48,[202,0,512,182])
 for(let j=0;j<5;j++)floor(-.17,.228+j*.03,.352,.021,1.456,aluminium)
 for(let j=0;j<3;j++)B(.33,1.45+.041*j,.32,.31,.04,.205,[shade,chalk,red][j],0,.085*j)
 B(-.49,1.45,.19,.085,.235,.085,0x74a8ba)
}
const red=0xa93627
export function bedroom(k,w,d,id){
 const {lib,sub,Q,face,solid,floor,B}=k,x=w/2
 // Keep a handful of middle rooms ready for move-in. Both wings are occupied.
 const occupied=id%38>=20||(id*17+3)%10>1
 const shade=fabrics[(id*7+Math.floor(id/38))%6]
 for(const s of sides){
  const span=x-.65
  dado(k,s*(x+.65)/2,0,span)
  solid(s*(x+.65)/2,0,span,.09,4)
  face(s*.662,.64,.023,.081,2.53,wood)
  const wall=sub(s*x,0,s*pi/2)
  wall.face(-s*d/2,.64,0,d,rise,ivory)
  wall.face(-s*d/2,.64,.008,d,.11,iron)
  solid(s*x,-d/2,.06,d,4)
 }
 face(0,3.13,0,1.31,1.16,ivory)
 face(0,3.1,.024,1.41,.1,wood)
 sign(k,id,0,3.32,.028,.57,.27)
 Q([-.65,.65,0],[-.86,.65,-1.19],[-.86,3.1,-1.19],[-.65,3.1,0],0xdd9a60,49)
 windowBay(k,w,d,id)
 lib.lod(56)
 // Orange double wardrobe against the wall immediately on the right.
 const closet=sub(x,-.61,pi/2)
 closet.B(0,.65,.31,1.15,2.32,.60,0xc45b21)
 closet.face(0,.68,.62,1.15,2.26,0xffffff,48,[0,0,198,405])
 closet.solid(0,.31,1.15,.63,3)
 floor(0,-d*.47,1.13,.175,4.20,0xfff5df,31)
 for(const s of sides){
  const b=s*(x-.48),z=-d+1.16,c=s===1?shade:fabrics[(id+3)%6]
  solid(b,z,.88,2.04,1.23)
  B(b,.65,z,.9,.32,2.08,0x925735)
  face(b,.88,z-1.048,.906,.52,0xa87555,49)
  B(b,.97,z,.89,.18,2.06,ivory,50)
  B(b,1.15,z-.66,.68,.095,.39,0xfff9e8,50)
  if(occupied){
   B(b,1.155,z+.40,.90,.045,1.24,c,50)
   B(b,1.20,z-.13,.9,.027,.17,ivory,50)
   face(b,.88,z+1.044,.902,.322,c,50)
  }
  // Workstations sit against opposite walls at the feet of the beds.
  study(sub(s*x,-d+2.84,s*pi/2),occupied&&(s<0||id%3===1),c)
 }
 if(occupied){
  const rail=sub(x,-d+2.85,pi/2)
  rail.face(0,2.99,.10,1.12,.038,iron)
  for(const s of sides){
   const a=s*.255,col=s>0?shade:0x9e4736
   rail.face(a,2.85,.12,.019,.16,aluminium)
   rail.face(a,2.16,.13,.366,.69,col,50)
   for(const t of sides)rail.face(a+t*.20,2.60,.125,.14,.202,col,50)
   rail.face(a,2.79,.14,.103,.062,ivory)
  }
  const book=sub(-x,-d+2.83,-pi/2)
  book.B(0,2.43,.136,1.13,.052,.27,wood)
  for(let j=0;j<7;j++)book.face(-.43+j*.084,2.49,.204,.076,.22+(id+j)%4*.028,fabrics[(id+j)%6])
 }
 lib.lod()
}

function screen(k,x,y,z,w,cctv=false){
 k.B(x,y,z,w,w*.58,.072,ink)
 k.face(x,y+.036,z+.038,w-.076,w*.58-.072,chalk,48,cctv?[202,188,512,396]:[202,0,512,182])
}
function chairs(k,n){
 const {B,solid}=k
 for(let i=0;i<n;i++){
  const x=(i-(n-1)/2)*.69
  B(x,1.045,0,.64,.07,.52,aluminium)
  B(x,1.11,0,.59,.046,.48,0x624838)
  B(x,1.11,-.244,.64,.61,.064,aluminium)
  B(x,1.14,-.2,.59,.54,.058,0x563e30)
  for(const s of sides)B(x+s*.28,.65,0,.05,.4,.42,iron)
 }
 for(const s of sides)B(s*.345*n,1.3,0,.043,.054,.46,aluminium)
 solid(0,0,n*.69,.6,1.74)
}
function security(k){
 screen(k,-.99,2.31,0,1.76,true)
 screen(k,.97,2.31,0,1.76,true)
 const {B,face,solid,floor}=k
 B(0,.65,1.24,2.37,.82,.76,0x855033)
 B(0,1.47,1.24,2.49,.075,.87,ivory,49)
 face(0,.9,1.627,1.32,.33,chalk,40,[256,160,512,216])
 B(-.53,1.54,1.16,.34,.054,.26,ink)
 B(-.53,1.55,1.17,.06,.28,.067,iron)
 screen(k,-.53,1.71,1.17,.68,true)
 floor(.48,1.27,.39,.32,1.552,chalk)
 floor(.54,1.27,.016,.22,1.56,navy)
 solid(0,1.24,2.5,.85,1.62)
 B(0,1.02,.46,.48,.1,.48,red);B(0,1.07,.24,.48,.58,.08,red)
 B(0,.64,.46,.08,.4,.09,iron)
}
const navy=0x193847
export function entrance(k){
 const {B,face,sub,C,floor,solid,rod,lib}=k
 lib.interior(true)
 floor(0,8,9,4,.64,0xbbbcb9,46,5,2)
 B(0,4.24,8.38,9.18,.31,4.86,creamWhite)
 B(0,4.05,10.74,8.07,.86,.24,0x42322e)
 face(0,4.052,10.87,8.04,.85,chalk,53,[0,0,512,64])
 for(const s of sides){
  C(s*3.54,.13,10.33,.295,4.05,0x776961,18)
  solid(s*3.54,10.33,.59,.59,4.2)
  floor(s*1.62,8.92,.28,.27,4.22,0xfffaef,31)
  B(3.53*s,.64,6.06,1.94,3.6,.17,0x91a641)
  face(3.61*s,.64,6.16,1.12,3.6,ivory,53,[260,66,512,322])
  solid(s*3.04,6.05,2.91,.16,4)
  face(s*2.08,.64,6.08,1.02,3.25,ivory,54)
  for(const x of [1.58,2.59])B(x*s,.64,6.05,.116,3.65,.16,wood)
  for(let i=0;i<=4;i++)B(2.07*s,.68+i*.803,6.05,1.03,.084,.13,wood)
  B(s*4.44,.63,8,.14,3.65,4,creamWhite);solid(s*4.44,8,.14,4,4)
  for(let j=0;j<4;j++){
   const y=.91+j*.238
   rod([3.12*s,y,10.4],[3.12*s,y,12],.042,aluminium)
   rod([3.12*s,y,12],[3.12*s,y-.49,14],.042,aluminium)
  }
  for(const z of [10.53,12,13,14])C(s*3.12,.64-Math.max(0,z-12)*.25,z,.041,1.04,aluminium)
 }
 B(0,3.93,6.05,5.21,.38,.19,wood)
 floor(0,3,5.1,6,.65,0x585451,46,3,4)
 floor(0,5,.36,10,.663,0xffffff,47,1,7)
 floor(0,0,.69,.69,.665,0xf7cb65)
 for(const x of [-1.58,1.58])for(const z of [2.15,4.75])floor(x,z,.235,.23,4.19,0xfffbea,31)
 security(sub(-4.43,3.77,-pi/2))
 const bench=sub(4.01,3.71,pi/2)
 chairs(bench,5)
 bench.face(0,2.16,-.426,1.95,1.08,aluminium)
 bench.face(0,2.54,-.411,1.84,.27,chalk,53,[0,0,512,64])
 lib.interior(false)
 B(0,.08,11,6.6,.56,2,0x8a8580)
 floor(0,11,6.6,2,.644,0xbeaca1,46,3,1)
 for(let i=0;i<5;i++){
  const y=.55-i*.096,z=12.2+.4*i
  B(0,.06,z,6.62,y-.06,.404,0x373135)
  floor(0,z,6.62,.405,y+.002,0xb4a999,46,3,1)
  floor(0,z+.181,6.62,.037,y+.006,ivory)
 }
 k.Q([3.31,.65,10],[11,.15,10],[11,.15,12],[3.31,.65,12],0xc2b8ab)
 for(const z of [10,12]){
  for(let j=0;j<4;j++)rod([3.31,.91+j*.23,z],[11,.41+j*.23,z],.041,aluminium)
  for(let i=0;i<=4;i++)C(3.31+1.922*i,.65-i*.125,z,.038,.99,aluminium)
 }
}
const creamWhite=0xf5f1e5
export function recreation(k){
 // Leave the centre of the upstairs lounge free for through traffic.
 const {sub}=k
 screen(sub(-8.65,-5.56,-pi/2),0,2.12,0,2.42)
 screen(sub(8.65,-9.56,pi/2),0,2.22,0,2.24)
 chairs(sub(5.78,-.77,pi),4)
 const snacks=sub(8.64,-4.09,pi/2)
 snacks.B(0,.65,.55,1.28,2.12,.94,0xa43227)
 snacks.face(0,.67,1.03,1.22,2.06,chalk,40,[0,0,256,512])
 snacks.solid(0,.55,1.28,.94,2.8)
 const board=sub(-2.57,-5.29,.14)
 board.B(0,1.32,0,1.12,.085,1.12,wood)
 const corners=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>
  [...board.P(i*.56,1.409,j*.56),.25+.247*i,(194+126*j)/512])
 for(const i of [1,2])board.lib.tri(corners[0],corners[i],corners[i+1],0xffffff,53,.9)
 for(const s of sides)for(const t of sides)board.B(s*.42,.65,t*.42,.052,.68,.052,iron)
 board.solid(0,0,1.12,1.12,1.44)
 for(let i=0;i<11;i++)board.C(Math.cos(i*2.4)*Math.sqrt(i)*.072,1.41,Math.sin(i*2.4)*Math.sqrt(i)*.072,.026,.012,i?i%2?ivory:ink:red,10)
 board.C(.12,1.41,.33,.037,.016,0xd98b25,12)
 const game=sub(3.09,-4.3,-.16)
 const {B,C,floor,solid}=game
 B(0,1.31,0,1.61,.21,.87,navy)
 floor(0,0,1.58,.85,1.524,0x27845d)
 floor(0,0,.016,.85,1.529,ivory)
 for(const s of sides){
  B(.808*s,1.42,0,.051,.32,.91,oak)
  B(0,1.42,.432*s,1.64,.32,.055,oak)
  for(const t of sides)B(.65*s,.65,.31*t,.096,.71,.096,ink)
 }
 for(let j=0;j<8;j++){
  const x=(j-3.5)*.195,s=[1,1,-1,1,-1,1,-1,-1][j]
  B(x,1.64,0,.021,.021,1.26,aluminium)
  B(x,1.627,s*.614,.051,.048,.19,ink)
  const count=[1,2,3,5,5,3,2,1][j]
  for(let m=0;m<count;m++){
   const z=(m-(count-1)/2)*.74/count
   B(x,1.548,z,.067,.146,.067,s===1?red:0x1857b3)
   C(x,1.695,z,.029,.042,ivory,6)
  }
 }
 C(.09,1.526,.084,.029,.042,ivory,8)
 solid(0,0,1.64,1.34,1.8)
}
