import {frame} from './layout.js'
import {kit} from './fittings.js'

// Approximate fit to the curved footprint. Local +z runs from stage to foyer.
const hall=frame(399,162,-Math.PI*.75)
const {abs,min,max,floor,sin,cos,PI}=Math
const cream=0xffefd4,wood=0xbf7950,blue=0x114786,black=0x231e26,red=0xb52f28
const bow=x=>x*x*.007
const stalls=z=>.18+.09*min(18,max(0,z-10),max(0,2*Math.ceil(39-z)))
const balcony=t=>6.3+.32*min(7,max(0,floor((t-26.8)/1.26)+1))
const ascent=z=>.18+min(44,max(0,Math.ceil((z-10)/.6)))*.19
const apron=x=>5.4-x*x*.012
const banks=[-9.6,0,9.6]
const start=10.8
const pitch=1.13
const stairX=14.8
const toWorld=hall.point
export const nalandaViews={
 entry:[483,1.795,151,450,7.6,150],
 keyboard:[451,1.795,133.45,461,2.18,126.5],
 foyer:[394,1.86,110,413,4.2,111],
 stalls:[...toWorld(4.8,stalls(29)+1.68,29),...toWorld(0,3.5,2)],
 balcony:[...toWorld(0,7.98,25.65),...toWorld(0,2.6,3)],
 stage:[...toWorld(0,2.78,3),...toWorld(0,5,29)]
}
// The return value distinguishes an ordinary campus walk (undefined) from
// furniture/guard collisions (null). Height separates overlapping levels.
export function nalandaStep(X,Z,prev=.18,keyboards=[]){
 if(X<380||X>477||Z<110||Z>180)return
 for(const {site,width,base} of keyboards){
  const [u,d]=site.inverse(X,Z)
  if(abs(u)<width/2&&d>=.4&&d<2.64)return base+.27*Math.ceil((2.64-d)/.56)
 }
 if(X>=446&&X<=477&&Z>=135&&Z<=159.5){
  if(X>=468&&Z>154)return
  if(X>=468&&Z>=151)return .115+.545*max(0,1-(X-468)/7)
  if(X>=468)return .115+.545/4*min(4,max(0,Math.ceil((471.2-X)/.8)))
  return .18+.48*min(1,(X-446)/5,(Z-135)/3)
 }
 const [x,z]=hall.inverse(X,Z)
 if(abs(x)>17||z< -5||z>39)return
 const t=z+bow(x)
 if(x>stairX&&z>=10){
  if(z>36.4&&prev<4)return null
  return ascent(z)
 }
 const upper=prev>5
 if(upper&&t<25)return null
 if(z>=10&&x>14.45&&z<36.7)return null
 if(upper&&x>14.45&&z>=36.7)return balcony(36)
 if(abs(x)<14.1&&banks.some(b=>abs(x-b)<4.2)){
  const row=(t-(upper?27.43:start))/(upper?1.26:pitch)
  if(row>-.4&&row<(upper?6.4:15.4)&&abs(row-Math.round(row))<.39)return null
 }
 if(upper)return balcony(t)
 if(abs(x)<=11&&z<=apron(x)){
  if(z< -2.7)return null
  return 1.1
 }
 if(abs(x)<1.7&&z<6.9)return .18+.184*min(5,Math.ceil((6.9-z)/.375))
 return stalls(z)
}
export function buildNalanda(lib,doorA,doorB){
 const k=kit(lib,hall),{B,Q,face,solid,floor:slab,sub}=k
 const oblique=(x,z,X,Z)=>{
  const length=Math.hypot(X-x,Z-z)
  const section=sub((x+X)/2,(z+Z)/2,Math.atan2(Z-z,X-x))
  section.face(0,0,0,length,16.4,cream)
  section.solid(0,0,length,.19,17)
  return section
 }
 lib.roofs.push({frame:frame(...hall.at(0,17),hall.a),w:34,d:44,h:22.7})
 lib.lod(115);lib.interior('auditorium')
 // Splayed passage from the glass foyer to the centre of the rear aisle.
 const jambs=[doorA,doorB].map(p=>hall.inverse(...p)).sort((a,b)=>a[0]-b[0])
 for(const s of [-1,1]){
  const [x,z]=jambs[s<0?0:1]
  oblique(2.1*s,39,x,z)
  B(9.55*s,0,39,14.9,16.4,.14,cream)
  solid(9.55*s,39,14.9,.14,17)
  B(2.1*s,.18,39,.18,3.2,.25,blue)
  B(s*2.1,0,41,.1,.16,3.8,blue)
 }
 B(0,3.36,39,4.2,13,.16,cream)
 slab(0,42.5,10,7,.18,0x1b4e8c);slab(0,42.5,10,7,3.5,cream)
 for(let i=0;i<3;i++)slab(0,40+i*2,1.2,.18,3.47,cream,31)
 // Lower rake and rear entry steps. Keep the front crossover level.
 slab(0,3,34,14,.18,red)
 const carpet=(a,b,y,h)=>Q([-17,y,a],[17,y,a],[17,h,b],[-17,h,b],0xb83226)
 carpet(10,28,.18,1.8);carpet(28,30,1.8,1.8)
 for(let j=0;j<9;j++){
  const y=1.8-j*.18
  slab(0,30.5+j,34,1,y,red)
  face(0,y-.18,31+j,34,.18,wood)
 }
 for(const x of [-14.3,-4.8,4.8,14.3]){
  const strip=(a,b)=>Q([x-.48,stalls(a)+.014,a],[x+.48,stalls(a)+.014,a],[x+.48,stalls(b)+.014,b],[x-.48,stalls(b)+.014,b],blue)
  strip(6,10);strip(10,28);strip(28,30)
 }
 // Curved stage, proscenium, velvet folds and twin lecterns.
 B(0,0,-3.6,23,16,1.2,black);solid(0,-3.6,23,1.2,16)
 face(0,1.1,-2.97,16.6,10,0xfff4df)
 face(0,1.4,-2.89,10,4.8,0x163864)
 face(0,2.68,-2.86,9.6,2.1,0xffffff,23,[0,0,512,77])
 B(0,10.9,-1,23,1.7,2,0x801d2b)
 for(let j=0;j<52;j++)B((j-25.5)*.44,10.9,.06,.4,1.7,.17,j%2?0x991935:0x6a1521)
 for(let i=-11;i<11;i++){
  const a=apron(i),b=apron(i+1)
  Q([i,.18,a],[i+1,.18,b],[i+1,1.1,b],[i,1.1,a],0x854127)
  Q([i,1.1,-3],[i+1,1.1,-3],[i+1,1.1,b],[i,1.1,a],0xf3b879)
  if(abs(i+.5)>2&&i%3===0)B(i+.5,.38,(a+b)/2,.85,.42,.18,black)
 }
 for(let j=0;j<5;j++)B(0,.18,6.9-(j+.5)*.375,3.4,(j+1)*.184,.375,wood)
 for(const s of [-1,1]){
  Q([11*s,.18,-3],[11*s,1.1,-3],[11*s,1.1,apron(11)],[11*s,.18,apron(11)],wood)
  for(let j=0;j<12;j++)B(s*(8.25+j*.27),1.1,-1.35+.35*sin(j),.32,10.2,1.65,j<7?0x19182c:j%2?0x651625:0x8d1927)
  B(s*8,1.1,2.4,.74,1.08,.58,cream);B(s*8,2.18,2.4,.94,.08,.74,wood)
  solid(s*8,2.4,.8,.6,1.2)
  for(const x of [3,6,9])B(x*s,1.1,apron(x)-.45,.76,.32,.42,black)
  // Sides narrow into the proscenium. Keep walls inside the campus shell.
  oblique(9*s,-4,17*s,7)
  const wall=sub(s*17,23,Math.PI*s/2)
  wall.face(0,0,0,32,16.4,cream);wall.solid(0,0,32,.17,17)
  const mosaic=(panel,w)=>{
   const cols=[0x174b83,0x972e26,0xe4b354,0x234273,0xba4235,0xe1c17b,0x8198a2]
   const pt=(i,j)=>panel.P(w*(i/7-.5),j===0?4:j===3?16.3:4+j*4+1.25*sin(i*2+j),.035)
   for(let i=0;i<7;i++)for(let j=0;j<3;j++){
    const v=[pt(i,j),pt(i+1,j),pt(i+1,j+1),pt(i,j+1)]
    if((i+j)%2)v.push(v.shift())
    for(let n=0;n<2;n++)lib.tri(v[0],v[n+1],v[n+2],cols[(i*3+j*2+n+2)%7],0,.9)
   }
  }
  mosaic(wall.sub(-s*5,0,0),22)
  mosaic(sub(13*s,1.5,Math.atan2(11*s,8)),13.55)
  for(let j=0;j<6;j++){
   const u=s*(j*5-13)
   wall.face(u,3.64,.09,.42,.22,cream,31)
   if(j%2===0){
    wall.face(u,.18,.06,2.2,3.1,0x152842)
    for(const a of [-.46,.46])wall.face(u+a,2.25,.08,.43,.68,0x79c7e8)
    wall.face(u,3.3,.08,.61,.18,0x40b67e)
   }
  }
 }
 // A continuous staircase connects the stalls to the rear balcony landing.
 for(let j=0;j<44;j++){
  const z=10+(j+.5)*.6,y=ascent(z)
  B(15.9,0,z,2.2,y,.6,wood)
  slab(15.9,z,2.2,.58,y+.006,cream)
  if(j%3===0)face(15,y-.13,z-.304,.16,.055,cream,31)
 }
 B(15.9,0,37.7,2.2,ascent(37),2.6,wood)
 k.rod([14.8,1.1,10],[14.8,9.45,36.4],.065,black)
 for(let j=0;j<=22;j++)B(14.8,ascent(10+1.2*j),10+1.2*j,.05,1,.05,black)
 // Concentric balcony risers, a blue parapet and a wood lip around the front.
 for(let i=-17;i<15;i++){
  const a=i,b=min(14.8,i+1)
  const row=(x,y,t)=>[x,y,t-bow(x)]
  const lip=(t,y,h,c)=>Q(row(a,y,t),row(b,y,t),row(b,y+h,t),row(a,y+h,t),c)
  lip(25,5.27,1.98,blue)
  lip(24.98,5.4,.75,i%2?0xed7545:0x87b7db)
  lip(24.96,6.25,.08,cream)
  for(let j=0;j<8;j++){
   const t=j?26.8+(j-1)*1.26:25,y=6.3+.32*j,T=26.8+j*1.26
   Q(row(a,y,t),row(b,y,t),j===7?[b,y,39]:row(b,y,T),j===7?[a,y,39]:row(a,y,T),j%2?0xe4b888:0xf3d1a4)
   if(j)lip(t,y-.32,.32,wood)
  }
  Q(row(a,5.27,25),row(b,5.27,25),[b,5.27,39],[a,5.27,39],cream)
 }
 // Narrow upholstered backs, black head pads and shared arms. Only submit
 // the detailed rows near the auditorium.
 lib.lod(68)
 for(const center of banks)for(let i=0;i<12;i++){
  const x=center+(i-5.5)*.68
  for(let j=0;j<16;j++){
   const z=start+j*pitch-bow(x)
   auditoriumSeat(k,x,z,stalls(z))
  }
  for(let j=0;j<7;j++)auditoriumSeat(k,x,27.43+j*1.26-bow(x),6.62+j*.32)
 }
 lib.lod(115)
 slab(0,18,34,44,16.3,0xffecd8)
 for(let j=0;j<10;j++){
  for(let i=-5;i<=5;i++){
   const z=j*3.9+1-bow(i*3)
   slab(i*3,z,.29,.29,16.24,cream,31)
  }
  if(j%2===0)B(0,16.05,j*3.9,33.8,.23,.21,0xe7c1aa)
 }
 lib.interior(false);lib.lod()
}

