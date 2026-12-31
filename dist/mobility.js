import {frame} from './layout.js'
import {aluminium,iron} from './fittings.js'

const {sin,cos,PI,abs,hypot,min,max}=Math
const pair=[-1,1],rubber=0x181d23,leather=0x3a3734,glass=0x90bdd2,chrome=0xb5c4c7
// Build the enclosure around an open portal rather than drawing over a solid box.
export function shaft(k,y,width,height,depth,w,h,color){
 const margin=(width-w)/2
 for(const s of pair)k.B(s*(w+margin)/2,y,-depth/2,margin,height,depth,color)
 k.B(0,y+h,-depth/2,w,height-h,depth,color)
 k.face(0,y,-depth,w,h,color)
}
// Register the actual landing of each shaft, including non-uniform hostel levels.
export function liftDoors(k,y,w,h,place,pod=-1){
 const {lib,site,face}=k
 let bank=lib.elevators.find(b=>b.site.x===site.x&&b.site.z===site.z)
 if(!bank){
  bank={site,place,pod,stops:[],key:'lift'+lib.elevators.length}
  lib.elevators.push(bank)
 }
 const depth=place===3?.58:place===1?1.31:place===24?1.35:1.64
 const stop={bank,depth,y:y+lib.base(),n:bank.stops.length,w,panels:[],open:0}
 bank.stops.push(stop)
 // Recessed steel liner, mirror, handrail and call switch.
 face(0,y,-depth,w,h,0x9ca5a9,52)
 face(0,y+h*.46,.012-depth,w*.8,h*.41,iron)
 face(0,y+h*.48,.018-depth,w*.76,h*.37,0x637987)
 k.floor(0,-depth/2,w,depth,y+.021,0x747c80,46)
 k.floor(0,-depth/2,w,depth,y+h-.01,0xc4c7c9)
 k.floor(0,-depth/2,w*.7,depth*.63,y+h-.025,0xfff7d3,31)
 k.B(0,y+.91,.088-depth,w*.92,.052,.054,chrome)
 for(const s of pair){
  const side=k.sub(s*w*.5,0,-s*PI/2)
  side.face(s*depth/2,y,-.014,depth,h,0xc6c8cb,52)
  side.B(s*depth/2,y+.91,-.071,depth*.78,.05,.048,chrome)
  face(s*(w/2+.046),y,.03,.094,h,iron)
  const part=lib.record(bank,()=>{
   face(s*w*.25,y,.087,w*.5,h,0x263844)
   face(s*w*.25,y+.012,.09,w*.5-.019,h-.024,0xffffff,52,s<0?[0,0,256,512]:[256,0,512,512])
  })
  stop.panels.push({...part,s})
 }
 face(0,y+h,.03,w+.18,.078,iron)
 if(place===3){
  face(w/2+.163,y+1,.116,.124,.34,iron)
  face(w/2+.163,y+1.14,.119,.076,.076,0xffc451,31)
 }
}
export function openDoors(stop,amount){
 const {bank:{site},w}=stop
 stop.open=amount
 for(const {s,source,write} of stop.panels){
  for(let i=0;i<source.length;i+=20)for(let j=i;j<i+15;j+=5){
   const x=source[j],z=source[j+2]
   const shift=amount*(s*w*.497-((x-site.x)*site.c+(z-site.z)*site.s))
   write(j,x+site.c*shift,source[j+1],z+site.s*shift)
  }
 }
}

