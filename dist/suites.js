import {shaft,liftDoors} from './mobility.js'
import {sign} from './residence.js'
import {frame,residenceAt,unitDepth,unitHalfW,roomStride,liftSign} from './layout.js'
import {kit,iron,oak,aluminium,chalk,slate} from './fittings.js'
import {balcony} from './halls.js'

const pair=[-1,1],pi=Math.PI
const ivory=0xf6f2e8,cream=0xf2ede1,dadoCol=0xdfd9ca,trim=0x54443b
const white=0xfafaf9,steel=0x384955,porcelain=0xf9f9f5
const sofaBase=0x283e54,sofaCush=0x537a94,rugCol=0x8c5a44,red=0xa82a2d
const fabrics=[0x3d7583,0x5475a0,0xad593d,0x526e64,0xd19b4c,0x655b79]
const almirahCol=[0x456072,0x8a5b3c,0x49655c,0x60546b,0x9d5338]

export const isSuite=id=>!!residenceAt(id)?.plan
export const suiteFloors=h=>h.plan.floors
export const suiteY=n=>n<=0?.64:4.25+(n-1)*3.26
export const suiteRise=n=>n<=0?3.61:3.26
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))

function heightAt(f){
 if(f<=0)return .64
 if(f<1)return .64+3.61*f
 return 4.25+3.26*(f-1)
}
function levelAt(y){
 if(y<4.25)return (y-.64)/3.61
 return 1+(y-4.25)/3.26
}

const stairStart=.4,stairRun=3.6,stairTurn=4.0,stairBack=5.6,stairHalf=2.0
function partition(k,x,z,w,h,y0,col=ivory,withDado=true){
 k.face(x,y0,z,w,h,col)
 if(withDado){
  k.face(x,y0,z+.007,w,Math.min(1.05,h),dadoCol,51)
  k.face(x,y0+Math.min(1.05,h),z+.011,w,.03,trim)
  k.face(x,y0,z+.012,w,.09,iron)
 }
}
function doubleWall(k,x,z,w,h,y0,thick=.08,withDado=true){
 const f=k.sub(x,z,0)
 partition(f,0,thick/2,w,h,y0,ivory,withDado)
 partition(f.sub(0,-thick/2,pi),0,0,w,h,y0,ivory,withDado)
 f.solid(0,0,w,thick,y0+h)
}
function wallWithDoor(k,x,z,w,doorCenter,doorW,h,y0,doorH=2.25,thick=.08){
 const f=k.sub(x,z,0),lo=-w/2,hi=w/2,dl=doorCenter-doorW/2,dr=doorCenter+doorW/2
 if(dl-lo>.04)doubleWall(f,(lo+dl)/2,0,dl-lo,h,y0,thick)
 if(hi-dr>.04)doubleWall(f,(dr+hi)/2,0,hi-dr,h,y0,thick)
 if(h>doorH){
  const top=f.sub(doorCenter,0,0)
  top.face(0,y0+doorH,thick/2,doorW,h-doorH,ivory)
  top.sub(0,-thick/2,pi).face(0,y0+doorH,0,doorW,h-doorH,ivory)
  top.B(0,y0+doorH-.04,0,doorW+.08,.07,thick+.05,oak)
 }
 // Jambs meet the header, floor and partition. Draw the two trims
 // and the inner reveal, leaving no hidden caps fighting those surfaces.
 for(const s of pair){
  const u=doorCenter+s*(doorW/2+.02),d=thick+.04
  for(const side of pair)f.face(u,y0,side*d/2,.05,doorH-.04,oak)
  f.sub(u-s*.025,0,pi/2).face(0,y0,0,d,doorH-.04,oak)
 }
}
function glazedOpening(k,w,h,y0,sill,head,winW,bars=true,glassKind=54){
 // Real opening cut through wall at local z=0, outward normal +z.
 const half=Math.min(winW/2,w/2-.06)
 k.solid(0,0,w,.12,y0+h)
 partition(k,0,0,w,sill-y0,y0,ivory,false)
 k.face(0,head,0,w,y0+h-head,ivory)
 for(const s of pair){
  const sw=w/2-half
  if(sw>.04)k.face(s*(w/2+half)/2,sill,0,sw,head-sill,ivory)
  k.face(s*half,sill,.02,.05,head-sill,aluminium)
 }
 // Both renderers draw both sides of a single translucent pane.
 k.face(0,sill,.015,half*2,head-sill,0xd6eef8,glassKind)
 k.floor(0,0,half*2+.08,.24,sill,aluminium)
 k.face(0,sill-.04,.04,half*2+.08,.055,slate)
 k.face(0,head-.05,.03,half*2+.06,.055,aluminium)
 const panes=Math.max(2,Math.round(half*2/1.05))
 for(let i=1;i<panes;i++){
  const u=-half+i*(half*2/panes)
  k.face(u,sill,.032,.04,head-sill,aluminium)
 }
 if(bars){
  const rows=Math.max(3,Math.round((head-sill)/.34))
  for(let j=1;j<rows;j++)k.face(0,sill+j*(head-sill)/rows,.04,half*2,.018,steel)
 }
}
function safetyRail(k,w,y0,h){
 // Courtyard-facing open corridor wall: low dado + handrail + thin grille bars.
 k.solid(0,0,w,.12,y0+h)
 k.face(0,y0,.02,w,.96,ivory)
 k.sub(0,-.02,pi).face(0,y0,0,w,.96,dadoCol,51)
 k.floor(0,0,w,.22,y0+.96,slate)
 k.B(0,y0+1.06,0,w,.05,.06,aluminium)
 k.face(0,y0+h-.26,.02,w,.26,ivory)
 const n=Math.max(3,Math.round(w/.28))
 for(let i=0;i<=n;i++){
  const x=w*(i/n-.5)
  k.face(x,y0+.96,.02,.028,h-1.22,steel)
 }
}
function lightStrip(k,x,z,w,d,y){k.floor(x,z,w,d,y-.03,0xfff7e2,31)}
function ceilingAndSlab(k,x,z,w,d,y0,h,topRoof=false){
 k.floor(x,z,w,d,y0,0xf0ece3,46,w/2,d/2)
 k.floor(x,z,w,d,y0+h-.01,ivory)
 if(topRoof)k.B(x,y0+h,z,w,.38,d,white)
}

