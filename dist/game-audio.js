// The bundled soundtrack is Survival-only. Local overrides stay on the device.
export function audio(g,$){
 const track=$('gameTrack')||new Audio()
 let url,ctx
 track.loop=true
 if(!track.src){
  track.preload='none'
  track.dataset.title='Horizon (Extended)'
  track.src=window.campusAssets?'data:audio/mpeg;base64,'+window.campusAssets['horizon.mp3']:'media/horizon.mp3'
 }
 $('trackName').textContent=track.dataset.title||'Choose music'
 $('trackFile').onchange=e=>{
  const f=e.target.files[0]
  if(!f)return
  if(url)URL.revokeObjectURL(url)
  track.src=url=URL.createObjectURL(f)
  $('trackName').textContent=f.name
 }
 $('trackVol').oninput=()=>{track.volume=+$('trackVol').value/100;track.muted=!track.volume}
 $('effectsVol').oninput=()=>g.effects=+$('effectsVol').value/100
 $('trackVol').oninput()
 const cues={pulse:[530,63,.16],heavy:[184,31,.34],rapid:[730,95,.09],pickup:[350,1140,.2],
  alert:[160,46,.46],hurt:[90,40,.25],step:[93,44,.09],run:[140,44,.12],shuffle:[72,32,.2],
  warning:[810,640,.46],heart:[77,41,.22],impact:[135,28,.27],repair:[82,340,.3],recharge:[160,800,.23],
  won:[190,920,.84],lost:[173,29,.92]}
 g.sound=(name,p)=>{
  if(!ctx||!g.effects||!cues[name])return
  const [a,b,d]=cues[name],t=ctx.currentTime,o=ctx.createOscillator(),gain=ctx.createGain()
  o.type=name==='alert'?'sawtooth':'triangle'
  o.frequency.setValueAtTime(a,t);o.frequency.exponentialRampToValueAtTime(b,t+d)
  let volume=g.effects*.18
  o.connect(gain)
  if(p&&ctx.createStereoPanner){
   const q=g.player,x=p.x-q.x,z=p.z-q.z,r=Math.hypot(x,z)||1,pan=ctx.createStereoPanner()
   pan.pan.value=(z*Math.cos(q.yaw)-x*Math.sin(q.yaw))/r
   volume/=1+r*.14;gain.connect(pan).connect(ctx.destination)
  }else gain.connect(ctx.destination)
  gain.gain.setValueAtTime(volume,t);gain.gain.exponentialRampToValueAtTime(.0001,t+d)
  o.start();o.stop(t+d)
 }
 return {
  play(reset){
   if(window.AudioContext){ctx??=new AudioContext();ctx.resume()}
   if(!track.src)return
   if(reset)track.currentTime=0
   track.play().catch(e=>{if(e.name!=='AbortError')$('trackName').textContent='Playback failed · choose music'})
  },
  stop(){track.pause();g.trip.pause();g.sound(g.status)}
 }
}
