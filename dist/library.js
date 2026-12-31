import {shaft,liftDoors} from './mobility.js'
// Provisional LRC plan, not a survey. Local +X points north, -Z towards the lake.
// The video establishes the stair finishes, galleries, inlay and shelving.
// Room boundaries, heights, lift positions and collection zoning are estimates.
import {lrc,lrcDeck,westLevel,westSteps,lrcSteps} from './layout.js'
import {kit} from './fittings.js'
const {PI,cos,sin,abs,atan2,hypot,min,max,round}=Math
const both=[-1,1],rise=3.90,cz=-1.5,inner=5.65,outer=8,arc=.67,end=.96
const milk=0xfffcf6,sand=0xf5e6cf,ink=0x202e38,steel=0xb4bec2,oak=0xc78254
const teal=0x186569,gold=0xc59450,brick=0xb14f37
export const libraryPlan={
 provisional:true,source:'LRC walkthrough and functional zoning brief',
 floors:['Atrium','Swadhyay','Academic stacks','Science & literature','Research & offices'],
 levels:[0,1,2,3,4].map(i=>lrcDeck+i*rise),seatRows:10,seatsPerRow:15
}
export const libraryY=n=>libraryPlan.levels[n]
const names=['Circulation','Seminar hall','Electronics lab','Faculty offices','Swadhyay','River basin research',
 "Children’s library",'Engineering','Mathematics','Computing','Sciences','Literature','Humanities',
 'Cyber-physical systems','Collaboration','Reading room','C-01','C-06','C-12','Study','Water','Lift  G','Lift  1','Lift  2','Lift  3','Lift  4']
// A shared spine sheet keeps the book count independent of the triangle budget.
export function libraryAtlas(g,save,r){
 const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)}
 const colors=['#a53729','#e4d8bb','#243c59','#3b6a65','#b0823e','#52545f','#ebedea','#437b9b','#9e3444','#765581']
 rect(0,0,512,512,'#242b31')
 for(let row=0;row<4;row++){
  const bottom=row*128+126
  let c=0
  for(let x=1;x<503;){
   if(r()<.38)c=Math.floor(10*r())
   const w=8+Math.floor(r()*12),h=76+round(r()*42),y=bottom-h
   rect(x,y,w,h,colors[c]);rect(x,y,2,h,'#ffffff45');rect(x+w-2,y,2,h,'#13182077')
   for(let i=0;i<3;i++)rect(x+2,y+7+i*4,w-4,1.7,'#f7dd9cad')
   rect(x+1,bottom-21,w-2,13,'#e4e0cc');rect(x+2,bottom-13,w-4,2,'#273447')
   if(r()<.55)rect(x+w*.42,y+24,2,h-50,'#f6e7be99')
   x+=w+(r()<.05?15:1)
  }
 }
 save(55)
 rect(0,0,512,512,'#123e43')
 g.save();g.textBaseline='middle';g.textAlign='center';g.font='bold 21px Arial'
 names.forEach((text,i)=>{
  const x=i%2*256,y=Math.floor(i/2)*39
  rect(x+4,y+4,3,31,'#e5b462')
  g.fillStyle='#fff7dd';g.fillText(text,x+130,y+20,233)
 })
 g.restore();save(56)
}
function label(k,id,x,y,z,w=2.2){
 const u=id%2*256,v=Math.floor(id/2)*39
 k.face(x,y,z,w,w*.156,milk,56,[u,v,u+256,v+39])
}

