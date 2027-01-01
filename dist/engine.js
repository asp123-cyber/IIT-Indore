// Vehicle effects are synthesized locally, starting with the driver's gesture.
// Gear hysteresis keeps a small speed oscillation from repeatedly shifting.
export function revs(car,throttle,boost,gear){
 const speed=Math.abs(car.speed),reverse=car.speed<0
 const load=throttle*car.speed<0?0:Math.abs(throttle)
 const sport=car.model==='coupe',truck=car.model==='suv'
 const ranges=sport?[6.8,12,18.3,26]:[5.6,10.1,15.5,21.5]
 if(reverse)gear=0
 while(gear<3&&speed>ranges[gear])gear++
 while(gear>0&&speed<ranges[gear-1]*.82)gear--
 const ratio=Math.min(1,speed/ranges[gear])
 const idle=sport?950:truck?710:835,redline=sport?7750:truck?5150:6360
 const rpm=idle+(redline-idle)*(.81*ratio+load*(boost?.185:.127))
 return {gear,load,rpm,hz:rpm/60*(sport?3:truck?2.5:2)}
}

export function motor(){
 let ctx,mix,engine,exhaust,squeal,road,intake,noise,tone,muted=false,running=false
 let gear=0,shiftUntil=0,hitAt=-1,idling=false,gain=1
 function level(node,value,time=.055){
  node.gain.setTargetAtTime(value,ctx.currentTime,time)
 }
 function channel(){
  const g=ctx.createGain()
  g.gain.value=0;g.connect(mix)
  return g
 }
 function hiss(f,q){
  const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=channel()
  src.buffer=noise;src.loop=true
  filter.type='bandpass';filter.frequency.value=f;filter.Q.value=q
  src.connect(filter).connect(gain);src.start()
  return {filter,gain}
 }
 function init(){
  ctx=new AudioContext()
  mix=ctx.createGain()
  const limiter=ctx.createDynamicsCompressor()
  limiter.threshold.value=-9;limiter.knee.value=7;limiter.ratio.value=6
  limiter.attack.value=.004;limiter.release.value=.14
  mix.connect(limiter).connect(ctx.destination)
  noise=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate)
  const data=noise.getChannelData(0)
  for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
  engine=channel()
  tone=ctx.createBiquadFilter();tone.type='lowpass';tone.Q.value=.65;tone.connect(engine)
  // Uneven firing pulses, low exhaust resonance and a brighter mechanical layer.
  exhaust=[
   [1,[0,.69,.32,.38,.17,.2,.083,.122,.032,.07,.03,.042,.018,.04]],
   [.501,[0,.48,.03,.41,.01,.28,.08,.12,.05,.09]],
   [2.012,[0,.38,.17,.26,.13,.085,.064,.04,.02]]
  ].map(([ratio,partials])=>{
   const osc=ctx.createOscillator(),gain=ctx.createGain()
   osc.setPeriodicWave(ctx.createPeriodicWave(new Float32Array(partials.length),new Float32Array(partials)))
   osc.connect(gain).connect(tone);gain.gain.value=0;osc.start()
   return {osc,ratio,gain}
  })
  intake=hiss(360,1.1);road=hiss(700,.71);squeal=hiss(1250,10)
  document.addEventListener('visibilitychange',volume)
 }
 function volume(){if(ctx)level(mix,muted||document.hidden?0:.71*gain,.02)}
 function start(){
  if(!window.AudioContext)return
  if(!ctx)init()
  ctx.resume().catch(()=>{})
  volume();running=true;gear=0;shiftUntil=0;idling=false
  for(const {osc,ratio} of exhaust)osc.frequency.setValueAtTime(64*ratio,ctx.currentTime)
  level(engine,.1)
 }
 function stop(){
  if(!ctx||!running)return
  running=false
  for(const g of [engine,road.gain,squeal.gain,intake.gain])level(g,0)
 }
 function update(car,throttle,boost=false){
  if(!running)return
  const speed=Math.abs(car.speed),now=ctx.currentTime
  const idle=!speed&&!throttle
  if(idling&&idle)return
  idling=idle
  const next=revs(car,throttle,boost,gear)
  if(next.gear>gear)shiftUntil=now+.115
  gear=next.gear
  const shifting=now<shiftUntil&&!idle
  const power=next.load*(shifting?.24:1),push=boost?power:0,rev=next.rpm/7600
  const levels=[1,car.model==='suv'?.77:.48,.095+power*.24+push*.14]
  for(let i=0;i<exhaust.length;i++){
   const {osc,ratio,gain}=exhaust[i]
   osc.frequency.setTargetAtTime(next.hz*ratio,now,shifting?.042:power?.064:.115)
   level(gain,levels[i],.044)
  }
  tone.frequency.setTargetAtTime(290+rev*680+power*1050+push*1380,now,.062)
  level(engine,.089+.107*rev+.165*power+.091*push,.039)
  intake.filter.frequency.setTargetAtTime(240+next.hz*3.4,now,.06)
  level(intake.gain,power*(.13+rev*.31)+push*.22)
  level(road.gain,Math.min(.18,speed*.007))
  squeal.filter.frequency.setTargetAtTime(760+speed*39+Math.sin(now*29)*77,now,.04)
  level(squeal.gain,car.skid?.28+Math.abs(car.slip)*.76:0,.035)
 }
 function hit(speed){
  if(!ctx||ctx.currentTime-hitAt<.16)return
  const now=hitAt=ctx.currentTime,severity=Math.min(speed/15,1)
  for(const f of [136,1920]){
   const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),g=channel()
   src.buffer=noise;filter.type='lowpass';filter.frequency.value=f
   src.connect(filter).connect(g)
   g.gain.setValueAtTime(severity*(f===136?3.35:1.18),now)
   g.gain.exponentialRampToValueAtTime(.0001,now+.093+severity*(f===136?.72:.36))
   src.start();src.stop(now+.9);src.onended=()=>g.disconnect()
  }
 }
 return {start,update,hit,stop,get muted(){return muted},toggle(){muted=!muted;volume()},
  setVolume(value){if(gain!==value){gain=value;volume()}}}
}
