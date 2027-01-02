import {contactSolver} from './contact.js'
import {campusRoads,halls,lrc,messSite,fresco,vsb} from './layout.js'
import {vsbPose} from './vsb.js'
import {suitePose} from './suites.js'
import {academicSites,bays} from './academic.js'
import {rooms} from './lecture.js'

const {abs,ceil,cos,floor,hypot,max,min,round,sin,PI}=Math
export const distance=(a,b)=>hypot(a.x-b.x,a.z-b.z)
export const bearing=(a,b)=>Math.atan2(b.z-a.z,b.x-a.x)
export const offset=(p,a,d)=>({x:p.x+cos(a)*d,z:p.z+sin(a)*d})
const position=(site,u,v)=>{const [x,z]=site.at(u,v);return {x,z}}
// Same travel envelope as Walk in scene.js, including all three gates.
const bounds={minX:-865,maxX:1620,minZ:-857,maxZ:1190}
const spawn={...position(vsb.site,0,20),yaw:2.42}

// Segment vs rotated rectangle. Even thin, diagonal partitions must interrupt
// attacks, including at point-blank range. An epsilon handles axis-aligned rays.
function crosses(o,w,d,x,z,X,Z){
 const {c,s}=o,dx=X-x,dz=Z-z
 const u=(x-o.x)*c+(z-o.z)*s,v=(z-o.z)*c-(x-o.x)*s
 const du=dx*c+dz*s||1e-10,dv=dz*c-dx*s||1e-10
 const a=(-w-u)/du,b=(w-u)/du,l=(-d-v)/dv,r=(d-v)/dv
 return max(0,min(a,b),min(l,r))<=min(1,max(a,b),max(l,r))
}