// Viewed from the lake, positive X is right. The two stairways follow
// the curtain wall, leaving a separate, level route underneath the landings.
const startWest=.33,endWest=1.08,rx=17.7,rz=12.7,ri=.82,ro=.98
const bow=(s,t,r,h)=>[s*rx*sin(t)*r,h,12+rz*cos(t)*r]
function westStep(u,z,old){
 const x=abs(u)
 const level=round((old-lrcDeck)/rise)
 if(level>=2)return x<11&&z<=20?undefined:null
 const r=hypot(x/rx,(z-12)/rz),t=atan2(x/rx,(z-12)/rz)
 if(t>=startWest&&t<=endWest&&r>=ri-.015&&r<=ro+.015){
  const h=rise*(t-startWest)/(endWest-startWest)
  if(h>2.32&&old<lrcDeck+.3)return lrcDeck
  if(r<ri+.019||r>ro-.019)return null
  return abs(old-lrcDeck-h)<.34?lrcDeck+h:null
 }
 if(!level)return westLevel(u,z)
 if(x<=11&&z<=18.12)return libraryY(1)
 if(x>=11&&x<=15.02&&z>=14.95&&z<=min(17.72,17.2+max(0,x-12.8)*.26))return libraryY(1)
 return null
}
function westLanding(k){
 const {Q,B,rod}=k
 for(const s of both){
  const a=bow(s,endWest,ri,0),b=bow(s,endWest,ro,0)
  const c=[s*11,0,17.2],d=[s*11,0,14.55],e=[b[0],0,14.55]
  Q(a,b,e,d,sand,46)
  k.lib.tri(k.P(...c),k.P(...a),k.P(...d),sand,0,.9)
  for(const [p,q] of [[c,a],[b,e],[e,d]]){
   Q(p,q,[q[0],-.23,q[2]],[p[0],-.23,p[2]],milk)
   for(const h of [.46,.74,1])rod([p[0],h,p[2]],[q[0],h,q[2]],.05,h===1?oak:steel)
   for(const t of [0,.5,1])B(p[0]+t*(q[0]-p[0]),0,p[2]+t*(q[2]-p[2]),.05,1,.05,ink)
  }
 }
}
function westPortico(k){
 const {B,C,Q,solid,floor,rod,sub}=k
 const {back,depth,count,half}=westSteps
 const stone=0xe2d5bf,trim=0x615754
 B(0,-.64,(20+back)/2,half*2,.64,back-20,stone)
 floor(0,22.96,18.16,5.91,.006,sand,46,9,3)
 for(let i=0;i<count;i++){
  const y=-i*lrcSteps.rise,z=back+(i+.5)*depth
  B(0,y-.112,z,half*2,.111,depth,stone)
  B(0,y-.002,z+depth/2-.033,half*2,.009,.055,trim)
 }
 for(const x of [-4.2,0,4.2]){
  C(x,0,25.32,.275,3.34,milk,16);solid(x,25.32,.54,.54,3.34)
  C(x,0,25.32,.32,.18,trim,16)
  C(x,3.1,25.32,.33,.17,oak,16)
 }
 for(const s of both){
  B(s*13.75,-.64,19.05,5.5,.64,9.7,stone)
  B(s*10.05,-.64,21.95,1.9,.64,3.9,stone)
  const x=s*(half-.17)
  rod([x,.93,back],[x,.93-count*lrcSteps.rise,back+count*depth],.064,steel)
  for(let i=0;i<=count;i+=2)B(x,-i*lrcSteps.rise,back+i*depth,.06,.94,.06,ink)
  solid(x,back+count*depth/2,.09,count*depth,1)
  for(const u of [2.1,6.3])floor(s*u,24.2,1.49,.17,3.28,0xffedc0,31)
  // The reading room has a continuous reflective screen. Only the
  // outer stair enclosure uses translucent blue glass.
  for(const outside of [false,true]){
   const steps=outside?12:10,r=outside?1:.595
   const start=outside?PI/8:0,stop=outside?(s<0?1.20:1.37):1.03
   const edge=(j,h)=>bow(s,start+j*(stop-start)/steps,r,h)
   const H=outside?3.66:3.61
   for(let j=0;j<steps;j++){
    const a=edge(j,0),b=edge(j+1,0)
    const dx=b[0]-a[0],dz=b[2]-a[2]
    Q(a,b,edge(j+1,H),edge(j,H),outside?0x205680:0xdaeeff,outside?57:2)
    for(const h of [.08,1.37,2.72,H-.08])rod(edge(j,h),edge(j+1,h),h===.08?.085:.045,ink)
    B(a[0],0,a[2],.067,H,.07,ink)
    sub((a[0]+b[0])/2,(a[2]+b[2])/2,atan2(dz,dx)).solid(0,0,hypot(dx,dz),.06,H)
   }
   const [a,,b]=edge(steps,0)
   B(a,0,b,.095,H,.09,ink)
  }
  // Lift the soffit clear of the upper part of each flight.
  for(let i=0;i<12;i++){
   const edge=(j,r)=>bow(s,j*.1,r,3.6)
   Q(edge(i,.57),edge(i+1,.57),edge(i+1,.812),edge(i,.812),milk)
  }
  // Two inlays trace the ground-level route around the glass core.
  const n=24
  for(let i=0;i<n;i++){
   const t=i/n,u=(i+1)/n
   const guide=(p,r)=>bow(s,p*.96,r,.014)
   for(const r of [.659,.735])Q(guide(t,r),guide(u,r),guide(u,r+.006),guide(t,r+.006),trim)
   const point=(p,r,h)=>bow(s,startWest+(endWest-startWest)*p,r,h)
   const lo=rise*t,hi=rise*u
   const step=(a,b,h,j,color)=>Q(point(t,a,h),point(t,b,h),point(u,b,j),point(u,a,j),color)
   step(ri,ro,hi,hi,i%2?0xbc9b85:0xc9aa92)
   step(ri,ro,lo-.19,hi-.19,milk)
   Q(point(t,ri,lo),point(t,ro,lo),point(t,ro,hi),point(t,ri,hi),trim)
   rod(point(t,ri,hi),point(t,ro,hi),.026,gold)
   for(const r of [ri,ro]){
    Q(point(t,r,lo-.19),point(t,r,hi),point(u,r,hi),point(u,r,hi-.19),milk)
    for(const h of [.46,.74,1])rod(point(t,r,lo+h),point(u,r,hi+h),h===1?.065:.032,h===1?oak:steel)
    if(i%3===0){
     const [a,,b]=point(t,r,lo)
     B(a,lo,b,.055,1.01,.055,ink)
    }
   }
  }
 }
 // A short side passage leads to a small raised platform and equipment cases.
 B(-21.3,-.64,16.05,9.6,.64,3.7,stone)
 B(-24.56,0,16.05,2.95,.34,3.66,oak,49)
 solid(-24.56,16.05,2.95,3.66,.34)
 B(-25.97,.34,16.05,.16,2.92,3.67,teal)
 for(let i=0;i<9;i++)B(-25.84,.34,14.45+i*.4,.09,2.92,.073,oak)
 for(const v of [14.84,17.22]){
  B(-24.96,.34,v,.91,.77,.74,ink)
  B(-24.96,.94,v,.93,.04,.76,steel)
  B(-24.49,.7,v,.04,.07,.21,steel)
 }
 C(-19.9,0,17.55,.36,rise,milk,12);solid(-19.9,17.55,.73,.73,rise)
}

