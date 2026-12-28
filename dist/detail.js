// V3 fittings use the same building-local frames, in metres, as the V2 solids.
// These are additive, deterministic meshes. No further calls to the tree RNG.
import {kit} from './fittings.js'
import {lrc,lrcSteps,lrcDeck} from './layout.js'
const ivory=0xfffcf2,pearl=0xe2e2d9,metal=0x445567,bronze=0x936348,ink=0x1e3443
const {PI,sin,cos,round}=Math
function balustrade(lib,L,x,y,z,w,h=1,spacing=.9){
 const {pt,block:B}=L
 B(x,y+h,z,w,.065,.076,metal)
 B(x,y+.16,z,w,.07,.06,metal)
 const n=Math.max(2,round(w/spacing))
 for(let i=0;i<=n;i++){
  const a=x-w*.5+w*i/n
  lib.quad(pt(a-.025,y,z),pt(a+.025,y,z),pt(a+.025,y+h,z),pt(a-.025,y+h,z),metal)
  lib.quad(pt(a,y,z-.025),pt(a,y,z+.025),pt(a,y+h,z+.025),pt(a,y+h,z-.025),metal)
 }
}
function stairs(lib,L,x,z,w,steps,direction=1){
 const {pt,block:B}=L
 for(let i=0;i<steps;i++){
  const y=.11+i*.11
  B(x,y,z-direction*i*.39,w,.113,.404,i%2?0xd2c6ad:0xe1d6bc)
  B(x,y+.1,z-direction*i*.39+direction*.185,w,.025,.046,0x9d9380)
 }
 for(const s of [-1,1]){
  let a=x+s*(w*.5-.16)
  lib.beam(pt(a,1.055,z),pt(a,1.055+.11*steps,z-direction*.39*steps),.055,metal)
  for(let i=0;i<=steps;i+=2)B(a,.15+.11*i,z-direction*.39*i,.055,.925,.055,metal)
 }
}
export function library(lib,L){
 const {pt,block:B,front}=L
 lib.lod(325)
 // Slim bronze and powder-coated mullions follow the elliptical glass wall.
 const curve=(a,y)=>pt(17.77*cos(a),y,12+12.78*sin(a))
 for(let j=0;j<=32;j++){
  let a=j*PI/32
  B(17.77*cos(a),.3,12+12.78*sin(a),.096,20.44,.105,metal)
  if(j<32)for(let y of [3.84,9.55,13.82,17.72]){
   lib.beam(curve(a,y),curve(a+PI/32,y),.074,metal)
  }
 }
 for(let s of [-1,1]){
  for(let i=0;i<6;i++){
   B(s*(18+i*2.27),.51,14.15,.096,15.47,.2,metal)
   B(s*(19+i*2.18),1.,-22.1,.128,20.49,.178,pearl)
  }
  B(s*9.12,.15,24.59,.54,3.72,.95,bronze)
  B(s*4.55,.62,24.97,8.8,3.03,.15,0xd6f6ff,2,.55,.33)
  for(let j=0;j<5;j++)B(s*(.07+2.18*j),.61,25.08,.11,3.21,.119,ink)
  for(let j=0;j<2;j++)B(s*(1.94+j*.34),1.39,25.21,.051,1.03,.065,pearl)
  B(s*4.53,3.33,25.14,8.99,.11,.18,ink)
  for(let j=0;j<2;j++){
   const x=s*(8.37-j*5.22)
   lib.beam(pt(x,1.02,28.26),pt(x,1.55,25.86),.061,metal)
   for(let n=0;n<3;n++)B(x,.19+n*.21,28.26-n*1.19,.062,.88,.066,metal)
  }
  // Rear entry returns and the narrow slots visible on the white towers.
  for(let j=0;j<4;j++){
   const x=s*(30.4-2.6*j)
   B(x,1,-22.125,1.34,20.7,.18,0xbad1db,2,.148,1.83)
   for(let y of [5,9.33,13.65,17.99])B(x,y,-22.27,1.38,.13,.12,pearl)
  }
 }
 B(0,3.62,25.76,18.97,.13,.92,0xb47f4f)
 for(let j=-11;j<=11;j++)B(j*.79,3.54,25.67,.1,.15,1.13,bronze)
 B(0,6.71,-24,19.35,2.29,.19,ivory)
 libraryForecourt(kit(lib,lrc))
 lib.lod()
}
// Road-side portico. The shelves sit against the glazing so people can
// pass between the benches and the racks without crossing the main stairs.
function libraryForecourt(k){
 const {B,C,face,rod,solid,sub,floor,lib}=k
 const {back,depth,count,rise,base,half,edge}=lrcSteps
 const y=lrcDeck,front=back+depth*count,sides=[-1,1]
 const stone=0xded9cc,brass=0xc29652
 B(0,.07,(back+20)/2,2*edge,y-.075,back-20,stone)
 floor(0,(back+20)/2,2*edge,back-20,y,0xeee9df,46,18,2.3)
 floor(0,28.87,16.2,3.78,.137,0xdad2be,4,8,2)
 for(let j=0;j<count;j++){
  const z=front-(j+.5)*depth,top=base+(j+1)*rise
  B(0,.075,z,2*half,top-.075,depth,j%2?0xd7cebd:stone)
  B(0,top-.02,z+depth/2,2*half,.019,.028,bronze)
 }
 for(const s of sides){
  const mid=s*(edge+half)/2
  B(mid,.07,(front+back)/2,edge-half,y-.075,front-back,stone)
  floor(mid,(front+back)/2,edge-half,front-back,y,0xeee9df,46,5,1.2)
  for(const x of [3.24,7.87]){
   const X=x*s
   rod([X,base+1.02,front+.03],[X,y+1.02,back-.03],.062,metal)
   for(let j=0;j<=count;j+=2)B(X,base+j*rise,front-j*depth,.054,1.05,.054,metal)
   solid(X,(front+back)/2,.075,front-back,1.89)
  }
  for(const x of [7,14]){
   solid(s*x,22,.91,.91,7.3)
   C(s*x,y,22,.52,.17,metal,16)
   C(s*x,y+.17,22,.49,.035,brass,16)
  }
  // Low stone edging along the drop at each outer corner.
  B(mid,y,front-.12,edge-half,.21,.24,stone)
  B(s*(edge-.12),y,23.4,.24,.21,6.7,stone)
  solid(mid,front-.12,edge-half,.24,y+.21)
  solid(s*(edge-.12),23.4,.24,6.7,y+.21)
  // Two solid timber runs form an L around each waiting area.
  timberSeat(sub(s*10.62,26.02,0),4.64,y)
  timberSeat(sub(s*13.28,25.21,PI/2),2.32,y)
  bagRack(sub(s*10.55,20.5,0),y,s)
 }
 // The cabinet is on the right as seen from the road, beyond the bag rack.
 const machine=sub(16.04,22.52,.38)
 machine.B(0,y,0,1.39,.12,1.02,ink)
 machine.B(0,y+.12,0,1.48,2.25,1.02,0x233746)
 for(const s of sides)machine.B(s*.704,y+.12,.519,.055,2.23,.046,0x88ad44)
 machine.face(0,y+.15,.521,1.38,2.18,ivory,40,[0,0,256,512])
 machine.B(0,y+2.33,.53,1.45,.055,.08,0xfff8ce,31)
 machine.B(-.19,y+.37,.538,.86,.075,.09,ink)
 machine.B(.497,y+1.36,.54,.21,.055,.05,metal)
 machine.solid(0,0,1.49,1.12,y+2.4)

 // Remove the centre post, keep a wide, open pair of glass doors and
 // recess the inner glazing behind a sheltered, unfurnished threshold.
 B(0,.07,17.75,10,y-.075,4.5,stone)
 floor(0,17.75,10,4.5,y,0xeee9df,46,5,2.25)
 // Open passage into the atrium. The transom closes the space above it.
 B(0,4.5,15.58,10,2.22,.12,0xbadbea,2,0,1,.22)
 for(const s of sides){
  B(s*4.18,y,15.58,1.64,3.72,.12,ink)
  solid(s*4.18,15.58,1.64,.12,4.5)
 }
 B(0,6.72,17.78,10,.58,4.56,pearl)
 B(0,5.08,20.03,10.12,2.2,.2,ivory,2,0,.98,.19)
 B(0,4.82,20.36,11.3,.3,2.42,ink)
 B(0,4.79,20.57,11.12,.07,1.92,0xce965c,49)
 B(0,4.84,21.6,11.26,.084,.08,brass)
 B(0,4.53,20.08,10.08,.31,.27,metal)
 for(let i=-20;i<=20;i++)B(i*.26,4.752,20.58,.035,.043,1.86,bronze)
 floor(0,20.07,4.92,.14,y+.009,brass)
 for(const s of sides){
  B(s*4.93,y,20,.17,3.99,.26,ink)
  B(s*4.82,y,20.15,.065,3.99,.06,brass)
  B(s*3.66,4.48,20.02,2.5,.075,.115,ink)
  B(s*3.66,3.72,20.02,2.5,.053,.115,metal)
  B(s*4.93,y,17.8,.15,5.95,4.44,pearl)
  B(s*3.66,y,20,2.51,.14,.16,metal)
  face(s*3.66,y+.13,20,2.49,3.62,0xc8e5eb,54)
  for(const dy of [1.12,1.22])face(s*3.66,y+dy,20.02,2.5,.044,pearl)
  B(s*2.42,y,20,.11,3.78,.18,ink)
  B(s*2.61,y+.88,20.14,.052,1.12,.07,brass)
  for(const h of [1,1.88])B(s*2.61,y+h,20.07,.055,.055,.15,brass)
  solid(s*3.7,20,2.64,.22,5)
  for(const x of [1.28,3.86]){
   B(s*x,4.73,21,.72,.036,.11,0xffedba,31)
   B(s*x,6.685,17.7,.19,.045,1.86,0xffedba,31)
   B(s*x,4.5,15.69,.09,2.22,.12,ink)
  }
 }
 lib.roofs.push({frame:lrc,w:64,d:48,h:23.2})
}

