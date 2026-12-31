import {nearby,openDoors,moveCar,drive,service} from './mobility.js'
import {motor} from './engine.js'
const {sin,cos,PI,abs,min,max,round}=Math
const clamp=x=>min(1,max(-1,x))
const floorName=n=>n?'Floor '+n:'Ground'
const smooth=t=>t*t*(3-2*t)

// One active interaction. Starting a new tour or changing location cancels it.
export function transport({world,cam,keys,stick,refresh,arrive,disturb,zoom}){
 const panel=document.getElementById('transport')
 let target,stage='',elapsed=0,duration=0,landing=2,dest,braking=false,view=0,pan=0,tilt=0
 const views=['Cockpit','Chase','Bonnet'],sound=motor(),reduced=matchMedia('(prefers-reduced-motion: reduce)')
 let lag=0,shake=0,nextCheck=0
 const live=()=>stage!==''&&stage!=='near'
 function button(label,action,primary=false){
  const el=document.createElement('button')
  el.textContent=label
  if(primary)el.className='primary'
  el.onclick=()=>{el.blur();action()}
  panel.append(el)
  return el
 }
 function note(text){
  const el=document.createElement('span')
  el.textContent=text;panel.append(el)
  return el
 }
 function show(next,seconds=0){
  stage=next;elapsed=0;duration=seconds
  const driving=stage==='drive'
  // Door menus, exits and crash recovery always need visible controls.
  if(live()&&(!driving||target.stalled))document.body.classList.remove('clean','steering')
  document.body.classList.toggle('driving',driving)
  document.body.classList.toggle('riding',live()&&!driving)
  panel.hidden=!stage;panel.replaceChildren()
  if(!stage)return
  if(stage==='near'){
   const el=button(target.bank?'Call lift':'Open car door',activate,true)
   el.setAttribute('aria-keyshortcuts','F')
   const key=document.createElement('kbd');key.textContent='F';el.append(key)
  }else if(stage==='floors'){
   note('Lift · '+floorName(target.n))
   for(const stop of target.bank.stops){
    const b=button(stop.n?String(stop.n):'G',()=>choose(stop))
    b.disabled=stop===target;b.setAttribute('aria-label',floorName(stop.n))
   }
   button('Close',cancel,true)
  }else if(stage==='seat'){
   button(target.stalled?'Get in':'Drive',activate,true);button('Close door',cancel)
  }else if(driving){
   note(target.stalled?'Stalled':'0 km/h').id='speed'
   if(target.stalled)button('Restart · R',restart,true)
   else{
    const brake=button('Brake',()=>{})
    brake.onpointerdown=e=>{brake.setPointerCapture(e.pointerId);braking=true}
    brake.onlostpointercapture=()=>{braking=false}
    brake.title='Turn while braking at speed to drift'
   }
   const mode=button(views[view],camera)
   mode.className='camera';mode.title='Switch camera (C)'
   const audio=button(sound.muted?'Muted':'Sound',()=>{
    sound.toggle();audio.textContent=sound.muted?'Muted':'Sound'
    audio.setAttribute('aria-pressed',String(!sound.muted))
   })
   audio.setAttribute('aria-label','Vehicle sound');audio.setAttribute('aria-pressed',String(!sound.muted))
   button('Exit',exit,true)
  }else if(stage==='ride')note('Lift · '+floorName(target.n)+' → '+floorName(dest.n))
  else if(stage==='boarding')note('Going to '+floorName(dest.n))
  else if(stage==='arrival'||stage==='out')note('Arrived · '+floorName(target.n))
  else note(({open:'Opening…',close:'Closing…',enter:'Taking your seat…',leave:'Exiting…'})[stage])
 }
 function change(amount){
  if(target.bank)openDoors(target,amount)
  else{target.door=amount*.93;moveCar(target)}
  refresh(target.bank||target);disturb()
 }
 function reset(){
  if(live()){
   if(!target.bank){target.speed=target.slip=target.steer=0;target.skid=target.brakeLights=false
    world.tracks.breakLine();sound.stop();zoom(73)}
   change(0)
   keys.clear()
  }
  if(stage)show('')
  braking=false;target=dest=null
 }
 function liftCamera(stop,z,angle){
  const {site}=stop.bank,[x,Z]=site.at(0,z)
  Object.assign(cam,{x,z:Z,y:stop.y+1.68,yaw:site.a-PI/2+angle,pitch:-.14})
  disturb()
 }
 function clearance(stop){
  return [2.15,1.8,1.45,1.15].find(d=>world.clear(...stop.bank.site.at(0,d),stop.n))||1.1
 }
 function focusLift(stop){
  landing=clearance(stop)
  liftCamera(stop,landing,0)
 }
 function activate(){
  if(stage==='near'){
   keys.clear()
   if(target.bank)focusLift(target)
   else{
    const [x,z]=target.pose.at(-.9,.41)
    cam.yaw=Math.atan2(z-cam.z,x-cam.x);cam.pitch=-.37
   }
   show('open',.55);disturb()
  }else if(stage==='seat'){
   keys.clear();view=pan=tilt=lag=shake=0
   if(!target.stalled)sound.start()
   show('enter',.4)
  }else if(stage==='drive')exit()
  else if(stage==='floors')cancel()
 }
 function choose(stop){
  if(stage!=='floors'||stop===target||stop.bank!==target.bank)return
  dest=stop;show('boarding',1.15)
 }
 function cancel(){
  if(stage==='seat'||stage==='floors'){dest=null;show('close',.38)}
  else if(stage==='drive')exit()
 }
 function restart(){
  if(stage!=='drive'||!target.stalled)return
  target.stalled=false;target.impact=0;keys.clear();braking=false
  sound.start();show('drive');disturb()
 }
 function camera(){
  view=(view+1)%3;pan=tilt=lag=0
  panel.querySelector('.camera').textContent=views[view]
  position();disturb()
 }
 function position(){
  const {pose:p,y,model}=target
  const head=p.a+PI/2,suv=model==='suv',coupe=model==='coupe'
  const bump=reduced.matches?0:shake*shake*sin(32*shake)
  if(view===1){
   const yaw=head+pan-lag
   const distance=6.25+abs(target.speed)*.041
   Object.assign(cam,{x:p.x-distance*cos(yaw),z:p.z-distance*sin(yaw),y:y+(suv?3.27:2.87),yaw,pitch:-.211+tilt})
  }else if(view===2){
   const [x,z]=p.at(0,suv?1.06:1.277)
   Object.assign(cam,{x,z,y:y+(suv?1.523:coupe?1.207:1.303),yaw:head+pan,pitch:-.137+tilt})
  }else{
   const [x,z]=p.at(-.414,-.085)
   Object.assign(cam,{x,z,y:y+(suv?1.565:coupe?1.346:1.396),yaw:head+pan,pitch:(suv?-.254:-.23)+tilt})
  }
  cam.pitch+=bump*.096;cam.y+=bump*.086
 }
 function driveFrame(dt){
  const held=(a,b)=>Number(keys.has(a)||keys.has(b))
  const throttle=clamp(held('KeyW','ArrowUp')-held('KeyS','ArrowDown')-stick.y)
  const steering=clamp(held('KeyD','ArrowRight')-held('KeyA','ArrowLeft')+stick.x)
  const brake=braking||keys.has('Space')
  const boost=!!held('ShiftLeft','ShiftRight')&&throttle>0&&!brake
  const moving=drive(target,throttle,steering,brake,dt,world,boost)
  if(moving){
   moveCar(target);refresh(target)
   if(world.tracks.mark(target,world.ground))refresh(world.tracks.owner)
   if(target.impact>1.1){
    shake=min(1,target.impact/14)
    sound.hit(target.impact)
    if(!reduced.matches)panel.animate([{boxShadow:'0 0 26px #ff742c'},{boxShadow:'0 6px 24px #0003'}],430)
    if(target.stalled){
     sound.stop();keys.clear();braking=false
     show('drive')
    }
   }
   const speed=document.getElementById('speed')
   if(!target.stalled){
    const text=(target.skid&&abs(target.slip)>.13?'Drift · ':target.speed<0?'R · ':boost?'Boost · ':'')+round(abs(target.speed)*3.6)+' km/h'
    if(speed.textContent!==text)speed.textContent=text
   }
  }
  if(target.stalled){
   const seconds=max(0,Math.ceil((target.parked+180000-Date.now())/1000))
   const text='Stalled · Repair '+Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')
   const speed=document.getElementById('speed')
   if(speed.textContent!==text)speed.textContent=text
  }
  if(moving||shake||abs(lag)>.001){
   shake=max(0,shake-dt*1.65)
   lag+=(target.slip*.66+target.steer*target.speed*.017-lag)*(1-Math.exp(-8*dt))
   position();disturb()
  }
  sound.update(target,brake?0:throttle,boost)
  return true
 }
 function exit(){
  target.speed=0;keys.clear();braking=false
  for(const p of [[-1.79,.45],[-1.4,.14],[1.58,.34],[0,-2.9],[0,2.9],[-2,1.94],[2,-1.94]]){
   const [x,z]=target.pose.at(...p)
   if(!world.clear(x,z)||world.floor(x,z)-world.ground(x,z)>.29)continue
   const yaw=Math.atan2(target.pose.z-z,target.pose.x-x)
   Object.assign(cam,{x,z,yaw,pitch:-.36,y:world.floor(x,z)+1.68})
   sound.stop();zoom(73);show('leave',.85);disturb();return
  }
  document.getElementById('speed').textContent='Move to a clear spot'
 }
 function advance(dt,enabled){
  const now=Date.now()
  if(now>=nextCheck){
   nextCheck=now+500
   for(const car of world.cars)if(service(car,now)){
    refresh(car);disturb()
    if(car===target&&stage==='drive'){
     sound.start();show('drive')
    }else if(car===target&&stage==='seat')show('seat')
   }
  }
  if(!enabled){if(stage)reset();return false}
  if(!live()){
   const pick=nearby(world,cam)
   if(pick!==target){target=pick;show(pick?'near':'')}
   return false
  }
  if(stage==='drive')return driveFrame(dt)
  if(!duration)return true
  elapsed+=dt
  const t=min(1,elapsed/duration),p=smooth(t)
  const cabin=target.bank?-target.depth*.69:0
  if(stage==='boarding')liftCamera(target,landing+(cabin-landing)*smooth(min(1,t*1.8)),PI*smooth(max(0,(t-.47)/.53)))
  if(stage==='out')liftCamera(target,cabin+(landing-cabin)*p,PI)
  if(stage==='open'||stage==='arrival')change(p)
  if(stage==='close'||stage==='enter')change(1-p)
  if(stage==='leave')change(sin(t*PI))
  if(stage==='ride'){
   const n=round(target.n+(dest.n-target.n)*p)
   panel.firstChild.textContent='Lift · '+floorName(n)+' → '+floorName(dest.n)
  }
  if(t<1)return true
  if(stage==='open')show(target.bank?'floors':'seat')
  else if(stage==='enter'){zoom(84);position();show('drive');disturb()}
  else if(stage==='boarding')show('close',.44)
  else if(stage==='close'&&dest)show('ride',.58+.32*abs(dest.n-target.n))
  else if(stage==='ride'){
   target=dest;dest=null;landing=clearance(target)
   liftCamera(target,-target.depth*.69,PI);arrive(target);show('arrival',.59)
  }else if(stage==='arrival')show('out',.74)
  else if(stage==='out')show('close',.44)
  else reset()
  return true
 }
 function key(code){
  if(code==='KeyF'&&stage){activate();return true}
  if(!live())return false
  if(code==='Escape'){cancel();return true}
  if(stage==='drive'){
   if(code==='KeyR'){restart();return true}
   if(code==='KeyC'){camera();return true}
   return false
  }
  if(stage==='floors'&&/^Digit[0-9]$/.test(code)){
   const stop=target.bank.stops[+code.slice(-1)]
   if(stop)choose(stop)
  }
  return true
 }
 function look(dx,dy){
  if(stage==='drive'){pan+=dx;tilt=max(-.48,min(.56,tilt+dy));position();disturb()}
  return live()
 }
 return {advance,reset,key,look,get view(){return views[view]},get stage(){return stage},get target(){return target},
  tap(){if(stage==='near')activate();return !!stage}}
}