// Both curved flights follow this polar coordinate system. Each one starts
// on a level apron and climbs towards the west, then joins the next gallery.
const polar=(s,t,r,y=0)=>[s*r*cos(t),y,cz+r*sin(t)]
export function libraryStep(x,z,old){
 if(z<=-14.2)return westStep(x,-z,old)
 const d=z-cz,r=hypot(x,d),t=atan2(d,abs(x))
 if(r>outer+.42)return
 if(abs(t)>end||r<inner+.36)return old>lrcDeck+.35&&r<outer+.37?null:undefined
 if(abs(t)>arc){
  const floor=libraryY(round((old-lrcDeck)/rise))
  return abs(floor-old)<.34&&abs(t)<end-.036?floor:null
 }
 if(r>outer-.38)return null
 const p=(arc-t)/(arc*2),n=round((old-lrcDeck)/rise-p)
 if(n<0||n>=4)return null
 const height=libraryY(n)+rise*p
 return abs(height-old)<.33?height:null
}
export const inLibrary=(x,z)=>westLevel(x,-z)!==undefined||abs(x)<26&&z<15.5&&z>=-20&&
 (z>=-11.05||abs(x)<11)&&(z<7.8||abs(x)<19)&&(z<12||abs(x)<5)
function flight(k,s){
 const {Q,rod,B}=k,n=24,p=(i,r,y)=>polar(s,arc-2*arc*i/n,r,y)
 for(let i=0;i<n;i++){
  const lo=i*rise/n,hi=(i+1)*rise/n
  const panel=(a,b,A,D,color)=>Q(p(i,a,A),p(i,b,A),p(i+1,b,D),p(i+1,a,D),color)
  panel(inner,outer,hi,hi,i%2?0x8b7570:0x907975)
  Q(p(i,inner,lo),p(i,outer,lo),p(i,outer,hi),p(i,inner,hi),0x655657)
  panel(inner,outer,lo-.21,hi-.21,milk)
  rod(p(i,inner,hi),p(i,outer,hi),.023,steel)
  for(const r of [inner,outer]){
   Q(p(i,r,hi),p(i+1,r,hi),p(i+1,r,hi-.21),p(i,r,lo-.21),milk)
   for(const h of [.45,.72,1])rod(p(i,r,lo+h),p(i+1,r,hi+h),h===1?.065:.03,steel)
   if(i%3===0||i===n-1){
    const j=i===n-1?n:i,[x,,z]=p(j,r,0)
    B(x,j*rise/n,z,.053,1.03,.053,steel)
   }
  }
 }
}
// Cut a round hole out of a tiled square with a continuous UV grid.
function gallery(k,n,roof=false){
 const {lib,rod,B,Q,P}=k
 const height=roof?1.1:.28,segments=96,R=roof?6.65:outer
 const v=(t,r,y)=>[r*cos(t),y,cz+r*sin(t)]
 const tile=([x,y,z])=>[...P(x,y,z),x/2,z/2]
 function panel(a,b,c,d){
  const color=roof?0xe4e2db:sand
  lib.tri(tile(a),tile(b),tile(c),color,46,.92)
  lib.tri(tile(a),tile(c),tile(d),color,46,.92)
  Q(...[a,b,c,d].map(([x,y,z])=>[x,y-height,z]),milk)
 }
 for(let i=0;i<segments;i++){
  const a=i*2*PI/segments,b=(i+1)*2*PI/segments,m=(a+b)/2
  const boundary=t=>8/max(abs(cos(t)),abs(sin(t)))
  panel(v(a,R,0),v(b,R,0),v(b,boundary(b),0),v(a,boundary(a),0))
  const t=atan2(sin(m),abs(cos(m))),landing=!roof&&abs(t)>arc&&abs(t)<end
  if(landing)panel(v(a,inner,0),v(b,inner,0),v(b,R,0),v(a,R,0))
  const r=landing?inner:R
  Q(v(a,r,-height),v(b,r,-height),v(b,r,0),v(a,r,0),milk)
  if(roof){
   rod(v(a,R,-.65),v(b,R,-.65),.06,gold)
   rod(v(a,R,0),v(b,R,0),.13,ink)
   if(i%6===0)rod(v(a,R,0),[0,1.3,cz],.1,steel)
   Q(v(a,R,0),v(b,R,0),[0,1.3,cz],[0,1.3,cz],milk,54)
   continue
  }
  rod(v(a,r,-.23),v(b,r,-.23),.035,bronze)
  if(abs(t)<arc||n>0){
   for(const h of [.36,.62,.85,1.06])rod(v(a,r,h),v(b,r,h),h===1.06?.064:.025,steel)
   if(i%2===0){
    const [x,,z]=v(a,r,0)
    B(x,0,z,.055,1.1,.055,steel)
   }
  }
 }
 if(!roof)for(const s of both)for(const side of both){
  const t=side*end
  for(const h of [.36,.62,.85,1.06])rod(polar(s,t,inner,h),polar(s,t,outer,h),.043,steel)
  for(const r of [inner,outer]){
   const [x,,z]=polar(s,t,r)
   B(x,0,z,.06,1.09,.06,steel)
  }
 }
}
const bronze=0x8c6c46
function inlay(k){
 const {C,Q}=k
 for(const [r,h,c] of [[2.24,.009,ink],[2.17,.012,sand],[2.07,.014,ink],[1.86,.017,sand],[1.78,.019,ink]])
  C(0,0,cz,r,h,c,64)
 const p=(i,r,y=.023)=>[r*sin(i*PI/8),y,cz+r*cos(i*PI/8)]
 for(let i=0;i<16;i++){
  const a=p(i,i%2?1.04:1.74),b=p(i-.5,.52),c=p(i+.5,.52),o=p(i,0)
  Q(o,b,a,a,milk);Q(o,a,c,c,i%2?gold:0xb6a18a)
  Q(p(i,1.9),p(i+.5,1.985),p(i-.5,1.985),p(i,2.035),milk)
 }
 C(0,.024,cz,.24,.008,ink,24);C(0,.032,cz,.16,.009,gold,24)
}
function lift(k,n){
 const {B,C,face,solid}=k
 const r=1.38
 for(let i=0;i<20;i++){
  const a=PI*i/10
  if(i<2||i>18)continue
  const f=k.sub(sin(a)*r,cos(a)*r,-a)
  f.face(0,0,0,.44,rise,0xd2eaf0,54)
  f.B(.217,0,0,.047,rise,.07,steel)
  for(const y of [0,.96,3.48])f.B(0,y,0,.46,y===.96?.08:.34,.076,ink)
 }
 C(0,0,0,1.35,.09,ink,24)
 B(0,0,-.55,1.74,3.77,.58,0x677784,52)
 shaft(k.sub(0,1.23,0),0,1.74,3.64,1.46,1.5,2.6,ink)
 liftDoors(k.sub(0,1.24,0),0,1.5,2.6,1)
 label(k,21+n,0,2.79,1.25,1.38)
 B(.95,1.05,1.14,.12,.39,.08,ink)
 B(.95,1.23,1.19,.072,.072,.03,gold,31)
 solid(0,0,2.42,2.46,rise)
}
function slab(k,n){
 const {B,floor,solid,C,face}=k
 function tile(x,z,w,d){
  floor(x,z,w,d,0,sand,46,w/2,d/2)
  floor(x,z,w,d,-.28,milk)
 }
 for(const s of both){
  tile(s*17,-1.5,18,16)
  B(s*25.88,0,-1.6,.24,rise,18.9,milk)
  solid(s*25.88,-1.6,.24,19,rise)
  B(s*18.5,0,-10.94,15,rise,.19,milk)
  solid(s*18.5,-10.94,15,.19,rise)
  const jamb=(z,d)=>{
   B(s*10.91,0,z,.18,rise,d,milk)
   solid(s*10.91,z,.18,d,rise)
  }
  if(n<2){
   jamb(-12.74,3.6);jamb(-17.76,1.12)
   B(s*10.91,2.94,-15.87,.19,.96,2.68,milk)
  }else jamb(-15.52,9.16)
  B(s*22.49,0,7.72,7.02,rise,.16,milk)
  solid(s*22.49,7.72,7.02,.16,rise)
  B(s*18.91,0,9.9,.18,rise,4.23,milk)
  solid(s*18.91,9.9,.18,4.23,rise)
  B(s*11.96,0,11.9,14,rise,.2,milk)
  solid(s*11.96,11.9,14,.2,rise)
  if(!n){
   B(s*4.935,0,13.76,.135,rise,3.52,milk)
   solid(s*4.935,13.76,.135,3.52,rise)
  }
  for(const x of [10,18.2])for(const z of (x===10?[-8.6,6.9]:[6.9])){
   C(x*s,0,z,.29,rise,milk,16);C(x*s,0,z,.318,.11,ink,16)
   solid(x*s,z,.53,.53,rise)
  }
  lift(k.sub(s*4.42,6.87,0),n)
 }
 tile(0,-10.275,52,1.55);const depth=n===1?7.25:8.95
 tile(0,-11.05-depth/2,22,depth)
 tile(0,7.15,52,1.3);tile(0,9.9,38,4.2)
 if(n){
  B(0,0,11.9,10,rise,.2,milk);solid(0,11.9,10,.2,rise)
  gallery(k,n)
 }else{
  tile(0,13.75,10,3.5);tile(0,cz,16,16);inlay(k)
 }
 if(n<4)for(const s of both)flight(k,s)
 if(!n)westPortico(k.sub(0,0,PI))
 if(n===1)westLanding(k.sub(0,0,PI))
 // Leave the reading bay open to the lake-side portico at ground level.
 if(n){
  const z=n===1?-18.24:-19.94
  B(0,0,z,22,.56,.11,milk)
  face(0,.56,z+.01,22,rise-.56,milk,54)
  for(let i=-5;i<=5;i++)B(2.12*i,.53,z+.04,.073,rise-.53,.09,steel)
  B(0,1.13,z+.07,22,.046,.08,steel)
  B(0,3.45,z+.07,22,.16,.14,ink)
 }
 for(const x of [-23,-17,-12,-7,0,7,12,17,23])for(const z of [-9,-4,1,6,10]){
  if(abs(x)<8&&z<9||z>7&&abs(x)>18)continue
  floor(x,z,1.86,.42,3.57,0xfff6db,31)
 }
 for(const x of [-8,-4,0,4,8])for(const z of [-13,-17])floor(x,z,1.68,.4,3.57,0xfff8ea,31)
}

