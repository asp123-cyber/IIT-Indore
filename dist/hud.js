import {difficulties,populations,supplies,bearing,distance} from './hunt.js'
import {radar} from './radar.js'
export const $=id=>document.getElementById(id)
const clock=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')
const icon=d=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+d+'"/></svg>'
const gear=icon('M3 6h4m4 0h10M3 17h10m4 0h4M11 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0M17 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0')
export function interfaceFor(g){
 const hud=document.createElement('section')
 hud.id='game'
 hud.innerHTML=`
 <div id="hurt"></div><div id="vitals"><div><strong id="hp"></strong><span id="clock"></span></div>
 <div class="meter"><div id="life"></div></div><div class="meter"><div id="energy"></div></div>
 <div id="kills"></div><div id="zone"></div></div>
 <div id="mission"></div>
 <div id="gActions"><button id="camMode">1P</button><button id="pauseGame" aria-label="Pause"><svg width="18" height="18" viewBox="0 0 18 18" fill="currentColor" aria-hidden="true"><path d="M4 2h3v14H4zm7 0h3v14h-3z"/></svg></button></div>
 <button id="mapToggle" aria-label="Campus map"><canvas id="radar" width="600" height="600"></canvas><span>Blue · safe zone &nbsp; / &nbsp; White · next zone<br>Orange · infected &nbsp; / &nbsp; Mint · cars &nbsp; / &nbsp; Gold · loot<br>Tap to close</span></button>
 <canvas id="combatFx" aria-hidden="true" style="inset:0;width:100%;height:100%"></canvas>
 <div id="batView" style="right:1%;bottom:0;height:67vh;width:32vh;transform-origin:50% 100%">
 <svg style="stroke:none" viewBox="0 0 160 340" width="100%" height="100%"><defs><linearGradient id="ash"><stop stop-color="#40261a"/><stop offset=".32" stop-color="#c48c55"/><stop offset=".55" stop-color="#e2b473"/><stop offset="1" stop-color="#674124"/></linearGradient></defs>
 <path d="M70 350L68 220Q66 180 57 35Q56 17 80 17Q104 17 103 35L92 220L90 350Z" fill="url(#ash)"/>
 <path d="M59 55H101M60 67H100" stroke="#67271d" stroke-width="5"/>
 <path d="M68 263H92V340H68Z" fill="#25232a"/></svg></div>
 <div id="rifleView" style="left:50%;bottom:-1%;width:min(50vw,71vh);transform-origin:25% 22%">
 <svg viewBox="0 0 400 240" style="stroke:none">
 <defs><linearGradient id="receiver" x1="0" y1="0" x2=".45" y2="1"><stop stop-color="#92999a"/><stop offset=".22" stop-color="#45515c"/><stop offset=".5" stop-color="#232b33"/><stop offset="1" stop-color="#13171c"/></linearGradient></defs>
 <path fill="#131619" d="M47 32L59 29 149 75 123 107 44 42Z"/>
 <path fill="#202429" d="M84 54L82 20H74V49H67V12H86L97 58Z"/>
 <path fill="url(#receiver)" d="M67 65L86 44 103 44 236 109 174 153Z"/>
 <path d="M81 59L206 128" style="stroke:#101314;stroke-width:15;stroke-dasharray:5 4"/>
 <path fill="#25272b" d="M0 240L58 165 84 98 79 72 101 69 126 93 152 92 171 135 144 183 122 240Z"/>
 <path fill="#514b40" d="M0 240L48 170 128 205 123 240Z"/>
 <path fill="url(#receiver)" d="M146 126L186 87 219 87 400 166V240H233L149 172Z"/>
 <path fill="#14181d" d="M152 124L177 116 316 198 293 222Z"/>
 <path style="stroke:#13171d;stroke-width:21;stroke-dasharray:8 4" d="M180 100L327 173"/>
 <path fill="url(#receiver)" fill-rule="evenodd" d="M198 112V64Q198 43 220 37L251 33Q275 33 281 53L289 121 247 149Z M229 112L223 65Q223 53 234 50L253 48Q263 48 265 63L270 102Z"/>
 <path fill="#11181e" d="M270 166L342 137 400 159V240H309Z"/>
 <circle cx="248" cy="79" r="2.5" fill="#ff6340"/>
 </svg></div>
 <div id="blaster"><svg viewBox="0 0 320 205"><path fill="#182a36" d="M110 25l50 6 160 143v31H147L78 73V40z"/><path fill="#57717c" d="M78 40l38-22 45 9-47 26z"/><path fill="#9cadb1" d="M114 53l47-26 141 109-81 60z"/><path fill="#1a3448" d="M95 38l18-11 37 9 75 64-38 17z"/><path fill="#59f5ed" d="M125 50l12-6 62 52-13 7zM84 60l21 7 50 65-23-8z"/><path fill="#f3ac4a" d="M210 183l77-58 13 9-78 62zM142 175l22 30h-16l-25-37z"/></svg></div>
 <div id="equipment"><button id="swap"></button><button id="reload">↻</button></div>
 <div id="context"><button id="collect"></button><button id="vehicle"></button><div id="stops"></div></div>
 <div id="gPad"><button id="sprint">Sprint</button><button id="leap">Jump</button><button id="shoot">Fire</button></div>
 <div id="gCover">
 <div class="gTop"><button id="gExit">${icon('M20 12H4m7-7-7 7 7 7')} Explore campus</button><button id="guideGame">${icon('M2 5h20v14H2z M6 9h.1M10 9h.1M14 9h.1M18 9h.1M7 14h10')} Controls</button><button id="optionsGame">${gear} Settings</button></div>
 <article>
 <div class="gTag"><b></b> IIT INDORE &nbsp; / &nbsp; SIMROL</div>
 <h1 id="gTitle"></h1><p id="gCopy"></p>
 <div id="setupGame">
 <div class="gRow">Difficulty <span id="population"></span></div>
 <div id="difficulty">${difficulties.map((name,i)=>'<button data-level="'+i+'">'+name+'</button>').join('')}</div>
 <div id="choices"><label>Survivor<select id="skin"><option>Arjun</option><option>Mira</option></select></label>
 <label>Environment<select id="weather"><option>Daylight</option><option selected>Golden hour</option><option>Twilight</option><option>Night</option><option>Light fog</option></select></label></div>
 </div>
 <button id="gStart"><span></span>${icon('M4 12h16m-7-7 7 7-7 7')}</button>
 <button id="newGame">New match</button>
 </article>
 <button id="chooseTrack" title="Local audio · 10 MiB · 10 min max">${icon('M9 18V5l12-2v13M9 9l12-2M9 18a3 3 0 1 1-6 0 3 3 0 1 1 6 0M21 16a3 3 0 1 1-6 0 3 3 0 1 1 6 0')}<span id="trackName" aria-live="polite"></span></button><input type="file" id="trackFile" hidden accept=".mp3,.wav,.ogg,.m4a">
 <dialog id="gDialog"><button id="dismiss" aria-label="Close">×</button>
 <div id="bindings"><h2>Controls</h2>
 <p>WASD move · Shift sprint · Space jump over shrubs · C / Ctrl crouch<br>Quick drag to look · Tap to fire · Hold then drag to fire while turning · Right drag to aim<br>E collect, use lift or repair · F enter / exit car<br>R reload · 2 automatic M4 · 1 / 3 pickups · 4 bat · V camera · M map · Esc pause<br>Drive with WASD · Shift boost · Space brake</p>
 <p>On touch, steer with the stick and swipe to look. Hold Fire to shoot. Tap the weapon to switch, ↻ to reload and the radar to open the map.</p>
 <p>Collect the gold pickup near VSB. You have 15 seconds of protection. Stay inside the blue circle and defeat the remaining infected.</p></div>
 <div id="gameSettings"><h2>Settings</h2>
 <label>Graphics<select id="preset"><option>Automatic</option><option>Low</option><option>Medium</option><option>High</option><option>Ultra</option></select></label>
 <label>Look sensitivity<input id="sense" type="range" min="25" max="200" value="100"></label>
 <label>Music<input id="trackVol" type="range" value="40"></label>
 <label>Effects<input id="effectsVol" type="range" value="65"></label>
 <p>Local audio only · MP3, WAV, OGG or M4A · 10 MiB and 10 minutes maximum.</p></div></dialog>
 </div>`
 document.body.append(hud)
 for(const id of ['weather','preset','skin']){
  const el=$(id),key='simrol-survival-'+id
  try{
   const saved=localStorage.getItem(key)
   if([...el.options].some(o=>o.value===saved))el.value=saved
  }catch{}
  el.addEventListener('change',()=>{try{localStorage.setItem(key,el.value)}catch{}})
 }
 const draw=radar(g,$('radar'))
 $('gCover').style.setProperty('--poster','url('+(window.campusAssets?'data:image/jpeg;base64,'+window.campusAssets['survival.jpg']:'media/survival.jpg')+')')
 $('chooseTrack').onclick=()=>$('trackFile').click()
 $('dismiss').onclick=()=>$('gDialog').close()
 for(const name of ['guideGame','optionsGame'])$(name).onclick=()=>{
  $('bindings').hidden=name!=='guideGame';$('gameSettings').hidden=name==='guideGame';$('gDialog').showModal()
 }
 let level=1
 const buttons=[...$('difficulty').children]
 function pick(i){
  level=i;buttons.forEach((b,j)=>b.setAttribute('aria-pressed',i===j))
  $('population').textContent=populations[i]+' zombies'
 }
 buttons.forEach((b,i)=>b.onclick=()=>pick(i));pick(1)
 function panel(){
  const s=g.status,ready=s==='ready',play=s==='playing',pause=s==='paused'
  hud.classList.toggle('playing',play);document.body.classList.toggle('inRound',play)
  $('gCover').hidden=play;hud.classList.remove('wideMap')
  if(play)return
  $('gTitle').innerHTML=ready?'Campus<br><em>Survival</em>':pause?'Paused':s==='won'?'Campus<br><em>clear</em>':'Overrun'
  const a=g.stats
  $('gCopy').textContent=ready?'M4 equipped. Tap to fire, drag to look, hold then drag for full auto.':
   difficulties[g.difficulty]+'  ·  '+clock(g.elapsed)+' survived\n'+a.kills+' defeated  ·  '+Math.round(a.distance)+' m travelled\n'+a.items+' items collected  ·  '+a.vehicles+' vehicles used'
  $('setupGame').hidden=!ready;$('newGame').hidden=ready
  $('gStart').firstElementChild.textContent=ready?'Start game':pause?'Resume':'Play again'
 }
 let stops
 const drawCombat=combatOverlay(hud.querySelector('#combatFx'),g)
 function update(first){
  const p=g.player,z=g.zone,w=g.weapon,c=g.car
  $('clock').textContent=clock(g.elapsed)
  $('hp').textContent='+ '+Math.ceil(g.hp)+(g.shield?'  ◇ '+Math.ceil(g.shield):'')
  $('life').style.width=g.hp+'%';$('energy').style.width=g.stamina+'%'
  $('kills').textContent=g.left+' left · '+g.stats.kills+' defeated'
  $('zone').textContent=(z.phase===6?'Final zone':(z.phase?'Closing · ':'Safe · ')+clock(Math.ceil(z.remaining)))
  let nearest,threat,best=Infinity
  const bat=w?.kind==='bat',find=bat&&!g.slots[0]&&!c
  for(const a of g.enemies)if(a.hp){
   const d=distance(p,a)
   if(d<best){best=d;nearest=a}
   if(a.swing>0&&a.swing<.45&&d<3.5&&(!threat||a.swing>threat.swing))threat=a
  }
  const unsafe=g.outside,target=unsafe?z:find?g.loot[0]:nearest
  const angle=target?bearing(p,target)-p.yaw:0
  const arrow=Math.cos(angle)>.94?'↑':Math.sin(angle)>0?'→':'←'
  const direction=target?'  '+arrow+'  '+Math.ceil(distance(p,target)-(unsafe?z.radius:0))+' m':''
  $('mission').textContent=unsafe?'Return to safety'+direction:g.messageTime?g.message:g.elapsed<15&&w&&!find?'Protected · '+Math.ceil(15-g.elapsed)+' s':(find?'Find pistol':'Infected')+direction
  $('hurt').style.opacity=unsafe?.8:g.damage*2
  const fallback=g.first&&!bat&&w&&!g.riding&&!g.world.cast?.field
  $('blaster').hidden=!fallback||w.kind==='rapid'
  $('rifleView').hidden=!fallback||w.kind!=='rapid'
  if(!$('rifleView').hidden){
   const drop=g.reload?Math.sin(Math.PI*g.reload/g.reloadLength):0
   $('rifleView').style.transform='translateY('+(drop*42-g.flash*46)+'%) rotate('+(drop*19+g.flash*19)+'deg)'
  }
  $('batView').hidden=!bat||!g.first||g.riding||!!g.world.cast?.field
  if(!$('batView').hidden)$('batView').style.transform='rotate('+(-12-51*Math.sin(Math.PI*g.swing/.62))+'deg)'
  hud.classList.toggle('shot',!!g.flash)
  drawCombat(threat)
  $('shoot').textContent=bat?'Swing':'Fire'
  $('camMode').textContent=c?g.vehicleView:first?'3P':'1P'
  $('swap').textContent=c?Math.round(Math.abs(c.speed)*3.6)+' km/h · '+Math.ceil(c.hp)+'% '+(c.stalled?' · '+Math.ceil(c.repairIn)+'s':''):
   bat?'4 · Field bat':w?(g.slot+1)+' · '+w.name+'   '+(g.reload?'Reloading':w.energy+' / '+g.cells):'Unarmed'
  $('reload').hidden=bat||!w||g.riding
  $('leap').textContent=c?'Brake':'Jump';$('shoot').disabled=!w;$('shoot').hidden=!!c
  $('sprint').textContent=c?'Boost':'Sprint'
  $('collect').hidden=!g.near&&!g.liftPrompt
  $('collect').textContent='E · '+(g.near?supplies[g.near.kind].name:g.liftPrompt)
  $('vehicle').hidden=!g.vehiclePrompt;$('vehicle').textContent='F · '+g.vehiclePrompt
  if(stops!==g.liftStops||g.player.level!==Number($('stops').dataset.level)){
   stops=g.liftStops;$('stops').dataset.level=p.level
   $('stops').replaceChildren(...stops.map(n=>{
    const b=document.createElement('button');b.textContent=n||'G';b.disabled=n===p.level;b.onclick=()=>g.interact(n);return b
   }))
  }
  draw(hud.classList.contains('wideMap'))
 }
 return {hud,update,panel,get level(){return level}}
}

