import {student,vertexStride} from './student.js'
const {sin,cos,PI,hypot,atan2,abs,min,max,sqrt,exp}=Math
const clamp=(x,a=0,b=1)=>min(b,max(a,x)),wrap=a=>atan2(sin(a),cos(a))
const smooth=t=>t*t*(3-2*t)
const hip=.94,knee=.50,ankle=.074
// Column-major rigid transforms about bind-pose pivots. The same palette
// drives the GPU skin and the software fallback.
function joint(pose,id,origin,target,bend=0,yaw=0,lean=0){
 const a=cos(bend),b=sin(bend),c=cos(yaw),s=sin(yaw),l=cos(lean),r=sin(lean)
 const i=id*16
 pose.set([c*l-s*b*r,a*r,-s*l-c*b*r,0,-c*r-s*b*l,a*l,s*r-c*b*l,0,s*a,b,c*a,0,0,0,0,1],i)
 for(let j=0;j<3;j++)pose[i+12+j]=target[j]-pose[i+j]*origin[0]-pose[i+j+4]*origin[1]-pose[i+j+8]*origin[2]
}
function move(p,id,x,y,z){
 const i=id*16
 return [0,1,2].map(k=>p[i+k]*x+p[i+k+4]*y+p[i+k+8]*z+p[i+k+12])
}
function animate(p,phase,walk,run,turn,fly,time,slope){
 const wave=sin(phase*2*PI),twist=cos(phase*2*PI)*walk
 const sway=.027*wave*walk,air=fly?.036*sin(time*1.9):0
 const h=.936+air-walk*(.054-.044*wave*wave+run*(.07-.045*wave*wave))
 joint(p,0,[0,hip,0],[sway,h,0],0,-twist*.105+turn,.047*wave*walk)
 joint(p,1,[0,hip,0],[sway,h,0],fly?-.33:-.022-walk*(.04+.15*run),turn+.131*twist,-.033*wave*walk+.007*sin(time*2.4))
 const neck=move(p,1,0,1.50,0)
 neck[1]+=.003*sin(time*2.4)
 joint(p,2,[0,1.50,0],neck,.014*sin(phase*4*PI)*walk+.016*sin(time*1.9),turn*.64+.037*sin(time*.86),-.015*wave*walk)
 for(const s of [-1,1]){
  const leg=s<0?3:6,arm=s<0?9:11
  const t=(phase+(s>0?.5:0))%1,contact=.56-.19*run,q=clamp((t-contact)/(1-contact))
  const stride=1.27+.84*run,reach=stride*contact*.5
  // Constant ground velocity in stance. A cubic returns the foot with
  // matching velocity at toe-off and the following heel strike.
  const z=walk*(reach-stride*t+stride*smooth(q))-(fly?.24+.055*s:0)
  const lift=walk*(.115+.24*run)*sin(PI*q)**2*(1+.48*cos(PI*q))
  const angle=fly?-.48:walk*(.14*max(0,cos(2*PI*t))-.56*sin(PI*q)**2*(1+.75*cos(PI*q)))
  const contactY=ankle*cos(angle)+max(.08*sin(angle),-.207*sin(angle))
  const foot=[s*.093*cos(turn)+z*sin(turn),contactY+lift+z*slope,s*.093*-sin(turn)+z*cos(turn)]
  const start=move(p,0,s*.093,hip,0)
  const dy=start[1]-foot[1],dx=foot[0]-start[0],dz=foot[2]-start[2]
  const forward=dx*sin(turn)+dz*cos(turn),side=dx*cos(turn)-dz*sin(turn)
  const d=min(.866,hypot(dy,forward,side))
  const upper=atan2(forward,dy)+Math.acos(clamp((d*d+.44**2-.426**2)/(.88*d),-1,1))
  joint(p,leg,[s*.093,hip,0],start,upper,turn,atan2(side,dy))
  const mid=move(p,leg,s*.093,knee,0),u=foot[0]-mid[0],v=foot[2]-mid[2]
  joint(p,leg+1,[s*.093,knee,0],mid,atan2(u*sin(turn)+v*cos(turn),mid[1]-foot[1]),turn,atan2(u*cos(turn)-v*sin(turn),mid[1]-foot[1]))
  joint(p,leg+2,[s*.093,ankle,0],foot,angle,turn+s*.075)
  joint(p,13+(s>0?1:0),[0,0,0],[foot[0],fly?-100:foot[1]-contactY-lift,foot[2]],0,turn)
  const shoulder=move(p,1,s*.219,1.407,0)
  const swing=-s*twist*(.39+.36*run),armAngle=swing-.116-.38*run
  joint(p,arm,[s*.219,1.407,0],shoulder,armAngle,turn,s*(fly?1.08:.118+.04*walk))
  const elbow=move(p,arm,s*.219,1.109,0)
  joint(p,arm+1,[s*.219,1.109,0],elbow,armAngle+.29+run*.92+.09*walk*(1-s*twist),turn,s*(fly?1.37:-.055))
 }
}
export function explorer(portrait){
 const bones=new Float32Array(16*15),models=[]
 let last,phase=0,view=0,talking=false,walk=0,run=0,turn=0,slope=0
 function follow(cam,fly,world,time,focus,height,level,high=true,reduced=false){
  const c=cos(cam.yaw),s=sin(cam.yaw),sign=view===2?-1:1
  const pitch=clamp(cam.pitch*sign-.10,-1.14,.82)
  const target=cam.y-.70
  let dist=max(2.08,2.66*focus/height)
  if(!fly){
   for(let i=.2;i<dist;i+=.12){
    const x=cam.x-i*sign*c*cos(pitch),z=cam.z-i*sign*s*cos(pitch)
    if(!world.clear(x,z,level)||target-i*sin(pitch)<cam.y-1.49||target-i*sin(pitch)>cam.y+1.75){dist=i-.15;break}
   }
   if(dist<1.32){last=null;return null}
  }
  const eye={x:cam.x-dist*sign*c*cos(pitch),z:cam.z-dist*sign*s*cos(pitch),y:target-dist*sin(pitch),yaw:cam.yaw+(sign<0?PI:0),pitch}
  const dt=last?time-last.time:0,dx=last?cam.x-last.x:0,dz=last?cam.z-last.z:0,d=hypot(dx,dz)
  if(!last||fly!==last.fly||d>.72||dt>.45){
   walk=run=turn=slope=0
  }else if(dt>0&&!fly){
   const forward=dx*c+dz*s,side=dz*c-dx*s,dir=forward<-.45*d?-1:1
   const speed=d/dt
   walk+=(clamp(speed/.9)-walk)*(1-exp(-dt*16))
   run+=(clamp((speed-2)/1.7)-run)*(1-exp(-dt*8))
   const yaw=d>.0001?atan2(side*dir,forward*dir):0
   turn+=wrap(yaw-turn)*(1-exp(-dt*12))
   slope+=((d>.001?clamp((cam.y-last.y)*dir/d,-.42,.42):0)-slope)*(1-exp(-dt*12))
   phase=(phase+1+dir*d/(1.27+.84*run))%1
  }
  last={...cam,time,fly}
  animate(bones,phase,walk,run,turn,fly,reduced?0:time,slope)
  const origin=[cam.x,cam.y-1.68,cam.z],basis=[c,s]
  const blink=reduced?0:max(0,1-abs((time+1)%4.32-2.16)*11)
  const mouth=talking&&!reduced?.5+.5*sin(time*21):0
  const lod=+high
  return {eye,origin,basis,bones,portrait,blink,mouth,mesh:models[lod]??=student(high)}
 }
 return {follow,get view(){return view},set view(n){view=n;last=null},set speaking(v){talking=v}}
}