// Repeated fittings use one local template each. Only shelf ends and ledges
// are modelled individually, with the spines batched into a single face per row.
function shelf(k,seed=0,rows=6){
 const {B,sub,solid}=k,h=rows*.336+.12
 B(0,0,0,2.36,h,.46,0x404449)
 for(const s of both){
  const f=sub(0,0,s<0?PI:0)
  B(s*1.18,0,0,.065,h,.62,0xc9ced0)
  for(let j=0;j<rows;j++){
   const y=.097+j*.336,v=((j+seed+(s>0?1:0))%4)*128
   f.face(0,y,.24,2.32,.336,milk,55,[0,v,512,v+128])
   f.floor(0,.275,2.32,.081,y,milk)
   f.face(0,y-.038,.316,2.34,.039,steel)
  }
  f.B(0,0,.28,.044,h,.067,steel)
  if(rows>3&&seed>=7&&seed<=12)label(f,seed,0,1.64,.32,1.75)
 }
 B(0,h,0,2.45,.049,.65,milk)
 solid(0,0,2.43,.65,h)
}
function occupant(k,seed){
 const {B,C,rod}=k,skin=[0xb0724f,0x875236,0xc38b67][seed%3],coat=[teal,0x3e5f82,brick,0x77794c][seed%4]
 B(0,.45,0,.41,.54,.27,coat)
 C(0,.98,-.03,.079,.11,skin,10)
 C(0,1.05,-.035,.126,.242,skin,12)
 C(0,1.247,-.02,.141,.087,0x26222a,12)
 C(0,1.33,-.012,.107,.03,0x26222a,12)
 if(seed%2)C(0,1.09,.056,.109,.221,0x26222a,12)
 B(0,1.097,-.158,.048,.009,.009,0x66342c)
 for(const s of both){
  B(s*.054,1.178,-.152,.023,.018,.009,ink)
  rod([s*.2,.92,0],[s*.25,.696,-.19],.105,coat)
  rod([s*.25,.696,-.19],[s*.14,.776,-.43],.076,skin)
  B(s*.123,.46,-.13,.158,.13,.43,ink)
  B(s*.123,.05,-.32,.128,.42,.155,ink)
  B(s*.123,0,-.38,.15,.105,.26,0x312f2e)
 }
}
function chair(k,color,person){
 const {B}=k
 B(0,.41,0,.51,.088,.48,color)
 B(0,.469,.212,.51,.418,.07,color)
 for(const s of both)B(s*.204,0,0,.045,.42,.392,ink)
 if(person!==undefined)occupant(k,person)
}
function computer(k,x,z){
 const {B,face}=k
 B(x,.795,z,.24,.24,.12,ink)
 B(x,.941,z,.64,.398,.049,ink)
 face(x,.96,z+.027,.60,.36,milk,48,[202,0,512,182])
 B(x,.798,z+.24,.45,.017,.145,ink)
}
function desk(k,kind='read',seed=1){
 const {B,solid,sub}=k,width=kind==='solo'?1.35:2.64
 B(0,.72,0,width,.076,1.07,0xffecce,49)
 for(const s of both)B(s*(width/2-.13),0,0,.101,.72,1,0x394750)
 const xs=kind==='solo'?[0]:[-.64,.64]
 for(const [i,x] of xs.entries()){
  chair(sub(x,.81,0),teal,seed%3===0&&!i?seed:undefined)
  if(kind==='pc'||kind==='lab')computer(k,x,-.08)
  else{
   B(x-.13,.805,.15,.37,.046,.28,i?teal:brick)
   B(x-.13,.851,.15,.34,.012,.26,milk)
   if(kind==='read')chair(sub(x,-.81,PI),0xb57943)
  }
 }
 if(kind==='solo'){
  B(0,.797,-.511,width,.52,.048,oak,49)
  for(const s of both)B(s*.65,.797,0,.052,.52,1.07,oak,49)
 }
 if(kind==='read'||kind==='solo'){
  B(.28,.798,-.18,.032,.45,.032,steel)
  B(.28,1.24,-.18,.58,.049,.12,teal)
  B(.28,1.224,-.18,.56,.016,.11,0xffe5a9,31)
 }
 solid(0,kind==='read'?0:.23,width,kind==='read'?2.07:1.57,1.45)
}
function lounge(k,tint){
 const {C,sub}=k
 C(0,0,0,.65,.34,ink,24);C(0,.34,0,.75,.076,0xd9a46d,24)
 k.B(.25,.42,0,.3,.04,.34,teal)
 k.solid(0,0,1.15,1.15,.41)
 for(let i=0;i<14;i++){
  const a=(i-6.5)*.247,f=sub(1.56*sin(a),1.56*cos(a),-a)
  f.B(0,.04,0,.412,.245,.68,ink)
  f.B(0,.285,0,.436,.177,.76,tint)
  f.B(0,.43,.33,.48,.4,.16,tint)
  f.solid(0,0,.43,.7,.85)
 }
}
function service(k){
 const {sub,B,solid}=k
 // Lower worktop behind the public ledge keeps staff and screens visible.
 B(0,0,0,4.25,.724,.93,teal)
 B(0,.724,0,4.35,.071,1.04,0xf2c887,49)
 B(0,.795,.404,4.26,.082,.18,teal)
 B(0,.877,.393,4.35,.052,.25,0xf2c887,49)
 for(let i=-17;i<=17;i++)B(i*.12,.05,.471,.042,.81,.035,oak)
 label(k,0,0,.29,.496,2.63)
 for(const [i,x] of [-1.38,0,1.38].entries()){
  chair(sub(x-.19,-.934,PI),ink,i)
  computer(sub(x+.252,0,PI),0,.018)
  B(x-.257,.796,-.16,.355,.075,.24,brick)
  B(x-.257,.871,-.16,.35,.019,.234,milk)
 }
 solid(0,-.4,4.35,1.96,1.49)
}
function wall(k,x,z,w,d,color=milk){
 k.B(x,0,z,w,3.62,d,color)
 k.solid(x,z,w,d,3.62)
}
// Partitions have open doorways and glazed sidelights rather than solid box rooms.
function partition(k,width,id,door=0){
 const {B,face,solid}=k
 for(const s of both){
  const w=width/2-s*door-1,x=door+s*(1+w/2)
  if(w<=0)continue
  B(x,0,0,w,.86,.13,milk);B(x,2.55,0,w,1.07,.13,milk)
  face(x,.86,0,w,1.69,0xabcbd4,54)
  for(let j=0;j<w;j+=1.43)B(door+s*(1+j),.86,0,.062,1.7,.158,ink)
  B(x,1.56,0,w,.04,.04,steel)
  solid(x,0,w,.14,3.62)
  B(door+s,0,0,.088,2.6,.19,oak)
 }
 B(door,2.55,0,2.08,1.07,.13,milk)
 label(k,id,door,2.67,.077,2.61)
}
function cabins(k,faculty){
 for(let i=0;i<3;i++){
  const x=13.5+5*i
  partition(k.sub(x,-5.72,0),5,faculty?16+i:3)
  wall(k,x-2.5,-8.32,.13,5.23)
  desk(k.sub(x,-8.5,PI),'pc',i+1)
  k.B(x+1.89,0,-9.39,.78,2.07,1.64,oak,49)
  k.solid(x+1.89,-9.39,.78,1.64,2.07)
 }
}
function auditorium(k){
 wall(k,11,-4.42,.18,13.02,0x674439)
 partition(k.sub(18.5,2.03,0),15,1)
 const {B,sub,solid,face}=k
 B(18.5,0,-9.63,12.83,.29,2.19,oak,49)
 solid(18.5,-9.63,12.83,2.19,.29)
 B(18.5,.49,-10.67,6.41,2.99,.12,ink)
 face(18.5,.62,-10.59,6.16,2.72,0xeeeee5,31)
 B(14.15,.29,-9.4,.74,1.16,.62,teal)
 for(const side of both){
  for(let j=0;j<15;j++)B(18.5+side*(3.35+j*.257),.2,-10.67,.16,3.35,.24,oak,49)
  for(let j=0;j<10;j++)B(18.5+7.21*side,.6,-9.9+j*1.16,.21,2.51,.95,0x8a5642,50)
 }
 for(let j=0;j<libraryPlan.seatRows;j++)for(const x of [13.63,18.5,23.37]){
  const z=.36-j*.87
  for(let i=-2;i<=2;i++)chair(sub(x+.64*i,z,0),0x903c39)
  solid(x,z,3.13,.53,.95)
 }
}
// Reflect positions across the central aisle, retaining readable signs.
function mirror(k){
 return {...k,
  sub:(x,z,a)=>k.sub(-x,z,-a),
  solid:(x,...rest)=>k.solid(-x,...rest),
  B:(x,...rest)=>k.B(-x,...rest),
  face:(x,...rest)=>k.face(-x,...rest)
 }
}
function wing(k,n,side){
 if(side<0)k=mirror(k)
 const {sub,B,solid}=k
 if(n===0&&side>0){
  auditorium(k)
  for(const x of [16.5,20,23.5])desk(sub(x,4.16,0),'lab',x===20?3:1)
  for(const x of [15.5,16.7,19.5,20.7,21.9,23.1,24.3]){
   B(x,0,7.14,1.13,2.17,.83,steel,52);solid(x,7.14,1.13,.83,2.17)
   for(let j=0;j<4;j++)B(x,.33+.48*j,6.718,.9,.17,.042,ink)
  }
  label(sub(18.5,2.03,PI),2,0,2.68,.082,2.69)
 }else if(n===2||n===3){
  const id=(n===2?7:10)+(side<0?1:0)
  for(let column=0;column<5;column++)for(let j=0;j<4;j++){
   shelf(sub(12.75+column*2.78,-8.25+2.5*j,PI/2),id+(column>2?1:0))
  }
  for(let i=0;i<4;i++)desk(sub(12.84+3.69*i,4.28,0),'read',i)
  label(k,id,19,2.7,-10.82,3.4)
 }else{
  const offices=!n||n===4&&side<0
  if(offices)cabins(k,!n)
  else{
   partition(sub(18.5,-4.32,0),15,n===1?(side>0?5:6):13)
   wall(k,11,-7.63,.15,6.66)
   if(n===1&&side<0){
    for(let i=0;i<3;i++)shelf(sub(13.47+i*3.42,-10.16,0),i,3)
    lounge(sub(15.55,-7.33,PI/2),0xca6340);lounge(sub(22.4,-7.33,-PI/2),teal)
   }else for(let i=0;i<4;i++)desk(sub(12.95+i*3.65,-7.89,0),i<2?'pc':'read',i)
  }
  for(let i=0;i<4;i++){
   desk(sub(12.91+i*3.56,-1.97,0),n===1?'read':'pc',i+1)
   desk(sub(12.91+i*3.56,3.08,0),n===1?'solo':'read',i)
  }
  if(n===4)label(k,side>0?13:3,18.5,2.75,-10.82,3.3)
 }
}
function readingBay(k,n){
 const id=[15,4,7,11,14][n]
 const {sub,B,solid}=k
 for(const s of both){
  const f=sub(s*7.4,-11.11,0)
  f.B(0,0,0,6.9,3.61,.19,milk);f.solid(0,0,6.9,.19,3.61)
  shelf(sub(s*7.65,-10.65,0),id===4?8:id)
  for(const x of [3.1,7.35]){
   if(n||x<4)desk(sub(s*x,-13.82,0),n===1?'read':'pc',x<4?3:1)
   if(n>=2)desk(sub(s*x,-17.54,0),'read',1)
  }
  if(n===1)desk(sub(s*9.86,-13.45,-s*PI/2),'solo')
 }
 B(0,2.68,-11.11,8.1,.93,.23,teal)
 label(k,id,0,2.814,-10.977,3.94)
 if(!n){
  // The visitor's left stays clear. The three staff face the central aisle.
  service(sub(7.7,9.51,PI/2))
  lounge(sub(-2.97,-3.6,PI/2),teal)
  lounge(sub(2.97,-3.6,-PI/2),brick)
  for(const s of both)shelf(sub(s*3.45,-8.27,0),s>0?7:11,4)
 }else{
  for(const s of both)for(let j=0;j<3;j++)shelf(sub(s*(8.7+3.25*j),11.27,0),n===2?7:10,4)
 }
 for(const s of both){
  B(s*16.2,0,11.18,.93,1.22,.8,steel,52)
  B(s*16.2,1.22,11.18,.83,.55,.63,0x6492a8)
  solid(s*16.2,11.18,.93,.8,1.75)
  label(sub(s*16.2,11.18,PI),20,0,.75,.42,.8)
 }
}
export function buildLibrary(lib){
 const k=kit(lib,lrc)
 lib.interior(true)
 for(let n=0;n<5;n++){
  lib.libraryMark(n)
  lib.storey(n,libraryY(n))
  lib.lod(160)
  slab(k,n)
  lib.lod(104)
  readingBay(k,n);wing(k,n,1);wing(k,n,-1)
 }
 lib.libraryMark('roof')
 lib.storey(null,libraryY(4)+rise)
 lib.lod()
 for(const s of both)k.floor(s*17,-1.48,18,19.1,0,milk)
 k.floor(0,-14.75,22,10.5,0,milk)
 k.floor(0,9.25,38,5.5,0,milk)
 gallery(k,4,true)
 lib.storey();lib.interior(false);lib.lod()
}

