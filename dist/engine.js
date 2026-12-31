// Procedural vehicle effects. Start the audio graph only on a driver gesture.
export function motor(){
 let ctx,mix,engine,exhaust,squeal,road,noise,muted=false,running=false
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
  mix=ctx.createGain();mix.connect(ctx.destination)
  noise=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate)
  const data=noise.getChannelData(0)
  for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
  const partials=new Float32Array([0,.56,.38,.21,.27,.09,.11,.04,.06,.02,.03])
  const pulse=ctx.createPeriodicWave(new Float32Array(partials.length),partials)
  engine=channel()
  exhaust=[1,1.013,.501].map(ratio=>{
   const osc=ctx.createOscillator()
   osc.setPeriodicWave(pulse);osc.connect(engine);osc.start()
   return {osc,ratio}
  })
  road=hiss(640,.69);squeal=hiss(1250,11)
  document.addEventListener('visibilitychange',volume)
 }
 function volume(){if(ctx)level(mix,muted||document.hidden?0:.62,.02)}
 function start(){
  if(!window.AudioContext)return
  if(!ctx)init()
  ctx.resume().catch(()=>{})
  volume();running=true
  for(const {osc,ratio} of exhaust)osc.frequency.setValueAtTime(32*ratio,ctx.currentTime)
  level(engine,.079)
 }
 function stop(){
  if(!ctx||!running)return
  running=false
  for(const g of [engine,road.gain,squeal.gain])level(g,0)
 }
 function update(car,throttle){
  if(!running)return
  const speed=Math.abs(car.speed),now=ctx.currentTime
  const hz=car.model==='coupe'?62:car.model==='suv'?40:49
  const rpm=hz*(1+speed*.186+Math.abs(throttle)*.29-(speed>10?.62:speed>5?.35:0))
  for(const {osc,ratio} of exhaust)osc.frequency.setTargetAtTime(rpm*ratio,now,.085)
  level(engine,.042+.031*Math.abs(throttle)+.0023*speed)
  level(road.gain,.003+speed*.006)
  squeal.filter.frequency.setTargetAtTime(810+speed*35+Math.sin(now*29)*77,now,.04)
  level(squeal.gain,car.skid?.39:0,.035)
 }
 function hit(speed){
  if(!ctx)return
  // Low thump and shorter high-frequency crunch on contact.
  const now=ctx.currentTime
  for(const f of [120,1840]){
   const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),g=channel()
   src.buffer=noise;filter.type='lowpass';filter.frequency.value=f
   src.connect(filter).connect(g)
   g.gain.setValueAtTime(Math.min(speed/9,1)*(f===120?3:1.05),now)
   g.gain.exponentialRampToValueAtTime(.0001,now+(f===120?.85:.42))
   src.start();src.stop(now+.9);src.onended=()=>g.disconnect()
  }
 }
 return {start,update,hit,stop,get muted(){return muted},toggle(){muted=!muted;volume()}}
}