function navigation(world){
 function clearAt(x,z,level,walker=false){
  if(x<bounds.minX||x>bounds.maxX||z<bounds.minZ||z>bounds.maxZ||!world.clear(x,z,level))return false
  if(!level){
   if(!walker&&!world.pathClear(x,z))return false
   const posts=world.nearPosts(x,z)
   if(posts)for(const [u,v,r] of posts)if((u-x)**2+(v-z)**2<(r+.25)**2)return false
  }
  return true
 }
 const clear=(p,walker=false)=>clearAt(p.x,p.z,p.level||0,walker===true)
 function move(p,dx,dz){
  const n=ceil(hypot(dx,dz)/.16),level=p.level||0
  for(let i=0;i<n;i++){
   if(dx&&clearAt(p.x+dx/n,p.z,level))p.x+=dx/n
   if(dz&&clearAt(p.x,p.z+dz/n,level))p.z+=dz/n
  }
 }
 function sight(a,b,vehicle=null,pad=.035){
  const level=a.level||0
  if(level!==(b.level||0))return false
  // World buckets include rectangles up to five metres either side of
  // the midpoint. Test the complete segment against each nearby rectangle.
  const n=max(1,ceil(distance(a,b)/8))
  for(let i=0;i<n;i++){
   const t=(i+.5)/n,x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t
   for(const o of world.localSolids(x,z)){
    if(o.layer!=null&&o.layer!==level)continue
    if(crosses(o,o.w+pad,o.d+pad,a.x,a.z,b.x,b.z))return false
   }
  }
  if(!level)for(const car of world.cars)
   if(car!==vehicle&&crosses(car.pose,1,2.12,a.x,a.z,b.x,b.z))return false
  return true
 }

 // One byte per 40 cm sample over the developed area. Rasterise the actual
 // rotated ground-floor colliders once instead of querying every object in
 // every cell. Outlying roads remain walkable using exact collision checks.
 const left=-172,top=-556,W=2280,H=3070,step=.4
 const cells=new Uint8Array(W*H)
 const index=(x,z)=>round((x-left)/step)+W*round((z-top)/step)
 const point=i=>({x:left+(i%W)*step,z:top+floor(i/W)*step})
 const within=(x,z)=>x>left+step&&x<left+(W-2)*step&&z>top+step&&z<top+(H-2)*step
 function stamp(x,z,w,d,c,s,mask,circle=false){
  const rx=abs(c)*w+abs(s)*d,rz=abs(c)*d+abs(s)*w
  const l=max(0,ceil((x-rx-left)/step)),r=min(W-1,floor((x+rx-left)/step))
  const t=max(0,ceil((z-rz-top)/step)),b=min(H-1,floor((z+rz-top)/step))
  for(let j=t;j<=b;j++)for(let i=l;i<=r;i++){
   const u=left+i*step-x,v=top+j*step-z
   if(circle?u*u+v*v<w*w:abs(u*c+v*s)<w&&abs(v*c-u*s)<d){
    const k=i+j*W
    if(mask===0)cells[k]=0
    else if(mask===4)cells[k]|=4
    else cells[k]&=3
   }
  }
 }
 cells.fill(1)
 for(const o of world.solids)if(!o.layer)stamp(o.x,o.z,o.w+.42,o.d+.42,o.c,o.s,0)
 function disk(x,z,r){stamp(x,z,r,r,1,0,0,true)}
 disk(114.9,-112.8,44.56)
 disk(world.fountain[0],world.fountain[1],world.fountain[2]+.42)
 for(const {x,z,r} of world.vegetation)disk(x,z,r)
 for(const [x,y,z] of world.lights)if(y-world.ground(x,z)<5.2)disk(x,z,.355)
 // Empty border lets the flood fill and route searches stop without wrapping.
 cells.fill(0,0,W);cells.fill(0,-W)
 for(let j=0;j<H;j++)cells[j*W]=cells[j*W+W-1]=0
 const carStamp=(p,mask)=>stamp(p.x,p.z,1.32,2.52,p.c,p.s,mask)
 const parked=world.cars.map(({pose})=>pose)
 for(const p of parked)carStamp(p,4)
 // Flood connected horizontal spans just once. Retain the result across
 // restarts so critical pickups cannot spawn in an isolated courtyard.
 const origin=index(spawn.x,spawn.z)
 const spans=[origin]
 while(spans.length){
  const i=spans.pop()
  if(cells[i]!==1)continue
  let l=i,r=i
  while(cells[l-1]===1)l--
  while(cells[r+1]===1)r++
  cells.fill(2,l,r+1)
  for(const d of [-W,W])for(let k=l+d;k<=r+d;k++)
   if(cells[k]===1&&(k===l+d||cells[k-1]!==1))spans.push(k)
 }
 // Restore the underlying path wherever a vehicle has moved.
 for(let i=0;i<cells.length;i++){
  if(cells[i]===1)cells[i]=0
  else if(cells[i]===5)cells[i]=6
 }
 const reachable=p=>within(p.x,p.z)&&cells[index(p.x,p.z)]===2&&clear(p)
 const snap=p=>within(p.x,p.z)?point(index(p.x,p.z)):p
 function syncCars(){
  for(let i=0;i<parked.length;i++){
   const p=world.cars[i].pose,old=parked[i]
   if(p===old||p.x===old.x&&p.z===old.z&&p.a===old.a)continue
   carStamp(old,-1);parked[i]=p;source=-1
   for(const q of parked)if(q===p||abs(q.x-old.x)<6&&abs(q.z-old.z)<6)carStamp(q,4)
  }
 }
 // Local, shared reverse flow field. At most one bounded search per frame.
 // Targets can be a heard sound or a last sighting, never an omniscient chase.
 const radius=116,stride=2*radius+1,total=stride*stride
 const steps=new Int16Array(total),queue=new Int32Array(total)
 const dirs=[1,-1,stride,-stride],shifts=[1,-1,W,-W]
 let source=-1,originCell=0,fresh=false
 function begin(){
  fresh=false
  syncCars()
 }
 // A legal exact point can round into a wall cell at a tight corner.
 function near(p){
  const i=index(p.x,p.z)
  if(cells[i]===2)return i
  let best=-1,range=.83
  for(let u=-2;u<=2;u++)for(let v=-2;v<=2;v++){
   const j=i+u+v*W
   if(cells[j]!==2)continue
   const q=point(j),d=distance(p,q)
   if(d<range&&sight(p,q)){best=j;range=d}
  }
  return best
 }
 function field(goal){
  const i=near(goal)
  if(i<0)return false
  if(source!==i&&!fresh){
   source=i;originCell=source-radius*(W+1);fresh=true
   const middle=radius*(stride+1)
   queue[0]=middle;steps.fill(-1);steps[middle]=0
   for(let head=0,end=1;head<end;head++){
    const k=queue[head],u=k%stride,v=floor(k/stride)
    if(!u||u===stride-1||!v||v===stride-1)continue
    const m=originCell+u+v*W
    for(let j=0;j<4;j++){
     const q=k+dirs[j]
     if(steps[q]!==-1||cells[m+shifts[j]]!==2)continue
     steps[q]=steps[k]+1;queue[end++]=q
    }
   }
  }
  return source===i
 }
 function direct(p,goal){
  if(!within(p.x,p.z)||!within(goal.x,goal.z))return sight(p,goal)
  const n=ceil(distance(p,goal)/.18)
  for(let j=1;j<=n;j++){
   const k=index(p.x+(goal.x-p.x)*j/n,p.z+(goal.z-p.z)*j/n)
   if(cells[k]!==2)return false
  }
  return sight(p,goal,null,.415)
 }
 function next(p,goal){
  if(direct(p,goal))return goal
  if(!within(p.x,p.z)||!within(goal.x,goal.z)||distance(p,goal)>45||!field(goal))return goal
  const i=near(p)
  let k=radius*(stride+1)+i%W-source%W+(floor(i/W)-floor(source/W))*stride
  if(k<0||k>=total||steps[k]<=0)return goal
  let m=i
  for(let n=0;n<6&&steps[k]>0;n++){
   let j=0
   while(j<4&&steps[k+dirs[j]]!==steps[k]-1)j++
   if(j===4)break
   const q=point(m+shifts[j])
   if(n&&!direct(p,q))break
   k+=dirs[j];m+=shifts[j]
  }
  return point(m)
 }
 return {clear,move,sight,direct,reachable,snap,next,begin,syncCars,bytes:cells.byteLength+steps.byteLength+queue.byteLength}
}

