import {nearby,openDoors,moveCar,drive} from './mobility.js'
const {sin,cos,PI,abs,min,max,round}=Math
const clamp=x=>min(1,max(-1,x))
const floorName=n=>n?'Floor '+n:'Ground'
const smooth=t=>t*t*(3-2*t)

// One active interaction. Starting a new tour or changing location cancels it.
export function transport({world,cam,keys,stick,refresh,arrive,disturb,zoom}){
 const panel=document.getElementById('transport')
 let target,stage='',elapsed=0,duration=0,landing=2,dest,braking=false,chase=false,pan=0,tilt=0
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
   button('Drive',activate,true);button('Close door',cancel)
  }else if(driving){
   note('0 km/h').id='speed'
   const brake=button('Brake',()=>{})
   brake.onpointerdown=e=>{brake.setPointerCapture(e.pointerId);braking=true}
   brake.onlostpointercapture=()=>{braking=false}
   button('Camera',camera)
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
   if(!target.bank){target.speed=0;target.steer=0;zoom(73)}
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
   keys.clear();chase=false;pan=0;tilt=0;show('enter',.4)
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
 function camera(){
  chase=!chase;pan=tilt=0;position();disturb()
 }
 function position(){
  const {pose:p,y}=target
  const head=p.a+PI/2
  if(chase){
   const yaw=head+pan
   Object.assign(cam,{x:p.x-6.6*cos(yaw),z:p.z-6.6*sin(yaw),y:y+3.06,yaw,pitch:-.29+tilt})
  }else{
   const [x,z]=p.at(-.414,-.085)
   Object.assign(cam,{x,z,y:y+1.396,yaw:head+pan,pitch:-.23+tilt})
  }
 }
 function exit(){
  target.speed=0;keys.clear();braking=false
  for(const p of [[-1.79,.45],[-1.4,.14],[1.58,.34],[0,-2.9],[0,2.9],[-2,1.94],[2,-1.94]]){
   const [x,z]=target.pose.at(...p)
   if(!world.clear(x,z)||world.floor(x,z)-world.ground(x,z)>.29)continue
   const yaw=Math.atan2(target.pose.z-z,target.pose.x-x)
   Object.assign(cam,{x,z,yaw,pitch:-.36,y:world.floor(x,z)+1.68})
   zoom(73);show('leave',.85);disturb();return
  }
  document.getElementById('speed').textContent='Move to a clear spot'
 }
 function advance(dt,enabled){
  if(!enabled){if(stage)reset();return false}
  if(!live()){
   const pick=nearby(world,cam)
   if(pick!==target){target=pick;show(pick?'near':'')}
   return false
  }
  if(stage==='drive'){
   const held=(a,b)=>Number(keys.has(a)||keys.has(b))
   const throttle=clamp(held('KeyW','ArrowUp')-held('KeyS','ArrowDown')-stick.y)
   const steering=clamp(held('KeyD','ArrowRight')-held('KeyA','ArrowLeft')+stick.x)
   if(drive(target,throttle,steering,braking||keys.has('Space'),dt,world)){
    moveCar(target);refresh(target);position();disturb()
    const speed=document.getElementById('speed')
    const text=(target.speed<0?'R · ':'')+round(abs(target.speed)*3.6)+' km/h'
    if(speed.textContent!==text)speed.textContent=text
   }
   return true
  }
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
 return {advance,reset,key,look,get stage(){return stage},get target(){return target},
  tap(){if(stage==='near')activate();return !!stage}}
}
