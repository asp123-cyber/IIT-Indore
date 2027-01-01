import {vsb,residenceAt} from './layout.js'
import {vsbPose} from './vsb.js'

const site=vsb.site,{sin,cos,hypot,abs,min,max,round}=Math
const point=(u,v)=>{const [x,z]=site.at(u,v);return {x,z}}
export const center=point(0,15)
export const distance=(a,b)=>hypot(a.x-b.x,a.z-b.z)
export const bearing=(a,b)=>Math.atan2(b.z-a.z,b.x-a.x)
export const offset=(p,a,d)=>({x:p.x+cos(a)*d,z:p.z+sin(a)*d})

// A ground-floor flow field shared by all pursuers. Align cells with the
// hostel's corridors and use the same collision padding as walking mode.
export function navigation(world){
 const w=481,h=461,n=w*h,free=new Uint8Array(n),steps=new Int32Array(n),queue=new Int32Array(n)
 const cell=p=>{const [a,b]=site.inverse(p.x,p.z);return round(a*2.5)+240+w*(round(b*2.5)+160)}
 const pos=i=>point((i%w-240)*.4,(Math.floor(i/w)-160)*.4)
 for(let z=1;z<h-1;z++)for(let x=1;x<w-1;x++){
  const i=z*w+x,p=pos(i)
  if(distance(p,center)<94)free[i]=+world.clear(p.x,p.z)
 }
 const near=p=>{
  const i=cell(p)
  if(free[i])return i
  let best=-1,r=1
  for(let j=-2;j<=2;j++)for(let k=-2;k<=2;k++){
   const q=i+j*w+k
   if(!free[q])continue
   const d=distance(pos(q),p)
   if(d<r){r=d;best=q}
  }
  return best
 }
 const dirs=[1,-1,w,-w]
 let last=-2
 function route(player){
  const source=near(player)
  if(source===last||source<0)return
  last=source;steps.fill(-1);steps[source]=0;queue[0]=source
  for(let j=0,end=1;j<end;j++){
   const i=queue[j]
   for(let k=0;k<4;k++){
    const q=i+dirs[k]
    if(free[q]&&steps[q]===-1){steps[q]=steps[i]+1;queue[end++]=q}
   }
  }
 }
 const clear=p=>distance(p,center)<93&&world.clear(p.x,p.z)
 function sight(a,b){
  const n=Math.ceil(distance(a,b)/.19)
  for(let i=1;i<n;i++)if(!world.clear(a.x+(b.x-a.x)*i/n,a.z+(b.z-a.z)*i/n))return false
  return true
 }
 function next(p,player){
  if(distance(p,player)<12&&sight(p,player))return player
  let i=near(p),target=pos(i)
  if(i<0||steps[i]<0)return p
  for(let j=0;j<9;j++){
   const q=dirs.find(d=>steps[i+d]===steps[i]-1)
   if(!q||!steps[i])break
   i+=q
   const a=pos(i)
   if(!sight(p,a))break
   target=a
  }
  return target
 }
 function move(p,dx,dz){
  const n=Math.ceil(hypot(dx,dz)/.13)
  for(let i=0;i<n;i++){
   if(clear({x:p.x+dx/n,z:p.z}))p.x+=dx/n
   if(clear({x:p.x,z:p.z+dz/n}))p.z+=dz/n
  }
 }
 return {route,clear,sight,next,move,range:p=>steps[near(p)]??-1}
}

export function createHunt(world,random=Math.random){
 const nav=navigation(world)
 const game={nav}
 const room=id=>point(...vsbPose(0,'R'+id))
 const spawn=point(0,20)
 nav.route(spawn)
 const rooms=[1,2,3,4,6,7,8,9,11,12,13,14,16,17,18,19].filter(id=>nav.range(room(id))>0)
 const hjb=residenceAt(23)
 const [hx,hz]=hjb.door.at(0,-6)
 const origins=[point(-26,14),point(26,-15),{x:hx,z:hz},point(-44,21),point(42,31)]
 if(!rooms.length)throw Error('No reachable hostel rooms')
 function restart(){
  const id=rooms[Math.floor(random()*rooms.length)]
  const enemies=origins.map((p,i)=>{
   if(nav.range(p)<0||!nav.clear(p))p=point((i%2?1:-1)*26,4+i*2)
   const fast=i===1||i===3
   return {...p,id:i+1,fast,speed:fast?3.3:1.48,angle:bearing(p,spawn),phase:random(),hp:fast?2:3,wait:0,fallen:0,hit:0}
  })
  Object.assign(game,{player:{...spawn,yaw:site.a-Math.PI/2,pitch:-.09},enemies,room:id,pickup:room(id),armed:false,
   elapsed:0,hp:100,radius:91,damage:0,flash:0,hit:0,cooldown:0,status:'ready',replan:0,moving:false,running:false})
  nav.route(spawn)
 }
 function target(){
  const p=game.player
  let best,score=Infinity
  for(const e of game.enemies){
   const d=distance(p,e),angle=bearing(p,e)-p.yaw
   if(!e.hp||d>42||cos(angle)<.5)continue
   const side=abs(sin(angle))*d
   if(side>.54+d*.065||abs(p.pitch-Math.atan2(-.52,d))>.23+1/d||!nav.sight(p,e))continue
   if(d<score){score=d;best=e}
  }
  return best
 }
 function fire(){
  if(game.status!=='playing'||!game.armed||game.cooldown>0)return
  game.flash=.12;game.cooldown=.235
  const e=target()
  if(e){e.hp--;e.hit=.23;game.hit=.17}
 }
 function advance(dt,f,r,run,trigger){
  if(game.status!=='playing')return
  const p=game.player
  game.elapsed+=dt
  game.radius=max(9,91-max(0,game.elapsed-25)*.34)
  game.moving=hypot(f,r)>.03;game.running=game.moving&&run
  const delta=dt*(run?6:3.65)/max(1,hypot(f,r))
  nav.move(p,delta*(f*cos(p.yaw)-r*sin(p.yaw)),delta*(f*sin(p.yaw)+r*cos(p.yaw)))
  if((game.replan-=dt)<=0){nav.route(p);game.replan=.24}
  for(const k of ['flash','damage','hit','cooldown'])game[k]=max(0,game[k]-dt)
  if(!game.armed&&distance(game.pickup,p)<1.25&&nav.sight(p,game.pickup))game.armed=true
  if(trigger)fire()
  if(distance(p,center)>game.radius)game.hp-=dt*6
  for(const e of game.enemies){
   if(!e.hp){e.fallen+=dt;continue}
   e.wait-=dt;e.hit-=dt
   const d=distance(p,e)
   e.attack=d<1.42&&nav.sight(e,p)
   e.chasing=game.armed||game.elapsed>9||d<8
   if(e.attack){
    e.angle=bearing(e,p)
    if(e.wait<=0){game.hp-=e.fast?8:12;game.damage=.36;e.wait=1.45}
   }else if(e.chasing&&e.hit<=0){
    if(!e.goal||distance(e,e.goal)<.19||game.replan===.24)e.goal=nav.next(e,p)
    e.angle=bearing(e,e.goal)
    const step=min(dt*e.speed,distance(e,e.goal))
    nav.move(e,cos(e.angle)*step,sin(e.angle)*step)
   }
   e.phase+=dt
  }
  if(game.hp<=0){game.hp=0;game.status='lost'}
  else if(game.enemies.every(e=>!e.hp&&e.fallen>.7))game.status='won'
 }
 restart()
 return Object.assign(game,{restart,advance,fire,target})
}
