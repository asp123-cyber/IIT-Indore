import {createHunt,offset} from './hunt.js'
import {interfaceFor,$} from './hud.js'
import {audio} from './game-audio.js'

// Resolve a left press once. An early drag is camera-only. After
// deliberate hold, moving the pointer keeps automatic fire engaged.
export function mouseTrigger(tap,sustain){
 let mode='',x,z,start
 function reset(){
  if(mode==='auto')sustain(false)
  mode=''
 }
 function tick(now){
  if(mode==='pending'&&now-start>=155){
   mode='auto';tap();sustain(true)
  }
 }
 function update(e){
  if(mode==='pending'&&Math.hypot(e.clientX-x,e.clientY-z)>=6){
   tick(e.timeStamp)
   if(mode==='pending')mode='look'
  }
  if(e.buttons&1){
   if(!mode){
    x=e.clientX;z=e.clientY;start=e.timeStamp;mode='pending'
    if(e.buttons&2){mode='auto';tap();sustain(true)}
   }
  }else{
   if(mode==='pending')tap()
   reset()
  }
 }
 return {update,tick,reset}
}

export function survival(world,cam,keys,stick,refresh,disturb,state){
 const g=createHunt(world,Math.random,refresh),ui=interfaceFor(g),sound=audio(g,$)
 let first=false,fire=false,run=false,brake=false,back=3,drag
 let auto=false
 const mouse=mouseTrigger(()=>g.fire(),value=>auto=value)
 function panel(){
  mouse.reset()
  keys.clear();stick.x=stick.y=0;fire=run=brake=g.aim=false;drag=null
  $('stick').firstElementChild.style.transform=''
  ui.panel()
  if(g.status!=='playing')sound.stop()
  disturb()
 }
 function pause(){
  if(g.status==='playing'){g.status='paused';panel()}
 }
 $('pauseGame').onclick=pause
 $('gStart').onclick=()=>{
  const reset=g.status!=='paused'
  if(reset){
   g.restart(ui.level);g.equipRifle();first=false;back=3;g.skin=$('skin').selectedIndex
   const light=$('weather').selectedIndex
   document.body.dataset.weather=light
   state.lighting([0,1,2,2,0][light])
  }
  g.quality=$('preset').selectedIndex-1
  if(g.quality<0)g.quality=state.info.renderer==='WASM'||matchMedia('(pointer:coarse)').matches?0:1
  state.setQuality(g.quality)
  g.status='playing';panel();sound.play(reset)
 }
 $('newGame').onclick=()=>{g.status='ready';panel()}
 $('gExit').onclick=()=>{const u=new URL(location.href);u.search='?place=24';location.href=u.href}
 $('camMode').onclick=()=>{if(g.riding)g.trip.cycle();else first=!first}
 $('mapToggle').onclick=()=>ui.hud.classList.toggle('wideMap')
 $('collect').onclick=()=>g.interact()
 $('vehicle').onclick=g.trip.vehicle
 $('swap').onclick=()=>{
  for(let n=1;n<g.slots.length;n++){
   const i=(g.slot+n)%g.slots.length
   if(g.slots[i])return g.select(i)
  }
 }
 $('reload').onclick=g.recharge
 addEventListener('blur',pause)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
 function press(id,set){
  const b=$(id)
  b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);set(true)}
  b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>set(false)
  b.oncontextmenu=e=>e.preventDefault()
 }
 press('shoot',v=>{fire=v;if(v){sound.unlock();g.fire()}})
 press('leap',v=>{brake=v;if(v)g.leap()})
 press('sprint',v=>run=v)
 function look(dx,dy){
  if(g.riding)return g.trip.look(dx,dy)
  const p=g.player
  p.yaw+=dx;p.pitch=Math.max(-1.1,Math.min(1.1,p.pitch+dy))
 }
 function controls(canvas){
  canvas.oncontextmenu=e=>e.preventDefault()
  canvas.onpointerdown=e=>{
   if(g.status!=='playing')return
   sound.unlock();canvas.setPointerCapture(e.pointerId);drag=e
   if(e.pointerType==='mouse'){
    g.aim=!!(e.buttons&2)
    mouse.update(e)
   }
  }
  canvas.onpointermove=e=>{
   if(drag?.pointerId!==e.pointerId)return
   if(e.pointerType==='mouse'){
    g.aim=!!(e.buttons&2)
    mouse.update(e)
    if(!e.buttons){drag=null;return}
   }
   const k=+$('sense').value*.000039*(g.aim?.6:1)
   const dx=e.clientX-drag.clientX,dy=drag.clientY-e.clientY
   drag=e
   if(!Number.isFinite(dx+dy))return
   look(dx*k,dy*k*(e.pointerType==='mouse'?.74:1))
  }
  function cancel(e){
   if(drag?.pointerId!==e.pointerId)return
   drag=null;mouse.reset();g.aim=false
  }
  canvas.onpointerup=e=>{
   if(drag?.pointerId!==e.pointerId)return
   if(e.pointerType==='mouse')mouse.update(e)
   cancel(e)
  }
  canvas.onpointercancel=canvas.onlostpointercapture=cancel
  const pad=$('stick')
  pad.onpointerdown=e=>{pad.setPointerCapture(e.pointerId);pad.onpointermove(e)}
  pad.onpointermove=e=>{
   if(!pad.hasPointerCapture(e.pointerId))return
   const b=pad.getBoundingClientRect(),x=e.clientX-b.left-b.width/2,y=e.clientY-b.top-b.height/2
   const len=Math.max(b.width*.31,Math.hypot(x,y))
   stick.x=x/len;stick.y=y/len
   pad.firstElementChild.style.transform='translate('+stick.x*24+'px,'+stick.y*24+'px)'
  }
  pad.onlostpointercapture=()=>{stick.x=stick.y=0;pad.firstElementChild.style.transform=''}
  const action={KeyE:'collect',KeyF:'vehicle',KeyV:'camMode',KeyM:'mapToggle',KeyR:'reload'}
  addEventListener('keydown',e=>{
   if(e.metaKey||e.altKey||$('gDialog').open)return
   const k=e.code
   if(k==='Escape'&&!e.repeat){
    if(ui.hud.classList.contains('wideMap'))$('mapToggle').click()
    else if(g.status==='paused')$('gStart').click()
    else pause()
    return
   }
   if(g.status!=='playing')return
   if(!/^(Key[WASDCFEVRM]|ControlLeft|ControlRight|ShiftLeft|ShiftRight|Digit[1234]|Arrow.*|Space)$/.test(k))return
   e.preventDefault();keys.add(k)
   if(e.repeat)return
   if(k==='Space')g.leap()
   if(action[k])$(action[k]).click()
   if(k.startsWith('Digit'))g.select(+k[5]-1)
  })
  addEventListener('keyup',e=>keys.delete(e.code))
 }
 function draw(dt){
  const p=g.player
  if(g.riding)g.trip.camera(cam)
  else{
   const goal=first||g.aim?0:2.36,pitch=p.pitch+g.kick
   back+=(goal-back)*(1-Math.exp(-15*dt))
   const eye=d=>({...offset(offset(p,p.yaw,-d),p.yaw+Math.PI/2,d*.255),level:p.level})
   while(back>1){
    const test=eye(back*Math.cos(pitch))
    if(g.nav.clear(test)&&g.nav.sight(p,test))break
    back-=.18
   }
   g.first=back<1.15
   // Orbit around eye height so looking down keeps the survivor in frame.
   const d=g.first?0:back*Math.cos(pitch),q=eye(d)
   const y=p.y+(g.crouch?1:1.58)
   const height=Math.max(g.floor(p)+.48,y+d*.06-(g.first?0:back)*Math.sin(pitch))
   Object.assign(cam,{x:q.x,z:q.z,y:height,yaw:p.yaw-.012*d,pitch:pitch-.022*d})
  }
  if(g.shake)cam.pitch+=.067*g.shake*Math.sin(g.elapsed*95)
  g.aimCamera=g.first||g.riding?null:cam
  world.actors.draw(g,cam,refresh,dt);ui.update(first)
 }
 function advance(dt){
  if(g.status!=='playing')return
  const k=(a,b)=>+keys.has(a)-keys.has(b)
  look(k('ArrowRight','ArrowLeft')*dt*1.9,k('ArrowUp','ArrowDown')*dt*1.18)
  const steps=Math.ceil(dt/.05)
  for(let i=0;i<steps;i++)g.advance(dt/steps,k('KeyW','KeyS')-stick.y,k('KeyD','KeyA')+stick.x,
   run||keys.has('ShiftLeft')||keys.has('ShiftRight'),fire||auto,keys.has('KeyC')||keys.has('ControlLeft')||keys.has('ControlRight'),brake||keys.has('Space'))
  // Start sustained fire after simulation so a slow frame never
  // backdates a burst across the initial hold threshold.
  mouse.tick(performance.now())
  draw(dt);disturb()
  if(g.status!=='playing')panel()
 }
 panel();draw(0)
 function suspend(message,locked=false){
  pause()
  $('gStart').disabled=$('newGame').disabled=locked
  $('gCopy').textContent=message
 }
 return {game:g,advance,controls,suspend,redraw:()=>draw(0)}
}
