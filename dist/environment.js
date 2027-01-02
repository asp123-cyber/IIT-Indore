import {random} from './materials.js'
import {lrc,halls,parking,messSite,frame} from './layout.js'

// One tiled mask, channels are fissures, creepers, litter and rusty stains.
// Rasterize once, then filter using hardware mipmaps at the surface footprint.
export function weatherMap(){
 const canvas=document.createElement('canvas'),size=1024,r=random(3947)
 canvas.width=canvas.height=size
 const c=canvas.getContext('2d',{willReadFrequently:true}),bytes=new Uint8Array(size*size*4)
 function store(k){
  const pixels=c.getImageData(0,0,size,size).data
  for(let i=0;i<bytes.length;i+=4)bytes[i+k]=pixels[i+3]
  c.clearRect(0,0,size,size)
 }
 function oval(x,y,w,h,a){
  c.beginPath();c.ellipse(x,y,w,h,a,0,6.284);c.fill()
 }
 function line(x,y,u,v,w){
  c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()
 }
 function split(x,y,a,n,w){
  for(let i=0;i<n;i++){
   const b=a+(r()-.5)*1.7,d=3+r()*9,u=x+d*Math.cos(b),v=y+d*Math.sin(b)
   line(x,y,u,v,w*(1-.72*i/n))
   if(w>1&&r()<.09)split(x,y,a+(r()<.5?-1:1),n*.32,w*.53)
   x=u;y=v;a+=(r()-.5)*.43
  }
 }
 for(let i=0;i<19;i++)split(r()*size,r()*size,r()*6.28,24+r()*64,1+r()*2.5)
 store(0)
 for(let i=0;i<17;i++){
  let x=120+r()*780,y=320+r()*670,a=r()*6
  for(let j=0;j<100&&y>12;j++){
   const u=x+Math.sin(a)*4,v=y-r()*6
   line(x,y,u,v,2.1)
   if(r()<.62){
    const s=r()<.5?-1:1
    c.globalAlpha=.48+.52*r();oval(u+6*s,v+3,5,7+5*r(),-s*.9)
   }
   x=u;y=v;a+=(r()-.5)*1.25
  }
 }
 store(1)
 for(let i=0;i<72;i++){
  const x=r()*size,y=r()*size
  for(let j=0;j<7;j++){
   c.globalAlpha=.45+r()*.55
   oval(x+(r()-.5)*108,y+(r()-.5)*90,1+r()*2,3+r()*5,r()*3.14)
  }
 }
 store(2)
 for(let i=0;i<4;i++){
  const x=90+r()*830,y=90+r()*830
  for(let j=0;j<42;j++){
   c.globalAlpha=.24+.52*r()
   oval(x+(r()-.5)*86,y+(r()-.5)*36,1+r()**4*7,1+r()*3,-.5)
  }
 }
 store(3)
 return bytes
}

// Small decorative groups on verges and beside entrances. No additions to
// the campus triangle buffer, navigation graph, or walkable floor profiles.
export function abandoned(world){
 const data=[],groups=[]
 function cluster(site,u,v,a,kind){
  const [x,z]=site.at(u,v),y=world.floor(x,z),basis=frame(x,z,site.a+a)
  const first=data.length/8
  function quad(A,B,C,D,col,k=0){
   for(const p of [A,B,C,A,C,D]){
    const [X,Y,Z]=basis.point(...p)
    data.push(X,Y+y,Z,0,0,0,.84,0)
    colors.push([col>>16,col>>8&255,col&255,k+8])
   }
  }
  function bar(A,B,w,col,k){
   let [dx,dy,dz]=B.map((b,i)=>b-A[i])
   const l=Math.hypot(dx,dy,dz),h=Math.hypot(dx,dy)
   const u=h?[-dy/h,dx/h,0]:[1,0,0]
   const t=[-dz*u[1]/l,dz*u[0]/l,(dx*u[1]-dy*u[0])/l]
   const corners=P=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>P.map((b,n)=>b+w*.5*(u[n]*i+t[n]*j)))
   const p=corners(A),q=corners(B)
   for(let i=0;i<4;i++)quad(p[i],q[i],q[(i+1)%4],p[(i+1)%4],col,k)
   quad(...p,col,k);quad(...q,col,k)
  }
  const iron=0x302f31,rust=0x965137
  if(kind===0){
   for(const s of [-1,1]){
    bar([s,0,-.39],[s,1.15,.1],.084,iron)
    bar([s,0,.39],[s,1.15,-.1],.084,iron)
    bar([s,1.14,0],[s,1.26,0],.13,0xef4914,31)
   }
   for(const h of [.44,.89]){
    bar([-1.27,h,0],[1.27,h,0],.21,0xe8cf97)
    for(let j=-1.23;j<1.1;j+=.37)
     quad([j,h-.105,.107],[j+.19,h-.105,.107],[j+.33,h+.105,.107],[j+.14,h+.105,.107],0xb13214)
   }
   // Red emergency sign with a reflective direction chevron.
   bar([-.32,.91,.15],[.32,.91,.15],.38,0xa2160c)
   for(const s of [-1,1])bar([-.1,.91+.12*s,.37],[.11,.91,.37],.055,0xffedca)
  }else if(kind===1){
   const pt=(x,h)=>[x,.025+h*.18,h*.98]
   for(const x of [-.57,.57]){
    const rim=i=>pt(x+.33*Math.cos(i*Math.PI/10),.33+.33*Math.sin(i*Math.PI/10))
    for(let i=0;i<20;i++){
     bar(rim(i),rim(i+1),.035,iron)
     if(i%4===0)bar(pt(x,.33),rim(i),.009,0x929499)
    }
   }
   for(const [a,b,c,d] of [[-.57,.33,-.24,.81],[-.57,.33,0,.29],[0,.29,-.27,.89],[-.24,.81,.38,.78],[0,.29,.38,.78],[.57,.33,.32,.97]])
    bar(pt(a,b),pt(c,d),.045,rust)
   bar(pt(-.39,.9),pt(-.16,.9),.09,iron)
   bar([.32,0,.94],[.32,.42,.94],.035,iron)
  }else{
   for(const x of [-.32,.32]){
    bar([x,.025,0],[x,.025,.85],.055,iron)
    bar([x,.64,0],[x,.64,.45],.055,iron)
    bar([x,.025,.42],[x,.66,.42],.05,iron)
   }
   quad([-.34,0,.4],[.34,0,.4],[.34,.65,.4],[-.34,.65,.4],rust)
   bar([-.35,.125,.79],[.35,.125,.79],.22,0x784630)
  }
  groups.push({x,z,first,count:data.length/8-first})
 }
 const colors=[]
 for(const {door,slot} of halls){
  cluster(door,5,5,.18,slot%3);cluster(door,-4,7,-.5,1)
 }
 for(const site of [lrc,messSite,parking]){
  const d=site===lrc?29:site===parking?22:40
  cluster(site,5,d,.17,0);cluster(site,-4,d,-.23,1);cluster(site,-6,d,1,2)
 }
 const vertices=new Float32Array(data),bytes=new Uint8Array(vertices.buffer)
 colors.forEach((c,i)=>bytes.set(c,i*32+20))
 return {vertices,groups}
}