export function auditoriumSeat(k,x,z,y){
  const chair=k.sub(x,z,Math.atan(-.014*x))
  const {B,face,Q}=chair
  B(0,y+.33,-.04,.59,.145,.51,0xc83e2b)
  B(0,y+.02,.16,.46,.32,.23,black)
  B(0,y+.37,.22,.59,.66,.125,0xa82f22)
  face(0,y+.74,.286,.32,.25,black)
  face(0,y+.74,.154,.32,.25,black)
  Q([-.34,y+.6,-.25],[-.25,y+.6,-.25],[-.25,y+.6,.26],[-.34,y+.6,.26],black)
  face(-.295,y+.33,-.25,.09,.27,black)
 }

// A pair of outward-open glass leaves. The clear opening and the side
// panels use the same dimensions for the walk and for the rendered frame.
export function glassGate(k,w,sill){
 const rail=0x243539,steel=0xb4bec2,head=3.49,half=1.9
 const {B,face,solid}=k
 B(0,4.04,0,w,.12,.24,rail)
 B(0,head,0,w,.105,.19,rail)
 face(0,head+.1,0,w,4-head-.1,0x29516a,57)
 for(const s of [-1,1]){
  const span=w/2-half,x=s*(half+span/2)
  face(x,0,0,span,head,0x315777,57)
  solid(x,0,span,.18,4)
  for(const u of [half,half+span/2,w/2-.04])B(s*u,0,0,.074,4.1,.12,rail)
  B(x,1.56,0,span,.055,.06,steel)
  const door=k.sub(s*half,0,-s*1.31)
  const cx=-s*.81
  door.face(cx,sill,0,1.62,head-sill,0xffffff,54)
  for(const u of [0,-s*1.62])door.B(u,sill,0,.048,head-sill,.055,steel)
  for(const y of [sill,1.58,head-.06])door.B(cx,y,0,1.62,.055,.06,steel)
  for(const t of [-1,1]){
   door.B(-s*1.45,1.26,t*.1,.047,.88,.05,steel)
   for(const y of [1.31,2.04])door.B(-s*1.45,y,t*.05,.044,.04,.11,steel)
  }
  door.solid(cx,0,1.62,.065,head)
 }
}