// One complete 5-room set ("flat"):
// Local u: [-6, +6] (left to right looking inward from entry door)
// Local v: [0, -11.6] (entry door off corridor at v=0, big window on outer facade at v=-11.6)
function furnitureBedroom(k,y0,id,w,d,mirrorX){
 const {sub,B,floor,solid,lib}=k
 lib.lod(56)
 const shade=fabrics[id%fabrics.length]
 // Single bed tucked along outer/side corner leaving clear doorway & study aisle
 const bx=mirrorX?w/2-.56:-w/2+.56,bz=-d+1.16
 k.resting(bx,y0+.01,bz,.94,.34,2.02,0x8f5634)
 B(bx,y0+.34,-d+.1,.96,.46,.10,oak,49)
 k.resting(bx,y0+.35,bz,.90,.16,1.98,ivory,50)
 k.resting(bx,y0+.51,bz-.68,.64,.09,.36,0xfff9e8,50)
 k.resting(bx,y0+.51,bz+.34,.91,.06,1.26,shade,50)
 solid(bx,bz,.96,2.04,y0+.9)
 // Study desk + tucked stool against the front partition wall (v=0), clear of both doorway and bed
 const desk=sub(mirrorX?.38:-.38,-.34,pi)
 desk.B(0,y0+.72,0,1.12,.06,.56,ivory,49)
 for(const s of pair)desk.resting(s*.49,y0,0,.06,.72,.52,iron)
 desk.B(.34,y0+.02,0,.32,.68,.46,0x8d5736)
 desk.B(-.16,y0+.42,.38,.36,.06,.34,shade)
 for(const s of pair)desk.resting(-.16+s*.14,y0,.38,.04,.42,.3,iron)
 desk.solid(0,.04,1.12,.76,y0+.9)
 // Compact wall shelf above desk
 desk.B(0,y0+1.52,-.14,.92,.045,.22,oak)
 // Desk lamp / books
 desk.resting(.3,y0+.78,-.05,.24,.04,.16,red)
 desk.resting(.28,y0+.82,-.05,.2,.04,.14,chalk)
 if(id%3!==0){
  // Keep the worktop clear between the notebook and the study chair.
  desk.resting(-.13,y0+.78,.05,.45,.022,.29,steel)
  desk.B(-.13,y0+.80,-.09,.45,.27,.018,iron)
  desk.face(-.13,y0+.82,-.079,.41,.23,0x78aabc)
 }
 for(let j=0;j<3;j++)desk.resting(.12+j*.057,y0+1.565,-.15,.05,.17+j*.028,.16,fabrics[(id+j)%fabrics.length])
 floor(0,-d*.5,.9,.16,y0+2.94,0xfff6e0,31)
 lib.lod()
}
function kitchenBlock(k,y0){
 const {B,C,solid,floor,lib}=k
 // Small pantry counter on left immediately inside the entrance (u: -2.15..-0.82, v: -0.78..-0.05)
 k.resting(-1.48,y0,-.41,1.32,.84,.72,0xdad4c7)
 B(-1.48,y0+.84,-.41,1.36,.05,.76,0x495358)
 // Steel sink & tap
 floor(-1.82,-.41,.42,.36,y0+.895,aluminium)
 floor(-1.82,-.41,.34,.28,y0+.90,0x647a82)
 B(-1.82,y0+.89,-.2,.04,.22,.04,aluminium)
 // Two-burner induction plate
 floor(-1.18,-.42,.46,.34,y0+.895,0x1d2329)
 for(const s of pair)C(-1.18+s*.11,y0+.90,-.42,.08,.012,0x3c434a,8)
 solid(-1.48,-.41,1.36,.76,y0+1.1)
 // Upper wall cabinet / shelf above counter
 lib.lod(56)
 B(-1.48,y0+1.68,-.22,1.32,.56,.34,0xede7db)
 B(-1.48,y0+1.68,-.40,1.28,.50,.03,0x8c5938)
 B(-1.48,y0+1.68,-.42,.025,.48,.02,iron)
 for(const s of pair)B(-1.48+s*.09,y0+1.84,-.425,.03,.12,.02,aluminium)
 // Compact 47L mini-fridge tucked beside the counter against the left wall (u: -2.15..-1.62, v: -1.36..-0.82)
 k.resting(-1.88,y0,-1.10,.52,.82,.52,0xbfc8cc)
 B(-1.61,y0+.06,-1.10,.03,.72,.48,0xd7e0e3)
 B(-1.60,y0+.58,-.94,.04,.16,.03,iron)
 solid(-1.88,-1.10,.54,.54,y0+.95)
 lib.lod()
}
function almirahRoom(k,y0){
 const {B,solid,lib}=k
 // u: [-6.0, -2.2], v: [-3.6, 0.0] — 5 full-sized steel/wood almirahs for all 5 residents!
 lib.lod(56)
 // 3 along outer-side wall (u = -5.6, facing +u)
 for(let i=0;i<3;i++){
  const v=-.68-i*1.12,col=almirahCol[i]
  const a=k.sub(-5.6,v,-pi/2)
  a.resting(0,y0,0,.92,1.98,.58,col)
  a.face(0,y0+.06,.295,.88,1.88,col,0)
  a.face(0,y0+.06,.30,.02,1.88,iron)
  for(const s of pair)a.face(s*.08,y0+1.02,.305,.03,.16,aluminium)
  a.solid(0,0,.94,.62,y0+2.1)
 }
 // 2 along corridor wall (v = -0.38, facing -v)
 for(let i=0;i<2;i++){
  const u=-3.12-i*1.12,col=almirahCol[3+i]
  const a=k.sub(u,-.38,pi)
  a.resting(0,y0,0,.92,1.98,.58,col)
  a.face(0,y0+.06,.295,.88,1.88,col,0)
  a.face(0,y0+.06,.30,.02,1.88,iron)
  for(const s of pair)a.face(s*.08,y0+1.02,.305,.03,.16,aluminium)
  a.solid(0,0,.94,.62,y0+2.1)
 }
 // Small wooden changing/bag bench against back partition
 k.resting(-3.9,y0,-3.28,1.5,.44,.42,oak)
 solid(-3.9,-3.28,1.5,.44,y0+.55)
 lib.lod()
 lightStrip(k,-4.1,-1.8,1.1,.18,y0+2.95)
}
function washroomPair(k,y0,h){
 const {floor,sub,lib}=k
 // u: [+2.2, +6.0], v: [-3.6, 0.0], divided at v=-1.8
 // W1 (WC + basin): v [-1.8, 0.0]   W2 (Shower + basin): v [-3.6, -1.8]
 floor(4.1,-1.8,3.72,3.52,y0+.015,0xb8cbcb,46,4,4)
 // Partition between W1 and W2
 doubleWall(k,4.1,-1.8,3.76,h,y0,.06,false)
 lib.lod(42)
 // W1: ceramic WC + cistern at far end (u=5.55, facing -u), basin near u=3.8 on v=-1.56
 {
  const wc=sub(5.55,-.9,pi/2)
  wc.B(0,y0+.46,-.20,.46,.42,.22,porcelain)
  wc.resting(0,y0,.05,.32,.36,.44,porcelain)
  wc.C(0,y0+.36,.12,.22,.08,porcelain,8)
  wc.solid(0,.02,.46,.62,y0+.95)
  const sink=sub(3.8,-1.56,0)
  sink.B(0,y0+.72,0,.52,.14,.38,porcelain)
  sink.B(0,y0+.86,-.13,.04,.22,.04,aluminium)
  sink.face(0,y0+1.16,-.18,.52,.62,0x9fb9c5)
  sink.solid(0,0,.54,.40,y0+1.0)
 }
 // W2: shower head + drain at far end (u=5.78, facing -u), basin at u=3.8 on v=-2.04
 {
  const sh=sub(5.78,-2.7,pi/2)
  sh.face(0,y0+.6,0,.04,1.55,aluminium)
  sh.B(0,y0+2.14,.16,.22,.05,.22,aluminium)
  sh.floor(0,.35,.18,.18,y0+.02,steel)
  const sink=sub(3.8,-2.04,pi)
  sink.B(0,y0+.72,0,.52,.14,.38,porcelain)
  sink.B(0,y0+.86,-.13,.04,.22,.04,aluminium)
  sink.face(0,y0+1.16,-.18,.52,.62,0x9fb9c5)
  sink.solid(0,0,.54,.40,y0+1.0)
 }
 lightStrip(k,4.1,-.9,.8,.16,y0+2.93)
 lightStrip(k,4.1,-2.7,.8,.16,y0+2.93)
 lib.lod()
}
function sofaUnit(k,y0,w=1.9){
 const {B,solid}=k
 B(0,y0+.04,0,w,.24,.76,sofaBase)
 k.resting(0,y0+.28,.06,w-.28,.16,.58,sofaCush)
 k.resting(0,y0+.42,-.25,w-.28,.46,.20,0x3d617a)
 for(const s of pair)B(s*(w/2-.08),y0+.28,0,.16,.38,.76,0x2f516c)
 solid(0,0,w,.76,y0+.95)
}
function buildUnit(k,y0,h,n,slot,lastFloor,narrow){
 const {sub,B,floor,solid,lib}=k
 // Floor slab and ceiling for the entire 12 x 11.6 m set
 ceilingAndSlab(k,0,-unitDepth/2,12,unitDepth,y0,h,lastFloor)
 // Entry wall at v=0 (spine corridor boundary) — 1.5m open entry door at u=0
 wallWithDoor(k,0,0,12,0,1.5,h,y0,2.30,.1)
 // Set numbers match the destination menu, including G01 and the two extra Bose levels.
 const number=n<7?n*roomStride+slot-1:liftSign+10+(n-7)*4+slot-1
 k.B(0,y0+2.40,.062,.67,.34,.035,oak)
 sign(k,number,0,y0+2.43,.085,.60,.28)
 // Left wing u=-2.2 (rot=+pi/2 => local a = v): Almirah door (-2.55), Bed 1 (-5.0), Bed 2 (-9.8)
 const lw=sub(-2.2,0,pi/2)
 wallWithDoor(lw,-1.8,0,3.6,-.75,1.32,h,y0)
 wallWithDoor(lw,-5.6,0,4.0,.6,1.32,h,y0)
 wallWithDoor(lw,-9.6,0,4.0,-.2,1.32,h,y0)
 // Right wing u=+2.2 (rot=-pi/2 => local a = -v): W1 (-0.9), W2 (-2.7), Bed 3 (-5.0), Bed 4 (-9.8)
 const rw=sub(2.2,0,-pi/2)
 wallWithDoor(rw,.9,0,1.8,0,1.26,h,y0)
 wallWithDoor(rw,2.7,0,1.8,0,1.26,h,y0)
 wallWithDoor(rw,5.6,0,4.0,-.6,1.32,h,y0)
 wallWithDoor(rw,9.6,0,4.0,.2,1.32,h,y0)
 // Cross partitions splitting rooms along v = -3.6 and v = -7.6
 for(const s of pair){
  doubleWall(k,s*4.1,-3.6,3.8,h,y0,.07)
  doubleWall(k,s*4.1,-7.6,3.8,h,y0,.07)
 }
 // Exterior side walls at u = ±6.0 (Bedroom 1 & 3 get exterior windows; Almirah & Washrooms solid)
 for(const s of pair){
  const side=sub(s*6,0,s*pi/2)
  side.solid(-s*5.8,0,11.6,.14,y0+h)
  // For s=+1 (rot=+pi/2), local a = v; for s=-1 (rot=-pi/2), local a = -v
  const v0=s>0?-1.8:1.8
  side.face(v0,y0,0,3.6,h,white)
  const v1=s>0?-5.6:5.6
  glazedOpening(side.sub(v1,0,0),4.0,h,y0,y0+.90,y0+2.36,1.8)
  const v2=s>0?-9.6:9.6
  side.face(v2,y0,0,4.0,h,white)
 }
 // The outer facade has a wide lounge window flanked by bedroom windows.
 const front=sub(0,-unitDepth,pi)
 glazedOpening(front,4.4,h,y0,y0+.48,y0+2.58,3.6,true,54)
 for(const s of pair){
  glazedOpening(front.sub(s*4.1,0,0),3.8,h,y0,y0+.90,y0+2.36,1.9,true,54)
 }
 // Projecting open-backed red-trim balcony outside the big common window (matches APJ exterior style)
 if(n>0&&!narrow)balcony(sub(0,-unitDepth-.04,pi),y0,4.0,true)
 // Central common area furnishings: rug, 2 facing sofas (clear of all 4 bedroom doors), slim coffee table (clear side aisles!)
 floor(0,-7.4,3.4,3.0,y0+.016,rugCol,50)
 sofaUnit(sub(-1.78,-7.4,-pi/2),y0,1.9)
 sofaUnit(sub(1.78,-7.4,pi/2),y0,1.9)
 lib.lod(56)
 B(0,y0+.40,-7.4,.42,.065,1.24,oak)
 for(const s of pair)for(const t of pair)B(s*.17,y0,-7.4+t*.52,.05,.40,.05,iron)
 solid(0,-7.4,.42,1.24,y0+.55)
 lib.lod()
 lightStrip(k,0,-2.6,.24,1.3,y0+h-.01)
 lightStrip(k,0,-6.8,.24,1.6,y0+h-.01)
 lightStrip(k,0,-10.0,.24,1.3,y0+h-.01)
 // Pantry, wardrobe room and two washrooms
 kitchenBlock(k,y0)
 almirahRoom(k,y0)
 washroomPair(k,y0,h)
 // 4 single-occupancy bedrooms (2 left, 2 right)
 const idBase=n*24+slot*4
 furnitureBedroom(sub(-4.1,-3.6,0),y0,idBase,3.8,4.0,false)
 furnitureBedroom(sub(-4.1,-7.6,0),y0,idBase+1,3.8,4.0,false)
 furnitureBedroom(sub(4.1,-3.6,0),y0,idBase+2,3.8,4.0,true)
 furnitureBedroom(sub(4.1,-7.6,0),y0,idBase+3,3.8,4.0,true)
}

