// Original character in a standing bind pose, in metres. +Z faces forward.
// Indexed surfaces share smooth normals and up to two bones per vertex.
const {PI,cos,sin,sqrt,abs,max,min,exp}=Math
const tau=2*PI,clamp=x=>max(0,min(1,x))
const ink=0x182331,navy=0x253853,lapel=0x324864,pants=0x202e45,crease=0x142033
const skin=0xb47655,hair=0x241c1b,white=0xf9fcff,tie=0x8d2739,shoe=0x3c211b
const fabric=0,leather=1,flesh=2,face=3,locks=4,metal=5,shadow=6
export const vertexStride=15
export function student(detail=true){
 const v=[],indices=[],N=detail?36:16
 function vertex(p,color,material,binding){
  const [a,b,t]=typeof binding==='number'?[binding,binding,0]:binding
  const [x,y,z,u=0,w=0,f=1]=p
  v.push(x,y,z,0,0,0,(color>>16)*f/255,(color>>8&255)*f/255,(color&255)*f/255,a,b,t,u,w,material)
 }
 // Outward winding for a horizontal ring sampled from the front towards +X.
 function grid(cols,rows,sample,color,material,bone,wrap=true){
  const first=v.length/vertexStride,width=wrap?cols:cols+1
  for(let j=0;j<=rows;j++)for(let i=0;i<width;i++){
   const p=sample(i/cols,j/rows,j)
   vertex(p,color,material,typeof bone==='function'?bone(...p):bone)
   if(j&&i<cols){
    const a=first+j*width+i,b=first+j*width+(i+1)%width
    indices.push(a-width,b-width,a,a,b-width,b)
   }
  }
 }
 // Profile entries are height, width radius, depth radius, centre X and Z.
 function loft(profile,color,bone,m=fabric,n=N,shape){
  grid(n,profile.length-1,(u,t,j)=>{
   const [y,w,d,x=0,z=0]=profile[j],a=u*tau
   const p=[x+w*sin(a),y,z+d*cos(a)]
   return shape?shape(p,a,t):p
  },color,m,bone)
 }
 function oval(x,y,z,w,h,d,color,bone,m=fabric,n=detail?14:8){
  grid(n,detail?9:5,(u,t)=>{
   const a=u*tau,b=(t-.5)*PI
   return [x+w*sin(a)*cos(b),y+h*sin(b),z+d*cos(a)*cos(b)]
  },color,m,bone)
 }
 function strip(rows,color,bone,m=fabric){
  grid(1,rows.length-1,(u,t,i)=>rows[i][u],color,m,bone,false)
 }
 const torso=(x,y)=>[0,1,clamp((y-.97)/.38)]
 const body=[[.816,.201,.144,0,-.007],[.821,.207,.15,0,-.005],[.876,.204,.147,0,-.005],
  [.961,.192,.143,0,-.007],[1.065,.171,.116],[1.125,.169,.118],[1.19,.178,.129],
  [1.285,.196,.145],[1.343,.21,.144],[1.4,.237,.125],[1.444,.228,.108],
  [1.46,.193,.091],[1.49,.092,.079],[1.5,.047,.04]]
 loft(body,navy,torso,fabric,N*2,([x,y,z],a,t)=>{
  const fold=.0035*sin(14*a+4*t)*sin(PI*t)**2+.0024*sin(25*a+23*t)*exp(-((t-.34)**2)/.02)
  return [x+sin(a)*fold,y+.034*max(0,cos(a))**14*clamp((.937-y)*10),z+cos(a)*fold,0,0,.96+.034*cos(14*a+4*t)]
 })
 // Panels follow the curvature of the chest, including the lapel break.
 function chest(x,y,offset=0){
  let i=1
  while(i<body.length-1&&body[i][0]<y)i++
  const a=body[i-1],b=body[i],t=clamp((y-a[0])/(b[0]-a[0]))
  const val=k=>(a[k]||0)*(1-t)+(b[k]||0)*t
  return [x,y,val(4)+val(2)*sqrt(max(0,1-(x/val(1))**2))+.006+offset]
 }
 function panel(rows,col,offset=0){
  grid(detail?10:5,rows.length-1,(u,t,j)=>{
   const [y,a,b]=rows[j]
   return chest(a+(b-a)*u,y,offset+.002*sin(PI*u))
  },col,fabric,torso,false)
 }
 panel([[1.13,-.008,.008],[1.19,-.024,.024],[1.285,-.05,.05],[1.343,-.062,.062],[1.4,-.078,.078],[1.444,-.086,.086],[1.481,-.076,.076],[1.493,-.064,.064]],white)
 panel([[1.133,-.005,.005],[1.19,-.021,.021],[1.285,-.031,.031],[1.343,-.027,.027],[1.4,-.022,.022],[1.432,-.015,.015]],tie,.006)
 panel([[1.397,-.014,.014],[1.435,-.027,.027],[1.473,-.016,.016]],0x72182d,.012)
 loft([[1.434,.074,.068],[1.5,.061,.06],[1.57,.054,.06,0,.011],[1.637,.06,.052,0,.016]],skin,1,flesh)
 loft([[1.435,.091,.083],[1.463,.087,.082],[1.509,.072,.073],[1.512,.06,.061]],white,1,fabric,N,([x,y,z],a)=>[x,y-.05*max(0,cos(a))**4,z])
 for(const s of [-1,1]){
  const side=rows=>rows.map(([y,a,b])=>[y,s*a,s*b])
  panel(side([[1.39,.053,.054],[1.414,.035,.061],[1.444,.023,.078],[1.467,.037,.079],[1.491,.051,.067]]),white,.012)
  panel(side([[1.096,-.012,-.011],[1.125,-.008,.016],[1.19,.019,.071],[1.285,.045,.116],[1.343,.06,.141],[1.389,.07,.157],[1.401,.092,.115]]),lapel,.006)
  panel(side([[1.393,.075,.102],[1.415,.072,.139],[1.444,.077,.113],[1.486,.075,.087]]),0x2b405b,.007)
  panel(side([[.966,.088,.164],[1.002,.091,.166],[1.008,.09,.165]]),lapel,.005)
  panel(side([[.961,.088,.164],[.969,.088,.164]]),crease,.005)
  // Double vents and back shaping seams.
  strip(body.slice(1,11).map(([y,w,d,x,z=0])=>{
   const p=u=>[w*u*s,y,z-d*sqrt(1-u*u)-.004]
   return [p(.58),p(y<1?.60:.59)]
  }),crease,torso)
 }
 panel([[1.31,-.142,-.069],[1.333,-.129,-.08],[1.344,-.117,-.104]],white,.01)
 panel([[1.303,-.145,-.073],[1.318,-.146,-.074]],lapel,.013)
 panel([[.887,.018,.021],[.96,.015,.018],[1.064,.012,.015],[1.121,.01,.013]],crease)
 for(const y of [1.108,1.023])oval(...chest(.004,y,.014),.011,.011,.005,0x31282a,torso,metal)
 strip(body.slice(1,12).map(([y,w,d,x,z=0])=>[[-.001,y,z-d-.002],[.001,y,z-d-.002]]),crease,torso)
 // Skull, cheeks, jaw, brow ridge, sockets, nose bridge and lips.
 const head=[[1.534,.013,.035,.054],[1.542,.038,.064,.035],[1.557,.057,.075,.026],
  [1.58,.068,.084,.018],[1.62,.075,.093,.012],[1.656,.078,.097,.008],
  [1.692,.079,.101,.008],[1.73,.078,.095,.008],[1.765,.06,.07,.004],[1.782,.002,.004,0]]
 const bell=(t,w)=>exp(-(t*t)/(w*w))
 function section(y){
  let i=1
  while(i<head.length-1&&head[i][0]<y)i++
  const A=head[i-1],B=head[i],q=(y-A[0])/(B[0]-A[0]),val=k=>A[k]+(B[k]-A[k])*q
  return val
 }
 grid(detail?108:48,detail?92:36,(u,t)=>{
  const a=u*tau,y=1.534+t*.248,val=section(y)
  const x=sin(a)*val(1),f=cos(a),r=abs(x)
  let z=val(3)+val(2)*f
  if(f>0){
   z+=.019*bell(r,.012)*bell(y-1.636,.041)+.014*bell(r,.014)*bell(y-1.624,.011)
   z+=.007*bell(r-.015,.007)*bell(y-1.62,.008)
   z+=.006*bell(r,.026)*bell(y-1.59,.015)-.008*bell(r-.032,.023)*bell(y-1.672,.012)
   z+=.007*bell(r-.041,.023)*bell(y-1.645,.019)+.004*bell(r-.031,.024)*bell(y-1.688,.009)
  }
  return [x,y,z,.504-x*3.66,.942-(y-1.534)*3.61,clamp((f+.02)*4)]
 },0xffffff,face,2)
 for(const s of [-1,1]){
  oval(s*.079,1.633,.002,.015,.034,.016,skin,2,flesh)
  oval(s*.088,1.635,.012,.005,.02,.007,0x9f5942,2,flesh)
 }
 // Tapered neckline, temples and asymmetric swept crown.
 grid(detail?128:48,detail?45:18,(u,t)=>{
  const a=tau*u,c=cos(a),s=sin(a)
  const low=1.581+.054*(1+c)+.039*clamp((c+.2)*1.45)+.009*s-.004*cos(a*3)
  const sweep=5*t+3*sin(a+t)+.6*sin(9*a)
  const curl=sin(27*a+sweep)*.0019+.0013*sin(47*a+4*t)
  const y=low+(1.793-low)*sin(t*PI/2)
  const val=section(y),cap=sqrt(clamp((1.793-y)/.083))
  const w=max(val(1)+.009,.085*cap*clamp((y-1.665)/.067)),d=max(val(2)+.01,.112*cap*clamp((y-1.665)/.067))
  const r=cap*(curl*.65+.002*s*t+.014*max(0,c)*sin(t*PI))
  return [s*(w*min(1,cap*3)+r)+.008*t*t,y+curl*cap*.32+.007*s*sin(PI*t),val(3)+c*(d*min(1,cap*3)+r),u,t,.93+curl*89+.18*sin(61*a+sweep)]
 },hair,locks,2)
 for(const s of [-1,1]){
  const leg=s<0?3:6,arm=s<0?9:11
  const legBone=(x,y)=>y<.78?[leg+1,leg,clamp((y-.414)/.17)]:[leg,0,clamp((y-.795)/.168)]
  const legShape=[[.088,.065,.07],[.106,.073,.075],[.134,.067,.068],[.155,.071,.074],[.182,.063,.064],[.28,.069,.073],[.362,.076,.08],[.438,.07,.072],[.474,.072,.076],[.51,.074,.08],[.551,.073,.081],[.65,.084,.096],[.787,.099,.11],[.882,.102,.116],[.964,.092,.105]]
  loft(legShape.map(([y,w,d])=>[y,w,d,.093*s]),pants,legBone,fabric,N,([x,y,z],a)=>{
   const f=.004*(sin(4*a+61*y)*bell(y-.49,.065)+sin(3*a+88*y)*bell(y-.14,.045))
   return [x+f*sin(a),y+f*1.8,z+f*cos(a)+.004*cos(a)**17,0,0,.97+.055*sin(a*5)]
  })
  // Leather Oxfords with a welt, toe cap and heel.
  const boot=(rows,color)=>loft(rows.map(([y,w,d,z])=>[y,w,d,.093*s,z]),color,leg+2,leather,N,([x,y,z])=>[x+(x-.093*s)*.13*sin(17*z),y,z])
  boot([[.003,.051,.136,.063],[.011,.056,.148,.063],[.024,.056,.148,.063]],0x191617)
  boot([[.024,.055,.146,.063],[.032,.054,.145,.063],[.052,.053,.138,.058],[.067,.049,.11,.035],[.101,.047,.073,-.002],[.126,.046,.065,-.004],[.131,0,0,0]],shoe)
  for(let j=0;j<4;j++)oval(.093*s,.098-j*.006,.073+j*.012,.034,.003,.004,0x1c1412,leg+2,leather,8)
  const sleeve=(x,y)=>y>1.31?[arm,1,clamp((y-1.34)/.13)]:[arm+1,arm,clamp((y-1.03)/.172)]
  loft([[.85,.049,.053],[.86,.051,.055],[.965,.054,.059],[1.064,.058,.065],[1.103,.064,.068],[1.132,.061,.064],[1.25,.07,.078],[1.369,.075,.087],[1.396,.074,.084],[1.42,.064,.076],[1.437,.051,.065],[1.447,.034,.048],[1.453,.016,.02]].map(([y,w,d])=>[y,w,d,s*(y>1.375?.219-(y-1.375)*.18:.219)]),navy,sleeve,fabric,N)
  loft([[.827,.045,.047,.219*s],[.856,.046,.049,.219*s]],white,arm+1)
  for(let j=0;j<3;j++)oval(.268*s,.871+j*.019,-.018,.005,.007,.007,0x271f21,arm+1,metal,8)
  if(s===-1){
   loft([[.808,.04,.042,-.219],[.83,.04,.042,-.219]],shoe,arm+1,leather)
   oval(-.261,.818,0,.009,.024,.024,0xc8ae86,arm+1,metal)
   oval(-.267,.818,0,.005,.019,.019,ink,arm+1,metal)
  }
  oval(.219*s,.784,.004,.031,.069,.048,skin,arm+1,flesh)
  for(let j=0;j<4;j++)oval(.215*s,.721+abs(j-2)*.006,.033-j*.02,.013,.048-abs(j-2)*.004,.011,skin,arm+1,flesh,8)
  oval(.194*s,.764,.044,.018,.039,.016,skin,arm+1,flesh)
 }
 // A soft contact decal at each planted foot.
 for(let j=0;j<2;j++)grid(1,1,(u,t)=>[(u-.5)*.33,.012,(t-.5)*.51+.053,u,t],0,shadow,13+j,false)
 const data=new Float32Array(v),stride=vertexStride
 for(let i=0;i<indices.length;i+=3){
  const a=indices[i]*stride,b=indices[i+1]*stride,c=indices[i+2]*stride
  const x=data[b]-data[a],y=data[b+1]-data[a+1],z=data[b+2]-data[a+2]
  const X=data[c]-data[a],Y=data[c+1]-data[a+1],Z=data[c+2]-data[a+2]
  for(const p of [a,b,c]){
   data[p+3]+=y*Z-z*Y;data[p+4]+=z*X-x*Z;data[p+5]+=x*Y-y*X
  }
 }
 for(let i=3;i<data.length;i+=stride){
  const n=Math.hypot(data[i],data[i+1],data[i+2])||1
  data[i]/=n;data[i+1]/=n;data[i+2]/=n
 }
 if(v.length/stride>65535)throw Error('Student index overflow')
 return {data,indices:new Uint16Array(indices)}
}