// A small transparent overlay. Keep the world render resolution independent
// of device pixel ratio, even on high-density mobile displays.
function combatOverlay(canvas,g){
 const ctx=canvas.getContext('2d')
 return function draw(threat){
  const scale=Math.min(1.5,1440/innerWidth,devicePixelRatio)
  const width=Math.round(innerWidth*scale),height=Math.round(innerHeight*scale)
  if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height}
  ctx.setTransform(scale,0,0,scale,width/2,height/2)
  ctx.clearRect(-innerWidth,-innerHeight,2*innerWidth,2*innerHeight)
  const w=g.weapon,bat=w?.kind==='bat'
  function arc(angle,r,span,color,weight){
   ctx.strokeStyle=color;ctx.lineWidth=weight
   ctx.beginPath();ctx.arc(0,0,r,angle-span,angle+span);ctx.stroke()
  }
  if(g.damage)arc(g.player.hurtFrom-g.player.yaw-Math.PI/2,82,.41,'rgba(255,63,34,'+g.damage*2.6+')',5)
  if(threat)arc(bearing(g.player,threat)-g.player.yaw-Math.PI/2,61,.15+threat.swing,'#ffad54',3)
  if(g.riding)return
  if(g.first&&g.flash>.054&&w?.capacity){
   const x=(g.muzzleX??.15)*innerWidth/2,y=(g.muzzleY??.16)*innerHeight/2
   const r=(w.kind==='heavy'?93:54)*Math.min(1,innerHeight/600)
   const glow=ctx.createRadialGradient(x,y,0,x,y,r)
   glow.addColorStop(0,'#fffddb');glow.addColorStop(.14,'#ffca62ce')
   glow.addColorStop(.39,'#ff852836');glow.addColorStop(1,'#ff601000')
   ctx.fillStyle=glow;ctx.fillRect(x-r,y-r,r*2,r*2)
  }
  const gap=(g.aim?4:bat?12:w?.kind==='heavy'?15:8)+g.kick*180+(g.running?5:0)
  const ink=g.target()?'#ff805b':'#fff8de'
  ctx.fillStyle='#15151aa0';ctx.fillRect(-2,-2,4,4)
  ctx.fillStyle=ink;ctx.fillRect(-1,-1,2,2)
  if(g.reload){
   const a=Math.PI*(1-g.reload/g.reloadLength)
   arc(a-Math.PI/2,16,a,'#ffd784',2)
  }else if(bat){
   if(g.swing)arc(Math.PI*(g.swing/.62-.5),21,.54,'#ffe2ab',2)
   else if(g.stamina<10)arc(Math.PI/2,13,.6,'#ff7040',2)
  }else{
   ctx.save()
   for(let i=0;i<4;i++){
    ctx.rotate(Math.PI/2)
    ctx.fillStyle='#16141aa0';ctx.fillRect(gap-1,-1.5,8,3)
    ctx.fillStyle=ink;ctx.fillRect(gap,-.75,6,1.5)
   }
   ctx.restore()
  }
  if(g.hit){
   ctx.save();ctx.rotate(Math.PI/4)
   ctx.fillStyle=g.critical?'#ffcd55':g.finish?'#ff664c':'white'
   for(let i=0;i<4;i++){ctx.rotate(Math.PI/2);ctx.fillRect(6,-1,g.finish?12:7,2)}
   ctx.restore()
  }
 }
}