function liftShaft(k,y0,h,i,index){
 const depth=2.3,w=2.15
 shaft(k,y0,w,h,depth,1.44,2.2,cream)
 k.solid(0,-depth/2,w,depth,y0+h)
 liftDoors(k.sub(0,.017,0),y0,1.44,2.2,index)
 k.face(.89,y0+.98,.026,.13,.34,iron)
 k.face(.89,y0+1.16,.03,.065,.07,0xffbc45,31)
 sign(k,liftSign+i,0,y0+2.42,.025,.54,.28)
}

// Compact dog-leg staircase fitting inside 4.0m wide x 5.6m deep bay.
function stairwell(k,n,floors,y0,rise){
 const {sub,B,Q,floor,rod,solid}=k,half=stairHalf,width=half-.01
 // Side & back enclosure walls
 for(const s of pair){
  const side=sub(s*half,stairBack/2,-s*pi/2)
  side.face(0,y0,0,stairBack,rise,ivory)
  solid(s*half,stairBack/2,.08,stairBack,y0+rise)
 }
 const rear=sub(0,stairBack,pi)
 rear.face(0,y0,0,half*2,rise,ivory)
 solid(0,stairBack,half*2,.1,y0+rise)
 floor(0,stairStart/2,half*2,stairStart,y0,0xf0ece3,46)
 if(n===0){
  B(0,.1,stairBack/2,half*2,y0-.11,stairBack,cream)
  B(half/2,y0,stairStart,half,1,.08,cream)
  B(half/2,y0+1,stairStart,half,.06,.12,aluminium)
  solid(half/2,stairStart,half,.12,y0+1.1)
 }
 if(n===floors-1){
  // Guard the open ascending flight drop at the top floor while leaving the descending flight open.
  B(-half/2,y0,stairStart,half-.08,1.02,.07,iron)
  B(-half/2,y0+1.02,stairStart,half-.04,.06,.11,aluminium)
  solid(-half/2,stairStart,half,.12,y0+1.2)
  floor(0,stairBack/2,half*2,stairBack,y0+rise-.01,ivory)
  lightStrip(k,0,2.8,1.1,.2,y0+3.05)
  return
 }
 const mid=y0+rise/2,steps=10,tread=stairRun/steps,step=rise/(steps*2)
 // Half-landing slab with underside soffit
 floor(0,(stairTurn+stairBack)/2,half*2,stairBack-stairTurn,mid,0xded8cb,46,2,1)
 const soffit=step+.075
 floor(0,(stairTurn+stairBack)/2,half*2,stairBack-stairTurn,mid-soffit,ivory)
 // Divider wall/rail between the two flights
 B(0,y0,stairStart+stairRun/2,.10,rise*.65,stairRun,cream)
 solid(0,stairStart+stairRun/2,.24,stairRun,y0+rise)
 for(const s of pair){
  const startH=s<0?y0:y0+rise,x=s*half/2
  for(let i=0;i<steps;i++){
   const z=stairStart+tread*i,yh=startH-s*(i+1)*step
   const bottom=s<0?yh-step:yh
   floor(x,z+tread/2,width,tread,yh,0xd7d0c2,46,.3,1)
   sub(x,z,pi).face(0,bottom,0,width,step,0x767068)
  }
  // Smooth diagonal aluminium handrails on inner and outer sides
  rod([s*.09,startH+.95,stairStart],[s*.09,mid+.95,stairTurn],.048,aluminium)
  rod([s*(half-.09),startH+.95,stairStart],[s*(half-.09),mid+.95,stairTurn],.044,aluminium)
  // Underside slope keeps lower floors clean
  Q([x-width/2,startH-soffit,stairStart],[x+width/2,startH-soffit,stairStart],[x+width/2,mid-soffit,stairTurn],[x-width/2,mid-soffit,stairTurn],ivory)
  sub(x,stairStart,pi).face(0,startH-soffit,0,width,soffit-(s>0?step:0),ivory)
 }
 lightStrip(k,0,stairTurn+.7,1.2,.2,mid+2.6)
}

