import {buildNalanda,keyboard,forecourt,glassGate} from './nalanda.js'
import {kit} from './fittings.js'
import {frame} from './layout.js'
import {academic,academicSites} from './academic.js'
import {buildSuite,isSuite} from './suites.js'
import {buildVSB} from './vsb.js'
import {sports} from './sports.js'
import {buildLibrary} from './library.js'
import {halls,mph} from './layout.js'
import {mess} from './mess.js'
import {commonRoom,cluster,endBays} from './halls.js'
import {library,tower,residence,pod,bridge,precinct} from './detail.js'
import {random} from './materials.js'
const {PI,sin,cos,hypot,atan2,round,max,min,abs}=Math,tau=PI*2
const pearl=0xe2e2d9,white=0xfffef8,stone=0xdcd9cd,glass=0xffffff,steel=0x344754
export function architecture(lib,geo){
 const {tri,quad,box,cyl,beam,plane,wall,strip,lamp,lod,tree,collider,band,ground,obstacles}=lib,r=random(517)
 function local(cx,cz,theta){
  const c=cos(theta),s=sin(theta),at=(x,z)=>[cx+c*x-s*z,cz+s*x+c*z],pt=(x,y,z)=>{let [a,b]=at(x,z);return [a,y,b]}
  function block(x,y,z,w,h,d,col=white,k=0,u,v){
   let [a,b]=at(x,z);box(a,y,b,w,h,d,col,k,theta,u,v)
  }
  function front(x,y,z,w,h,col,k=0,u=1,v=1,back=false){
   if(back)w=-w
   wall(...at(x-w/2,z),...at(x+w/2,z),y,h,col,k,u,v)
  }
  function sign(x,y,z,w,id,back=false){front(x,y,z,w,w/9,white,id,.999,.999,back)}
  function column(x,y,z,rad,h,col=white,n=10){let [a,b]=at(x,z);cyl(a,y,b,rad,h,col,n)}
  function solid(x,z,w,d,h){collider(...at(x,z),w,d,h,theta)}
  return {at,pt,block,front,sign,column,solid}
 }
 precinct(lib,local)
 // West curtain wall, rounded end wings, recessed back portal, glazed return walls.
 {
  const {at,block:B,front,sign,column,solid}=local(237.1,-113.4,1.608)
  lib.libraryMark("shell")
  library(lib,local(237.1,-113.4,1.608))
  // Keep a recessed entrance between the two street-facing wings.
  solid(-35,4,15,26,13)
  solid(0,22.4,22,4.8,22)
  for(const s of [-1,1]){
   solid(s*11.25,-17.75,12.5,4.5,18)
   solid(s*25.75,-15.25,13.5,15,23)
   solid(s*29,1.8,6,19.6,21)
   solid(s*14.5,15.8,7,8.6,21)
  }
  lib.obstacles.push([237.1,-113.4,52,65])
  // Hollow out the existing mass. Keep the silhouette, fins and west bow.
  for(const s of [-1,1]){
   B(s*29,0,-2,6,21,27,white)
   B(s*18.5,0,11.27,15,21,.46,white)
   B(s*20.9,1,13.9,19.8,15,.4,glass,2)
   B(s*21.25,16.1,11.75,20.5,4.65,1.5,white,18,1.12,.25)
   B(s*20.75,16.1,12.54,19.5,2.05,.12,white,2)
   B(s*12,0,-13.65,14,21,3.3,white)
   B(s*20,20.35,-2,24,.65,27,white)
   B(s*12,21,-1,8,1.8,24,0xf1f0ec)
   B(s*11.5,22.8,0,7,.24,22,0xb7c4c7)
   for(const x of [9.6,12.8])B(s*x,23.05,0,2.7,.18,19,0x3d5667)
   for(const y of [1,5,9.5,14,16])B(s*21,y,14.1,20,.46,.72)
  }
  B(0,20.35,-12.5,16,.65,6,white)
  B(0,20.35,9,16,.65,5,white)
  B(0,21,-10.5,16,1.8,5,white)
  B(0,21,9.5,16,1.8,3,white)
  B(0,22.8,-9.5,16,.24,3,0xb7c4c7)
  B(0,22.8,9.5,16,.24,3,0xb7c4c7)
  for(let x of [-1,1]){
   B(x*26,0,-15,12,22,14);B(x*22.2,0,-17,6,23.1,12)
   for(let j=0;j<4;j++)for(let i=0;i<5;i++)front(x*(30.4-j*2.6),.77+4.33*i,-22.05,1.24,3.85,white,2,.14,.4,true)
   B(x*19.9,0,15,5.5,7,3)
   column(x*19.9,0,16.3,2.7,7,white,16)
  }
  for(const s of [-1,1])B(s*11.25,0,-16,12.5,7.3,8,glass,2)
  B(0,7.3,-16,35,9.7,8,glass,2)
  for(let i=0;i<2;i++)B(0,7.3+4.53*i,-18.5,36,4.6-i*.45,9.6-i*2,glass,2)
  for(let i=0;i<3;i++)B(0,7.2+4.43*i,-18.7,36,.73,10.4-i*1.7)
  B(0,19.44,-15.8,37,.64,9.1,0xaf6946)
  for(const j of [-2,-1,1,2])column(j*7,0,-22,.47,7.3)
  sign(0,6.8,-24.13,19,20,true)
  // Elliptical, faceted glass. UVs are continuous across the mullions.
  function arc(rx,rz,y,h,col,k=0,segments=32,offset=0,z0=12,start=0,span=PI){
   for(let i=0;i<segments;i++){
    const a=start+span*i/segments,b=a+span/segments
    let [x,z]=at(offset+rx*cos(a),z0+rz*sin(a)),[X,Z]=at(offset+rx*cos(b),z0+rz*sin(b))
    let l=.18+.78*max(0,.84*sin(a)+.52*cos(a))
    let u=i*.125,v=(i+1)*.125
    tri([X,y+h,Z,v,0],[x,y+h,z,u,0],[x,y,z,u,h/10],col,k,l)
    tri([x,y,z,u,h/10],[X,y,Z,v,h/10],[X,y+h,Z,v,0],col,k,l)
    if(y!==7.3)tri([at(offset,z0)[0],y+h,at(offset,z0)[1]],[X,y+h,Z],[x,y+h,z],k?0xd9dad8:col,0,.93)
   }
  }
  arc(17.7,12.7,.18,20.8,0xefedfc,2);arc(18,12.93,7.3,.36,white)
  arc(18.2,13.05,20.66,.6,white);arc(17.58,12.5,21.19,1.08,0xebe9e4)
  B(0,20.91,24.8,16,1.64,.75);sign(0,20.91,25.19,15.7,20)
  B(0,0,23.96,18,3.74,1.85,glass,2);B(0,3.73,24,19,.6,4.24,0xb18465)
  for(let j=-2;j<=2;j++)column(j*4.2,0,25.72,.28,3.86)
  for(let x of [-33.8,33.8]){
   // Slightly broaden the lower annex, keeping its junction with the LRC fixed.
   const lower=x>0,h=lower?6.95:10.8,w=lower?16.3:15.1,d=lower?22.2:21
   if(lower){x+=.6;solid(x,2.8,w,d,h+.23)}
   B(x,0,2.8,w,h,d,white,2)
   if(x<0){
    arc(7.55,6.92,0,h,white,2,20,x,13.22)
    for(let y of [0,4.03,h-1.65])arc(7.78,7.16,y,1.56,white,0,20,x,13.22)
   }
   B(x,h-1,3,w+.82,1.23,d+.36)
   B(x,3.82,3,w+.58,.64,d+.4)
   for(let j=-1;j<=1;j++)B(x+j*(w/2-.85),0,2.86+d/2,.6,h,1)
  }
  buildLibrary(lib)
  lib.libraryMark("end")
  plane(235,-113,58,91,.052,0xfff5eb,4,.036)
  for(let i=0;i<5;i++)B(0,.101+i*.094,28-i*.46,17.7,.105,.51,0xcfc3ad)
  for(let i of [-1,1]){
   for(let j=0;j<20;j++)tree(...at(i*(11+j),29),1.46,12,1.46,.11)
   for(let j=0;j<3;j++)tree(...at(i*(14+8*j),29),4.3+r(),10,1,.1)
  }
  strip(168,-111,209,-110,5.2,.135,0xffebd7,4)
  for(let side of [-1,1]){
   for(let j=0;j<62;j++) {
    let x=174+j*.427,z=-110.5+side*(5.65+sin(j*.074)*.3)
    tree(x,z,1.15+r()*.51,j%13>9?13:12,1.34)
    if(j%16===0)tree(x,z+side*1.1,3.8+r()*1.1,10)
   }
   for(let j=0;j<57;j++)tree(198,side*(j*.84+9)-111,1.13+r()*.5,12,1.29)
   for(let j=0;j<4;j++)lamp(198,side*(j*11+11)-111)
  }
  for(let [x,z,h,k] of [[62,-158,11,7],[56,-153,13,10],[56,-132,10.6,11],[70,-164,7.6,9],[59,-145,9.1,6],[72,-169,12,5],[80,-57,7,8],[93,-53,8,5],[129,-51,7,9],[165,-58,7,7],[194,-149,8,8],[192,-79,9,8],[156,-162,8,9],[35,-116,12,9],[90,-168,6,8]])tree(x,z,h,k)
  for(let i=0;i<255;i++){
   let a=PI*.77+i/255*2.27,R=58.8+1.9*r(),x=114.9+R*cos(a),z=-112.8+R*sin(a)
   if(abs(z+120)<3)continue
   tree(x,z,1.44+r()*.79,i%28<8?13:12,1.6)
  }
  for(let i of [-1,1])for(let j=0;j<3;j++){
   let a=at(i*(9.8+1.76*j),26.9)
   cyl(a[0],.22,a[1],.51,.71,0xb67048,9);tree(...a,1.76,13,1.13,.81)
  }
  plane(188,-110,15.4,9.7,.15,0xf9ebd6,4,.08)
  for(let j=0;j<7;j++){
   let x=78+j*16
   tree(x,-176,7+r()*2,10,1.02)
   if(j%2===0)tree(x,-57,6.2+r()*2,11)
  }
  for(let j=0;j<8;j++){
   for(let z of [-168,-59])tree(174+r()*21,z+r()*7,1.5+r()*1.7,r()<.5?12:13,1.28)
  }
 }
 // Administration tower. Stacked louvred boxes flank an open central volume.
 {
  const {at,block:B,front,sign,column,solid}=local(157.2,-22.4,PI+.034)
  tower(lib,local(157.2,-22.4,PI+.034))
  for(let s of [-1,1]){
   let x=s*14.8
   solid(x,1,13.6,47,40)
   B(x,0,0,13.7,37.4,45.8,glass,2)
   for(let i=0;i<=4;i++)B(x,i*4.15,0,14.8,.66,47.7)
   for(let j=-3;j<=3;j++){B(s*21.96,0,j*7.53,.8,17,1.14);B(s*7.86,0,j*7.53,.8,17,1.05)}
   for(let j=-1;j<=1;j++)B(x+j*6.6,0,23.07,.68,17,.98)
   for(let y of [17,28.35]){
    for(let a of [0,8.36])B(x,y+a,0,15,.82,48)
    for(let j=0;j<19;j++)B(s*21.79,y,-22.2+j*2.47,1.97,8.62,.72)
    for(let j of [-1,1])B(x+j*6.64,y,23.35,.95,8.65,1.72)
    B(x, y+8.15,23.42,13.88,.8,1.6)
    B(x,y,23.77,14.74,.65,.82)
   }
   B(s*8.05,0,0,1.1,37.8,47)
   B(s*6.75,0,12,2.88,38.6,8.15)
   B(s*6.75,1.2,16.19,1.14,36.96,.52,white,2)
   B(s*21.24,0,13,2.62,16.9,.96)
   B(s*8.05,0,23.8,1.08,38,.94)
   B(x,37.2,0,15,1.07,48)
  }
  B(0,0,-13,16,39,11,white,2);solid(0,-13,16,11,39)
  B(0,0,-19,12,39.5,2);B(0,0,-20.4,4,40,1,0xffffff,2)
  for(let j=1;j<9;j++)B(0,4.13*j,-.9,16,.75,4.4)
  B(0,7.6,18,19,.61,14);B(0,16.59,19.82,18,.65,7)
  for(let j of [-1,1])column(j*6.8,0,24,.55,8.1)
  sign(0,38,23.38,15.3,21)
  B(23.42,38.21,0,.29,2.45,19.4,white)
  wall(...at(23.59,9.5),...at(23.59,-9.5),38.3,2.3,white,21)
  for(let i=0;i<12;i++){
   let t=i*PI/24,u=(i+1)*PI/24
   let p=(w,t)=>[157+w,1.3+5.2*cos(t),-46.5-9*sin(t)]
   quad(p(-4,t),p(-4,u),p(4,u),p(4,t),white,0,.99-.056*i)
  }
  strip(158,-41,157,-58,10,.159,0xfff9ec,4)
  for(let k=0;k<38;k++)tree(129,-42+k*1.09,1.21+r()*.64,k%9<2?13:12,1.42)
  for(let k=0;k<4;k++)tree(127.5,-40+k*12,5.2+r(),10)
  for(let k=0;k<7;k++)tree(140+k*6,5.5,2+r()*1.2,8)
  column(0,37,0,.11,8,steel)
  for(let i=0;i<3;i++)front(2,44.14-i*.82,0,4,.83,[0xe98332,white,0x287238][i])
  for(let j=0;j<24;j++){
   const p=(i,t)=>[155.21+.35*t*cos(i*PI/12),43.73+.35*t*sin(i*PI/12),-22.5]
   quad(p(j,1),p(j+1,1),p(j+1,.92),p(j,.92),0x173f79,0,1)
   tri(p(j,.98),p(j+.21,.98),p(0,0),0x173f79,0,1)
  }
  plane(157,-22,63,50,.065,0xf3e5d5,4,.04)
 }
 function extent(p){
  let a=p.map(q=>q[0]),b=p.map(q=>q[1])
  return [(max(...a)+min(...a))*.5,(max(...b)+min(...b))*.5,max(...a)-min(...a),max(...b)-min(...b)]
 }
 function flat(p,y,col,k=0){
  let [x,z]=extent(p)
  for(let j=1;j<p.length;j++){
   const point=([a,b])=>[a,y+ground(a,b),b,a/7,b/7]
   tri(point([x,z]),point(p[j-1]),point(p[j]),col,k,-.85)
  }
 }
 const sites=academicSites(geo)
 // Connected but separate research PODs.
 for(let [id,name,p] of geo.lots){
  if(!name.startsWith('POD 1'))continue
  let [x,z,w,d]=extent(p),h=25.6
  let {at,block:B,sign,solid}=local(x,z,.038)
  w-=3;d-=3;const i=sites.findIndex(v=>v.name===name);academic(lib,sites[i],i)
  pod(lib,local(x,z,.038),w,d,h)
  // Use perimeter faces so the old solid block cannot cap the stair opening.
  for(const side of [-1,1]){
   B(0,3.18,side*(d/2-.1),w,h-3.18,.2,white,16,round(w/19),1.5)
   B(side*(w/2-.1),0,0,.2,h,d,white,16,round(d/19),1.75)
  }
  if(i===4)solid(w/2-.1,0,.2,d,3.18)
  B(0,0,-d/2+.1,w,3.18,.2,white,16,round(w/19),.25)
  for(const side of [-1,1])B(side*(w+3.6)/4,0,d/2-.1,(w-3.6)/2,3.18,.2,white,16,round(w/38),.25)
  B(0,h,0,w+.61,.91,d+.42)
  B(-w*.18,h,0,12,2.74,9,stone,18,1,.25)
  B(w*.19,h,0,7,1.67,10)
  for(let s of [-1,1]){
   for(let y of [4.14,12.41,20.68]){
    B(0,y,s*(d/2+.13),w-9,1.09,.38,0x263133)
    B(0,y,s*(d/2+.61),w-9,.21,1.53)
   }
   B(s*(w/2-1.32),0,0,3,h,9,white,19,.33,1.75)
   for(let j=0;j<3;j++)B(s*(w/2-.38),j*8.38,0,1.95,3.47,13,white,16,.66,.25)
  }

  plane(x,z,w+5,d+6,.075,0xffede1,4,.038)
  B(0,h+.94,0,w-1.3,.15,d-1.3,0xc4c1b6)
  for(let ix of [-1,1])for(let iz of [-1,1])B(ix*w*.37,h+1.1,iz*4.2,3.2,1.07,3,0xe5e9e6)
 }
 for(let [x,z,X,Z] of [[321,-134,321,-119],[362,-133,362,-119],[337,-101,337,-90],[375,-101,375,-90],[419,-130,419,-117],[454,-130,454,-117],[376,-145,382,-145],[382,-106,400,-106]]){
  for(let j=1;j<=3;j++){
   let y=j*7.41
   const L=local((x+X)/2,(z+Z)/2,atan2(Z-z,X-x)),length=hypot(X-x,Z-z)
   L.block(0,y,0,length,.35,2.35,stone)
   bridge(lib,L,length,y)
  }
 }
 for(let z of [-126,-96])strip(285,z-3,476,z+4,4,.13,0xeed5bd,4)
 for(let i=0;i<86;i++)tree(306+i*1.66,-128+i*.054,.9+r()*.55,i%11<3?14:12,1.66)
 // The recessed fronts share a paved court. Leave the roadside footprints intact.
 const lots=geo.lots.filter(v=>/Nalanda Auditorium|Lecture Hall|Seminar Hall/.test(v[1]))
 const edge=(a,b)=>kit(lib,frame((a[0]+b[0])/2,(a[1]+b[1])/2,atan2(b[1]-a[1],b[0]-a[0])))
 const length=(a,b)=>hypot(b[0]-a[0],b[1]-a[1])
 const bronze=0x78604c,ink=0x263139,ivory=0xfaf0de
 function entrance(k,w,id,glazed=false){
  const {B,face,solid}=k
  if(glazed)glassGate(k,w,.38)
  else for(const s of [-1,1]){
   const x=s*(w+4)/4
   face(x,0,0,(w-4)/2,4.1,white,2)
   solid(x,0,(w-4)/2,.38,5)
   B(s*2.04,0,0,.14,4.1,.28,bronze)
   B(s*2.07,0,.2,.22,4.1,.17,ink)
  }
  B(0,4,1,9,.26,2.8,ink)
  B(0,4.25,2.3,9,.09,.18,bronze)
  face(0,4.37,2.31,8.8,.98,white,id,id===23?[0,450,512,512]:undefined)
  B(0,4.3,2.21,9,1.14,.16,bronze)
  for(const s of [-1,1]){
   B(s*3.56,0,.74,.36,4.1,.36,bronze)
   solid(s*3.56,.74,.36,.36,4)
  }
 }
 // One bay between each pair of surveyed arc points. The inner wall follows
 // the glass line, so its joints, the ceiling and the floor inlays meet.
 function gallery(a,b,A,D,i){
  const w=length(a,b),k=edge(a,b),back=edge(A,D),v=length(A,D)
  const point=([x,z],y)=>[x,y,z]
  quad(...[a,b,D,A].map(p=>point(p,21.55)),ivory)
  const corners=[a,b,D,A].map(p=>point(p,.18))
  const center=[(a[0]+b[0]+A[0]+D[0])/4,.18,(a[1]+b[1]+A[1]+D[1])/4]
  const tile=([x,y,z])=>[x,y,z,x/3,z/3]
  for(let j=0;j<4;j++)tri(tile(corners[j]),tile(corners[(j+1)%4]),tile(center),[0xd1bfa7,0xf4e8d4,0x524d4b,0xf4e8d4][j],46,.92)
  if(i===12){
   back.face(0,3.5,0,v,18.1,ivory)
   back.face(0,3.7,.08,5,.59,white,23,[0,450,512,512])
   for(const s of [-1,1])back.B(s*(v/2-.1),0,0,.2,3.5,.28,ink)
  }else{
   back.face(0,0,0,v,21.6,ivory)
   back.solid(0,0,v,.4,22)
   for(const y of [.18,2.8])back.face(0,y,.04,v,.13,bronze)
  }
  back.face(0,6.1,.04,v,.13,bronze)
  if(i===16)back.face(0,2.95,.08,v*.94,2.98,white,22,[0,256,512,512])
  if(i%2)for(let j=0;j<10;j++)back.face(0,6.7+j*.6,.07,v,.21,0xa87954)
  back.face(0,5.9,.74,v,.27,stone)
  back.Q([-v/2,5.9,0],[v/2,5.9,0],[v/2,5.9,.74],[-v/2,5.9,.74],stone)
  back.face(0,6.17,.7,v,1.14,white,54)
  back.face(0,7.31,.7,v,.08,ink)
  if(i===16||i===10)entrance(k,w,23,i===10)
  else if(i===9)glassGate(k,w,.67)
  else{
   k.face(0,0,0,w,4.1,0x7693a6,2,[2,4,250,210])
   k.solid(0,0,w,.35,22.7)
  }
  k.face(0,4.1,0,w,1,stone)
  const palette=[0x0cbedd,0xf58924,0xad1236,0xcadc29,0x009cd1,0xffc80c,0x263847]
  const n=round(w/.84)
  for(let j=0;j<n;j++){
   const x=w*((j+.5)/n-.5)
   for(let r=0;r<5;r++){
    const tint=palette[(i*5+j+(r===3?2:r%2))%palette.length]
    k.face(x,5.1+r*3.29,0,w/n,3.29,tint,57)
   }
   k.face(x-w/(2*n)+.025,5.1,0,.058,16.45,ink)
  }
  for(let j=0;j<=5;j++)k.face(0,5.1+j*3.29,0,w,.105,ink)
  for(const x of [-w/2,0]){
   if((i===16||i===10||i===9)&&x===0)continue
   k.C(x,0,-.39,.34,4.8,bronze,8)
   k.solid(x,-.39,.68,.68,5)
  }
  k.face(0,4.68,-.86,w,.42,stone)
  k.Q([-w/2,4.68,0],[w/2,4.68,0],[w/2,4.68,-.86],[-w/2,4.68,-.86],stone)
 }
 for(const [,name,outline] of lots){
  const aud=name.startsWith('Nalanda'),lecture=name.startsWith('Lecture')
  const h=aud?22.7:lecture?16.1:9.7,c=aud?[413,143]:lecture?[379,78]:[452,95]
  const p=outline.slice()
  if(lecture){
   p[7]=[378,99.5];p[8]=[390,96.5]
  }
  // Ease back only the concave approach, by at most 2.4 metres.
  if(aud){
   for(let i=8;i<=17;i++){
    const [x,z]=p[i]
    p[i]=[x-2.4*(17-i)/10,z+2.4*(i-7)/10]
   }
   p[18]=[p[17][0],p[18][1]]
  }
  const inset=([x,z])=>[393.16+(x-393.16)*.82,163+(z-163)*.82]
  for(let i=1;i<p.length;i++){
   const a=p[i-1],b=p[i],w=length(a,b),k=edge(a,b)
   const entry=lecture&&i===8,west=aud&&i===18
   const keyboardBay=!aud&&!lecture&&i>=p.length-2
   if(aud&&i>=8&&i<=17){
    lib.interior(true)
    gallery(a,b,inset(a),inset(b),i)
    lib.interior(false)
   }else{
    const door=entry||west,end=west?inset(a):b
    if(door)entrance(edge(a,end),length(a,end),entry?26:23)
    if(west){
     wall(...end,...b,0,4.1,white)
     edge(end,b).solid(0,0,length(end,b),.5,h)
    }
    wall(...a,...b,door?4.1:0,door?h-4.1:h,aud?ivory:white,lecture?18:0,w/18,1,.86)
    if(!door)k.solid(0,0,w,keyboardBay?.32:1.1,h)
   }
   if(!aud&&!lecture){
    // Last two bays of the Seminar Hall overlook the Nalanda entrance.
    if(keyboardBay){
     lib.interior(true)
     keyboard(k,w)
     lib.interior(false)
    }
    for(let j=0;j<round(w/3);j++)for(const y of [2.4,5.1,7.8]){
     const x=w*((j+.5)/round(w/3)-.5)
     k.face(x,y,.04,1.91,.49,ink)
     k.face(x,y,-.04,1.91,.49,ink)
    }
   }
   wall(...a,...b,h-1.17,1.43,stone)
   tri([c[0],h,c[1]],[a[0],h,a[1]],[b[0],h,b[1]],0xe4e1d8,0,.91)
  }
  if(aud){
   // Blue curtain wall and the narrow returns on the road-facing elevation.
   const rear=edge(p[1],p[2])
   rear.face(0,2,.09,24,18,0x5b7993,2)
   for(const s of [-1,1]){
    rear.B(s*12.4,0,.23,.8,22,.64,white)
    for(let j=0;j<3;j++)rear.face(s*(16+j*1.2),1,.1,.86,20,steel,2)
   }
  }
  if(lecture){
   academic(lib,sites[5],5)
   // Taper the vestibule into the existing 3.6 m teaching corridor.
   for(const s of [-1,1]){
    const a=[384+s*1.86,92.58],b=[384+s*2,98-s*.5]
    wall(...a,...b,0,4.1,ivory)
    edge(a,b).solid(0,0,length(a,b),.15,4.1)
   }
   plane(384,95.8,5,6.5,.18,ivory,46)
   plane(384,95.8,5,6.5,4.08,ivory)
  }else if(aud){
   buildNalanda(lib,inset(p[11]),inset(p[12]))
   forecourt(lib)
   const curve=p.slice(7,18)
   lib.foyer.push(...curve,...curve.map(inset).reverse())
   obstacles.push([419,131,77,60],[384,104,20,14],[461,146,33,27])
   const end=inset(p[7])
   wall(...p[7],...end,0,21.6,ivory)
   edge(p[7],end).solid(0,0,length(p[7],end),.45,15)
   // Paving follows the bend to the Seminar Hall instead of filling the lawn.
   const other=lots.find(v=>v[1].startsWith('Seminar'))[2].slice(-8)
   const path=[p[17],p[16],p[15],p[14],p[13],p[12],p[11],p[10]]
   for(let j=1;j<path.length;j++){
    const at=([x,z])=>[x,.165,z]
    quad(at(path[j-1]),at(path[j]),at(other[j]),at(other[j-1]),0xe5dac6,4,.9,3,3)
   }
  }else{
   // Low stepped roof ribs echo the curved seminar wing below the high glass.
   for(let i=21;i<p.length;i++)for(let j=1;j<7;j++){
    const rib=([x,z])=>[x+(452-x)*j*.095,h+.05,z+(78-z)*j*.095]
    lib.beam(rib(p[i-1]),rib(p[i]),.15,0xc7c5c0)
   }
   collider(452,95,43,39,h)
  }
 }
 strip(370,114,380,106,5.5,.155,0xe5dac6,4)
 plane(384,105,22,15,.17,0xf2e6d3,4,0,6,4)
 plane(392,98,40,15,.16,0xe5dac6,4,0,13,5)
 for(const z of [102,110.8])plane(384,z,18.3,.24,.178,0x514c49)
 // Hostels, staff residences and other campus facilities
 for(let [id,name,p] of geo.lots){
  const [x,z,w,d]=extent(p),a=.374
  if(name==='pond'){
   flat(p,.095,0x52797a,-2);obstacles.push([x,z,w,d]);continue
  }
  if(name.includes('Parking')){
   flat(p,.15,0x989d9c);obstacles.push([x,z,w,d])
   if(w<85){
    lod(340)
    for(let i=-d*.36;i<d*.36;i+=3)plane(x-w*.19,z+i,min(w*.35,5),.1,.21,white)
    lod()
   }continue
  }
  if(/Hostel|hostel|Hall of Residence|Narmada|Kshipra/.test(name)){
   let staff=/Narmada|Kshipra/.test(name),long=name.startsWith('Jagdish'),pm=name.startsWith('PM')
   const hall=halls.find(row=>row.id===id)
   if(hall?.index===24){buildVSB(lib);continue}
   if(isSuite(hall?.index)){
    buildSuite(lib,hall)
    lib.storey(0,0)
    commonRoom(lib,hall,true)
    lib.storey()
    obstacles.push([x,z,w,d])
    continue
   }
   if(hall?.index===8||hall?.index>=23){
    cluster(lib,hall)
    commonRoom(lib,hall)
    obstacles.push([x,z,w,d])
    continue
   }
   const W=staff?82:hall.w,D=staff?44:hall.d,theta=staff?.34:hall.site.a
   let {block:B,column,at,solid,sign}=local(x,z,theta)
   let floors=staff?7:long?9:6,h=floors*3.31
   for(let j of [-1,1]){
    let zz=j*(D-12)*.5
    if(hall&&j>0){
     // Keep the upper floors above a real opening in the street-facing slab.
     B(0,4.23,zz,W,h-4.23,12,white,18,round(W/17),(floors-1)/4)
     const span=(W-17.8)/2
     for(let m of [-1,1]){
      const center=m*(W-span)/2
      B(center,.14,zz,span,4.1,12,white,18,span/17,.25)
      solid(center,zz,span,12,h+1)
     }
    }else{
     B(0,.14,zz,W,h,12,white,staff?17:18,round(W/17),floors/4)
     solid(0,zz,W,12,h+1)
    }
    B(0,h,zz,W+.54,.93,12.64)
    for(let s of [-1,1]){
     let xi=s*(W*.29)
     B(xi,0,zz+j*6,pm?3.32:5.54,h+2.12,3.76,white,19,.36,floors*.25)
     B(xi,h+1.9,zz,5.8,.44,14.5)
     for(let n=1;n<floors;n++)B(s*W*.131,n*3.31,zz+j*6.28,W*.237,.23,1.44)
    }
   }
   for(let j of [-1,1]){
    let xx=(W-11)*.5*j
    B(xx,0,0,11,h,D-20,white,17,1.67,floors/4)
    solid(xx,0,11,D-20,h)
    B(xx,h,0,11.82,1.23,D-18)
    B(xx+j*4.5,0,0,5.5,h+2.24,9.2)
   }
   for(let j of [-1,1]){
   for(let k=0;k<4;k++){
    B((k-1.5)*W*.216,h+.97,j*(D-12)*.5,W*.195,.24,5.43,0x48606c)
   }
   for(let k=-1;k<=1;k++)B(k*W*.268,h+.6,j*(D-10)*.5,3.8,1.46,3,0xcfccc4)
  }
   // The annotated aerials show shallow setbacks, projecting end bays,
   // services on the terraces and narrow caps around the courts.
   if(!staff&&!long){
    residence(lib,local(x,z,theta),W,D,floors,pm,id===1369517512||id===1369516802)
    lod(480)
    const deck=pm?0x646e78:0xaaa9a3
    for(let j of [-1,1]){
     let z0=j*(D-12)*.5
     B(0,h+.928,z0,W-.4,.085,11.86,deck)
     for(let m of [-1,1]){
      B(0,h+1,z0+m*5.96,W+.23,.66,.22)
      B(j*(W-11)/2+5.37*m,h+1.23,0,.24,.54,D-18)
      for(let l=0;l<3;l++){
       let offset=m*(W*.14+l*W*.098)
       B(offset,h+1.21,z0, .15,.14,5.2,0x9ba4a6)
      }
      if(!pm){
       let x=m*(W*.5-5.7)
       B(x,h+1.22,j*(D*.5-12),8.34,1.48,4.4,0xe5e0d5)
       for(let i=0;i<6;i++)B(x-3.22+i*1.29,h+2.7,j*(D*.5-12),.64,.17,2.6,0x737479)
      }
     }
     // Paired stepped cheeks on the courtyard returns, clerestories and sun fins.
     for(let m of [-1,1]){
      let xx=j*(W-11)*.5,z=m*(D*.5-15)
      for(let k=0;k<3;k++){
       let X=xx+j*(5.37+k*.61),Z=z-m*k*2.61
       B(X,.25,Z,1.8,h-.23,2.83,0xfffcf3,19,.18,1.5)
       B(X,h,Z,2.42,.46,2.96)
      }
      B(xx,h+1.21,m*5.28,5.64,1.59,3.76,0xede6dc)
      B(xx,h+2.77,m*5.28,6.17,.24,4.11)
      B(m*W*.32,0,j*(D*.5-11.8),3.4,h+1.74,2.45,white,19,.28,1.5)
     }
     lod(205)
     let bays=pm?10:20
     for(let k=0;k<=bays;k++){
      let x=(k/bays-.5)*W
      B(x,j>0&&abs(x)<9?4.25:.32,j*(D*.5+.26),.19,j>0&&abs(x)<9?h-4.14:h-.2,.89,0xf6f4f2)
     }
     for(let k=1;k<=floors;k++){
      if(j<0||k>1)B(0,k*3.31-.1,j*(D*.5+.1),W+.86,.23,.77)
      B(j*(W*.5+.19),k*3.31,0,.68,.2,D-20)
     }
     lod(480)
    }
    // Thin rooftop fittings stay within each original slab's perimeter.
    lod(255)
    for(let j of [-1,1])for(let m of [-1,1]){
     const a=m*W*.29,b=j*(D-12)*.5
     B(a,h+2.35,b,4.38,.27,12.41,0xb9b7b2)
     for(let k of [-1,1])B(a+k*2.24,h+2.35,b,.14,.52,13.3)
     for(let k=0;k<4;k++)B(a-1.54+k*1.06,h+2.62,b+j*3.42,.69,.27,2.1,0x737674)
     if(!pm){
      const xx=m*(W*.5-5.6)
      for(let k=0;k<3;k++){
       const zz=j*(D*.5-15-k*2.62)
       B(xx+m*(.73*k),h+1.27,zz,9+k*.55,.31,2.73,0xd1d0c9)
       B(xx+m*(4.71+k*.62),h+1.23,zz,.29,.93,2.78)
       B(xx+m*(4.71+k*.62),h+2.11,zz,.56,.12,2.94)
      }
      B(m*W*.44,h+.98,b,8.29,1.33,6.21,0xcfcac0)
      B(m*W*.44,h+2.29,b,8.63,.21,6.71)
     }
    }
    lod()
   }
   if(hall){endBays(lib,hall,h);commonRoom(lib,hall)}
   else{
    B(0,3.45,D*.5,16,.63,8)
    for(let s of [-1,1])column(7*s,0,D*.5+3,.28,3.52)
   }
   if(!hall&&!pm&&!long)for(let side of [-1,1]){
    tree(...at(side*13,0),6+r()*2)
   }
   plane(x,z,W+6,D+7,.094,0xfff3dc,4,theta);obstacles.push([x,z,w,d])
  }
  if(name.startsWith('Central Dinn'))mess(lib)
  if(name.startsWith('Multi Purpose')){
   const {block:B,at,pt,solid,column}=local(x,z,mph.a)
   const red=0xb83f27,rail=0x823727,tile=0x984535,trim=0xe6e4dc
   const bar=(a,b,t=.085,col=trim)=>beam(pt(...a),pt(...b),t,col)
   const glow=(i,y,j)=>{let [u,v]=at(i,j);cyl(u,y,v,.16,.17,0xffedc4,8,31)}
   // Raised tiled plinth with a broad stair on the road side.
   B(0,0,0,62,.66,34,rail)
   B(0,.66,0,62,.06,34,0xe3d9ca)
   for(let i=-30;i<=30;i+=2)B(i,.72,0,.018,.009,34,0xb09e89)
   for(let j=-16;j<=16;j+=2)B(0,.72,j,62,.009,.018,0xb09e89)
   for(let i=0;i<3;i++){
    B(0,0,17.35+i*.7,12,.57-i*.15,.7,0xab6351)
    B(0,.54-i*.15,17.68+i*.7,12,.03,.06,stone)
    for(let u=-5;u<=5;u+=2)B(u,.46-i*.15,17.71+i*.7,.32,.055,.04,0xffdc9d,31)
   }
   B(-24,0,0,12,7,32,white,18);solid(-24,0,12,32,7)
   // Raised central roof with glazed clerestory above the two lower eaves.
   for(const s of [-1,1]){
    const sheet=(a,h,b,H,col)=>{
     quad(pt(-32,h,a*s),pt(32,h,a*s),pt(32,H,b*s),pt(-32,H,b*s),col,0,s>0?.86:.66)
     quad(pt(-32,h-.12,a*s),pt(32,h-.12,a*s),pt(32,H-.12,b*s),pt(-32,H-.12,b*s),0xb7aa98)
     B(0,h-.19,a*s,64,.22,.16,rail)
     for(let i=-32;i<=32;i++)bar([i,h-.15,a*s],[i,H-.15,b*s],.045,stone)
    }
    sheet(19,7.15,7,9.2,tile)
    sheet(7.7,10.7,0,12.1,0x9e4231)
    B(0,9.15,7*s,63.8,1.5,.09,0x263845,2)
    for(let i=-32;i<=32;i+=2)B(i,9.1,7*s,.075,1.65,.16,trim)
    for(const j of [7,16]){
     const h=j===7?8.1:6.35
     for(const y of [h,h+.92])B(0,y,j*s,62,.13,.14,trim)
     for(let i=-30;i<30;i+=1.5)
      bar([i,h+(i%3?0:.92),j*s],[i+1.5,h+(i%3?.92:0),j*s])
    }
    for(let i=-30;i<=30;i+=6){
     if(i!==0||s<0){
     column(i,0,16*s,.39,6.5,red,16)
     column(i,.72,16*s,.48,.17,rail)
     solid(i,16*s,.8,.8,6.5)
     }else B(0,6.23,16,12,.22,.35,trim)
     for(let j=0;j<=16;j+=2){
      const h=9.45-j*.19
      bar([i,h,j*s],[i,h-.38,(j+2)*s],.14)
      bar([i,h+.89,j*s],[i,h+.51,(j+2)*s],.11)
      bar([i,h+(j%4?.89:0),j*s],[i,h+(j%4?-.38:.51),(j+2)*s])
     }
     for(const j of [5,13]){
      const h=9-j*.19
      column(i,h-.38,s*j,.036,.55,steel)
      glow(i,h-.5,j*s)
     }
    }
    for(let i=-30;i<30;i+=6){
     if(s===1&&i>=-6&&i<6)continue
     for(const [y,h] of [[.72,.43],[1.68,.12]])B(i+3,y,s*16,6,h,.34,rail)
     for(let n=1;n<10;n++){
      column(i+n*.6,1.15,s*16,.085,.53,rail,6)
      column(i+n*.6,1.27,s*16,.14,.19,rail,6)
     }
     solid(i+3,s*16,6,.34,1.8)
    }
    for(const i of [7,13,19,25]){
     B(s*i,.12,18.4,.18,.82,.18,steel)
     glow(s*i,.94,18.4)
    }
   }
   lib.roofs.push({frame:mph,w:64,d:38,h:12.2})
   obstacles.push([x,z,w,d])
  }
  if(/Vidyanchal|Health Centre|Suvidha|Fresco|Workshop|CITC|SIC|Kendriya|ESS |Laundry/.test(name)){
   let guest=name.startsWith('Vidy'),medical=name==='Health Centre',kv=name.startsWith('Kendriya'),work=name==='Central Workshop',multi=name==='Multi Purpose Hall'
   let angle=guest?PI/2+.036:kv?.38:medical?.053:multi?PI/2:.04
   let W=guest?68:kv?84:multi?33:w*.81,D=guest?35:kv?23:multi?55:d*.76,h=guest?9:medical?13:multi?12:kv?6.7:work?8:name==='CITC'?13:7
   let {block:B,at,column,solid,sign}=local(x,z,angle)
   B(0,0,0,W,h,D,white,multi||work?19:18,Math.max(1,round(W/16)),Math.max(.5,round(h/3.5)*.25))
   B(0,h,0,W+1,.61,D+1,work?0xa95448:stone)
   solid(0,0,W,D,h+1)
   if(W>22){
    B(0,0,D/2,13,h+1,4,glass,2);
    B(0,0,D/2+2.31,6,3.9,.42,0x899eb3,2);B(0,3.9,D/2+3.8,11,.38,4.55)
    for(let q of [-1,1])B(q*5,0,D/2+5.8,.36,4,.36)
    B(0,h,D/2+1,18,1,6,guest?0x9c694b:white)
    for(let m of [-1,1])B(m*7.3,0,D/2+2,1.4,h,1.6,guest?0xb07c58:medical?0xcf6d61:white)
    if(guest||medical)sign(0,h+1,D/2+2.1,14,guest?28:29)
   }
   if(name==='CITC'){
    B(0,1.1,D*.5+2.69,W*.85,h-1.35,.49,0xb1e6ff,2,2.28,1.12)
    for(let j=-7;j<=7;j++)B(j*W*.0575,1.1,D*.5+2.99,.077,h-.94,.16,pearl)
    for(let j=0;j<6;j++)B(0,1.1+2.29*j,D*.5+2.99,W*.86,.085,.16,pearl)
    B(0,0,D*.5+3,7.65,3.67,1.2,0x99becf,2)
   }
   if(name==='SIC'){
    for(let s of [-1,1]){
     for(let end of [-1,1]){
      const pt=(u,y,v)=>{const [a,b]=at(u,v);return [a,y,b]}
      const x=s*(W*.5+.94),z=end*(D*.5+1.05)
      tri(pt(0,h+2.95,z),pt(x,h+.62,z),pt(0,h+.62,z),0xe0ddd3,0,.79)
      if(end>0)quad(pt(0,h+2.95,z),pt(x,h+.62,z),pt(x,h+.62,-z),pt(0,h+2.95,-z),0x4b5d70)
     }
    }
   }
   if(kv){for(let s of [-1,1]){B(s*36,0,21,12,h,33,white,18,1,.5);solid(s*36,21,12,33,h)}}
  }
 }
 // Sports precinct
 {
  sports(lib)
  obstacles.push([-110,-210,39,65],[-73,-109,133,134],[-60,-357,180,141],[372,-220,148,50])
  function oval(x,z,w,d,y,col){
   for(let j=0;j<92;j++){
    const p=t=>[x+w*cos(t*tau/92),y,z+d*sin(t*tau/92)]
    tri([x,y,z],p(j),p(j+1),col,0,-.93)
   }
  }
  oval(-73,-109,63,63,.126,0x6d934c)
  for(let j=0;j<4;j++)band(-73,-109,10+j*14,16+j*14,.137,.137,0x759d55)
  band(-73,-109,59.8,60,.152,.152,white)
  plane(-73,-109,4,23,.165,0xd6b878)
  for(let j of [-1,1])for(let i=-1;i<=1;i++)box(-73+i*.13,.16,-109+j*10,.05,.71,.06,white)
  oval(-59,-360,80,58,.11,0xb85141);oval(-59,-360,71,49,.14,0x72924f)
  for(let j=0;j<8;j++){
   let w=79-j*1.13,h=57-j*1.13
   for(let i=0;i<96;i++){
    let p=(t,k)=>[-59+(w+k)*cos(t*tau/96),.15,-360+(h+k)*sin(t*tau/96)]
    quad(p(i,0),p(i+1,0),p(i+1,.15),p(i,.15),white,0,-1)
   }
  }
  plane(-59,-360,96,58,.17,0x699649);band(-59,-360,9,9.27,.2,.2,white)
  for(let s of [-1,1]){
   plane(-59+48*s,-360,.2,58,.2,white);plane(-59,-360+29*s,96,.2,.2,white)
  }
  plane(-59,-360,.2,58,.2,white)
  for(let [x,z] of [[85,742]]){
   plane(x,z,23,13,.14,0xb8764e);plane(x,z,.15,13,.16,white);band(x,z,1.68,1.77,.17,.17,white)
   for(let j of [-1,1]){plane(x+j*11,z,.15,13,.16,white);plane(x,z+j*6.35,22,.15,.16,white)}
  }
 }
 // Gate frames and guard pavilions. Locations come from the point layer.
 for(let [name,x,z] of geo.markers.filter(m=>m[0].includes('Gate'))){
  let a=name.endsWith('1B')?1.949:1.53
  let {at,pt,block:B,column,solid,sign}=local(x,z,a),g=ground(x,z)
  for(let i of [-1,1]){
   let p=i*14.4
   B(p,g,0,5.72,3.8,7.5,white);B(p,g+1.1,0,5.87,2.1,7.65,glass,2)
   B(p,g+3.65,0,6.86,.57,9)
   column(i*11.1,g,0,.23,5.17);solid(p,0,6,8,g+4.2)
   beam(pt(0,g+2.99,0),pt(i*12,g+5.69,0),.68,white)
   for(let t of [3,6,9,12])beam(pt(0,g+8,0),pt(i*t,g+3.36+t*.225,0),.063,0xb9b8ad)
  }
  column(0,g,0,.31,8.13)
  for(let j of [-1,1]){
   for(let i=3;i<33;i++){
    let [u,v]=at(0,j*i)
    if(name.endsWith('1B')&&j<0)continue
    tree(u,v,(j>0?.33:1.24)+r()*.45,12,1.32)
   }
   for(let k of [-1,1]){
    for(let i=0;i<5;i++){
     let [u,v]=at(k*16,j*(9+i*7))
     tree(u,v,5+r()*4,i===1?10:6,1.1)
    }
   }
  }
  obstacles.push([x,z,85,36])
  // Both nameplates face the road. Leave the approach lanes clear.
  const gate=kit(lib,frame(x,z,a))
  B(0,g,1.14,6.7,2.68,.76,white)
  B(0,g+.12,1.54,6.52,2.42,.12,0x133f96)
  gate.face(0,g+.18,1.61,6.43,2.29,white,22,[0,0,512,256])
  solid(0,1.12,6.7,1.03,g+2.68)
  B(14.4,g,5.04,11.24,.89,1.14,0x25232a)
  B(14.4,g+.89,5.03,10.74,2.91,.56,0x211e1b)
  gate.face(14.4,g+.96,5.324,10.51,2.75,white,22,[0,256,512,512])
  for(const dx of [-5.55,5.55])B(14.4+dx,g,5,.44,4.97,.98,white)
  B(14.4,g+4.77,5,11.54,.49,.98,white)
  solid(14.4,5,11.54,1.19,g+5.26)
 }
}