// Rasterise the smaller indexed skin directly into the WASM frame. Share
// its reciprocal depth so a nearer wall hides the body, even on stairs.
let facePixels
export function drawExplorer(frame,depth,actor,f,light){
 const {eye:e,basis:[c,s],mesh,origin,bones,portrait}=actor
 if(portrait&&!facePixels){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=256
  const context=canvas.getContext('2d')
  context.drawImage(portrait,0,0,256,256)
  facePixels=context.getImageData(0,0,256,256).data
 }
 const {data,indices}=mesh,{width:w,height:h,data:rgb}=frame
 const points=mesh.screen??=new Float32Array(data.length/vertexStride*6)
 const a=cos(e.yaw),b=sin(e.yaw),m=cos(e.pitch),n=sin(e.pitch)
 for(let j=0,i=0;j<data.length;j+=vertexStride,i+=6){
  const u=data[j+9]*16,v=data[j+10]*16,t=data[j+11]
  const dot=(k,o)=>bones[k]*data[o]+bones[k+4]*data[o+1]+bones[k+8]*data[o+2]
  const pos=k=>(dot(u+k,j)+bones[u+k+12])*(1-t)+(dot(v+k,j)+bones[v+k+12])*t
  const X=pos(0),Y=pos(1),Z=pos(2)
  const x=origin[0]-e.x+c*Z-s*X,y=origin[1]-e.y+Y,z=origin[2]-e.z+s*Z+c*X
  const l=a*x+b*z,q=1/(l*m+y*n)
  points[i]=w/2+f*(a*z-b*x)*q;points[i+1]=h/2-f*(m*y-l*n)*q;points[i+2]=q
  const shade=(light===2?.69:1)*(.84+.19*dot(u+1,j+3)+.12*dot(u+2,j+3))
  const pixel=data[j+14]===3&&facePixels
  const k=pixel?4*(clamp(data[j+12]*256,0,255)|0)+(clamp(data[j+13]*256,0,255)|0)*1024:0
  for(let r=0;r<3;r++){
   let val=data[j+6+r]*255
   if(data[j+14]===3)val=[170,98,66][r]*(1-data[j+6])+(pixel?pixel[k+r]:[190,125,83][r])*data[j+6]
   points[i+3+r]=val*shade
  }
 }
 for(let j=0;j<indices.length-12;j+=3){
  const A=indices[j]*6,B=indices[j+1]*6,C=indices[j+2]*6
  const x=points[A],y=points[A+1],dx=points[B]-x,dy=points[B+1]-y,X=points[C]-x,Y=points[C+1]-y
  const det=dx*Y-X*dy
  if(abs(det)<.01)continue
  const endX=min(w,x+max(0,dx,X)),endY=min(h,y+max(0,dy,Y))
  for(let py=max(0,Math.ceil(y+min(0,dy,Y)));py<endY;py++)for(let px=max(0,Math.ceil(x+min(0,dx,X)));px<endX;px++){
   const v=((px-x)*Y-(py-y)*X)/det,t=((py-y)*dx-(px-x)*dy)/det,u=1-v-t
   if(min(u,v,t)<0)continue
   const at=py*w+px,q=points[A+2]*u+points[B+2]*v+points[C+2]*t
   if(q<=depth[at])continue
   depth[at]=q
   for(let k=3;k<6;k++)rgb[at*4+k-3]=points[A+k]*u+points[B+k]*v+points[C+k]*t
  }
 }
}
