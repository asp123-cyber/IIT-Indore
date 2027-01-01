import {downlight,iron,aluminium,chalk} from './fittings.js'
import {suiteY} from './suites.js'

const pair=[-1,1],sand=0xd2ba92,clay=0x963f26,lip=0x733524,stone=0x959392,black=0x242326
const pi=Math.PI
function bay(k,x,z,width,first=0){
 const {B,face}=k,base=suiteY(first),top=21.12
 for(const s of pair)B(x+s*(width/2+.135),base,z+.41,.27,top-base,.87,clay)
 for(let i=first;i<6;i++){
  const y=suiteY(i)
  B(x,y,z+.31,width,.165,.66,lip)
  face(x,y+.164,z+.02,width,suiteY(i+1)-y-.164,0xb49e84)
  face(x,y+.76,z+.04,width-.21,1.91,0xe7dfcf)
  face(x,y+.836,z+.053,width-.35,1.75,0x35434c)
  for(let j=1;j<10;j++)face(x,y+.83+j*.175,z+.065,width-.34,j===7?.071:.019,aluminium)
  for(const s of pair)face(x+s*width*.147,y+.83,z+.07,.049,1.76,chalk)
 }
 B(x,top-.21,z+.41,width,.21,.87,clay)
}
export function ajayFront(k,h){
 const {B,C,floor,solid,rod,Q,face,lib,sub,at}=k
 lib.roofs.push({frame:sub(0,1.66,0).site,w:9,d:3.5,h:4.91})
 lib.obstacles.push([...at(0,2.6),38,14])
 lib.lod()
 // The stair towers are set back from the common room, with narrow utility lights.
 B(0,4.22,.125,17.82,16.79,.25,sand)
 bay(k,0,.25,2.65,1)
 for(const s of pair){
  B(s*6.55,.1,.105,4.75,4.19,.43,sand)
  bay(k,s*6.55,.34,2.31)
  bay(k,s*3.56,.25,1.75,1)
  B(s*8.41,.18,.39,.68,21.08,.69,clay)
  B(s*11.05,.1,-4.47,4.3,20.89,5.37,sand)
  solid(s*11.05,-4.47,4.3,5.37,21)
  B(s*15.22,.1,-3.72,4.09,20.92,.29,sand)
  bay(k,s*15.22,-3.55,2.27)
  B(s*17.26,.15,-6.52,.23,20.91,6.1,clay)
  for(let n=0;n<6;n++)for(let j=0;j<2;j++){
   const x=(10.37+j*1.28)*s,y=suiteY(n)
   face(x,y+1.08,-1.75,.82,.91,chalk)
   face(x,y+1.14,-1.735,.7,.79,0x495258)
   face(x,y+1.54,-1.71,.7,.05,aluminium)
  }
  // Continuation around the side galleries.
  const wing=sub(s*17.29,-19.86,-s*pi/2)
  wing.B(0,.18,0,21.25,20.84,.11,sand)
  for(const x of [-7,0,7])bay(wing,x,.06,2.43)
  wing.solid(0,0,21.22,.12,21)
 }
 B(0,.1,1.36,9,.53,3.06,stone)
 floor(0,1.37,9,3,.64,0xe7dac4,4)
 B(0,3.89,1.54,9.4,.98,3.69,sand)
 B(0,3.82,1.54,9.16,.073,3.46,0x6d5136)
 for(let j=0;j<4;j++){
  const y=.52-.12*j
  B(0,.12,3.05+.4*j,6.16,y-.12,.401,sand)
  floor(0,3.05+.4*j,6.17,.4,y+.012,0xe0d6bd)
 }
 for(const s of pair){
  C(4.05*s,.62,2.49,.235,3.25,sand,16)
  solid(4.05*s,2.49,.48,.48,4)
  for(let i=0;i<4;i++){
   const y=.89+.25*i
   rod([s*3.11,y,2.88],[s*4.21,y,2.88],.035,iron)
   rod([s*3.11,y,2.88],[s*3.11,y-.49,4.53],.036,aluminium)
  }
  B(s*3.11,.13,4.53,.05,1.08,.05,iron)
  B(s*3.11,.58,2.88,.05,1.08,.05,iron)
 }
 Q([4.5,.64,.05],[12,.145,.05],[12,.145,2.5],[4.5,.64,2.5],stone)
 for(const z of [.06,2.5]){
  for(let i=0;i<4;i++)rod([4.5,.91+i*.23,z],[12,.415+i*.23,z],.036,aluminium)
  for(let j=0;j<=5;j++)B(4.51+j*1.49,.63-.098*j,z,.042,1.02,.042,iron)
  solid(8.25,z,7.5,.043,1.4)
 }
 lib.lod(205)
 floor(0,2.13,36,4.99,.144,0xe5dbcc,4,9,2)
 for(const s of pair){
  for(let i=0;i<20;i++){
   const x=s*(5.18+.56*i)
   B(x,.14,4.32,.558,.16,.23,i%2?black:chalk)
   if(s===1&&i>=10&&i<15)continue
   lib.tree(...at(x,3.69),.74,12,1.68,.175)
   if(i%5===0)lib.tree(...at(x,3.53),1.65,13,.86,.18)
  }
  for(const d of [5.74,15.78]){
   const x=s*d
   C(x,.15,4.09,.054,3.86,aluminium)
   C(x,3.96,4.09,.205,.092,0xf7efdc,10,31);C(x,4.05,4.09,.26,.055,iron,12)
  }
 }
 for(const x of [-9.7,-8.25])B(x,.145,4.51,.15,.54,.46,stone)
 B(-9,.65,4.46,2.09,.13,.54,0xb72c1e);B(-9,.77,4.23,2.09,.42,.09,0xba271c)
 solid(-9,4.45,2.11,.52,1.18)
 face(-3.49,2.66,.37,1.21,.21,chalk,37,[0,h.slot*64,512,h.slot*64+64])
 lib.lod()
}