// Local +Z is the bonnet. Each moving part uses the same closed, parked pose.
export function car(k,tint){
 const {B,Q,face,sub,lib,site}=k
 const car={key:'car'+lib.cars.length,pose:site,y:0,speed:0,steer:0,roll:0,door:0,parts:[]}
 lib.cars.push(car)
 function part(kind,draw,x=0,z=0){
  const data=lib.record(car,draw),f=data.source
  for(let i=0;i<f.length;i+=20)for(let j=i;j<i+15;j+=5){
   const [u,v]=site.inverse(f[j],f[j+2])
   f[j]=u;f[j+2]=v
  }
  car.parts.push({...data,kind,x,z})
 }
 part('body',()=>{
  B(0,.335,0,1.77,.155,4.04,rubber)
  B(0,.456,0,1.8,.08,3.99,tint)
  B(0,.53,1.625,1.79,.448,.88,tint)
  B(0,.53,-1.74,1.79,.475,.65,tint)
  B(0,.53,-.12,1.65,.038,2.7,0x25262b)
  B(0,1.62,-.25,1.42,.071,1.73,tint)
  B(0,1.595,-.25,1.4,.025,1.71,0xbdb5a6)
  Q([-.89,.97,1.35],[.89,.97,1.35],[.71,1.62,.62],[-.71,1.62,.62],glass,54)
  Q([-.89,1,-1.65],[.89,1,-1.65],[.71,1.62,-1.115],[-.71,1.62,-1.115],glass,54)
  for(const s of pair){
   const a=s*.894,b=s*.71
   Q([a,1,-1.65],[a,.98,-.37],[b,1.62,-.37],[b,1.62,-1.115],glass,54)
   Q([a,1,-1.65],[b,1.62,-1.115],[b,1.62,-.92],[a,1,-1.44],tint)
   Q([a,.97,1.35],[b,1.62,.62],[b,1.62,.52],[a,.97,1.21],tint)
   Q([a,.97,-.45],[a,.97,-.32],[b,1.62,-.32],[b,1.62,-.45],rubber)
   B(s*.87,.487,-1.008,.062,.51,1.33,tint)
   B(s*.91,.858,-1.28,.026,.04,.21,chrome)
   B(s*.87,.49,1.32,.062,.49,.29,tint)
   B(s*.86,.41,0,.082,.056,2.19,iron)
   B(s*.585,.73,2.067,.511,.146,.046,0xeffaff)
   B(s*.585,.725,2.092,.415,.034,.016,0xfff7df,31)
   B(s*.628,.764,-2.076,.48,.134,.066,0xb02520)
   B(s*.628,.843,-2.078,.48,.039,.066,0xed9233)
   // Seat bolsters, headrests, rear bench and stitched shoulder piping.
   for(const z of [-1.05,-.06]){
    B(s*.414,.57,z,.68,.149,.61,leather)
    B(s*.414,.67,z-.31,.65,.52,.129,leather)
    B(s*.414,.75,z-.241,.51,.38,.025,0x564f49)
    B(s*.414,1.21,z-.32,.32,.19,.14,leather)
    for(const t of pair)B(s*.414+t*.115,1.17,z-.32,.02,.08,.028,chrome)
   }
  }
  // Grille, bumper, centre console, shifter and dashboard.
  face(0,.49,2.081,.68,.4,rubber)
  for(let j=0;j<4;j++)face(0,.52+j*.085,2.09,.66,.014,aluminium)
  for(const s of pair)B(0,.487,2.103*s,.44,.12,.023,0xf7f2dd)
  B(0,.74,.96,1.685,.27,.52,0x242933)
  B(0,.855,.691,1.61,.027,.037,0xa68361)
  B(0,.546,.36,.245,.226,.73,rubber)
  B(0,.75,.248,.05,.16,.053,chrome)
  B(0,.88,.248,.084,.07,.089,iron)
  B(0,1.02,1.002,.415,.21,.048,rubber)
  const dash=sub(0,0,PI)
  dash.face(0,1.039,-.976,.373,.167,0x2b667d,31)
  for(let j=0;j<3;j++)dash.face(-.049,1.071+j*.047,-.973,.22-j*.046,.009,0x97cfcc,31)
  B(-.414,.937,.715,.44,.174,.053,rubber)
  for(const t of pair)dash.face(.414+t*.096,.995,-.684,.124,.061,0x64cfd4,31)
  B(0,1.474,.743,.239,.074,.044,iron)
  dash.face(0,1.481,-.718,.216,.06,aluminium)
  B(0,1.53,.743,.021,.098,.026,iron)
 })
 for(const s of pair)part(s===-1?'door':'fixed',()=>{
  const a=s*.891,b=s*.71
  Q([a,.964,-.356],[a,.964,1.235],[b,1.62,.545],[b,1.62,-.356],glass,54)
  B(s*.866,.485,.435,.076,.497,1.563,tint)
  B(s*.916,.855,-.105,.033,.04,.215,chrome)
  B(s*.818,.73,.42,.031,.191,1.5,leather)
  B(s*.799,.857,.23,.043,.032,.26,chrome)
  B(s*.868,.955,.435,.093,.041,1.574,rubber)
  B(s*.959,1.052,1.056,.217,.112,.164,tint)
  B(s*.979,1.054,.966,.174,.09,.023,aluminium,2)
 },s*.88,1.217)
 part('steering',()=>{
  const point=(j,r)=>[-.414+r*cos(PI*j/12),1.017+r*sin(PI*j/12),.47+.044*sin(PI*j/12)]
  for(let j=0;j<24;j++)Q(point(j,.194),point(j+1,.194),point(j+1,.166),point(j,.166),0x545a62)
  for(const j of [0,12,18])Q(point(j-.55,.18),point(j+.55,.18),point(j+2,.046),point(j-2,.046),aluminium)
  B(-.414,.963,.446,.142,.107,.071,rubber)
  B(-.414,1,.406,.049,.031,.01,chrome)
 })
 for(const s of pair)for(const t of pair){
  const x=s*.85,z=t*1.365,wheel=sub(x,z,-s*PI/2)
  part('wheel',()=>{
   const p=(n,offset,r=.343)=>[cos(n*PI/8)*r,.501+sin(n*PI/8)*r,offset]
   for(let j=0;j<16;j++){
    wheel.Q(p(j,-.124),p(j+1,-.124),p(j+1,.126),p(j,.126),rubber)
    wheel.Q(p(j,.126),p(j+1,.126),p(j+1,.126,.216),p(j,.126,.216),rubber)
    wheel.Q(p(j,.127,.216),p(j+1,.127,.216),p(j+1,.127,.187),p(j,.127,.187),chrome)
    wheel.Q(p(j,.128,.188),p(j+1,.128,.188),p(j+1,.128,.062),p(j,.128,.062),j%2?iron:aluminium)
   }
   wheel.face(0,.435,.132,.132,.132,aluminium)
  },x,z)
 }
}

