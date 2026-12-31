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
export function car(k,tint,model=['sedan','sedan','suv','coupe','sedan'][k.lib.cars.length%5]){
 const {B,Q,face,sub,lib,site}=k
 const car={model,slip:0,dent:null,impact:0,stalled:false,parked:0,brakeLights:false,key:'car'+lib.cars.length,pose:site,y:0,speed:0,steer:0,roll:0,door:0,parts:[]}
 lib.cars.push(car)
 function part(kind,draw,x=0,z=0){
  const data=lib.record(car,draw),f=data.source
  for(let i=0;i<f.length;i+=20)for(let j=i;j<i+15;j+=5){
   const [u,v]=site.inverse(f[j],f[j+2])
   f[j]=u;f[j+2]=v
  }
  car.parts.push({...data,kind,x,z})
 }
 // Sections across the sill, wheel arches, belt line and bonnet. The front
 // and rear cuts leave a real opening for the hinged driver's door.
 const sport=model==='coupe',suv=model==='suv'
 const belt=suv?1.19:sport?.94:1.03,roof=suv?2.08:sport?1.52:1.72
 const back=suv?-1.81:sport?-1.39:-1.66,front=suv?1.01:1.26
 const topFront=suv?.79:sport?.28:.52,topBack=suv?-1.72:sport?-.79:-1.07
 const edge=suv?.835:sport?.67:.718,waist=suv?.915:.884
 const left=-.49,right=.96,tail=suv?-1.865:-2.09
 const paint=(a,b,c,d)=>Q(a,b,c,d,tint,0,.918)
 const strip=(a,b,col)=>{for(let i=1;i<a.length;i++)(col?Q:paint)(a[i-1],a[i],b[i],b[i-1],col)}
 function section(s,z){
  const dz=abs(z)-1.365
  const lip=.501+Math.sqrt(max(0,.39**2-dz*dz))
  const bottom=abs(dz)<=.39?lip:.383
  const over=z>0?max(0,(z-front)/(2.09-front)):max(0,(back-z)/(back-tail))
  const y=belt-over**2*(z<0?.042:sport?.249:suv?.077:.153)
  const x=waist-over**3*(suv?.032:.132)
  const w=x+.045+.034*Math.exp(-dz*dz*7)
  return [[s*(w-.048),bottom,z],[s*w,max(bottom+.008,y-.224),z],[s*(w+.004),y-.081,z],[s*x,y,z]]
 }
 function flank(s,zs){
  let prev
  for(const z of zs){
   const line=section(s,z)
   if(prev)strip(prev,line)
   prev=line
  }
 }
 const arch=[-.396,-.39,-.36,-.274,-.15,0,.15,.274,.36,.39,.396]
 const nose=[front,1.49,1.73,1.89,2,2.09],boot=[tail,(tail+back)*.5,back]
 const bow=(x,y,z,w)=>[x*w,y+(1-x*x)*.037,z]
 function deck(z){
  const [w,y]=section(1,z)[3]
  return [-1,-.74,-.45,0,.45,.74,1].map(t=>bow(t,y,z,w))
 }
 function rim(s,z,r,y,col){
  for(let i=0;i<16;i++){
   const p=(j,d)=>[s*.981,y+d*sin(j*PI/16),z+d*cos(j*PI/16)]
   Q(p(i,r),p(i+1,r),p(i+1,r-.038),p(i,r-.038),col)
  }
 }
 function disc(x,y,z,r,inner,col,tex=0){
  const p=(i,d)=>[x+cos(i*PI/8)*d,y+sin(i*PI/8)*d,z]
  for(let i=0;i<16;i++)Q(p(i,r),p(i+1,r),p(i+1,inner),p(i,inner),col,tex)
 }
 part('body',()=>{
  B(0,.362,0,1.63,.13,3.68,rubber)
  B(0,.49,-.12,1.65,.076,2.7,0x25262b)
  // Segmented inner bumper follows the deformation of the outer panels.
  for(const z of [1.82,tail+.24])for(let i=-2;i<=2;i++)
   B(i*.297,.424,z,.297,.19,.265,rubber)
  for(const zs of [nose,boot])for(let i=1;i<zs.length;i++)strip(deck(zs[i-1]),deck(zs[i]))
  for(const z of [2.09,tail]){
   const points=deck(z)
   strip(points,points.map(([x])=>[x,.393,z]))
   for(const s of pair){
    const side=section(s,z)
    strip(side,side.map(([x,y])=>[points[s>0?6:0][0],y,z]))
   }
  }
  const glassTop=(s,z)=>bow(s,roof-.046,z,edge)
  for(const [a,b] of [[front,topFront],[back,topBack]]){
   const top=[-1,-.74,-.45,0,.45,.74,1].map(s=>glassTop(s,b)),bottom=deck(a)
   for(let i=1;i<top.length;i++)Q(bottom[i-1],bottom[i],top[i],top[i-1],glass,54)
   for(const s of pair){
    const A=section(s,a)[3],D=glassTop(s,b),dz=a>0?-.065:.13
    paint(A,D,[D[0],D[1],b+dz],[A[0],belt,a+dz])
   }
  }
  const roofLine=(z,t)=>[-1,-.74,-.45,0,.45,.74,1].map(s=>bow(s,roof-.046+t*(1-s*s),z,edge))
  const middle=roofLine((topFront+topBack)/2,suv?.01:.069)
  strip(roofLine(topBack,0),middle);strip(middle,roofLine(topFront,0))
  for(const s of pair){
   flank(s,[tail,...arch.map(x=>x-1.365),-.79,left])
   flank(s,[right,...arch.map(x=>x+1.365),1.84,1.96,2.04,2.09])
   for(const z of [-1.365,1.365])rim(s,z,.402,.501,suv?rubber:iron)
   const a=s*waist,b=s*edge
   Q([a,belt,back],[a,belt,left],[b,roof-.046,left],[b,roof-.046,topBack],0x375065,57,1.8)
   paint([a,belt,back],[a,belt,back+(suv?.111:.291)],[b,roof-.046,topBack+.157],[b,roof-.046,topBack])
   Q([a,belt,left-.072],[a,belt,left],[b,roof-.046,left],[b,roof-.046,left-.072],rubber)
   const btm=belt-.055
   Q([a,btm,back],[a,belt+.018,back],[a,belt+.018,left],[a,btm,left],rubber)
   Q([b,roof-.091,topBack],[b,roof-.029,topBack],[b,roof-.029,left],[b,roof-.091,left],iron)
   if(suv){
    B(s*.976,.732,-1.152,.023,.056,1.25,rubber)
    B(s*.976,.732,1.455,.023,.056,.84,rubber)
    B(s*.885,.306,0,.22,.06,1.82,aluminium)
   }
   B(s*.893,.36,0,.088,.068,1.94,rubber)
   B(s*.94,.396,0,.014,.022,1.93,suv?chrome:tint)
   if(!sport)B(s*.936,belt-.115,-1.264,.037,.037,.198,chrome)
   else{
    Q([s*.956,.53,-.91],[s*.952,.781,-1.013],[s*.952,.804,-.594],[s*.943,.587,-.71],rubber)
    for(let i=0;i<3;i++)B(s*.957,.603+.048*i,-.796,.014,.012,.186,iron)
   }
   // Lamps and air intakes wrap around each front corner.
   const beam=suv?1.016:sport?.613:.714
   if(suv){
    disc(s*.581,beam,2.097,.151,.002,rubber)
    disc(s*.581,beam,2.103,.117,.087,0xf3fbff,31)
    disc(s*.581,beam,2.11,.062,.002,aluminium)
    B(s*.724,1.15,1.796,.153,.064,.168,0xf19f40)
    B(s*.809,roof-.015,-.45,.054,.066,2.22,rubber)
   }else{
    const light=(x,y,z)=>[s*x,beam+y,z]
    Q(light(.343,-.064,2.101),light(.725,-.06,2.101),light(.748,.081,2.101),light(.36,.038,2.101),iron)
    Q(light(.352,.007,2.108),light(.742,.062,2.108),light(.739,.033,2.108),light(.414,-.021,2.108),0xecfaff,31)
    Q(light(.524,-.001,2.11),light(.586,.003,2.11),light(.665,-.05,2.11),light(.622,-.05,2.11),0xebf9ff,31)
   }
   face(s*.565,.425,2.099,.297,suv?.241:.108,rubber)
   face(s*.565,.456,2.102,.266,.012,aluminium)
   const h=suv?.52:sport?.709:.78,z=tail-.012
   face(s*.558,h,z,.361,.117,rubber)
   face(s*.561,h+.039,z-.004,.317,.048,0xb31320)
   face(s*.447,h+.014,z-.005,.104,.016,0xffb451,31)
   B(s*.562,.357,tail-.03,.193,.077,.092,chrome)
   face(s*.562,.364,tail-.081,.164,.057,rubber)
   for(const z of sport?[-.06]:[-1.05,-.06]){
    B(s*.414,.57,z,.68,.149,.61,leather)
    B(s*.414,.67,z-.31,.65,.52,.129,leather)
    B(s*.414,.75,z-.241,.51,.38,.025,0x564f49)
    B(s*.414,1.21,z-.32,.32,.19,.14,leather)
    for(const t of pair)B(s*.414+t*.115,1.17,z-.32,.02,.08,.028,chrome)
   }
  }
  if(suv){
   disc(0,1.168,-2.074,.375,0,rubber)
   for(let i=0;i<16;i++){
    const p=(j,z)=>[.375*cos(j*PI/8),1.168+.375*sin(j*PI/8),z]
    Q(p(i,tail),p(i+1,tail),p(i+1,-2.074),p(i,-2.074),rubber)
   }
   disc(0,1.168,-2.08,.34,.316,chrome)
   disc(0,1.168,-2.084,.316,0,tint)
  }else if(sport){
   face(0,.737,tail-.008,.841,.036,0xdc161c,31)
   for(const s of pair)B(s*.527,.973,-1.883,.039,.11,.08,rubber)
   B(0,1.068,-1.898,1.763,.05,.176,iron)
   for(let i=0;i<5;i++)B(0,.989,-1.438-i*.082,1.066,.036,.052,rubber)
  }
  const grille=suv?.68:sport?.395:.438
  face(0,grille,2.098,.661,suv?.433:sport?.218:.32,rubber)
  for(let j=0;j<4;j++)face(0,grille+.03+j*(suv?.105:sport?.05:.081),2.1,.612,.012,aluminium)
  B(0,.348,2.021,1.553,.069,.193,iron)
  B(0,.341,tail+.032,1.532,.061,.161,iron)
  for(const z of [2.116,tail-.038]){
   face(0,.487,z,.428,.11,0xf3ead9)
   for(let i=-4;i<=4;i++)face(i*.04,.512,z+Math.sign(z)*.004,.024,.055,iron)
  }
  B(0,.74,.96,1.685,sport?.198:.27,.52,0x242933)
  B(0,.855,.691,1.61,.027,.037,0xa68361)
  B(0,.546,.36,.245,.226,.73,rubber)
  B(0,.75,.248,.05,.16,.053,chrome)
  B(0,.88,.248,.084,.07,.089,iron)
  B(0,1.02,1.002,.415,.21,.048,rubber)
  const dash=sub(0,0,PI)
  dash.face(0,1.039,-.976,.373,.167,0x2b667d,31)
  for(let j=0;j<3;j++)dash.face(-.049,1.071+j*.047,-.973,.22-j*.046,.009,0x97cfcc,31)
  B(-.414,.937,.715,.44,.174,.053,rubber)
  for(const t of pair){
   const x=-.414+t*.1
   disc(x,1.026,.683,.076,.068,0x6bcfdc,31)
   for(let j=0;j<10;j++){
    const a=.35+j*.276
    face(x+.058*cos(a),1.02+.058*sin(a),.682,.006,.013,0xe6fcfe,31)
   }
  }
  const mirror=roof-.181
  B(0,mirror,.431,.239,.074,.044,iron)
  dash.face(0,mirror+.007,-.406,.216,.06,aluminium)
  B(0,mirror+.056,.431,.021,.098,.026,iron)
 })
 for(const s of pair)part(s===-1?'door':'fixed',()=>{
  const a=s*waist,b=s*edge
  flank(s,[left,-.21,.41,right])
  Q([b,roof-.091,left],[b,roof-.029,left],[b,roof-.029,topFront],[b,roof-.091,topFront],iron)
  if(suv)B(s*.973,.732,.235,.017,.056,1.44,rubber)
  Q([a,belt,left],[a,belt,front],[b,roof-.046,topFront],[b,roof-.046,left],0x405a68,57,1.8)
  Q([a,belt,left],[a,belt+.041,left],[a,belt+.041,front],[a,belt,front],rubber)
  Q([a,belt,left],[b,roof-.046,left],[b,roof-.046,left+.045],[a,belt,left+.045],iron)
  B(s*.943,belt-.114,-.291,.038,.036,.202,chrome)
  B(s*.818,.73,.252,.031,.18,1.378,leather)
  B(s*.799,.857,.23,.043,.032,.26,chrome)
  B(s*.927,belt+.035,.884,.21,.107,.142,tint)
  B(s*.955,belt+.047,.804,.15,.082,.014,aluminium)
 },s*.898,right)
 part('brake',()=>{
  for(const s of pair)face(s*.561,(suv?.52:sport?.709:.78)+.03,tail+.032,.331,.068,0xff3929,31)
  face(0,belt-.069,tail+.033,.364,.021,0xff3929,31)
 })
 part('needles',()=>{
  for(const t of pair){
   const x=-.414+t*.1
   Q([x-.006,1.028,.678],[x+.006,1.028,.678],[x-.044,.997,.678],[x-.046,1.004,.678],0xff7035,31)
  }
 })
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
   if(kind==='needles'){
    const center=u<-.414?-.514:-.314
    const dial=-min(1,abs(car.speed)/(u<-.414?16:10))*4.1
    const dx=u-center,dy=y-1.026
    u=center+dx*cos(dial)-dy*sin(dial);y=1.026+dx*sin(dial)+dy*cos(dial)
   }
   if(kind==='brake'&&car.brakeLights)v-=.059
   let X=x+a*u-b*v,Z=z+b*u+a*v
   if(car.dent&&kind!=='wheel'){
    const {x:cx,z:cz,depth}=car.dent
    const weight=max(0,1-((X-cx)**2*.83+(Z-cz)**2*1.42+(y-.78)**2*1.18))
    if(weight){
     const fold=weight*depth
     Z-=Math.sign(cz)*fold
     X-=cx*fold*.33
     y+=fold*(.27+.23*sin(Z*23+X*6))
    }
   }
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
// Grip recovers gradually after releasing the handbrake. Keep the chassis
// heading separate from the direction the rear tyres are travelling.
export function drive(car,throttle,turn,brake,dt,world,boost=false){
 if(car.stalled)return false
 const old=car.speed,speed=abs(old)
 const lights=brake||throttle*old<0
 const lightChange=lights!==car.brakeLights
 car.brakeLights=lights
 const sliding=brake&&abs(turn)>.25&&speed>3.8
 const decel=sliding?3.7:brake?12:throttle*old<0?7:2.6
 const coast=Math.sign(old)*max(0,speed-decel*dt)||0
 const coupe=car.model==='coupe',suv=car.model==='suv'
 const pushing=boost&&throttle>0&&old>=0&&!brake
 const accel=(coupe?6.7:suv?4.2:5)*(pushing?1.54:1)
 const limit=(coupe?16:13)*(pushing?1.6:1)
 // Releasing Shift should coast down through the gears, never snap to the limiter.
 if(brake||!throttle||throttle*old<0)car.speed=coast
 else if(old>limit)car.speed=max(limit,old-3.9*dt)
 else car.speed=max(-5,min(limit,old+throttle*accel*dt))
 const target=turn*.56/(1+speed*.068)
 const delta=max(-dt*2.4,min(dt*2.4,target-car.steer))
 car.steer+=delta
 const grip=sliding?.59:0
 car.slip+=(grip*turn-car.slip)*(1-Math.exp(-dt*(sliding?7:4)))
 if(abs(car.slip)<.003)car.slip=0
 const distance=car.speed*dt,steps=Math.ceil(abs(distance)/.16)
 car.skid=speed>3.2&&(brake||abs(car.slip)>.16)
 car.impact=0
 for(let j=0;j<steps;j++){
  const ds=distance/steps,p=car.pose
  const angle=ds*(Math.tan(car.steer)+car.slip*.64)/2.73
  const a=p.a+angle,path=a-angle/2-car.slip
  const pose=frame(p.x-ds*sin(path)+1.365*(p.s-sin(a)),p.z+ds*cos(path)+1.365*(cos(a)-p.c),a)
  if(!world.fits(car,pose)){
   // A grazing contact can still move along the wall. Test a short lateral
   // correction at the last safe heading, never jumping through a thin post.
   let side=0,normal=1
   for(const slope of [.23,.47,.82]){
    const probe=s=>frame(...p.at(s*slope*abs(ds),ds*.82),p.a)
    const left=probe(-1),right=probe(1)
    const l=world.fits(car,left),r=world.fits(car,right)
    if(l===r)continue
    side=l?1:-1;normal=slope
    car.pose=l?left:right
    car.y=world.ground(car.pose.x,car.pose.z)
    break
   }
   car.impact=abs(car.speed)*normal
   const sign=Math.sign(ds)
   car.speed=side?car.speed*(1-normal*.66):0
   car.slip=0;car.brakeLights=false;car.skid=false
   if(car.impact>=1.45){
    const free=s=>world.fits(car,frame(...pose.at(s*.21,0),a))
    const corner=side||Number(free(-1))-Number(free(1))
    const depth=min(.39,.019+.01*car.impact+.00046*car.impact**2)
    if(!car.dent||depth>car.dent.depth)car.dent={x:corner*.84,z:sign*2.05,depth}
    car.parked=Date.now()
    car.stalled=car.impact>=15
    if(car.stalled)car.speed=0
   }
   break
  }
  car.pose=pose;car.roll+=ds/.343;car.y=world.ground(pose.x,pose.z)
  if(car.dent)car.parked=Date.now()
 }
 return !!(old||distance||delta||lightChange)
}

export function service(car,now){
 if(!car.dent||car.speed||now-car.parked<180000)return false
 car.dent=null;car.parked=0;car.stalled=false;car.impact=0
 moveCar(car)
 return true
}

// A bounded strip of road decals, shared by the fleet. Each successive pair
// follows the actual rear axle, even when the car is moving sideways.
export function tyreTracks(record,quad){
 const size=320,owner={key:'tracks',parts:[],tracks:true}
 let cursor=0,last=null
 const part=record(owner,()=>{
  const p=[0,-9,0]
  for(let i=0;i<size*2;i++){
   quad(p,p,p,p,0x1f2022,0,-.55)
   quad(p,p,p,p,0x353435,0,-.55)
  }
 })
 owner.parts.push(part)
 return {owner,breakLine(){last=null},mark(car,ground){
  if(!car.skid){last=null;return false}
  const p=car.pose
  if(!last){last=p;return false}
  if(hypot(p.x-last.x,p.z-last.z)<.24)return false
  let offset=cursor*160
  for(const s of pair){
   const corner=(site,d)=>{
    const [x,z]=site.at(.85*s+d,-1.365)
    return [x,ground(x,z)+.154,z]
   }
   // Two bands and a narrow tread groove, widening as the rear loses grip.
   const width=.118+.063*abs(car.slip)
   for(const [l,r] of [[-width,-.014],[.013,width]]){
    const a=corner(last,l),b=corner(last,r),c=corner(p,r),d=corner(p,l)
    for(const point of [a,b,c,a,c,d]){
     part.write(offset,...point)
     offset+=offset%20===10?10:5
    }
   }
  }
  cursor=(cursor+1)%size;last=p
  return true
 }}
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