// Local origin at the entrance. Keep the rear cross-gallery and court exit open.
export function ajayLobby(k){
 const {B,floor,solid,face,sub,lib,C,rod}=k
 lib.interior(true)
 B(0,.03,-6,17.8,.606,12,0xaba79f)
 B(0,3.91,-6,17.8,.32,12,0xb4b3ac)
 for(const s of pair){
  B(s*8.81,.63,-4.69,.18,3.31,9.38,0xbcb7ac)
  B(s*8.71,.63,-4.69,.05,1.2,9.38,stone)
  solid(s*8.81,-4.69,.18,9.38,4)
  B(s*1.54,.64,.18,.098,2.98,.22,iron)
  face(s*2.86,.7,.122,2.48,2.89,0x475154)
  for(const y of [.72,2.99,3.54])B(s*2.86,y,.15,2.58,.074,.074,aluminium)
  B(s*2.86,.72,.172,.074,2.84,.062,aluminium)
  for(const z of [0,-11.92]){
   B(s*5.21,.63,z,7.36,3.32,.166,0xbfb8aa);solid(s*5.21,z,7.36,.17,4)
   B(s*5.2,.64,z+(z===0?-.093:.093),7.31,1.07,.05,stone)
   B(s*1.48,.64,z,.084,2.81,.14,aluminium)
   const leaf=sub(s*1.47,z,s*(z===0?1:-1)*1.33)
   leaf.face(-s*.69,.65,0,1.38,2.4,0xb2d6dd,54)
   for(const y of [.65,3])leaf.B(-s*.69,y,0,1.37,.052,.055,aluminium)
   leaf.B(-s*1.35,.65,0,.056,2.4,.056,aluminium)
   leaf.B(-s*1.21,1.52,.059,.041,.57,.045,iron)
  }
 }
 for(const z of [0,-11.92]){
  B(0,3.05,z,3.11,.09,.13,aluminium)
  face(0,3.14,z,3,.55,0x92aab0,54)
  B(0,3.65,z,3.25,.32,.19)
 }
 lib.lod(85)
 for(let i=-7;i<=7;i++)floor(i*1.11,-6,.009,12,.642,stone)
 for(let i=1;i<11;i++)floor(0,-i*1.11,17.7,.009,.643,stone)
 for(const s of pair)floor(s*1.71,-6,.129,12,.648,0x495258)
 for(const z of [-2.1,-9.41])floor(0,z,17.6,.116,.648,0x495258)
 for(let i=0;i<5;i++){
  floor(-.23+i*.096,-6,.084,12,.65,0xc18c23)
  floor(1.5,-4.46+i*.096,3,.084,.65,0xc18c23)
 }
 for(const x of [-6,-2,2,6])for(const z of [-1.5,-4.5,-7.5,-10.5])downlight(k,x,3.86,z,.138)
 // Ground floor notices, information screen and trophy vitrine.
 B(4.65,1.92,-11.77,3.87,1.65,.1,aluminium)
 face(4.65,1.96,-11.707,3.78,1.56,chalk,58,[178,392,396,512])
 face(3.58,3.64,-11.81,.83,.27,chalk,58,[398,392,512,432])
 B(5.55,.64,-11.61,.98,2.27,.19,0xc9c8c4)
 face(5.55,1.22,-11.5,.91,1.63,chalk,58,[94,392,176,512])
 solid(5.55,-11.61,1,.3,3)
 for(const s of pair){
  const x=-3.35+.57*s
  B(x,.64,-11.76,1.13,2.38,.09,0xcac4b8)
  face(x,1.99,-11.7,.34,.52,0x425161)
  B(-3.35+s*.09,1.48,-11.65,.046,.3,.056,iron)
 }
 B(-2.01,.64,-8.4,.72,1.17,.74,stone)
 B(-2.01,1.8,-8.4,.86,.065,.84,0x724127)
 C(-2.01,1.86,-8.4,.156,.188,0x775142)
 C(-2.01,2.04,-8.4,.062,.35,0xc58e27)
 lib.band(...k.at(-2.01,-8.4),.07,.221,2.34,2.76,0xe2b041,0,16)
 for(const s of pair){
  rod([-2.01+s*.19,2.68,-8.4],[-2.01+s*.24,2.02,-8.31],.028,s>0?0x244b94:0xba2521)
  face(-2.01,1.86,-8.4+s*.317,.65,1.1,0x8ca8b6,54)
 }
 solid(-2.01,-8.4,.79,.83,3)
 // Reception and television lounge along the left wall.
 B(-4.36,.65,-2.13,2.42,.89,.88,0x604b39)
 B(-4.36,1.54,-2.13,2.53,.086,1.01,0x92725c)
 B(-4.65,1.62,-2.13,.14,.22,.13,iron);B(-4.65,1.75,-2.13,.69,.44,.061,black)
 solid(-4.36,-2.13,2.55,1,2)
 const lounge=sub(-8.59,-4.16,-pi/2)
 for(let j=0;j<17;j++)lounge.B(-1.44+j*.16,.77,.05,.16,2.86,.09,j%2?0x47322e:0x34282a)
 lounge.B(-2.22,.68,.39,1.27,2.09,.72,0x505154)
 lounge.B(-2.22,.71,.76,.018,2.03,.04,black)
 lounge.B(-2.15,1.51,.82,.052,.21,.046,black)
 lounge.B(-.4,.66,.51,1.47,.087,.58,black)
 for(const x of [-.99,.19])lounge.B(x,.7,.48,.063,1.32,.061,black)
 lounge.B(-.4,1.62,.54,1.92,1.11,.09,black)
 lounge.face(-.4,1.665,.6,1.83,1.02,chalk,58,[398,434,512,512])
 lounge.B(1.31,.66,.39,.97,1.97,.74,0x6e7273,52)
 lounge.B(1.31,1.92,.77,.95,.068,.053,black)
 lounge.B(3.19,.66,.47,1.21,2.12,.84,0x83ad2f)
 lounge.face(3.19,.72,.91,1.14,2.01,chalk,40,[0,0,256,512])
 lounge.solid(.45,.47,6.69,.89,2.77)
 // Wheelchair parked in the gap beside the fridge.
 for(const s of pair){
  const wheel=lounge.sub(2.18+s*.23,.53,pi/2)
  const p=(i,r)=>[r*Math.cos(i*pi/8),1.01+r*Math.sin(i*pi/8),0]
  for(let i=0;i<16;i++)wheel.Q(p(i,.35),p(i+1,.35),p(i+1,.293),p(i,.293),black)
  wheel.B(.19,.94,0,.05,.61,.048,black)
 }
 lounge.B(2.18,1.09,.5,.43,.055,.46,black);lounge.B(2.18,1.11,.29,.44,.43,.08,black)
 for(const x of [-4.67,6.71])for(let i=0;i<3;i++){
  const seat=sub(x,-4.07-i*1.08,x<0?pi/2:-pi/2)
  seat.B(0,.68,0,1.07,.45,.97,black)
  seat.B(0,1.11,.09,.95,.14,.68,0x343032)
  seat.B(0,1.08,-.36,1.07,.57,.26,black)
  for(const s of pair)seat.B(.473*s,1.1,.09,.12,.32,.81,black)
  seat.solid(0,0,1.05,.96,1.68)
 }
 B(-5.38,1.08,-3.18,.55,.07,.53,0x609cbb);B(-5.38,1.14,-2.95,.54,.43,.06,0x609cbb)
 for(const s of pair)for(const t of pair)B(-5.38+s*.22,.65,-3.18+t*.2,.036,.44,.036,aluminium)
 lib.interior(false);lib.lod()
}