function upperLounge(k,y0,h,index,lastFloor){
 const {B,sub,floor,solid,lib}=k
 ceilingAndSlab(k,0,-6,17.8,12,y0,h,lastFloor)
 // Recess the TV wall only where the existing entrance facade projects inside.
 const fz=index===27?-.62:index===23?-.84:-.06
 if(index===23)doubleWall(k,0,fz,17.8,h,y0)
 else{
  for(const s of pair)glazedOpening(sub(s*6.6,0,0),4.6,h,y0,y0+.85,y0+2.42,3.4)
  doubleWall(k,0,fz,8.6,h,y0)
  for(const s of pair)doubleWall(sub(s*4.3,fz/2,pi/2),0,0,-fz,h,y0)
 }
 // Courtyard wall (z=14, local v=-12): bright full-width courtyard view with safety grille windows
 const back=sub(0,-12,pi)
 for(const s of pair){
  glazedOpening(back.sub(s*5.3,0,0),7.2,h,y0,y0+.72,y0+2.48,5.8,true,54)
 }
 glazedOpening(back,3.4,h,y0,y0+.72,y0+2.48,2.6,false,54)
 // Side walls (x = ±8.9): OPEN 2.6m wide archway at v = [-12.0..-9.4] into the gallery corridors!
 for(const s of pair){
  const side=sub(s*8.86,0,s*pi/2)
  const wLen=9.4,mid=s>0?-4.7:4.7
  partition(side,mid,.04,wLen,h,y0,ivory,true)
  side.sub(mid,-.04,pi).face(0,y0,0,wLen,h,ivory)
  side.solid(mid,0,wLen,.12,y0+h)
 }
 // Furniture mirroring the ground-floor common room vibe: sofas, discussion table, TV, water cooler, bookshelf
 lib.lod(56)
 sofaUnit(sub(-5.85,-1.55,pi),y0,2.5)
 sofaUnit(sub(-7.95,-3.65,-pi/2),y0,2.2)
 B(-5.8,y0+.38,-3.7,1.55,.07,.86,oak)
 for(const s of pair)B(-5.8+s*.6,y0,-3.7,.08,.38,.66,iron)
 solid(-5.8,-3.7,1.55,.86,y0+.55)
 // Discussion / study table + benches on right side
 B(5.6,y0+.72,-3.8,2.4,.07,1.1,oak)
 for(const s of pair)for(const t of pair)B(5.6+s*1.0,y0,-3.8+t*.42,.08,.72,.08,iron)
 solid(5.6,-3.8,2.4,2.06,y0+.85)
 for(const t of pair)B(5.6,y0+.44,-3.8+t*.86,2.1,.06,.34,0x49667e)
 // Wall-mounted TV
 B(0,y0+1.52,fz-.09,2.1,1.18,.07,iron)
 k.sub(0,fz-.135,pi).face(0,y0+1.56,0,1.98,1.08,chalk,48,[202,0,512,182])
 // Table tennis table positioned cleanly along courtyard window side (leaving z=-12..-9.4 walkway clear!)
 const tt=sub(-5.4,-8.12,.1)
 tt.B(0,y0+.73,0,2.6,.055,1.45,0x176164)
 tt.floor(0,0,2.6,.02,y0+.79,chalk)
 tt.B(0,y0+.79,0,.025,.14,1.65,iron)
 for(const i of pair)for(const j of pair)tt.B(i*.95,y0,j*.55,.06,.73,.06,iron)
 tt.solid(0,0,2.6,1.46,y0+1.0)
 // Water cooler + vending cabinet on right side wall
 const side=sub(8.75,-5.8,pi/2)
 side.B(.2,y0,.42,1.1,1.95,.78,0x195689)
 side.face(.2,y0+.06,.82,1.04,1.86,chalk,40,[0,0,256,512])
 side.B(1.6,y0,.4,.8,1.35,.68,aluminium)
 side.face(1.6,y0+.66,.75,.66,.54,0x1b4f84)
 side.solid(.7,.42,2.4,.8,y0+2.0)
 lib.lod()
 for(const x of [-5,0,5])lightStrip(k,x,-4.5,2.2,.24,y0+h-.01)
 for(const x of [-5,5])lightStrip(k,x,-9.6,2.2,.24,y0+h-.01)
}