// Two identical photo spots face the open court. The keyboard texture is
// mapped onto each horizontal tread, with a separate brass nosing.
export function keyboard(k,w,base=.165){
 const width=min(7.25,w-.52),{B,face,solid,P}=k
 B(0,base,.24,width,4.05,.16,cream)
 face(0,base+1.06,.335,width,2.96,0xffffff,23,[0,0,512,174])
 for(let i=0;i<4;i++){
  const y=base+(i+1)*.27,z=2.64-i*.56
  B(0,base,z-.28,width,y-base,.56,cream)
  B(0,y-.025,z,width,.027,.025,0xd7ae58)
  const p=(a,b)=>[...P((a-.5)*(width-.15),y+.005,z-.46+b*.36),.006+.988*a,(174+(3-i)*39+2+35*b)/512]
  k.lib.tri(p(0,0),p(1,0),p(1,1),0xffffff,23,.9)
  k.lib.tri(p(0,0),p(1,1),p(0,1),0xffffff,23,.9)
 }
 k.lib.keyboards.push({site:k.site,width,base})
 solid(0,.14,width,.1,4.7)
 k.floor(0,2.1,width+.24,4,base+.003,0xe5dac6,4)
 k.floor(0,3.2,width,1.1,base+.012,0x1b385c)
}
export function forecourt(lib){
 const k=kit(lib,frame(0,0)),{B,Q,solid}=k
 const granite=0xb06c5b
 // Claret paving ties the stair and ramp to the path.
 k.floor(474,144.6,12,19.3,.142,0xcc9582,4,4,6)
 for(let x=471.2;x<=480;x+=1.6)k.floor(x,143,.035,16,.149,0x653f36)
 for(let z=135;z<=154;z+=1.6)k.floor(475.6,z,8.8,.03,.149,0x653f36)
 for(let x=452;x<=468;x+=1.6)k.floor(x,146,.029,15.9,.665,0x623934)
 for(let z=138;z<=154;z+=1.6)k.floor(459.5,z,17,.028,.665,0x623934)
 lib.roofs.push({frame:frame(455,144),w:28,d:30,h:22.4})
 // The platform meets the original walkway with a shallow apron at the bend.
 const level=(x,z)=>nalandaStep(x,z)??.18
 for(const [x,X] of [[446,451],[451,468]])for(const [z,Z] of [[135,138],[138,159.5]]){
  const v=(a,b)=>[a,level(a,b),b]
  lib.quad(v(x,z),v(X,z),v(X,Z),v(x,Z),granite,4,.94,(X-x)/3,(Z-z)/3)
 }
 for(let j=0;j<4;j++){
  const x=468+.8*j,y=.66-.545*j/4
  B(x+.4,0,143,.8,y,16,granite,4)
  B(x+.77,y-.04,143,.065,.04,16,0xd1b6a2)
 }
 // Open stone ramp to the left of the stair.
 lib.quad([468,.66,151],[475,.115,151],[475,.115,154],[468,.66,154],granite,4,.92,3,1)
 for(const z of [151,154]){
  Q([468,.1,z],[475,.1,z],[475,.115,z],[468,.66,z],granite)
 }
 // Close the exposed edges of the landing beside the unrailed ramp.
 Q([468,.1,154],[468,.1,159.5],[468,.66,159.5],[468,.66,154],granite)
 Q([468,.1,159.5],[456.5,.1,159.5],[456.5,.66,159.5],[468,.66,159.5],granite)
 // Move the entire basin into the lawn between the two footpaths.
 const pool=k.sub(473.75,159.55,0)
 pool.B(0,.01,0,9.5,.82,6.2,0x59bfea)
 pool.B(0,.83,0,9.55,.09,6.25,0xebdfce)
 pool.floor(0,0,9.2,5.9,.93,0x249ec9)
 pool.solid(0,0,9.55,6.25,1)
 for(let j=-2;j<=2;j++){
  const x=j*1.73
  for(let a=0;a<6;a++){
   const dot=t=>[x+.73*t*cos(a*PI/3),.94+(1.45-abs(j)*.17)*4*t*(1-t),.73*t*sin(a*PI/3)]
   for(let i=0;i<5;i++)pool.rod(dot(i/5),dot((i+1)/5),.037,0xe3fbff)
  }
  pool.C(x,.934,0,.77,.01,0x73cbe9,15)
 }
 // Blank side of the high end block, with recessed blue glass and a louvred corner.
 const end=k.sub(456.53,164,-PI/2)
 end.B(0,0,0,10.1,22.7,.4,0xfffcf2)
 end.face(2.9,.1,.23,2.8,19,0x527394,2)
 end.face(-.55,7.9,.26,4.7,4.55,0xffffff,23,[0,330,252,449])
 end.face(0,21.1,.24,6.6,1.53,0xffffff,23,[253,330,512,449])
 for(let i=0;i<44;i++)end.B(-4,2+i*.45,.32,2,.16,.37,0xb08064)
 for(const z of [160,162,164,166]){
  B(456.85,1,z,.08,1.48,1.48,black)
  B(456.91,1.1,z,.08,1.28,1.28,cream)
 }
 // A gridded recess and stone dado flank the dark glass slot.
 for(const x of [1.49,3,4.55])end.B(x,0,.75,.17,10.2,1.2,cream)
 for(const y of [4.9,10])end.B(3,y,.75,3.25,.25,1.2,cream)
 end.B(-1.8,0,.23,6.4,3.24,.09,0xd4c3ac)
 end.B(-1.8,3.23,.27,6.4,.11,.11,black)
 // Projecting roof over the approach with a swept leading edge.
 for(let j=0;j<12;j++){
  const at=(i,y,d)=>[d?469-3*sin(i*PI/12):441,y,129+i*2.55]
  Q(at(j,21.55,0),at(j,21.55,1),at(j+1,21.55,1),at(j+1,21.55,0),0xd8c9b7)
  Q(at(j,22.4,0),at(j,22.4,1),at(j+1,22.4,1),at(j+1,22.4,0),cream)
  Q(at(j,21.55,1),at(j,22.4,1),at(j+1,22.4,1),at(j+1,21.55,1),cream)
  if(j%2)k.floor(460,129+j*2.55,.22,.22,21.53,cream,31)
 }
 for(const j of [0,12])B(455,21.55,129+j*2.55,28,.85,.08,cream)
}
