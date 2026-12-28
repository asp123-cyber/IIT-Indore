// Articulated local coordinates: lateral, height above feet, forward.
const {sin,cos,PI,hypot}=Math
export function explorer(){
 const data=new Float32Array(220000)
 let last,phase=0,view=0,talking=false,count=0
 function follow(cam,fly,world,time,focus,height,level){
  const c=cos(cam.yaw),s=sin(cam.yaw),sign=view===2?-1:1
  const pitch=Math.max(-1.14,Math.min(.82,cam.pitch*sign-.13))
  const target=cam.y-.68
  let dist=Math.max(2.1,2.65*focus/height)
  if(!fly){
   for(let i=.2;i<dist;i+=.12){
    const x=cam.x-i*sign*c*cos(pitch),z=cam.z-i*sign*s*cos(pitch)
    if(!world.clear(x,z,level)||target-i*sin(pitch)<cam.y-1.49||target-i*sin(pitch)>cam.y+1.75){dist=i-.15;break}
   }
   if(dist<1.32)return null
  }
  const eye={x:cam.x-dist*sign*c*cos(pitch),z:cam.z-dist*sign*s*cos(pitch),y:target-dist*sin(pitch),yaw:cam.yaw+(sign<0?PI:0),pitch}
  const delta=last?hypot(cam.x-last.x,cam.z-last.z):0
  last={...cam};phase+=Math.min(delta,.35)*3.8
  const stride=fly?.12:Math.min(1,delta*45),swing=stride*sin(phase)
  const bob=fly?.045*sin(2*time):.035*stride*Math.abs(cos(phase))
  const skin=0xbf805c,hair=0x291f25,coat=0xe88435,navy=0x243652,shoe=0xfff2d6
  count=0
  function point(x,y,z){
   const f=z+(fly?(y-.95)*.26:0)
   return [cam.x-s*x+c*f,cam.y-1.68+y+bob,cam.z+c*x+s*f]
  }
  function tri(a,b,d,col,shade){
   for(const p of [a,b,d]){
    data[count++]=p[0];data[count++]=p[1];data[count++]=p[2]
    data[count++]=0;data[count++]=0
    data[count++]=(col>>16)*shade/255;data[count++]=(col>>8&255)*shade/255;data[count++]=(col&255)*shade/255
    data[count++]=0;data[count++]=.91
   }
  }
  function form(x,y,z,w,h,d,color,tilt=0,roll=0,n=8){
   let prev
   for(let j=0;j<=6;j++){
    const t=(j-3)*PI/6,row=[]
    for(let i=0;i<=n;i++){
     const a=i*2*PI/n,X=w*cos(t)*cos(a),Z=d*cos(t)*sin(a),Y=h*sin(t)
     const q=Y*cos(tilt)-Z*sin(tilt)
     row.push(point(x+X*cos(roll)-q*sin(roll),y+q*cos(roll)+X*sin(roll),z+Y*sin(tilt)+Z*cos(tilt)))
     if(i&&j){
      const k=.76+.17*sin(t)+.07*cos(a)
      if(j>1)tri(prev[i-1],prev[i],row[i],color,k)
      if(j<6)tri(prev[i-1],row[i],row[i-1],color,k)
     }
    }
    prev=row
   }
  }
  function link(a,b,r,col){
   const [x,y,z]=b.map((v,i)=>v-a[i])
   form(a[0]+x/2,a[1]+y/2,a[2]+z/2,r,hypot(x,y,z)/2+r*.62,r,col,Math.atan2(z,hypot(x,y)),Math.atan2(-x,y))
  }
  form(0,.89,0,.185,.15,.13,navy)
  form(0,1.19,0,.223,.37,.152,coat)
  form(0,1.45,0,.091,.12,.09,skin)
  form(0,1.437,-.03,.218,.087,.164,0x97412b)
  form(0,1.61,0,.149,.184,.159,skin,0,0,12)
  form(0,1.7,-.031,.167,.136,.175,hair,0,0,12)
  form(0,1.606,-.088,.155,.147,.1,hair)
  form(-.05,1.722,.1,.124,.051,.079,hair,0,-.26)
  form(0,1.552,.152,.035,talking?.014+.009*sin(time*21):.005,.007,0x642f2e,0,0,6)
  form(0,1.18,-.165,.187,.25,.105,0x185563)
  form(0,1.1,-.246,.133,.101,.038,0x348895)
  form(0,1.24,-.265,.032,.032,.007,shoe)
  for(const m of [-1,1]){
   form(m*.146,1.61,0,.029,.048,.026,skin)
   form(m*.059,1.625,.147,.016,.023,.011,hair)
   form(m*.058,1.661,.145,.032,.007,.009,hair,0,-m*.12)
   form(m*.144,1.326,.09,.028,.164,.036,navy,-.35)
   const v=m*swing,knee=[m*.108,.52,.058+.18*v],heel=[m*.118,.132+.14*Math.max(0,-m*cos(phase))*stride,(fly?-.19:0)+.33*v]
   link([m*.1,.89,0],knee,.103,navy);link(knee,heel,.079,navy)
   form(heel[0],heel[1]-.044,heel[2]+.046,.087,.075,.151,shoe)
   const elbow=[m*(fly?.48:.28),fly?1.2:1.07,-v*.17]
   const hand=[m*(fly?.74:.3),fly?1.16+.07*sin(time*2):.84+v*v*.1,.071-v*.31]
   link([m*.172,1.366,0],elbow,.085,coat);link(elbow,hand,.068,coat)
   form(...hand,.058,.084,.056,skin)
  }
  return {eye,vertices:data.subarray(0,count)}
 }
 return {follow,get view(){return view},set view(n){view=n;last=null},set speaking(v){talking=v}}
}
// Software renderer fallback uses the same posed triangles.
export function drawExplorer(g,actor,f){
 const {eye:e,vertices:v}=actor,c=cos(e.yaw),s=sin(e.yaw),a=cos(e.pitch),b=sin(e.pitch),faces=[]
 for(let i=0;i<v.length;i+=30){
  const points=[];let depth=0
  for(let j=i;j<i+30;j+=10){
   const x=v[j]-e.x,y=v[j+1]-e.y,z=v[j+2]-e.z,l=c*x+s*z,d=l*a+y*b
   depth+=d;points.push(g.canvas.width/2+f*(c*z-s*x)/d,g.canvas.height/2-f*(a*y-b*l)/d)
  }
  faces.push({depth,points,i})
 }
 g.save();g.lineWidth=.65
 for(const {points:p,i} of faces.sort((a,b)=>b.depth-a.depth)){
  g.fillStyle=g.strokeStyle='rgb('+[5,6,7].map(k=>Math.round(v[i+k]*255)).join(',')+')'
  g.beginPath();g.moveTo(p[0],p[1]);g.lineTo(p[2],p[3]);g.lineTo(p[4],p[5]);g.closePath();g.fill();g.stroke()
 }
 g.restore()
}