// Corridor walls stop at each doorway, bridge or stair. All openings use
// the same extents as the slabs and movement tests in layout.js.
function galleries(k,p,n,y,rise,last){
 const {inner:I,outer:O,front:A,lobby:B,rear:R,bridge:T,start,end,rows,rearStair,narrow}=p
 const gap=n?0:p.gap,mid=(I+O)/2
 const window=(wall,w)=>glazedOpening(wall,w,rise,y,y+.86,y+2.44,Math.min(w-.42,5.8))
 for(const [x,z,w,d] of n?p.upper:p.galleries){
  ceilingAndSlab(k,x,z,w,d,y,rise,last)
  if(n===0)k.B(x,.1,z,w,y-.11,d,cream)
  if(w>d)lightStrip(k,x,z,Math.min(2.2,w*.6),.21,y+rise)
 }
 for(const s of pair){
  const rail=(lo,hi,z,angle=0)=>{
   if(hi>lo)safetyRail(k.sub(s*(hi+lo)/2,z,angle),hi-lo,y,rise)
  }
  rail(8.9,I,A,pi)
  if(!narrow)window(k.sub(s*(I+17.2)/2,B,0),I-17.2)
  // Interior edge of spine, leaving both cross-passages free.
  for(const [a,b] of [[T,A],[B,end]])
   if(b>a)safetyRail(k.sub(s*I,(a+b)/2,s*pi/2),b-a,y,rise)
  for(let z=start+2;z<end-.9;z+=5)lightStrip(k,s*mid,z,.22,1.45,y+rise)
  if(narrow){
   for(let i=0;i<3;i++)window(k.sub(s*O,R+(i+.5)*(B-R)/3,-s*pi/2),(B-R)/3)
  }else{
   for(const z of [start,end])window(k.sub(s*mid,z,z<0?pi:0),O-I)
   for(let i=1;i<rows.length;i++){
    const lo=rows[i]+unitHalfW,hi=rows[i-1]-unitHalfW
    window(k.sub(s*O,(lo+hi)/2,-s*pi/2),hi-lo)
   }
   window(k.sub(s*(I+gap)/2,R,pi),I-gap)
  }
  if(rearStair){
   rail(gap,rearStair-stairHalf,T)
   rail(rearStair+stairHalf,I,T)
  }else rail(gap,I,T)
  if(gap)doubleWall(k.sub(s*gap,(R+T)/2,s*pi/2),0,0,T-R,rise,y)
 }
 if(narrow&&n)window(k.sub(0,R,pi),2*p.gap)
 if(gap)k.B(0,y+rise-.22,(R+T)/2,2*gap,.21,T-R,cream)
}

