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
 const cues={bat:[130,37,.17],pickup:[350,1140,.2],
  alert:[160,46,.46],hurt:[90,40,.25],step:[93,44,.09],run:[140,44,.12],shuffle:[72,32,.2],
  warning:[810,640,.46],heart:[77,41,.22],impact:[135,28,.27],repair:[82,340,.3],recharge:[160,800,.23],
  won:[190,920,.84],lost:[173,29,.92]}
 const samples={},sequence={},recent={},active=new Set()
 const banks={pulse:'pistol',rapid:'rifle',heavy:'shotgun',magazine:'magazine',pump:'pump',alert:'alert',wound:'wound',snarl:'snarl',step:'step',run:'step',heart:'heart',recharge:'reload'}
 function preload(){
  for(const key of new Set(Object.values(banks))){
   const n=['heart','reload','pistol','magazine','pump'].includes(key)?1:3
   samples[key]=[]
   for(let i=0;i<n;i++){
    const file=key+(n===1?'':i)+'.mp3'
    const src=window.inlineAsset?window.inlineAsset(file):fetch('media/cast/'+file)
    src.then(r=>r.arrayBuffer()).then(d=>ctx.decodeAudioData(d))
     .then(b=>samples[key].push(b)).catch(()=>{}) // oscillator fallback
   }
  }
 }
 g.sound=(name,p)=>{
  const weapon=['pulse','rapid','heavy','pump','recharge','magazine'].includes(name)
  if(!ctx||!g.effects||active.size>=(weapon?18:12))return
  const t=ctx.currentTime,bank=samples[banks[name]]
  if(bank&&t-(recent[name]??-1)<(name==='alert'?.33:.075))return
  recent[name]=t
  const gain=ctx.createGain()
  let o,d
  if(bank?.length){
   const i=sequence[name]??0;sequence[name]=i+1
   o=ctx.createBufferSource();o.buffer=bank[i%bank.length]
   o.playbackRate.value=(name==='run'?1.24:p?.type==='heavy'?.78:1)+.035*Math.sin(i*4.7)
   d=o.buffer.duration/o.playbackRate.value
  }else{
   if(!cues[name])return
   const [a,b,length]=cues[name];d=length
   o=ctx.createOscillator();o.type=name==='alert'?'sawtooth':'triangle'
   o.frequency.setValueAtTime(a,t);o.frequency.exponentialRampToValueAtTime(b,t+d)
  }
  active.add(o);o.onended=()=>active.delete(o)
  let volume=g.effects*(weapon ? .84 : bank?.length ? .48 : .18)
  o.connect(gain)
  if(p&&ctx.createStereoPanner){
   const q=g.player,x=p.x-q.x,z=p.z-q.z,r=Math.hypot(x,z)||1,pan=ctx.createStereoPanner()
   pan.pan.value=(z*Math.cos(q.yaw)-x*Math.sin(q.yaw))/r
   volume/=1+r*.14;gain.connect(pan).connect(ctx.destination)
  }else gain.connect(ctx.destination)
  gain.gain.setValueAtTime(volume,t);if(!bank?.length)gain.gain.exponentialRampToValueAtTime(.0001,t+d)
  o.start();o.stop(t+d)
 }
 return {
  play(reset){
   if(window.AudioContext){if(!ctx){ctx=new AudioContext();preload()}ctx.resume()}
   if(!track.src)return
   if(reset)track.currentTime=0
   track.play().catch(e=>{if(e.name!=='AbortError')$('trackName').textContent='Playback failed · choose music'})
  },
  stop(){for(const o of active)o.stop();active.clear();track.pause();g.trip.pause();g.sound(g.status)}
 }
}