// Match locations come from the same coordinate transforms as Walk. Keep
// interior, road and open-ground draws separate so long roads never crowd out
// buildings. Snap candidates to the connected component of the starting point.
function sites(world,nav){
 const indoors=[],roads=[],grounds=[],local=[]
 function add(group,p){
  const q=nav.snap(p)
  if(!nav.reachable(q))return
  group.push(q)
  const d=distance(q,spawn)
  if(d>14&&d<65)local.push(q)
 }
 for(const h of halls){
  if(h===vsb){
   for(let i=1;i<=20;i++)add(indoors,position(h.site,...vsbPose(0,'R'+i)))
  }else{
   const spot=id=>add(indoors,position(h.site,...suitePose(0,id,h)))
   for(const id of ['left','right','rear','common'])spot(id)
   for(const [n,x,z,a] of h.plan.units){
    spot('U'+n)
    add(indoors,position(h.site,x+4.6*sin(a),z-4.6*cos(a)))
   }
  }
  for(const u of [-12,0,12])add(grounds,position(h.door,u,8))
 }
 for(const site of academicSites(world.geo)){
  if(site.lecture)continue
  for(const {x,side} of bays(site,0))add(indoors,position(site,x,side*4.2))
  for(const u of [-16,0,16])add(indoors,position(site,u,0))
 }
 for(const r of rooms)if(r)add(indoors,{x:r.x,z:r.front-1.55})
 for(const x of [365,374,382,388,397,405])add(indoors,{x,z:82})
 for(const u of [-2,0,2])for(const v of [-15,-8,-3])add(indoors,position(fresco,u,v))
 for(const u of [-15,-6,0,6,15])for(const v of [-9,-3,4,9])add(indoors,position(lrc,u,v))
 for(const u of [-19,-7,0,7,19])for(const v of [-14,0,18,28])add(indoors,position(messSite,u,v))
 for(const [x,z] of [[-95,-188],[-95,-216],[-54,-213],[-61,-202],[-29,-224],[-68,-190],[-46,-236],
                     [363,103],[376,105],[476,-11],[488,-23],[493,-63],[505,-77],[366,158],[443,108]])add(grounds,{x,z})
 for(const [,type,path] of campusRoads(world.geo)){
  if(type==='trunk')continue
  for(let i=1;i<path.length;i++){
   const [x,z]=path[i-1],[u,v]=path[i]
   const n=ceil(hypot(x-u,z-v)/25)
   for(let j=0;j<n;j++)add(roads,{x:x+(u-x)*(j+.5)/n,z:z+(v-z)*(j+.5)/n})
  }
 }
 for(let i=0;i<24;i++)add(grounds,offset({x:114.9,z:-112.8},i*PI/12,52))
 for(const [x,z] of [[-86,-121],[-92,-361],[-6,-358],[-49,-414],[302,-239],[389,-334],[584,-175],
                     [644,-411],[503,-450],[470,-19],[308,47],[685,273],[540,428],[294,589],[119,316]]){
  for(const u of [-17,0,17])for(const v of [-19,0,19])add(grounds,{x:x+u,z:z+v})
 }
 return {indoors,roads,grounds,local}
}

