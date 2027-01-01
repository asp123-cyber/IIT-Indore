import {frame} from './layout.js'
import {kit,iron,chalk,aluminium} from './fittings.js'

// North is -Z. Dimensions in metres, shared with the map and walking camera.
export const gallery=frame(-41,-376), football=frame(-93,gallery.z), hockey=frame(-4,gallery.z)
// The road tapers towards the entrance. The volleyball apron follows its edge.
export const volley=frame(-10,-306,Math.PI/2)
export const apron=[[-38,-330.3],[26,-330.3],[6,-260],[-38,-260]]
const ends=[-1,1],pi=Math.PI,steel=0x32556b,stone=0xd4d1bf,base=.16,deck=3.76,top=5.56
const stairRun=7.2,half=36,aisle=1.48
const rooms=['MEN','WOMEN','TEAM','WATER']
export function athleticsAtlas(g){
 // Final ten spare cells of the room atlas.
 rooms.forEach((name,i)=>{
  g.fillStyle=i===3?'#126487':'#163b53'
  g.fillRect(264+i*62,496,62,16)
  g.fillStyle='white';g.font='bold 11px Arial';g.fillText(name,295+i*62,504,56)
 })
}
function plaque(k,i,x,y,z){
 const u=264+i*62
 k.face(x,y,z,1.46,.36,chalk,30,[u,496,u+62,512])
}
function tier(u,v){
 const n=Math.max(0,Math.min(10,Math.ceil((6-Math.abs(u))/.44)))
 return deck+(Math.abs(v)<1||Math.abs(v)>29?n:2*Math.ceil(n/2))*.18
}
// The same footprint holds an open concourse and two spectator decks.
// The last foot height disambiguates them, including the return downstairs.
export function grandstandStep(x,z,old){
 const u=Math.abs(x-gallery.x),v=Math.abs(z-gallery.z)
 if(u>7.5||v>half+stairRun+.5)return
 // Cross the ground collider padding at the foot of either flight.
 if(u<aisle&&v>=half+stairRun&&old<.45)return base
 if(v>=32.4&&v<half+stairRun&&u<aisle&&(v>=half||old>deck-.24)){
  const y=base+Math.min(30,Math.ceil((half+stairRun-v)/.36))*.18
  return Math.abs(old-y)<.24?y:null
 }
 if(old>base+.3){
  if(v>32.4&&u<1.62)return null
  if(u>6.66||v>=35.72&&u>=aisle||v>half)return null
  const y=tier(u,v)
  return Math.abs(old-y)<.4?y:null
 }
}
export function gallerySeat(side){
 return [...gallery.at(side*3.13,5),...gallery.point(side*46,1,0)]
}
export const seatFloor=tier(3.13,5),seatHeight=seatFloor+.92
function runningTrack(lib){
 const {x,z}=football,k=kit(lib,football)
 // Two true straights and semicircular bends. Keep the infield corners inside lane one.
 for(const s of ends){
  const a=s>0?0:pi
  const bend=(r,R,y,col)=>lib.band(x,z+s*42,r,R,y,y,col,0,32,a,a+pi)
  bend(33.44,43.2,.125,0xb44d3b)
  k.floor(s*38.32,0,9.76,84,.125,0xb44d3b)
  bend(0,33.44,.142,0x648949)
  k.floor(s*16.72,0,33.44,84,.142,0x648949)
  for(let i=0;i<=8;i++){
   const r=33.44+i*1.22
   bend(r-.091,r+.091,.18,chalk)
   for(let j=-35;j<=35;j+=14)k.floor(s*r,j,.182,14,.18,chalk)
  }
  k.floor(s*38.32,40,9.76,.16,.184,chalk)
  for(let j=0;j<8;j++)k.floor(s*(34.05+1.22*j),-41+j*2.6,1.2,.11,.184,chalk)
 }
}
function pitch(lib,site,grass){
 const k=kit(lib,site),{floor}=k,w=grass?64:52,d=grass?100:91.4
 const palette=grass?[0x599445,0x619e4f]:[0x218684,0x238b88]
 floor(0,0,w+1,d+1,.17,palette[0])
 for(let j=0;j<12;j++)floor(0,(j-5.5)*d/12,w,d/12,.195,palette[j%2])
 floor(0,0,w,.25,.228,chalk)
 if(grass)lib.band(site.x,site.z,9.02,9.28,.228,.228,chalk,0,40)
 for(const s of ends){
  const end=d*s/2
  floor(s*w/2,0,.25,d,.228,chalk)
  floor(0,end,w,.25,.228,chalk)
  floor(0,end-s*(grass?11:6.475),.26,.26,.228,chalk)
  if(grass){
   for(const [width,depth] of [[40.32,16.5],[18.32,5.5]]){
    floor(0,end-s*depth,width,.24,.228,chalk)
    for(const edge of ends)floor(width*edge/2,end-s*depth/2,.24,depth,.228,chalk)
   }
   const a=-s*pi/2
   lib.band(site.x,site.z+end-11*s,9.02,9.28,.228,.228,chalk,0,16,a-.925,a+.925)
  }else{
   floor(0,end/2,w,.25,.228,chalk)
   floor(0,end-14.63*s,3.66,.25,.228,chalk)
   for(const edge of ends){
    const a=-s*pi/2,b=edge>0?0:-s*pi
    lib.band(site.x+edge*1.83,site.z+end,14.5,14.76,.228,.228,chalk,0,20,a,b)
   }
  }
  const goal=k.sub(0,end,s<0?0:pi),width=grass?7.32:3.66,h=grass?2.44:2.14
  for(const edge of ends){
   const X=edge*width/2
   goal.B(X,.18,0,.115,h,.115)
   goal.B(X,.18,-1.45,.072,h,.072,aluminium)
   goal.B(X,h+.08,-.73,.085,.09,1.46)
   goal.solid(X,-.73,.12,1.46,h)
   for(let j=1;j<8;j++)goal.sub(X,0,pi/2).face(-.725,.18+h*j/8,0,1.45,.024,chalk)
  }
  goal.B(0,h+.18,0,width+.11,.11,.11)
  goal.solid(0,-1.45,width,.08,h)
  for(let j=0;j<=10;j++)goal.face(0,.18+j*h/10,-1.45,width,.027,chalk)
  for(let j=1;j<width*4;j++)goal.face(j*.25-width/2,.18,-1.45,.026,h,chalk)
  if(!grass)goal.B(0,.18,-1.46,width,.48,.08,iron)
 }
}
function concourse(k){
 const {floor,B,solid,sub}=k
 floor(0,0,14,72,base,0xe6dfce,4)
 for(const s of ends){
  floor(2*s,0,.14,72,.166,steel)
  const side=sub(5*s,0,s*pi/2) // Doorways open onto the centre aisle.
  const wall=(x,z,w,d)=>{side.B(x,.16,z,w,3.35,d,stone);side.solid(x,z,w,d,3.5)}
  wall(0,-1.96,20,.18)
  for(const x of [-10,0,10])wall(x,0,.18,4)
  for(const sign of ends){
   const x=5*sign,wc=sign<0
   for(const edge of ends)wall(x+edge*2.94,2,4,.16)
   side.B(x,2.65,2,1.88,.88,.16)
   plaque(side,wc?(s>0?1:0):2,x,2.8,2.1)
   side.B(x-.89,.16,1.21,.1,2.47,1.55,steel)
   side.solid(x-.89,1.21,.1,1.55,2.63)
   side.B(x,3.45,0,2,.04,.38,chalk,31)
   if(wc){
    for(const i of [-3,-1.5,0]){
     side.B(x+i,.17,-1,.09,2.13,1.77,steel)
     side.B(x+i+.72,.25,-.11,1.32,1.96,.07,0x598499)
    }
    side.solid(x-.8,-1,4.5,1.8,2.3)
    side.B(x+3,.87,-1.48,2.88,.19,.74)
    side.face(x+3,1.27,-1.84,2.84,1.14,0x8ba7ba)
    side.solid(x+3,-1.48,2.88,.74,1.06)
    for(const i of [2.35,3.65])side.B(x+i,1.06,-1.71,.09,.21,.24,aluminium)
   }else{
    side.B(x,.16,-1.28,7,.46,.72,0xb77847)
    side.solid(x,-1.28,7,.72,.62)
   }
  }
  // Water station at each end of the rooms.
  const cooler=sub(s*4,10.57*s,s>0?0:pi)
  cooler.B(0,.16,0,1.46,1.52,.78,aluminium)
  cooler.solid(0,0,1.46,.78,1.68)
  cooler.face(0,.87,.4,1.41,.61,steel)
  cooler.B(0,.87,.53,1.47,.08,.36)
  for(const x of [-.4,0,.4])cooler.B(x,1.23,.48,.08,.14,.19,0x5abfe9)
  plaque(cooler,3,0,1.95,-.48)
 }
 for(let z=-32;z<=32;z+=8)B(0,3.46,z,1.8,.055,.29,chalk,31)
}
function grandstand(lib){
 const k=kit(lib,gallery),{B,floor,Q,sub,solid}=k
 lib.roofs.push({frame:gallery,w:15,d:74,h:10.3})
 concourse(k)
 B(0,3.51,0,14,.25,72,stone)
 floor(0,0,3.2,64.8,top,stone)
 for(const s of ends){
  const end=sub(0,half*s,s>0?0:pi)
  // A central flight reaches the ridge. Side aisles stay open underneath.
  end.solid(0,stairRun/2,2.9,stairRun,deck)
  for(let i=0;i<30;i++){
   const z=stairRun-i*.36,y=base+i*.18
   end.face(0,y,z,3,.18,stone)
   end.floor(0,z-.18,3,.36,y+.18,chalk)
  }
  for(const side of ends){
   const x=side*1.5
   end.Q([x,.1,0],[x,.1,stairRun],[x,.34,stairRun],[x,deck,0],stone)
   end.Q([x,deck,0],[x,deck,-3.6],[x,top,-3.6],[x,deck+.18,0],stone)
   end.rod([x,top+.91,-3.6],[x,1.25,stairRun],.068,steel)
   for(let i=-2;i<=4;i++)end.B(x,deck-i*.9,i*1.8,.064,1.09,.064,steel)
   end.solid(x,stairRun/2,.08,stairRun,deck)
   // Raking end rails follow the steps down to the pitch-side walkway.
   end.rod([x,top+1,-.07],[side*6.15,deck+1,-.07],.07,steel)
   end.B(side*4,4.66,-.07,.065,1.01,.065,steel)
  }
  for(let i=0;i<10;i++){
   const x=s*(6-.44*i),y=deck+i*.18
   // Exposed stair nosings between the larger seating blocks.
   for(const [z,d] of [[-32.5,7],[0,2],[32.5,7]]){
    floor(x-s*.22,z,.44,d,y+.18,stone)
    Q([x,y,z-d/2],[x,y+.18,z-d/2],[x,y+.18,z+d/2],[x,y,z+d/2],chalk)
   }
   for(const v of [-36,-29,-1,1,29,36]){
    const h=Math.abs(v)===36?y+.18:deck+(1+Math.floor(i/2))*.36
    const low=Math.abs(v)===36?deck:y+.18
    if(h>low)k.face(x-s*.22,low,v,.44,h-low,stone)
   }
  }
  for(const z of [-15,15])for(let i=0;i<5;i++){
   const x=s*(6-.88*i),y=deck+i*.36
   floor(x-s*.44,z,.88,28,y+.36,stone)
   floor(x-s*.29,z,.49,27.96,y+.37,s<0?0x287460:0x2a6285)
   Q([x,y,z-14],[x,y+.36,z-14],[x,y+.36,z+14],[x,y,z+14],chalk)
  }
  for(const z of [-34,-24,-14,14,24,34]){
   B(6.65*s,.13,z,.35,3.39,.36,stone)
   solid(6.65*s,z,.35,.36,3.51)
  }
  // Slender eave posts, rails and a folded sheet roof.
  for(let z=-36;z<=36;z+=12){
   B(s*6.88,deck,z,.14,5.46,.14,steel)
   k.rod([s*6.88,7.68,z],[s*4.45,9.38,z],.12,steel)
   k.rod([0,10,z],[s*7.6,9.01,z],.16,steel)
  }
  for(let z=-36;z<=36;z+=4)k.sub(6.84*s,z,pi/2).face(0,deck,0,.065,1.07,steel)
  for(const y of [4.24,4.79])B(6.84*s,y,0,.076,.07,72,steel)
  Q([0,10.23,-37],[s*7.8,9.22,-37],[s*7.8,9.22,37],[0,10.23,37],0xd5e0e4,0,.95)
  B(7.8*s,8.95,0,.12,.29,74,steel)
  for(let z=-36;z<=36;z+=3)k.rod([0,10.23,z],[s*7.8,9.22,z],.045,aluminium)
 }
}
export function athletics(lib){
 runningTrack(lib)
 pitch(lib,football,true)
 pitch(lib,hockey,false)
 lib.lod(520)
 grandstand(lib)
 lib.lod()
}
