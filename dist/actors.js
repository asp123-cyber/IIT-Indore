// Kenney Animated Characters Retro. Three index sets share a single stream
// of poses. The GPU and the software renderer consume the same moved faces.
const {abs,cos,sin,min,max,hypot,PI}=Math
const nil=[0,-100,0],detail=[4,6,8,10],range=[72,100,135,170]
const accents={bat:0xb77d42,pulse:0x39e5ff,rapid:0xf9b748,heavy:0xce8aff,cell:0xffd55c,
 health:0xff535c,shield:0x459dff,boost:0x6eff93,repair:0xff8b3d}
const distanceOrder=(a,b)=>a.priority-b.priority
export function actorRig(lib,buffer){
 const size=new DataView(buffer).getUint32(0,true)
 const {faces,vertices,skins,clips,palette,lods,hands,arms}=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,4,size)))
 const offset=4+size+size%2,data=new Int16Array(buffer,offset)
 const colors=new Uint8Array(buffer,offset+palette,faces*skins.length*3)
 const meshes=lods.map(([start,n])=>{
  const table=new Uint16Array(buffer,offset+start,4*n)
  const points=new Set()
  for(let j=0;j<table.length;j+=4)points.add(table[j]).add(table[j+1]).add(table[j+2])
  return {n,table,points:Uint16Array.from(points)}
 })
 const arm=new Uint8Array(vertices),scratch=new Float32Array(vertices*3)
 for(const i of arms)arm[i]=1

 // Keep a fixed budget for the player, the ten closest detailed opponents
 // and a bounded set of lower detail rigs. Simulation has its own budget.
 function moving(id,draw,radius=2){
  const owner={key:'survival'+id,actor:true,speed:1,hidden:true,radius}
  const part=lib.record(owner,draw)
  owner.parts=[part]
  return {owner,part,last:-1,entity:null}
 }
 function hide(body,refresh){
  if(body.owner.hidden)return
  body.owner.hidden=true;body.entity=null
  // Collapsing the vertices also makes this slot disappear in WASM.
  const {source,write}=body.part
  for(let i=0;i<source.length;i+=20)for(let j=i;j<i+15;j+=5)write(j,0,-100,0)
  refresh(body.owner)
 }
 function show(body,x,y,z,t,refresh){
  const owner=body.owner
  owner.x=x;owner.y=y;owner.z=z;owner.hidden=false
  body.last=t
  refresh(owner)
 }
 function character(id,mesh){
  const body=moving(id,()=>{
   // Negative lighting excludes the moving bodies from cached sun maps.
   for(let i=0;i<mesh.n;i++)lib.tri(nil,nil,nil,0,0,-1.21)
  })
  body.mesh=mesh
  body.local=new Float32Array(mesh.points.length*3)
  return body
 }
 const human=character('Player',meshes[0])
 const crowd=Array.from({length:100},(_,i)=>character(i,meshes[i<10?1:2]))
 function colorize(body,skin,hit){
  if(body.skin===skin&&body.hit===hit)return
  const {table}=body.mesh
  for(let i=0;i<table.length;i+=4){
   const j=3*(skin*faces+table[i+3])
   const col=hit?0xffcf9d:colors[j]<<16|colors[j+1]<<8|colors[j+2]
   body.part.tint(i/4,col)
  }
  body.skin=skin;body.hit=hit
 }

 // Preserve the last local pose during clip changes. Distance, rather than
 // frame time, drives the gait. Crossfades never interpolate world positions.
 function pose(body,e,g,refresh){
  const t=g.elapsed,player=body===human,fresh=body.entity!==e
  const dt=fresh?0:max(0,t-body.last)
  const heavy=e.type==='heavy',shadow=e.type==='shadow',runner=e.type==='runner'
  const scale=heavy?1.19:shadow?1.09:runner?.95:1
  const width=heavy?1.47:shadow?.84:scale
  const alive=player||e.hp>0
  const moving=player?g.moving:e.moving,running=player?g.running:(runner||shadow)&&e.state!=='wandering'
  const clip=!alive?'death':player&&g.jump>0?'jump':player&&g.crouch?'crouch':
   e.state==='attacking'?'attack':moving?running?'run':'walk':'idle'
  const [base,n,seconds]=clips[clip]
  const travelled=fresh?0:hypot(e.x-body.x,e.z-body.z)
  if(fresh||body.clip!==clip){
   body.since=t;body.clip=clip
   body.gait=fresh?(e.phase||0)%1:body.gait
   body.blend=fresh?1:0
  }
  if(moving&&travelled<2)body.gait=(body.gait+travelled/(scale*(running?2.42:1.18)))%1
  const age=t-body.since
  let phase
  if(clip==='death')phase=(n-1)*min(1,e.fallen/.72)
  else if(clip==='attack')phase=(n-1)*(e.swing||0)
  else if(clip==='jump')phase=(n-1)*min(1,g.jumpTime/g.jumpDuration)
  else if(clip==='crouch')phase=(n-1)*min(1,age/.21)
  else if(clip==='walk'||clip==='run')phase=n*body.gait
  else phase=n*((age+(clip==='idle'?e.phase||0:0))%seconds)/seconds
  const i=Math.floor(phase),f=phase-i,a=base/2+i*vertices*3,b=base/2+(i+1)%n*vertices*3
  const blend=body.blend=min(1,body.blend+dt*7)
  const angle=e.angle??e.yaw,c=cos(angle),s=sin(angle)
  // The low-detail source was also exported with every frame on the ground.
  const flight=clip==='run'&&!player?.061*max(0,-cos(4*PI*(body.gait-.17)))**2:0
  const x=e.x,z=e.z,y=player?e.y:g.floor(e)+flight*scale
  const recoil=alive&&!player&&e.hit>0?min(1,e.hit*5):0
  const armed=player&&g.weapon&&clip!=='jump'
  const raise=armed?min(1,(g.flash||0)*7):0
  const shoot=clips.shoot[0]/2+(6+Math.round(raise))*vertices*3
  const {points,table}=body.mesh,{local}=body
  let ground=Infinity
  for(let j=0;j<points.length;j++){
   const vertex=points[j],q=vertex*3
   for(let d=0;d<3;d++){
    let next=data[a+q+d]*(1-f)+data[b+q+d]*f
    if(armed&&arm[vertex]){
     const shift=d===1&&g.crouch?-340:d===2?-raise*78:0
     next=data[shoot+q+d]+shift
    }
    const k=j*3+d
    local[k]+=(next-local[k])*blend
   }
   ground=min(ground,local[j*3+1])
  }
  // Realign the lowest interpolated foot even after a detail-level swap.
  for(let j=0;j<points.length;j++){
   const k=j*3,q=points[j]*3
   const u=local[k]*.001*width,h=(local[k+1]-ground)*.001*scale
   const v=local[k+2]*.001*scale-recoil*h*.16
   scratch[q]=x+c*v+s*u;scratch[q+1]=y+h;scratch[q+2]=z+s*v-c*u
  }
  colorize(body,player?g.skin||0:shadow?4:heavy?2:runner?3:2+e.id%2,recoil>.68)
  const write=body.part.write
  for(let j=0,k=0;j<table.length;j+=4,k+=20)for(let d=0;d<3;d++){
   const q=3*table[j+d]
   write(k+d*5,scratch[q],scratch[q+1],scratch[q+2])
  }
  body.entity=e;body.x=x;body.z=z
  show(body,x,y+1,z,t,refresh)
 }

 // Each collectible has a small luminous band and a rotating solid model.
 // The marked faces use the equipment's accent color. A pair of sliding
 // fins distinguishes the rapid blaster, pulse blaster and launcher.
 const itemDark=0x1d3043,itemLight=0xcad5dd,accent=0x12abcd
 function model(id,blaster,held=false){
  const body=moving(id,()=>{
   if(blaster){
    lib.box(0,-.06,0,.59,.17,.15,itemDark)
    lib.box(.045,.03,0,.44,.071,.18,accent)
    lib.box(-.15,-.24,0,.11,.19,.10,itemDark)
    lib.box(-.21,.108,0,.11,.052,.082,itemLight)
    lib.box(.268,-.083,0,.085,.20,.17,accent)
   }else{
    lib.box(0,-.17,0,.50,.32,.32,itemDark)
    lib.box(0,-.09,0,.51,.09,.33,accent)
    lib.box(0,.01,0,.30,.052,.10,itemLight)
    lib.box(0,-.15,0,.06,.226,.346,accent)
   }
   if(!held)lib.band(0,0,.415,.445,-.75,-.75,accent,0,12)
  },1.25)
  const src=body.part.source,words=new Uint32Array(src.buffer)
  body.painted=[]
  for(let i=15;i<words.length;i+=20)if(words[i]===0xcdab12)body.painted.push((i-15)/20)
  return body
 }
 const guns=Array.from({length:8},(_,i)=>model('Gun'+i,true))
 const crates=Array.from({length:11},(_,i)=>model('Kit'+i,false))
 const held=model('Held',true,true)
 function item(body,kind,x,y,z,t,angle,refresh,ringOnly=false){
  if(kind!==body.kind){
   body.kind=kind
   for(const i of body.painted)body.part.tint(i,accents[kind])
  }
  const {write,source}=body.part
  const c=cos(angle),s=sin(angle),height=body===held?y:y+.79+.04*sin(t*3)
  const length=kind==='heavy'?1.34:kind==='rapid'?.82:kind==='cell'?.57:1
  const thick=kind==='heavy'?1.55:kind==='rapid'?.78:kind==='boost'?.75:1
  for(let i=0;i<source.length;i+=20)for(let j=i;j<i+15;j+=5){
   const ring=source[j+1]<-.55
   const u=source[j]*(ring?1:length),v=source[j+2]*(ring?1:thick)
   if(kind==='bat'){
    const shaft=(source[j]+.295)*1.45,arc=body.arc||0
    const forward=shaft*(.5+.42*arc)+source[j+1]*.16
    write(j,x+c*forward-s*v*.34,height+shaft*(.79-.73*arc),z+s*forward+c*v*.34)
    continue
   }
   write(j,x+c*u-s*v,ring?y+.058:ringOnly?-100:height+source[j+1]*thick,z+s*u+c*v)
  }
  show(body,x,height,z,t,refresh)
 }
 function equipment(g,refresh){
  held.arc=sin(Math.PI*g.swing/.62)
  if(g.world.cast?.field)hide(held,refresh)
  else if(g.weapon&&g.world.cast&&!g.first&&!g.riding){
   const p=g.player,a=p.angle??p.yaw,reach=.56-g.flash*.52
   item(held,g.weapon.kind,p.x+reach*cos(a)-.175*sin(a),p.y+(g.crouch?.815:1.395),p.z+reach*sin(a)+.175*cos(a),g.elapsed,a,refresh)
  }else if(g.weapon&&!human.owner.hidden){
   // Anchor the handle to the actual right hand through every pose blend.
   let x=0,y=0,z=0
   for(const i of hands){x+=scratch[i*3];y+=scratch[i*3+1];z+=scratch[i*3+2]}
   const n=hands.length,a=g.player.angle??g.player.yaw
   item(held,g.weapon.kind,x/n+.15*cos(a),y/n+.13,z/n+.15*sin(a),g.elapsed,a,refresh)
  }else hide(held,refresh)
  let gun=0,crate=0
  for(const loot of g.loot){
   if(loot.taken||(loot.x-g.player.x)**2+(loot.z-g.player.z)**2>35**2)continue
   const weapon=loot.kind==='pulse'||loot.kind==='rapid'||loot.kind==='heavy'
   const body=weapon?guns[gun++]:crates[crate++]
   if(!body)continue
   const kit=!!g.world.cast?.field?.ranges[loot.kind]
   const custom=kit||!!g.world.cast?.supplies?.ranges[loot.kind]
   if(kit)g.world.cast.gear.push(loot)
   else if(custom)g.world.cast.items.push(loot)
   if(body.entity===loot&&body.custom===custom&&g.elapsed-body.last<.04)continue
   body.custom=custom
   body.entity=loot
   item(body,loot.kind,loot.x,g.floor(loot),loot.z,g.elapsed,g.elapsed*1.4,refresh,custom)
  }
  for(;gun<guns.length;gun++)hide(guns[gun],refresh)
  for(;crate<crates.length;crate++)hide(crates[crate],refresh)
 }

 // Tessellate the nearest arc rather than stretching a fixed polygon over
 // several kilometres. A narrow moving ribbon is visible even in WASM.
 const segments=192
 const edge=moving('Edge',()=>{
  for(let i=0;i<segments;i++){
   lib.quad(nil,nil,nil,nil,0x1379ff,54,-1.91)
   lib.quad(nil,nil,nil,nil,0x2dd6ff,0,-1.33)
  }
 },445)
 function boundary(g,cam,refresh){
  const {x,z,radius:r}=g.zone,t=g.elapsed
  const dx=cam.x-x,dz=cam.z-z,d=hypot(dx,dz)
  if(abs(d-r)>235)return hide(edge,refresh)
  if(edge.entity===g.zone&&t>=edge.last&&t-edge.last<.075)return
  const half=r<245?PI:Math.asin(235/r)
  const start=half===PI?0:Math.atan2(dz,dx)-half
  const step=2*half/segments,{write}=edge.part
  let ax,ay,az,ah
  for(let i=0;i<=segments;i++){
   const a=start+i*step,bx=x+r*cos(a),bz=z+r*sin(a),by=g.world.floor(bx,bz)
   const bh=by+.21+.095*sin(a*42-t*4)
   if(i){
    const k=(i-1)*80
    write(k,ax,ay-.15,az);write(k+5,bx,by-.15,bz);write(k+10,bx,by+5,bz)
    write(k+20,ax,ay-.15,az);write(k+25,bx,by+5,bz);write(k+30,ax,ay+5,az)
    write(k+40,ax,ah,az);write(k+45,bx,bh,bz);write(k+50,bx,bh+.087,bz)
    write(k+60,ax,ah,az);write(k+65,bx,bh+.087,bz);write(k+70,ax,ah+.087,az)
   }
   ax=bx;ay=by;az=bz;ah=bh
  }
  edge.entity=g.zone
  show(edge,cam.x,cam.y,cam.z,t,refresh)
 }

 // Small, non-graphic dark green marks conform to the changing slope of
 // the car's bonnet or boot. Repaired cars immediately relinquish the slot.
 const drops=[[-.15,.12,.11],[.045,.084,.055],[-.23,.31,.034],[-.026,.24,.027],[.18,.18,.04]]
 const marks=Array.from({length:4},(_,i)=>moving('Paint'+i,()=>{
  for(let j=0;j<drops.length*8;j++)lib.tri(nil,nil,nil,0x792d26,0,-.87)
 },3))
 function decals(g,cam,refresh){
  let count=0
  for(const car of g.world.cars){
   const p=car.pose
   if(!(car.splatter>0)||(p.x-cam.x)**2+(p.z-cam.z)**2>42**2)continue
   const body=marks[count++],rear=car.splatRear,sign=rear?-1:1
   const suv=car.model==='suv',sport=car.model==='coupe'
   const belt=suv?1.22:sport?.959:1.067
   const start=rear?(suv?1.81:sport?1.39:1.66):suv?1.01:1.26
   const length=(rear&&suv?1.865:2.09)-start
   const vertex=(i,u,v)=>{
    const z=(start+length*v)*sign
    const y=belt-v*v*(rear?.064:sport?.224:suv?.056:.188)+(1-(u/.88)**2)*(suv?.027:.045)
    body.part.write(i,p.x+p.c*u-p.s*z,car.y+y+.012,p.z+p.s*u+p.c*z)
   }
   let k=0
   for(const [u,v,size] of drops){
    for(let i=0;i<8;i++){
     vertex(k,u,v+.19)
     for(let j=0;j<2;j++){
      const a=(i+j)*PI*.25,r=size*min(1,car.splatter*2)*((i+j)%2?.72:1.13)
      vertex(k+5+j*5,u+r*cos(a),v+.19+r*sin(a)*1.45)
     }
     k+=20
    }
   }
   show(body,p.x,car.y+1,p.z,g.elapsed,refresh)
   if(count===marks.length)break
  }
  for(;count<marks.length;count++)hide(marks[count],refresh)
 }

 // Fade only pursuers between the shoulder camera and the survivor.
 // Simulation, shadow and radar still track their real position.
 function obstruction(g,cam,e){
  if(g.first||g.riding)return 0
  const x=g.player.x-cam.x,z=g.player.z-cam.z,l=hypot(x,z)
  if(l<.1)return 0
  const dx=e.x-cam.x,dz=e.z-cam.z
  const along=(dx*x+dz*z)/l,side=abs(dx*z-dz*x)/l
  const amount=min(1,(along+.75)*2,(l-along)*2.6,((e.type==='heavy'?1.14:1)-side)*2.5)
  return amount>0?amount*amount*(3-2*amount):0
 }
 const candidates=[]
 const visible=[],free=[],pending=[]
 function enemies(g,cam,refresh){
  const q=g.quality??1,far=range[q],c=cos(cam.yaw),s=sin(cam.yaw)
  const slope=max(1,(globalThis.innerWidth||16)/(globalThis.innerHeight||9))*.86
  visible.length=0
  for(const e of g.enemies){
   if(!e.hp&&e.fallen>1.42)continue
   const dx=e.x-cam.x,dz=e.z-cam.z,d2=dx*dx+dz*dz
   if(d2>far*far)continue
   // Widen the frustum for third-person shoulder offsets and tall enemies.
   const ahead=dx*c+dz*s
   if(d2>36&&(ahead< -2||abs(dx*s-dz*c)>ahead*slope+4))continue
   e.occlusion=d2<18?obstruction(g,cam,e):0
   if(e.occlusion>=.999||(!g.world.cast&&e.occlusion>.5))continue
   const entry=candidates[visible.length]??={entity:null,distance:0}
   entry.entity=e;entry.distance=d2
   entry.priority=d2*(e.detailed?.77:1)
   visible.push(entry)
  }
  visible.sort(distanceOrder)
  if(g.world.cast){
   // Every WebGL quality and weather uses the same infected mesh.
   // Budget animation frequency instead of swapping to a different body.
   const limit=[112,120,128,136][q],near=[16,22,28,36][q]
   for(let i=0;i<visible.length;i++){
    const {entity:e,distance:d}=visible[i]
    e.detailed=i<limit
    if(!e.detailed)continue
    e.poseInterval=d<near*near?0:d<45**2?.045:d<80**2?.085:.15
    g.world.cast.actors.push(e)
   }
   for(const body of crowd)hide(body,refresh)
   return
  }
  // Retain slot ownership across distance-order swaps for smooth blends.
  // Never overrun the fixed scene buffer, even if every opponent converges.
  visible.length=min(visible.length,crowd.length)
  let close=0
  while(close<visible.length&&close<detail[q]&&visible[close].distance<40**2)close++
  close=max(close,visible.length-90)
  assign(0,10,0,close,g,refresh)
  assign(10,100,close,visible.length,g,refresh)
 }
 function assign(start,end,lo,hi,g,refresh){
  free.length=pending.length=0
  for(let i=start;i<end;i++)crowd[i].next=null
  for(let i=lo;i<hi;i++){
   const entry=visible[i]
   let j=start
   while(j<end&&crowd[j].entity!==entry.entity)j++
   if(j===end)pending.push(entry)
   else crowd[j].next=entry
  }
  for(let i=start;i<end;i++)if(!crowd[i].next)free.push(crowd[i])
  for(const entry of pending)free.pop().next=entry
  for(let i=start;i<end;i++){
   const body=crowd[i],entry=body.next
   if(!entry){hide(body,refresh);continue}
   const d=entry.distance,e=entry.entity
   const step=d<16**2||e.hit||!e.hp?0:d<36**2?.045:d<66**2?.085:.16
   if(body.entity!==e||g.elapsed-body.last>=step)pose(body,e,g,refresh)
  }
 }
 function draw(g,cam,refresh){
  const cast=g.world.cast
  if(cast)cast.begin(g)
  if(cast&&!g.first&&!g.riding)cast.actors.push(g.player)
  if(cast||g.first||g.car||g.riding)hide(human,refresh)
  else pose(human,g.player,g,refresh)
  equipment(g,refresh)
  enemies(g,cam,refresh)
  boundary(g,cam,refresh)
  decals(g,cam,refresh)
 }
 return {draw}
}
