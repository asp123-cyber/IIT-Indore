// Local media only. Inspect a bounded prefix before creating a Blob URL.
// The browser probes duration without decoding the entire track into memory.
export async function audioHeader(file){
 if(!file||file.size<12||file.size>10*1024*1024)return false
 const ext=file.name.split('.').pop().toLowerCase()
 const types=new Map([['mp3',['audio/mpeg','audio/mp3']],['wav',['audio/wav','audio/x-wav','audio/wave']],['ogg',['audio/ogg','application/ogg']],['m4a',['audio/mp4','audio/x-m4a','audio/m4a']]])
 if(!types.has(ext)||!file.name.includes('.')||(file.type&&!types.get(ext).includes(file.type.toLowerCase())))return false
 const b=new Uint8Array(await file.slice(0,128).arrayBuffer())
 const magic=(at,s)=>[...s].every((c,i)=>b[at+i]===c.charCodeAt(0))
 if(ext==='wav')return magic(0,'RIFF')&&magic(8,'WAVE')
 if(ext==='ogg')return magic(0,'OggS')&&(magic(27+b[26],'OpusHead')||magic(28+b[26],'vorbis'))
 if(ext==='m4a')return magic(4,'ftyp')&&['M4A ','isom','mp42','mp41'].some(id=>magic(8,id))
 return magic(0,'ID3')||(b[0]===255&&(b[1]&230)===226&&(b[2]&240)!==240)
}
export function localTracks(track,input,label){
 let active,revision=0,cancel
 const original=track.src
 const release=()=>{if(active)URL.revokeObjectURL(active);active=null}
 function discard(){revision++;cancel?.()}
 input.onchange=async()=>{
  const f=input.files?.[0]
  input.value=''
  if(!f)return
  discard()
  const id=revision
  label.textContent='Checking audio…'
  let url
  try{
   if(!await audioHeader(f))throw Error('Use MP3, WAV, OGG or M4A up to 10 MiB')
   if(id!==revision)return
   const probe=new Audio()
   url=URL.createObjectURL(f)
   await new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>finish(false),8000)
    function finish(ok){
     clearTimeout(timer)
     probe.onloadedmetadata=probe.onerror=null
     probe.removeAttribute('src');probe.load();cancel=null
     if(ok)resolve()
     else reject(Error('Choose playable audio up to 10 min'))
    }
    cancel=()=>finish(false)
    probe.onerror=cancel
    probe.onloadedmetadata=()=>finish(Number.isFinite(probe.duration)&&probe.duration>0&&probe.duration<=600)
    probe.preload='metadata';probe.src=url
   })
   if(id!==revision)return
   track.src=url;release();active=url;url=null
   label.textContent=f.name.replace(/[\u0000-\u001f\u202a-\u202e\u2066-\u2069]/g,'').slice(0,80)
  }catch(error){
   if(id===revision)label.textContent=error.message.startsWith('Choose ')||error.message.startsWith('Use ')?error.message:'Unable to read audio'
  }finally{if(url)URL.revokeObjectURL(url)}
 }
 track.onerror=()=>{
  if(!active||track.src!==active||!track.error)return
  release();track.src=original;label.textContent='Playback failed · default restored'
 }
 window.addEventListener?.('pagehide',e=>{if(!e.persisted){discard();release()}})
}
// The bundled soundtrack is Survival-only. Local overrides stay on the device.
export function audio(g,$){
 const track=$('gameTrack')||new Audio()
 let ctx,bus,noise,echo
 track.loop=true
 if(!track.src){
  track.preload='none'
  track.dataset.title='Horizon (Extended)'
  track.src=window.campusAssets?'data:audio/mpeg;base64,'+window.campusAssets['horizon.mp3']:'media/horizon.mp3'
 }
 $('trackName').textContent=track.dataset.title||'Choose music'
 localTracks(track,$('trackFile'),$('trackName'))
 $('trackVol').oninput=()=>{track.volume=+$('trackVol').value/100;track.muted=!track.volume}
 $('effectsVol').oninput=()=>{
  g.effects=+$('effectsVol').value/100
  if(bus)bus.gain.setTargetAtTime(g.effects,ctx.currentTime,.012)
 }
 $('trackVol').oninput()
 const cues={rapid:[172,49,.15],pulse:[214,63,.14],heavy:[122,32,.27],bat:[130,37,.17],pickup:[350,1140,.2],
  alert:[160,46,.46],hurt:[90,40,.25],step:[93,44,.09],run:[140,44,.12],shuffle:[72,32,.2],
  warning:[810,640,.46],heart:[77,41,.22],impact:[135,28,.27],repair:[82,340,.3],recharge:[160,800,.23],
  won:[190,920,.84],lost:[173,29,.92]}
 const samples={},sequence={},recent={},active=new Set()
 const banks={pulse:'pistol',rapid:'rifle',heavy:'shotgun',magazine:'magazine',pump:'pump',alert:'alert',wound:'wound',snarl:'snarl',step:'step',run:'step',heart:'heart',recharge:'reload'}
 // Share a short, damped early reflection across the weapons. Keep
 // music on its own volume control and limit peaks in dense crowds.
 function mixer(){
  const compressor=ctx.createDynamicsCompressor()
  compressor.threshold.value=-12;compressor.ratio.value=5
  compressor.attack.value=.003;compressor.release.value=.14
  bus=ctx.createGain();bus.gain.value=g.effects
  bus.connect(compressor).connect(ctx.destination)
  echo=ctx.createDelay(.25);echo.delayTime.value=.113
  const wall=ctx.createBiquadFilter(),level=ctx.createGain()
  wall.frequency.value=1750;level.gain.value=.14
  echo.connect(wall).connect(level).connect(bus)
  noise=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*.42),ctx.sampleRate)
  const data=noise.getChannelData(0)
  for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
 }
 const layers={pulse:[2800,.095,.28],rapid:[3900,.07,.23],heavy:[1450,.27,.48],
  bat:[860,.22,.48],impact:[465,.15,.64],hurt:[610,.13,.38]}
 function transient(name,t,sampled){
  const [freq,d,volume]=layers[name],swing=name==='bat'
  const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),amp=ctx.createGain()
  source.buffer=noise
  filter.type='bandpass';filter.Q.value=.65
  filter.frequency.setValueAtTime(freq,t)
  filter.frequency.exponentialRampToValueAtTime(freq*.18,t+d)
  amp.gain.setValueAtTime(.0001,t)
  amp.gain.exponentialRampToValueAtTime(volume*(sampled?.48:1),t+(swing?.105:.003))
  amp.gain.exponentialRampToValueAtTime(.0001,t+d)
  source.connect(filter).connect(amp).connect(bus)
  active.add(source);source.onended=()=>active.delete(source)
  source.start(t,Math.random()*.1);source.stop(t+d)
 }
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
  // Ambient voices may be dropped. Never let crowd sounds silence a shot.
  if(!ctx||!g.effects||(!weapon&&active.size>=12))return
  const t=ctx.currentTime,bank=samples[banks[name]]
  if(!weapon&&bank&&t-(recent[name]??-1)<(name==='alert'?.33:.075))return
  recent[name]=t
  if(layers[name])transient(name,t,!!bank?.length)
  const gain=ctx.createGain()
  let o,d
  if(bank?.length){
   const i=sequence[name]??0;sequence[name]=i+1
   o=ctx.createBufferSource();o.buffer=bank[i%bank.length]
   o.playbackRate.value=(name==='run'?1.24:p?.type==='heavy'?.78:1)+.035*Math.sin(i*4.7)
   d=o.buffer.duration/o.playbackRate.value
   if(name==='rapid')d=Math.min(d,.32)
  }else{
   if(!cues[name])return
   const [a,b,length]=cues[name];d=length
   o=ctx.createOscillator();o.type=name==='alert'?'sawtooth':'triangle'
   o.frequency.setValueAtTime(a,t);o.frequency.exponentialRampToValueAtTime(b,t+d)
  }
  active.add(o);o.onended=()=>active.delete(o)
  let volume=weapon?(name==='rapid'?.44:.66):bank?.length?.48:.18
  if(name==='rapid'){
   const hp=ctx.createBiquadFilter()
   hp.type='highpass';hp.frequency.value=68
   o.connect(hp).connect(gain)
  }else o.connect(gain)
  if(weapon&&layers[name])gain.connect(echo)
  if(p&&ctx.createStereoPanner){
   const q=g.player,x=p.x-q.x,z=p.z-q.z,r=Math.hypot(x,z)||1,pan=ctx.createStereoPanner()
   pan.pan.value=(z*Math.cos(q.yaw)-x*Math.sin(q.yaw))/r
   volume/=1+r*.14;gain.connect(pan).connect(bus)
  }else gain.connect(bus)
  gain.gain.setValueAtTime(volume,t)
  if(bank?.length&&name==='rapid'){
   gain.gain.setValueAtTime(volume,t+Math.min(.083,d*.5))
   gain.gain.exponentialRampToValueAtTime(.0001,t+d)
  }else if(!bank?.length)gain.gain.exponentialRampToValueAtTime(.0001,t+d)
  o.start();o.stop(t+d)
 }
 function unlock(){
  if(ctx&&ctx.state!=='running')ctx.resume().catch(()=>{})
 }
 return {
  unlock,
  play(reset){
   if(window.AudioContext){if(!ctx){ctx=new AudioContext();mixer();preload()}bus.gain.setValueAtTime(g.effects,ctx.currentTime);unlock()}
   if(!track.src)return
   if(reset)track.currentTime=0
   track.play().catch(e=>{if(e.name!=='AbortError')$('trackName').textContent='Playback failed · choose music'})
  },
  stop(){if(bus&&g.status!=='lost'&&g.status!=='won')bus.gain.setValueAtTime(0,ctx.currentTime);for(const o of active)o.stop();active.clear();track.pause();g.trip.pause();g.sound(g.status)}
 }
}