function timberSeat(k,w,y){
 const {B,solid}=k
 B(0,y,0,w-.07,.055,.61,0x453629)
 B(0,y+.055,0,w,.355,.68,0xbf7747,49,0,w/1.2,1)
 B(0,y+.41,0,w+.015,.059,.69,0xe8b176,49,0,w/1.2,1)
 for(const s of [-1,1]){
  for(let i=1;i<4;i++)B(0,y+.056+i*.088,s*.341,w,.007,.006,0x6a381f)
  B(0,y+.469,s*.115,w,.004,.008,0x7b492b)
 }
 solid(0,0,w,.69,y+.47)
}

function bagRack(k,y,s){
 const {B,solid,sub}=k,w=4.9,pitch=w/7
 B(0,y,-.26,w,2.18,.08,0x293b44)
 for(let j=0;j<=4;j++){
  B(0,y+.07+j*.52,0,w,.055,.64,0xb57e52,49)
  B(0,y+.06+j*.52,.326,w,.049,.032,metal)
 }
 for(let i=0;i<=7;i++)B(-w/2+i*pitch,y,0,.04,2.18,.67,metal)
 solid(0,0,w,.67,y+2.18)
 // A few occupied cubbies make the scale and depth of the rack clear.
 const colors=[0x376380,0xb25a39,0x59776a,0x765579,0x3c464c]
 for(let i=0;i<5;i++){
  const a=sub(s*(i-2)*pitch+.035*s*(i%2),.045,0),h=y+.13+((i*3+(s>0?2:0))%4)*.52
  a.B(0,h,0,.37,.32,.31,colors[i],50)
  a.B(0,h+.035,.16,.31,.17,.085,colors[i],50)
  a.face(0,h+.174,.205,.28,.012,pearl)
  a.B(0,h+.32,0,.16,.04,.065,ink)
  for(const side of [-1,1])a.face(side*.115,h+.23,.158,.031,.086,metal)
 }
}