export function buildSuite(lib,h){
 const k=kit(lib,h.site),{sub,B}=k,p=h.plan
 const {floors,units,lifts,stairs}=p,roofH=suiteY(floors)
 k.floor(0,0,2*p.outer,h.d-2,.125,0xebe6dc,4)
 lib.interior(true)
 for(let n=0;n<floors;n++){
  const y=suiteY(n),rise=suiteRise(n),last=n===floors-1
  lib.storey(n,0)
  galleries(k,p,n,y,rise,last)
  if(!n&&h.index===26){
   // DAH South has a closed service bay facing the road.
   const z=(p.rear+p.bridge)/2,d=p.bridge-p.rear
   B(0,.1,z,2*p.gap,y+rise-.33,d,cream)
   k.solid(0,z,2*p.gap,d,y+rise)
  }
  if(n)upperLounge(sub(0,h.front,0),y,rise,h.index,last)
  lifts.forEach(([x,z,a],i)=>liftShaft(sub(x,z,a),y,rise,i,h.index))
  if(p.narrow){
   B(9.975,y,p.lobby+1.15,2.15,rise,2.3,cream)
   k.solid(9.975,p.lobby+1.15,2.15,2.3,y+rise)
  }
  for(const [x,z] of stairs)stairwell(sub(x,z,0),n,floors,y,rise)
  for(const [slot,x,z,a] of units){
   const wing=sub(x,z,a)
   if(!n)wing.B(0,.1,-unitDepth/2,12,y-.11,unitDepth,cream)
   buildUnit(wing,y,rise,n,slot,last,p.narrow)
  }
 }
 lib.storey();lib.interior(false);lib.lod()
 const roof=(x,z,w,d,a=0)=>lib.roofs.push({frame:frame(...h.site.at(x,z),h.site.a+a),w,d,h:roofH+.38})
 for(const [x,z,w,d] of p.upper)roof(x,z,w,d)
 for(const [x,z] of stairs){
  B(x,roofH,z+stairBack/2,stairHalf*2,.38,stairBack,white)
  roof(x,z+stairBack/2,stairHalf*2,stairBack)
 }
 for(const [x,z] of lifts)B(x,roofH,z+1.15,2.15,.38,2.3,white)
 for(const [,x,z,a] of units){
  const [cx,cz]=[x+Math.sin(a)*unitDepth/2,z-Math.cos(a)*unitDepth/2]
  roof(cx,cz,12,unitDepth,a)
  const wing=sub(x,z,a)
  for(const s of pair){
   wing.B(s*5.92,roofH+.38,-5.8,.16,.36,11.6,cream)
   wing.B(0,roofH+.38,-5.8+s*5.72,11.68,.36,.16,cream)
  }
  wing.B(0,roofH+.38,-4,3.6,1.65,3.6,0xd0ccc2)
 }
}