// Named eye-level destinations in local metres. The last value is the
// height to look at relative to the floor, so the same stops work upstairs.
export const libraryStops={
 lake:['Lake entrance',-2,-25.45,0,-14.2,1.18],
 terrace:['Curved stairs',-.8,-22.3,-9.8,-20.9,1.73],
 stage:['Stage & storage',18.5,-15.8,24,-15.2,1.2],
 landing:['Lake landing',-11.9,-15.6,-14.3,-19.4,.06],
 entry:['Entrance',0,24,0,9,1.8],
 atrium:['Atrium',0,4.46,0,-4,3.59],
 skylight:['Skylight',0,-1,0,-5.85,19.4],
 counter:['Circulation',3,9.66,7.7,9.47,1.35],
 seminar:['Seminar hall',18.5,1.22,18.5,-10,1.45],
 electronics:['Electronics lab',12.3,5.4,18.7,4.18,1.23],
 cabins:['Faculty offices',-10.41,-3.97,-16,-5.3,1.74],
 west:['Reading room',0,-11.75,5,-16,1.1],
 swadhyay:['Swadhyay',0,-11.75,-5,-16,1.1],
 river:['River basin research',18.5,-5.24,22,-8.2,1.42],
 kids:["Children’s library",-18.5,-5.2,-15.55,-8.6,1.14],
 books:['Book stacks',14.14,2.46,14.14,-5.2,1.31],
 research:['Research lab',18.5,-5.24,15,-8.2,1.42],
 gallery:['Gallery',1.42,-9.84,-2,1,-.39],
 left:['Left stairs',-8.02,4.81,-5.42,1.05,1.92],
 right:['Right stairs',8.02,4.81,5.42,1.05,1.92],
 liftL:['Left lift',-4.42,10.09,-4.42,7,1.72],
 liftR:['Right lift',4.42,10.09,4.42,7,1.72]
}
export const libraryRooms=[
 ['atrium','lake','terrace','stage','skylight','counter','west','seminar','electronics','cabins'],
 ['gallery','landing','swadhyay','river','kids'],
 ['gallery','books','west'],
 ['gallery','books','west'],
 ['gallery','research','cabins','west']
]
export function libraryPose(n,id){
 const [,x,z,u,v,h]=libraryStops[id],y=id==='entry'?lrcDeck:libraryY(n)
 return [...lrc.point(x,y+1.68,z),...lrc.point(u,y+h,v)]
}