const variants={
 walker:{hp:3,speed:1.63,damage:10},
 runner:{hp:2,speed:3.85,damage:7},
 heavy:{hp:6,speed:1.29,damage:16},
 shadow:{hp:3,speed:2.85,damage:9}
}
const mix=['walker','runner','walker','heavy','walker','shadow','runner','walker']
export function createPursuit(world,random=Math.random){
 const nav=navigation(world),{indoors,roads,grounds,local}=sites(world,nav)
 const groups=[indoors,roads,grounds]
 const pick=n=>min(n-1,floor(random()*n))
 function shuffled(list){
  const a=list.slice()
  for(let i=a.length-1;i>0;i--){
   const j=pick(i+1),tmp=a[j];a[j]=a[i];a[i]=tmp
  }
  return a
 }
 function points(count,avoid=[],minDistance=0,gear=[]){
  nav.syncCars()
  const pools=groups.map(shuffled),out=[]
  for(let i=0;i<count;i++){
   let found=false
   for(let j=0;j<3&&!found;j++){
    const pool=pools[(i+j)%3]
    while(pool.length){
     const p=pool.pop()
     if(!nav.reachable(p)||gear.some(a=>distance(p,a)<2)||avoid.some(a=>distance(p,a)<minDistance))continue
     if(out.some(a=>distance(p,a)<max(2,minDistance)))continue
     out.push({...p});found=true;break
    }
   }
  }
  return out
 }
 let lastFinal
 function finalPoint(){
  nav.syncCars()
  for(const p of shuffled(roads.concat(grounds))){
   if(lastFinal&&distance(lastFinal,p)<120||!nav.reachable(p))continue
   if(world.ceiling(p.x,p.z)>1||abs(world.floor(p.x,p.z)-world.ground(p.x,p.z))>.29)continue
   if(![0,1,2,3].every(i=>nav.reachable(offset(p,i*PI/2,3))))continue
   lastFinal=p
   return {...p}
  }
  return {...spawn}
 }
 function populate(count,gear=[]){
  nav.syncCars()
  // Reserve breathing room at the start and keep spawn selection linear
  // even when drawing a thousand distinct, reachable sites.
  const positions=[],occupied=new Map()
  function add(q){
   const u=floor(q.x/4),v=floor(q.z/4),key=u+4096*v
   if(distance(q,spawn)<13||occupied.has(key)||!nav.reachable(q))return false
   for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
    const other=occupied.get(key+i+j*4096)
    if(other&&(q.x-other.x)**2+(q.z-other.z)**2<12.25)return false
   }
   if(gear.some(a=>(a.x-q.x)**2+(a.z-q.z)**2<4))return false
   positions.push(q);occupied.set(key,q)
   return true
  }
  // A group in view makes the opening readable without overwhelming the player.
  const localCount=min(count,5+ceil(count/80))
  for(let i=0;i<160&&positions.length<localCount;i++){
   const q=nav.snap(offset(spawn,spawn.yaw+(random()-.5)*1.67,14+random()*33))
   if(nav.sight(spawn,q))add(q)
  }
  for(const q of shuffled(local)){
   if(positions.length>=localCount+4||positions.length>=count)break
   add(q)
  }
  const pools=groups.map(shuffled)
  while(positions.length<count&&pools.some(a=>a.length)){
   for(const pool of pools)if(pool.length&&positions.length<count)add(pool.pop())
  }
  // Fill the spaces along roads and around buildings using the same
  // connected-component map as walk mode. No duplicate spawns on restart.
  for(const radius of [8,15,24]){
   if(positions.length>=count)break
   for(const p of shuffled([...roads,...grounds,...indoors])){
    if(positions.length>=count)break
    add(nav.snap(offset(p,random()*PI*2,radius)))
   }
  }
  if(positions.length<count){
   for(let x=-162;x<730&&positions.length<count;x+=9)
    for(let z=-540;z<660&&positions.length<count;z+=9)add(nav.snap({x,z}))
  }
  if(positions.length!==count)throw Error('Insufficient reachable spawn sites')
  const sequence=shuffled(mix)
  return positions.map((p,i)=>{
   const type=sequence[i%sequence.length]
   return {...p,id:i+1,type,...variants[type],angle:random()*2*PI,phase:random(),
    hit:0,fallen:0,wait:0,attack:false,moving:false,state:'idle',think:random()*.65,
    memory:0,goal:null,waypoint:null,stuck:0,outside:0,tick:0,interval:random()*.62}
  })
 }

 // Reintroduce stragglers only away from the player. Prefer known, connected
 // paths by the contracting boundary. At the end bring the last wave closer.
 function regroup(g,e,final){
  const z=g.zone,p=g.player
  for(let i=0;i<36;i++){
   const anchor=final&&distance(p,z)<z.radius?p:z
   const d=anchor===p?17+random()*17:z.radius*(.4+random()*.48)
   const q=nav.snap(offset(anchor,e.id*2.4+i*2.4+random(),d))
   if(distance(q,z)>z.radius-1||!nav.reachable(q))continue
   if(distance(q,p)<(final?15:32)||g.enemies.some(a=>a.hp&&a!==e&&(q.x-a.x)**2+(q.z-a.z)**2<4))continue
   Object.assign(e,q,{goal:null,waypoint:null,think:0,stuck:0,outside:0,memory:0,state:'idle'})
   return true
  }
  return false
 }
 function approachCar(e,pose){
  const [u,v]=pose.inverse(e.x,e.z)
  const a=max(-1.65,min(1.65,u)),b=max(-2.83,min(2.83,v))
  const [x,z]=pose.at(a,b)
  return {x,z}
 }
 function decide(g,e,d){
  const p=g.player,car=g.car
  const visible=d<(g.crouch?11:23)&&!p.level&&nav.sight(e,p,car)
  const heard=d<g.noise
  const final=g.zone.radius<=65
  if(visible||heard||final){
   if(visible&&!['chasing','attacking'].includes(e.state)&&d<19)g.sound('alert',e)
   e.state=visible?'chasing':'investigating'
   e.memory=visible?6:4
   e.goal=car?approachCar(e,car.pose):{x:p.x,z:p.z}
  }else if(e.memory>0&&e.goal){
   if(e.state!=='investigating'||distance(e,e.goal)<1)e.state='searching'
  }else if(distance(e,g.zone)>g.zone.radius*.95){
   e.state='wandering'
   e.goal=offset(e,bearing(e,g.zone),min(22,distance(e,g.zone)))
  }else if(!e.goal||e.state!=='wandering'||distance(e,e.goal)<.5||e.stuck>.8){
   e.state=random()<.27?'idle':'wandering'
   const q=offset(e,random()*2*PI,2+random()*5)
   e.goal=e.state==='wandering'&&nav.clear(q)?q:null
   if(!e.goal)e.state='idle'
   e.stuck=0
  }
  e.waypoint=e.goal&&(d>75?e.goal:nav.next(e,e.goal))
  e.think=d<35?.26+random()*.15:1.6+random()*1.4
  if(e.state==='idle')e.think+=.9
  if(d<10&&e.goal&&random()<.1)g.sound('shuffle',e)
 }
 function turn(e,a,dt){
  const da=Math.atan2(sin(a-e.angle),cos(a-e.angle))
  e.angle+=da*(1-Math.exp(-13*dt))
 }
 function step(g,e,d,dt){
  const p=g.player,car=g.car
  e.wait-=dt;e.think-=dt;e.memory-=dt;e.attack=e.moving=false
  e.phase+=dt
  if(e.hit>0){
   e.swing=0
   if(e.impulse>0){
    const q=e.impulse*(1-Math.exp(-14*dt))
    nav.move(e,q*cos(e.knock),q*sin(e.knock));e.impulse-=q
   }
   e.hit=max(0,e.hit-dt);e.state='stunned';e.think=0
   e.goal={x:p.x,z:p.z};e.memory=5
   return
  }
  // Telegraph a swipe. Re-evaluate reach and occlusion on its contact
  // frame, so dodging or interrupting it prevents damage.
  const reach=car?3.35:e.type==='heavy'?1.42:1.19
  const near=!p.level&&(!g.riding||car)&&d<reach&&
   (car?distance(e,approachCar(e,car.pose))<.24:abs(g.floor(p)-g.floor(e))<1.25)&&nav.sight(e,p,car)
  if(near||e.swing>0){
   const duration=e.type==='runner'?.64:e.type==='heavy'?1.12:.86
   if(near)turn(e,bearing(e,p),dt)
   e.think=0
   if(!e.swing&&near&&e.wait<=0){
    g.sound('snarl',e)
    e.swing=.001;e.wait=duration+.52;e.swingCar=car;e.armSide=!e.armSide
   }
   if(e.swing>0){
    const next=e.swing+dt/duration
    if(e.swing<.45&&next>=.45&&near&&e.swingCar===car){
     if(car?.hp>0)g.damageCar(e.damage*.31)
     else g.damagePlayer(e.damage,e)
    }
    e.swing=next>=1?0:next
   }
   e.attack=!!e.swing;e.state=e.attack?'attacking':'chasing'
   return
  }
  if(e.think<=0||d<g.noise&&e.state==='idle')decide(g,e,d)
  const q=e.waypoint
  if(!q)return
  // Steer toward the current position at close range instead of chasing
  // a waypoint that can be several metres behind a sprinting player.
  const dest=d<5&&!car&&!p.level&&e.state==='chasing'&&nav.direct(e,p)?p:q
  const a=bearing(e,dest),gap=distance(e,dest)
  if(gap<.15){e.think=0;return}
  turn(e,a,dt)
  let speed=e.speed*(e.state==='wandering'?.49:1)
  if(e.type==='shadow')speed*=1+.43*sin(e.phase*4)
  // Brake for turns before committing the stride.
  const stride=min(speed*dt*max(.14,cos(a-e.angle)),gap),x=e.x,z=e.z
  nav.move(e,cos(a)*stride,sin(a)*stride)
  e.moving=hypot(e.x-x,e.z-z)>stride*.2
  if(e.moving)e.stuck=0
  else e.stuck+=dt
 }
 const separate=contactSolver(nav)
 function update(g,dt){
  nav.begin()
  let alive=0
  for(const e of g.enemies)if(e.hp>0)alive++
  let regroupBudget=4
  const survivors=ceil(g.enemies.length*.1)+1
  for(let i=0;i<g.enemies.length;i++){
   const e=g.enemies[i]
   if(!e.hp){
    e.fallen+=dt;e.state='defeated';e.moving=e.attack=false
    continue
   }
   const d=distance(e,g.player)
   e.tick+=dt
   if(d>65&&e.tick<e.interval||d>30&&e.tick<.13)continue
   e.interval=.62
   const delta=e.tick;e.tick=0
   const final=g.zone.radius<=65
   if(distance(e,g.zone)>g.zone.radius)e.outside+=delta
   else e.outside=0
   // Let the storm thin the horde, retaining a last group that must be
   // defeated in combat. Re-route blocked enemies instead of crossing walls.
   if(e.outside>12+e.id%17&&alive>survivors){
    g.defeat(e,'storm');alive--;continue
   }
   if((e.outside>10&&alive<=survivors||final&&d>40&&distance(g.player,g.zone)<g.zone.radius||e.stuck>5)&&
      (d>32||!nav.sight(e,g.player,g.car))&&regroupBudget>0){
    regroupBudget--
    if(regroup(g,e,final))continue
   }
   e.preX=e.x;e.preZ=e.z
   step(g,e,d,min(.65,delta))
  }
  separate(g)
 }
 return {nav,spawn,bounds,points,finalPoint,populate,update}
}