export function suiteStairHeight(x,z,old,h){
 const top=suiteY(suiteFloors(h)-1)
 for(const [a,b] of h.plan.stairs){
  const u=z-b,v=x-a
  if(u<stairStart||u>stairBack+.35||Math.abs(v)>stairHalf+.25)continue
  if(Math.abs(v)>stairHalf-.28||u>stairBack-.30||(Math.abs(v)<.22&&u<stairTurn+.16))return null
  if(v<0&&old>=top-.01)return null
  const t=clamp((u-stairStart)/(2*stairRun),0,.5)
  const f=v<0?t:-t
  const lv=Math.round(levelAt(old)-f)+f
  const height=heightAt(lv)
  if(lv<0||lv>suiteFloors(h)-1||Math.abs(height-old)>.35)return null
  return height
 }
}
export function suitePose(n,where,h){
 const p=h.plan,mid=(p.inner+p.outer)/2
 if(where==='entry')return [0,h.front+(h.index===23?15:11),0,h.front]
 if(where==='left'||where==='right'){
  const x=where==='left'?-mid:mid
  return [x,p.front+1.3,x,p.rear+1.3]
 }
 if(where==='rear'){
  const z=(p.rear+p.bridge)/2
  return [-p.inner+2,z,p.inner-2,z]
 }
 const slot=Number(where.slice(1))
 if(where.startsWith('L')&&p.lifts[slot-1]){
  const [x,z]=p.lifts[slot-1]
  return [x,z-1.6,x,z]
 }
 if(where.startsWith('S')&&p.stairs[slot-1]){
  const [x,z]=p.stairs[slot-1],lane=n===p.floors-1?.95:-.95
  return [x+lane,z-.9,x+lane,z+4.2]
 }
 if(where.startsWith('U')&&p.units[slot-1]){
  const [,x,z,a]=p.units[slot-1],dx=Math.sin(a),dz=-Math.cos(a)
  return [x-1.2*dx,z-1.2*dz,x+11*dx,z+11*dz]
 }
 return [-1.1,p.front+1.7,1,h.front-3.5]
}