export function tower(lib,L){
 const {block:B}=L
 lib.lod(380)
 for(let s of [-1,1]){
  let x=s*14.8
  for(let y of [17,28.35]){
   B(x,y,23.15,12.06,8.45,.43,0xc7e4ed,2,1,.75)
   for(let n=-2;n<=2;n++)B(x+n*2.1,y+.55,23.42,.079,7.61,.174,metal)
   B(x,y+4.24,23.47,12.65,.105,.126,metal)
   for(let j=0;j<19;j++)B(s*22.78,y+.23,-22.2+j*2.47,.23,8.15,.32,0xe9dfc9)
   for(let j=0;j<3;j++){
    B(s*9.44,y+j*3.94,20.02,1.72,.31,6.31,pearl)
    B(s*9.58,y+j*3.94+.29,21.18,1.6,.087,4.3,metal)
   }
  }
  // Vertical entrance reveals and horizontal understory frames.
  B(s*5.85,1.,16.27,1.22,36.74,.44,0xbad7e3,2,.165,3.17)
  B(s*5.15,0,16.45,.19,38.21,.75)
  for(let n=0;n<=8;n++)B(s*6.01,n*4.13,16.56,1.82,.105,.25,ink)
  for(let j=-9;j<=9;j++)B(s*21.69,.28,j*2.38,.14,16.37,.071,metal)
  for(let y of [2.4,6.5,10.7,14.88])B(s*21.71,y,0,.129,.088,45.86,metal)
  for(let j=0;j<12;j++)B(x-6+j*1.08,38.26,3,.28,.22,23,0x52636d)
 }
 for(let i=1;i<9;i++)balustrade(lib,L,0,i*4.13+.71,1.27,12.41,.99,.66)
 B(0,37.95,23.29,15.67,1.86,.16,ivory)
 B(0,16.41,23.23,15.46,.21,.28,0xb6ad96)
 for(let j=-2;j<=2;j++)B(j*2.28,.15,6,.115,7.49,.23,metal)
 B(0,.18,5.79,11.13,7.37,.22,ivory,2)
 stairs(lib,L,0,22,10.18,6)
 lib.lod()
}
export function residence(lib,L,W,D,floors,pm,dah){
 const {block:B,column}=L,h=floors*3.31
 const accent=pm?0xa94e3e:dah?0x9b6157:0x91614b
 lib.lod(263)
 for(const s of [-1,1]){
  const front=s*D*.5
  for(const end of [-1,1]){
   const w=W*.211,x=end*W*.13
   for(let j=1;j<floors;j++){
    if(s>0&&j===1)continue
    const y=.1+j*3.31
    B(x,y,front+s*.66,w,.177,1.17,pearl)
    B(x,y+.17,front+s*1.17,w,.38,.135,accent)
    balustrade(lib,L,x,y+.54,front+s*1.176,w,.59,.67)
    B(x,y+.17,front+s*.096,w*.93,2.39,.118,0xc7dde4,2,w/11,.21)
    for(let a of [-1,0,1])B(x+w*.41*a,y+.19,front+s*.64,.139,3.16,1.17,ivory)
   }
   // Side bays and red ceramic frames are distinct on the PM-AJAY block.
   const X=s*(W*.5+.24),z=end*(D*.5-6.13)
   const outer=pm?accent:ivory
   for(let i of [-1,1])B(X,0,z+i*2.74,1.27,h+.84,1.09,outer)
   for(let i=0;i<floors;i++){
    const y=i*3.31
    B(X,y+.3,z,.66,2.62,4.56,0xbfd3d8,2,.38,.25)
    B(X+s*.36,y+.36,z,.131,2.53,.102,ivory)
    B(X,y+2.92,z,1.45,.65,5.47,pm?accent:pearl)
    B(X+s*.51,y+.2,z,.63,.28,5.21,pm?accent:ivory)
   }
  }
  B(s*(W*.5+1.74),0,0,.22,h+2.25,7.15,pm?0xe6cbae:ivory)
  for(let m=-1;m<=1;m++)for(let i=0;i<floors;i++){
   let y=i*3.31
   B(s*(W*.5+1.9),y+.72,m*1.51,.179,2.15,1.04,0xc4deed,2,.092,.198)
   B(s*(W*.5+2),y+.66,m*1.51,.59,.145,1.36,pm?accent:pearl)
  }
  if(pm){
   for(let m of [-1,1]){
    B(s*(W*.5+1.94),0,m*3.06,.46,h+2.25,.89,accent)
    B(s*(W*.5+.41),0,m*9.77,.69,h+1.52,1.23,accent)
    for(let j=0;j<floors;j++)B(s*(W*.5+.51),j*3.31,m*7.16,.71,.85,4.71,accent)
   }
   B(s*(W*.5+1.96),h+.87,0,.43,.56,6.81,accent)
  }
  // Courtyard staircase landings and slim sunshades.
  for(let i=0;i<floors;i++){
   const y=.1+i*3.31,Z=s*(D*.5-12.51)
   if(s===1&&i===0)continue
   B(0,y,Z,8.32,.16,1.31,ivory)
   balustrade(lib,L,0,y+.16,Z-s*.6,8.32,.92,.85)
  }
  for(let j of [-1,1]){
   B(j*4.12,.11,s*(D*.5-12.56),.244,h,1.14,ivory)
   B(j*(W*.5-2),h+.96,s*(D*.5-6),.12,2.23,.12,metal)
  }
 }
 lib.lod()
}
export function pod(lib,L,w,d,h){
 const {block:B,column}=L
 lib.lod(337)
 for(let s of [-1,1]){
  for(let y of [4.12,12.39,20.66]){
   B(0,y-.09,s*(d*.5+.31),w-9,.16,1.08,0xc7c6bd)
   for(let j=-6;j<=6;j++)B(j*(w-9)/14,y,s*(d*.5+.37),.084,1.12,.097,metal)
   B(0,y+1.03,s*(d*.5+.29),w-9,.137,1.3,ivory)
  }
  for(let e of [-1,1]){
   for(let i=0;i<3;i++){
    const x=e*(w*.5-.89),z=s*(d*.5-.84)
    column(x,.19+i*8.38,z,1.21,7.53,ivory,12)
   }
   for(let j=0;j<5;j++)B(e*w*.324+j*.67,h+1,s*5.23,.43,1.01,2.64,0x687881)
  }
  B(0,h+.84,s*(d*.5-.14),w,.88,.24,ivory)
 }
 lib.lod()
}
export function bridge(lib,L,length,y){
 const {block:B,pt}=L
 lib.lod(285)
 for(let s of [-1,1])balustrade(lib,L,0,y+.32,s*1.07,length,1.07,.91)
 B(0,y+2.48,0,length,.074,1.75,0xe0d8b9)
 for(let s of [-1,1]){
  lib.quad(pt(-length/2,y+2.5,0),pt(length/2,y+2.5,0),pt(length/2,y+2.16,1.23*s),pt(-length/2,y+2.16,1.23*s),0xc6c7b9)
  for(let i=0;i<=length;i+=2.16){
   let x=i-length*.5
   B(x,y+.3,s*1.074,.065,1.89,.065,metal)
   lib.beam(pt(x,y+2.14,s*1.19),pt(x,y+2.5,0),.063,metal)
  }
 }
 lib.lod()
}
export function precinct(lib,local){
 // Colour-banded sunshade along the north side of the POD road.
 const {block:B}=local(375,-187.41,.039)
 const panel=[0x316dac,0x357f87,0xd4a837,0xe18132,0xbf4345]
 lib.lod(450)
 for(let j=-18;j<=18;j++){
  const c=panel[(j+18)%panel.length]
  B(j*3.78,.12,0,3.79,.061,2.84,0xddc9ae)
  B(j*3.78,3.31,0,3.73,.156,3.02,c)
  for(let s of [-1,1]){
   B(j*3.78,2.69,s*1.47,3.73,.683,.098,c)
   B(j*3.78-1.89,.13,s*1.18,.14,3.18,.15,pearl)
   B(j*3.78-1.89,2.65,s*1.48,.11,.78,.15,metal)
  }
 }
 lib.lod()
}
