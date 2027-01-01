import {createHunt,center,bearing,distance,offset} from './hunt.js'
import {vsb} from './layout.js'
const $=id=>document.getElementById(id)
const {sin,cos,PI,hypot,min,max,ceil,abs}=Math
const clamp=(x,a,b)=>min(max(x,a),b)
const signed=a=>Math.atan2(sin(a),cos(a))
export function survival(world,cam,keys,stick,refresh,disturb){
 const g=createHunt(world),rig=world.actors
 document.body.classList.add('surviving')
 const hud=document.createElement('section')
 hud.id='game'
 hud.innerHTML=`
 <div id="hurt"></div>
 <div id="vitals"><div class="gTag"><span class="pulse"></span> SURVIVAL <span id="clock"></span></div>
 <div class="health"><b>+</b><div><div id="life"></div></div><strong id="hp"></strong></div>
 <div class="gStats"><span id="kills"></span><span id="zone"></span></div></div>
 <div id="mission"></div>
 <div id="gActions"><button id="camMode" aria-label="Switch camera (V)">1P</button><button id="pauseGame" aria-label="Pause (Esc)"><svg width="18" height="18" viewBox="0 0 18 18" fill="currentColor" aria-hidden="true"><path d="M4 2h3v14H4zm7 0h3v14h-3z"/></svg></button></div>
 <canvas id="radar" width="280" height="280"></canvas>
 <div id="sight"></div><div id="hitMark">×</div><div id="beacon"></div>
 <div id="blaster"><svg viewBox="0 0 320 205"><path fill="#182a36" d="M110 25l50 6 160 143v31H147L78 73V40z"/><path fill="#57717c" d="M78 40l38-22 45 9-47 26z"/><path fill="#9cadb1" d="M114 53l47-26 141 109-81 60z"/><path fill="#1a3448" d="M95 38l18-11 37 9 75 64-38 17z"/><path fill="#59f5ed" d="M125 50l12-6 62 52-13 7zM84 60l21 7 50 65-23-8z"/><path fill="#f3ac4a" d="M210 183l77-58 13 9-78 62zM142 175l22 30h-16l-25-37z"/></svg></div>
 <div id="gPad"><button id="sprint">Sprint</button><button id="shoot">Fire</button></div>
 <div id="gHelp">WASD move · Shift sprint · Drag to aim · Click or Space to fire · V camera</div>
 <div id="gCover"><article><div class="gTag"><span class="pulse"></span> SIMROL &nbsp; / &nbsp; SURVIVAL</div><h1 id="gTitle"></h1><p id="gCopy"></p>
 <div id="gLegend"><span>◆ Blaster</span><span>● Zombies</span><span>◯ Safe zone</span></div>
 <div class="gButtons"><button id="gStart"></button><button id="gExit">Explore campus</button></div></article></div>`
 document.body.append(hud)
 let first=false,trigger=false,sprint=false,shown='',lastRing=-1,lastDraw=-1,dirty=true
 const lobby={x:vsb.site.x,z:vsb.site.z}
 const radar=$('radar').getContext('2d')
 function clear(){
  trigger=sprint=false;keys.clear();stick.x=stick.y=0
  $('stick').firstElementChild.style.transform=''
 }
 function panel(){
  if(shown===g.status)return
  shown=g.status;clear();dirty=true
  const count=g.enemies.filter(e=>!e.hp).length
  $('gCover').hidden=shown==='playing'
  hud.classList.toggle('playing',shown==='playing')
  document.body.classList.toggle('inRound',shown==='playing')
  if(shown==='playing')return
  const intro='Find the pulse blaster in a VSB ground-floor room. Defeat five zombies before the safe zone closes.'
  const tips=matchMedia('(pointer: coarse)').matches?'Joystick to move · Swipe to aim · Hold Fire':'WASD to move · Drag to aim · Click or hold Space to fire'
  const result=count+' / 5 cleared in '+Math.floor(g.elapsed)+' seconds.'
  const [title,text,button]={
   ready:['Campus survival',intro,'Start game'],paused:['Paused','Your round is on hold.','Resume'],
   lost:['Overrun',result+' Try another route.','Try again'],won:['Campus clear',result,'Play again']
  }[shown]
  $('gTitle').textContent=title;$('gCopy').textContent=text+'\n\n'+tips
  $('gStart').textContent=button
 }
 function pause(){
  if(g.status==='playing'){g.status='paused';panel()}
 }
 $('gStart').onclick=()=>{
  if(['lost','won'].includes(g.status)){g.restart();lastRing=lastDraw=-1}
  g.status='playing';panel();disturb()
 }
 $('gExit').onclick=()=>{const u=new URL(location.href);u.searchParams.delete('mode');u.searchParams.set('place','24');location.href=u.href}
 $('pauseGame').onclick=pause
 $('camMode').onclick=()=>{first=!first;$('camMode').textContent=first?'3P':'1P'}
 addEventListener('blur',pause)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
 const press=(id,set)=>{
  const el=$(id)
  el.onpointerdown=e=>{el.setPointerCapture(e.pointerId);set(true)}
  el.onlostpointercapture=()=>set(false)
  el.oncontextmenu=e=>e.preventDefault()
 }
 press('shoot',v=>{trigger=v;if(v)g.fire()})
 press('sprint',v=>sprint=v)
 function look(dx,dy){
  if(g.status!=='playing')return
  g.player.yaw+=dx;g.player.pitch=clamp(g.player.pitch+dy,-1.12,1.08)
 }
 function controls(canvas){
  let drag
  canvas.onpointerdown=e=>{
   if(g.status!=='playing')return
   canvas.setPointerCapture(e.pointerId);drag={id:e.pointerId,x:e.clientX,y:e.clientY,d:0}
  }
  canvas.onpointermove=e=>{
   if(drag?.id!==e.pointerId)return
   const x=e.clientX-drag.x,y=e.clientY-drag.y
   drag.d+=hypot(x,y);drag.x=e.clientX;drag.y=e.clientY;look(x*.005,-y*.004)
  }
  canvas.onpointerup=e=>{if(drag?.id===e.pointerId&&drag.d<7)g.fire();drag=null}
  canvas.onpointercancel=()=>drag=null
  const pad=$('stick')
  pad.onpointerdown=e=>{pad.setPointerCapture(e.pointerId);pad.onpointermove(e)}
  pad.onpointermove=e=>{
   if(!pad.hasPointerCapture(e.pointerId))return
   const b=pad.getBoundingClientRect(),x=e.clientX-b.left-b.width/2,y=e.clientY-b.top-b.height/2
   const len=max(b.width*.31,hypot(x,y))
   stick.x=x/len;stick.y=y/len
   pad.firstElementChild.style.transform='translate('+stick.x*24+'px,'+stick.y*24+'px)'
  }
  pad.onlostpointercapture=()=>{stick.x=stick.y=0;pad.firstElementChild.style.transform=''}
  addEventListener('keydown',e=>{
   if(e.ctrlKey||e.metaKey||e.altKey)return
   if(e.code==='Escape'&&!e.repeat){if(g.status==='paused')$('gStart').click();else pause();return}
   if(g.status!=='playing')return
   if(e.code==='KeyV'&&!e.repeat)$('camMode').click()
   if(/^(Key[WASD]|ShiftLeft|ShiftRight|Arrow.*|Space)$/.test(e.code)){
    e.preventDefault();keys.add(e.code)
    if(e.code==='Space'&&!e.repeat)g.fire()
   }
  })
  addEventListener('keyup',e=>keys.delete(e.code))
 }
 function drawRadar(){
  const p=g.player,c=radar
  const local=a=>{const theta=bearing(p,a)-p.yaw,d=distance(p,a)*2.5;return [140+sin(theta)*d,140-cos(theta)*d]}
  function circle(x,y,r,fill,stroke){
   c.beginPath();c.arc(x,y,r,0,2*PI)
   if(fill){c.fillStyle=fill;c.fill()}
   if(stroke){c.strokeStyle=stroke;c.lineWidth=3;c.stroke()}
  }
  c.clearRect(0,0,280,280)
  circle(140,140,140,'#071c22dc')
  circle(...local(center),g.radius*2.5,'#144a485e','#72f8ef')
  c.save();c.translate(...local({x:vsb.site.x,z:vsb.site.z}));c.rotate(vsb.site.a-p.yaw-PI/2)
  c.scale(2.5,2.5);c.fillStyle='#9cd4c747'
  for(const s of [-1,1])c.fillRect(s*26-7,-26.5,14,53)
  c.fillRect(-19,-6,38,12);c.fillRect(-4,-10,8,20)
  c.clearRect(-27.4,-23,2.8,46);c.clearRect(24.6,-23,2.8,46);c.clearRect(-26,-1.35,52,2.7)
  c.restore()
  for(const a of g.enemies)if(a.hp){
   let [x,y]=local(a),k=max(1,hypot(x-140,y-140)/129)
   circle(140+(x-140)/k,140+(y-140)/k,a.fast?8:6,a.fast?'#ff635c':'#ff9c70','#502928')
  }
  if(!g.armed){
   const [x,y]=local(g.pickup),k=max(1,hypot(x-140,y-140)/128)
   c.save();c.translate(140+(x-140)/k,140+(y-140)/k);c.rotate(.785);c.fillStyle='#ffdb73';c.fillRect(-9,-9,18,18);c.restore()
  }
  c.beginPath();c.moveTo(140,122);c.lineTo(153,155);c.lineTo(140,149);c.lineTo(127,155);c.closePath();c.fillStyle='white';c.fill()
 }
 function drawUI(inside){
  const p=g.player,left=g.enemies.filter(e=>e.hp),unsafe=distance(center,p)>g.radius
  const [u,v]=vsb.site.inverse(p.x,p.z)
  const enter=!g.armed&&abs(u)<8&&v>1.3
  const target=unsafe?center:enter?lobby:!g.armed?g.pickup:left.sort((a,b)=>distance(p,a)-distance(p,b))[0]
  const diff=target?signed(bearing(p,target)-p.yaw):0
  const d=target?roundDistance(p,target):0
  const direction=abs(diff)<.27?'↑':diff<0?'←':'→'
  const room='G'+String(g.room).padStart(2,'0')
  $('mission').textContent=unsafe?'Return to the safe zone':!g.armed?
   (enter?'VSB · Ground-floor lobby':'Find blaster · '+(d<7?room:vsb.site.inverse(g.pickup.x,g.pickup.z)[0]<0?'West corridor':'East corridor')):
   left.length?'Clear the zone':'Area secure'
  $('beacon').textContent=target?direction+'  '+d+' m':''
  $('clock').textContent=Math.floor(g.elapsed/60)+':'+String(Math.floor(g.elapsed%60)).padStart(2,'0')
  $('life').style.width=g.hp+'%';$('hp').textContent=ceil(g.hp)
  $('zone').textContent='◯  '+ceil(g.radius)+' m'
  $('kills').textContent=(5-left.length)+' / 5 cleared'
  $('hurt').style.opacity=unsafe?.8:g.damage*2
  $('shoot').disabled=!g.armed;$('shoot').textContent=g.armed?'Fire':'Locked'
  $('sight').classList.toggle('locked',g.armed&&!!g.target())
  $('hitMark').hidden=!g.hit
  $('blaster').hidden=!inside||!g.armed
  hud.classList.toggle('shot',!!g.flash)
  drawRadar()
 }
 function roundDistance(a,b){return Math.round(distance(a,b))}
 function draw(){
  const p=g.player,t=g.elapsed,ground=world.floor(p.x,p.z)
  let back=first?0:3.12,eye=p
  while(back>.6){
   eye=offset(offset(p,p.yaw,-back),p.yaw+PI/2,.21*back)
   if(g.nav.clear(eye)&&g.nav.sight(p,eye))break
   back-=.22
  }
  const inside=back<1.28
  if(inside){back=0;eye=p}
  Object.assign(cam,{x:eye.x,z:eye.z,y:ground+1.56+back*.18,yaw:p.yaw-back*.014,pitch:p.pitch-.036*back})
  rig.pose(0,inside?null:g.flash?'shoot':g.moving?g.running?'run':'walk':'idle',t,p.x,ground,p.z,p.yaw,1,refresh)
  for(const e of g.enemies){
   const clip=!e.hp?e.fallen>.76?null:'death':e.attack?'attack':e.chasing?e.fast?'run':'walk':'idle'
   rig.pose(e.id,clip,e.hp?e.phase:e.fallen,e.x,world.floor(e.x,e.z),e.z,e.angle,e.fast?.95:1.08,refresh)
  }
  if(g.armed){
   const hand=offset(offset(p,p.yaw,.51),p.yaw+PI/2,.29)
   rig.blaster(hand.x,inside?-9:ground+.31,hand.z,p.yaw,refresh,true)
  }else rig.blaster(g.pickup.x,world.floor(g.pickup.x,g.pickup.z),g.pickup.z,t*1.6,refresh)
  if(lastRing!==ceil(g.radius)){lastRing=ceil(g.radius);rig.ring(center.x,center.z,g.radius,refresh)}
  drawUI(inside)
 }
 function advance(dt){
  const k=(a,b)=>+keys.has(a)-keys.has(b)
  if(g.status==='playing'){
   look(k('ArrowRight','ArrowLeft')*dt*1.9,k('ArrowUp','ArrowDown')*dt*1.18)
   g.advance(dt,k('KeyW','KeyS')-stick.y,k('KeyD','KeyA')+stick.x,sprint||keys.has('ShiftLeft')||keys.has('ShiftRight'),trigger||keys.has('Space'))
  }
  panel()
  if(dirty||g.elapsed!==lastDraw){draw();dirty=false;lastDraw=g.elapsed;disturb()}
 }
 advance(0)
 return {game:g,advance,controls}
}