// Inspection uses the same triangles as Walk, including on the software
// renderer. Save only the affected vertex positions and restore them on exit.
export function libraryDisplay(api,ranges,refresh){
 const start=ranges[0].first,stop=ranges.at(-1).first
 const stream=new Float32Array(api.memory.buffer,api.address(-1)+80*start,(stop-start)*20)
 let original
 return (view,level)=>{
  const normal=!view||view==='orbit'
  if(!original&&normal)return
  if(!original){
   original=new Float32Array((stop-start)*9)
   for(let i=0;i<stream.length;i+=20)for(let j=0;j<3;j++){
    original.set(stream.subarray(i+5*j,i+5*j+3),i/20*9+j*3)
   }
  }
  for(let k=0;k<ranges.length-1;k++){
   const {id,first}=ranges[k],last=ranges[k+1].first
   const hide=!normal&&(!Number.isInteger(id)||view==='isolate'&&level!==id)
   const dy=view==='explode'&&!hide?8*id:0
   for(let i=first;i<last;i++){
    const a=(i-start)*20,b=(i-start)*9
    let cut=hide
    if(view==='section'&&!cut){
     // Section just behind the lifts, clear of the stair landings.
     cut=lrc.inverse((original[b]+original[b+3]+original[b+6])/3,
      (original[b+2]+original[b+5]+original[b+8])/3)[1]>5.3
    }
    for(let j=0;j<3;j++){
     const base=b+(cut?0:3*j),p=a+5*j
     stream[p]=original[base];stream[p+1]=original[base+1]+dy;stream[p+2]=original[base+2]
    }
   }
  }
  if(normal)original=null
  api.regroup()
  refresh?.()
 }
}
