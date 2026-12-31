import {downlight,chalk,aluminium,iron} from './fittings.js'
const blue=0x224da0,white=0xffffff,teal=0x178174,red=0xd82222,half=Math.PI/2
const pair=[-1,1]
function stock(k,w,tall=true,kind=0){
 const {B,face,solid}=k
 const n=tall?5:3,len=Math.ceil(w/2.35)
 B(0,.51,0,w,.19,.51,blue)
 B(0,.68,-.224,w,.37*n,.06)
 solid(0,0,w,.52,2.6)
 for(let i=0;i<n;i++){
  const y=.68+i*.37,sy=80+62*((i+kind)%5)
  B(0,y,0,w,.039,.52)
  face(0,y,.263,w,.034,blue)
  for(let j=0;j<len;j++){
   const u=(j%2)*184
   face(w*((j+.5)/len-.5),y+.04,.166+j%2*.025,w/len,.33,0xd2d2d2,58,[u,sy,u+326,sy+62],1.12)
  }
 }
 for(const s of pair)B(s*(w/2-.022),.53,0,.043,.16+.37*n,.51)
}
function cooler(k,c){
 const {B,face,solid}=k
 B(0,.51,0,1.03,2.19,.64,c);solid(0,0,1.07,.77,2.8)
 for(let i=0;i<4;i++){
  const y=.74+.42*i
  face(0,y,.332,.89,.42,white,58,[i*96,328,i*96+202,390],1.32)
  B(0,y,.374,.92,.03,.101)
 }
 for(const s of pair)B(s*.46,.73,.41,.025,1.67,.02,0xfffefe,31)
 face(0,.75,.43,.88,1.66,0xa4dcf8,54)
 B(.38,1.22,.47,.034,.58,.045,iron)
 face(0,2.44,.33,.91,.205,c===red?red:0xadf0ff,31)
 for(let i=-3;i<=3;i++)face(0,.627+.019*i,.33,.78,.01,iron)
}
function produce(k){
 const {B,C,face,solid,lib}=k
 const green=0x0e7952
 B(0,.5,-.32,3.5,2.49,.12,green);B(0,2.96,.12,3.57,.1,1.08,green)
 solid(0,.05,3.5,.94,3)
 for(let i=0;i<3;i++){
  const y=.66+.615*i
  B(0,y,.09,3.49,.087,.72,green);face(0,y+.02,.46,3.49,.056,chalk)
  for(let j=-2;j<=2;j++){
   const x=j*.68
   B(x,y+.087,.1,.65,.135,.62,blue)
   face(x,y+.17,.419,.64,.024,0x6499e4)
   const color=[0xb22618,0xf49811,0xe1c536,0x81a72c,0xa22f25][(i+j+3)%5]
   for(let m=0;m<8;m++){
    const X=x+(m%4-1.5)*.14,Z=.25-.21*Math.floor(m/4),Y=y+.214+(m%3)*.014
    lib.band(...k.at(X,Z),.075,.052,Y,Y+.069,color,0,7)
    C(X,Y+.067,Z,.052,.011,color,7)
   }
  }
 }
 for(const x of [-1.65,0,1.65])for(let j=0;j<10;j++)C(x,2.87-j*.115,.55,.049,.073,j%2?0xffc105:0xef8703,6)
}
function interior(k){
 const {lib,B,floor,face,solid,sub,C}=k
 lib.interior(true);lib.lod(86)
 for(let i=0;i<39;i++){
  const x=-4.75+i*.25
  floor(x,-8.82,.249,17.53,.509,[0x9f9392,0xa79997,0xa49594,0xb1a49f][i%4],49,1,6)
  for(let j=0;j<5;j++)floor(x,-1-i%3-3.42*j,.25,.009,.512,0x876144)
 }
 for(const s of pair){
  stock(sub(s*4.61,-8,s*half),7.8,true,s+1)
  stock(sub(s*4.61,-14.49,s*half),4.86,true,2)
 }
 stock(sub(.55,-17.4,0),8.2)
 stock(sub(2.66,-6.65,0),3.24)
 stock(sub(2.66,-7.18,Math.PI),3.24,true,3)
 for(const s of pair)stock(sub(.29*s,-11.91,-s*half),4.63,false,s+2)
 stock(sub(0,-9.32,0),1.22,false,2)
 stock(sub(2.56,-.58,Math.PI),1.95,false)
 // Service island, freezer, register and coolers along the left-hand wall.
 B(-3.02,.51,-2.1,3.29,1.01,.83);face(-3.02,.62,-1.676,2.45,.8,blue)
 B(-3.02,1.5,-2.1,3.33,.062,.86,iron);solid(-3.02,-2.1,3.3,.86,1.65)
 B(-2.27,1.54,-2.1,.11,.21,.1,iron);B(-2.27,1.69,-2.1,.62,.37,.08,iron)
 B(-2.94,1.56,-2.1,.43,.2,.39,iron);B(-1.83,1.57,-1.87,.2,.29,.025)
 B(-1.96,.51,-3.44,1.14,.89,1.56,red);B(-1.96,1.4,-3.44,1.19,.08,1.62)
 B(-1.96,1.48,-3.44,1.04,.02,1.5,0x879baa);solid(-1.96,-3.44,1.18,1.62,1.54)
 for(let i=0;i<3;i++)cooler(sub(-4.25+i*1.12,-6.31,0),i===2?red:chalk)
 B(-.66,3.28,-6.24,.065,.64,.081,iron);B(-.66,2.67,-6.24,1.03,.63,.11,iron);face(-.66,2.71,-6.17,.92,.55,white,58,[398,434,512,512])
 for(let i=0;i<4;i++){
  const x=2.41+i%2*.6,z=-10.7-Math.floor(i/2)*.65
  B(x,.51,z,.59,.42,.63,0xc2936e)
  for(let j=0;j<=i+1;j++)C(x,.93+.09*j,z,.195+j*.015,.18,[0xe05576,0x21bcc5,blue,0xf27d26][(i+j)%4],10)
 }
 solid(2.71,-11,1.2,1.35,1.5)
 floor(0,-9,9.87,17.95,3.91,0xbcbdbd)
 for(let i=-2;i<=2;i++)for(let j=0;j<9;j++){
  const z=-1-j*1.93
  if(!i&&j%3===1){
   B(0,3.81,z,1,.09,1);B(0,3.795,z,.85,.017,.85,0x565e63);B(0,3.78,z,.72,.02,.72)
  }else downlight(k,i*2,3.856,z,.121)
 }
 lib.interior(false);lib.lod()
}
export function market(k){
 const {B,sub,C,lib,site,solid,face,floor,rod,plant}=k
 lib.roofs.push({frame:sub(4.6,-9,0).site,w:19.5,d:18,h:7.7},{frame:sub(0,1.5,0).site,w:10,d:3,h:4.2})
 lib.obstacles.push([...site.at(4,-7),26,26])
 B(4.65,0,-7.45,19.5,.49,21.1)
 floor(4.65,-7.45,19.5,21.1,.5,0xddd7cb,4,6,7)
 for(let i=0;i<3;i++){
  const y=.404-.092*i
  B(4.65,0,3.29+.38*i,19.5,y,.38)
  floor(4.65,3.29+.38*i,19.5,.38,y+.007,0x393b3c)
 }
 for(const z of [.77,2.34])floor(4.65,z,19.5,.175,.512,0xae6353,4)
 B(0,3.92,-9,10,3.61,18)
 B(0,3.72,0,2.51,.2,.21,aluminium)
 B(0,3.64,.14,.36,.114,.146,iron)
 B(0,7.53,-9,10.18,.19,18.18)
 B(0,.49,-17.88,10,3.44,.2);solid(0,-17.88,10,.2,7.7)
 B(9.7,.49,-9,9.38,7.06,18)
 solid(9.7,-9,9.35,18,7.56)
 // Recessed service entrances alongside the main storefront.
 for(let j=0;j<2;j++){
  const x=7.25+j*4.64
  B(x,.5,.046,2.66,2.78,.098,iron)
  face(x,.55,.105,2.47,2.63,0x345162,2)
  for(const s of pair){
   B(x+s*.62,.54,.13,.06,2.65,.08)
   B(x+s*.098,1.43,.22,.034,.64,.047,aluminium)
  }
  face(x,3.21,.08,3.33,.53,white,58,[256,j*39,512,(j+1)*39])
  if(j)B(x+1.69,.5,.4,.56,1.24,.47,red)
 }
 for(let i=-2;i<7;i++){
  const x=i*2.02
  B(x,4.72,.034,1.33,1.81,.19,aluminium)
  face(x,4.81,.14,1.18,1.62,0x435466)
  B(x,4.8,.167,.064,1.63,.044)
  for(let j=0;j<8;j++)face(x,4.93+.196*j,.177,1.19,.023,aluminium)
 }
 for(const s of pair){
  B(4.94*s,.49,-9,.14,3.43,18);solid(4.94*s,-9,.14,18,7.7)
  const side=sub(s*5.02,-9,-s*half)
  for(let j=-3;j<=3;j++){
   side.face(j*2.3,4.66,0,1.38,1.71,aluminium)
   side.face(j*2.3,4.74,.02,1.23,1.55,0x3c5563)
   side.face(j*2.3,4.73,.038,.044,1.58,chalk)
   for(let i=1;i<8;i++)side.face(j*2.3,4.72+i*.19,.047,1.28,.025,aluminium)
  }
  const x=3.1*s
  face(x,.53,0,3.75,3.3,0x9ac6ca,54)
  solid(x,0,3.72,.08,3.93)
  for(const y of [1.15,1.43,2.29])face(x,y,.025,3.74,.029,0xe0f0e9)
  B(x,3.75,.035,3.69,.17,.15,iron)
  B(3.28*s,.5,.01,.047,3.29,.088,aluminium)
  face(s*2.11,1.43,.042,.49,.7,white,58,[0,392,92,512])
  lib.doorLeaf(site,s,()=>{
   B(.018*s,.53,.099,.027,3.15,.021,aluminium)
   face(.62*s,.5,.097,1.24,3.21,0xa7ced3,54)
   B(.113*s,1.38,.15,.039,.66,.05,aluminium)
   B(.62*s,.5,.097,1.24,.042,.07,aluminium)
   for(const y of [1.15,1.43,2.29])face(.62*s,y,.106,1.24,.029,0xe0efec)
  })
  B(s*4.38,.5,2.64,4.68,.54,.87);B(s*4.38,1.04,2.64,4.72,.07,.9,iron)
  solid(s*4.38,2.64,4.68,.89,1.4)
  for(let i=0;i<8;i++)lib.tree(...site.at(s*(2.37+i*.57),2.64),.83,12,1.55,1.07)
  rod([4.5*s,4.1,2.84],[4.5*s,5.15,.01],.033)
 }
 // Rounded returns, suspended panel canopy and wraparound display window.
 for(let i=0;i<10;i++){
  const angle=half*(i+.5)/10
  const arc=sub(4.94+1.24*Math.sin(angle),-1.26+1.24*Math.cos(angle),-angle)
  arc.face(0,.5,0,.2,6.96,chalk,0,undefined,.94-.32*Math.sin(angle))
 }
 B(4.55,3.91,1.21,19.72,.28,2.58)
 for(let i=-3;i<=3;i++)B(i*1.45,3.87,2.69,1.439,.33,.58,i%2?teal:chalk)
 B(-3.76,3.48,.65,2.52,.42,1.33)
 face(-3.75,.5,1.3,2.46,2.98,0x8fbbb9,54)
 sub(-2.53,.65,-half).face(0,.5,0,1.31,2.98,0x93cac9,54)
 solid(-3.75,.65,2.46,1.32,3.6)
 face(-3.75,2.52,1.34,2.17,.72,white,58,[0,0,256,78],1.15)
 floor(0,.69,2.34,1.17,.519,0x32774f)
 for(const s of pair)for(const j of pair)B(3.96+s*.64,.5,.55+j*.25,.04,2.17,.04,iron)
 for(let i=0;i<6;i++)B(3.96,.63+i*.402,.55,1.31,.044,.54,0x48545b)
 solid(3.96,.55,1.33,.59,2.7)
 plant(1.73,.5,.5,.88)
 produce(sub(-5.32,-2.42,half))
 floor(-5.94,-2.42,1.88,4.63,.155,0xe8dac4,4)
 interior(k)
}