export function moveCar(car){
 const {pose,steer,roll,door}=car
 for(const part of car.parts){
  const {source:f,kind,x,z,write}=part
  const angle=kind==='door'?-door:kind==='wheel'&&z>0?steer:0
  const a=cos(angle),b=sin(angle),r=kind==='steering'?-steer*3:roll,c=cos(r),s=sin(r)
  for(let i=0;i<f.length;i+=20)for(let j=i;j<i+15;j+=5){
   let u=f[j]-x,v=f[j+2]-z,y=f[j+1]
   if(kind==='wheel'){
    const h=y-.501
    y=.501+h*c-v*s;v=h*s+v*c
   }else if(kind==='steering'){
    const t=u+.414,h=y-1.017
    u=t*c-h*s-.414;y=1.017+t*s+h*c
    v=.47+(y-1.017)*.244+(f[j+2]-.47-(f[j+1]-1.017)*.244)
   }
   const X=x+a*u-b*v,Z=z+b*u+a*v
   write(j,pose.x+pose.c*X-pose.s*Z,y+car.y,pose.z+pose.s*X+pose.c*Z)
  }
 }
}

// Oriented rectangle intersection, tested on both vehicles' or walls' axes.
export function overlaps(p,x,z,c,s,w,d){
 const dx=x-p.x,dz=z-p.z
 const a=abs(p.c*c+p.s*s),b=abs(p.c*s-p.s*c)
 return abs(dx*p.c+dz*p.s)<.99+w*a+d*b&&abs(dz*p.c-dx*p.s)<2.13+w*b+d*a&&
  abs(dx*c+dz*s)<w+.99*a+2.13*b&&abs(dz*c-dx*s)<d+.99*b+2.13*a
}
export function drive(car,throttle,turn,brake,dt,world){
 const old=car.speed
 const decel=brake?12:throttle*old<0?7:2.6
 const coast=Math.sign(old)*max(0,abs(old)-decel*dt)||0
 car.speed=brake||!throttle||throttle*old<0?coast:max(-4,min(12,old+throttle*4.6*dt))
 const target=turn*.56/(1+abs(car.speed)*.068)
 const delta=max(-dt*2.4,min(dt*2.4,target-car.steer))
 car.steer+=delta
 const distance=car.speed*dt,steps=Math.ceil(abs(distance)/.16)
 for(let j=0;j<steps;j++){
  const ds=distance/steps,p=car.pose
  const angle=ds*Math.tan(car.steer)/2.73
  // Rotate about the rear axle and integrate the centre of the body.
  const a=p.a+angle
  const pose=frame(p.x-ds*sin(a-angle/2)+1.365*(p.s-sin(a)),p.z+ds*cos(a-angle/2)+1.365*(cos(a)-p.c),a)
  if(!world.fits(car,pose)){car.speed=0;break}
  car.pose=pose;car.roll+=ds/.343;car.y=world.ground(pose.x,pose.z)
 }
 return !!(old||distance||delta)
}

export function nearby(world,cam){
 let best=4.15,pick
 for(const bank of world.elevators){
  const {site}=bank
  if(abs(site.x-cam.x)>5||abs(site.z-cam.z)>5)continue
  const [u,v]=site.inverse(cam.x,cam.z),d=hypot(u,v)
  if(v<.18||abs(u)>1.75||d>=best)continue
  if((site.x-cam.x)*cos(cam.yaw)+(site.z-cam.z)*sin(cam.yaw)<-.12*d)continue
  const stop=bank.stops.find(stop=>abs(cam.y-stop.y-1.68)<.39)
  if(stop){pick=stop;best=d}
 }
 for(const car of world.cars){
  const {pose}=car
  if(abs(pose.x-cam.x)>5||abs(pose.z-cam.z)>5||abs(cam.y-car.y-1.84)>.48)continue
  const [u,v]=pose.inverse(cam.x,cam.z)
  const d=hypot(max(0,abs(u)-.95),max(0,abs(v)-2.1))
  if(d<min(best,1.95)){pick=car;best=d}
 }
 return pick
}
