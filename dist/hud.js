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
 <div id="sight"></div><div id="hitMark">×</div>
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
 <button id="chooseTrack">${icon('M9 18V5l12-2v13M9 9l12-2M9 18a3 3 0 1 1-6 0 3 3 0 1 1 6 0M21 16a3 3 0 1 1-6 0 3 3 0 1 1 6 0')}<span id="trackName"></span></button><input type="file" id="trackFile" hidden accept="audio/*">
 <dialog id="gDialog"><button id="dismiss" aria-label="Close">×</button>
 <div id="bindings"><h2>Controls</h2>
 <p>WASD move · Shift sprint · Space jump · C / Ctrl crouch<br>Drag to look · Left click fire · Right click aim<br>E collect, use lift or repair · F enter / exit car<br>R reload · 1–3 equip · V camera · M map · Esc pause<br>Drive with WASD · Shift boost · Space brake</p>
 <p>On touch, steer with the stick and swipe to look. Hold Fire to shoot. Tap the weapon to switch, ↻ to reload and the radar to open the map.</p>
 <p>Collect the gold pickup near VSB. You have 15 seconds of protection. Stay inside the blue circle and defeat the remaining infected.</p></div>
 <div id="gameSettings"><h2>Settings</h2>
 <label>Graphics<select id="preset"><option>Automatic</option><option>Low</option><option>Medium</option><option>High</option><option>Ultra</option></select></label>
 <label>Look sensitivity<input id="sense" type="range" min="25" max="200" value="100"></label>
 <label>Music<input id="trackVol" type="range" value="40"></label>
 <label>Effects<input id="effectsVol" type="range" value="65"></label>
 <p>Choose music from your device for this session. Audio stays on your device.</p></div></dialog>
 </div>`
 document.body.append(hud)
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
  $('gCopy').textContent=ready?'Scavenge equipment. Stay inside the zone. Clear the campus.':
   difficulties[g.difficulty]+'  ·  '+clock(g.elapsed)+' survived\n'+a.kills+' defeated  ·  '+Math.round(a.distance)+' m travelled\n'+a.items+' items collected  ·  '+a.vehicles+' vehicles used'
  $('setupGame').hidden=!ready;$('newGame').hidden=ready
  $('gStart').firstElementChild.textContent=ready?'Start game':pause?'Resume':'Play again'
 }
 let stops
 function update(first){
  const p=g.player,z=g.zone,w=g.weapon,c=g.car
  $('clock').textContent=clock(g.elapsed)
  $('hp').textContent='+ '+Math.ceil(g.hp)+(g.shield?'  ◇ '+Math.ceil(g.shield):'')
  $('life').style.width=g.hp+'%';$('energy').style.width=g.stamina+'%'
  $('kills').textContent=g.left+' left · '+g.stats.kills+' defeated'
  $('zone').textContent=(z.phase===6?'Final zone':(z.phase?'Closing · ':'Safe · ')+clock(Math.ceil(z.remaining)))
  let nearest
  for(const a of g.enemies)if(a.hp&&(!nearest||distance(p,a)<distance(p,nearest)))nearest=a
  const unsafe=g.outside,target=unsafe?z:!w&&!c?g.loot[0]:nearest
  const angle=target?bearing(p,target)-p.yaw:0
  const arrow=Math.cos(angle)>.94?'↑':Math.sin(angle)>0?'→':'←'
  const direction=target?'  '+arrow+'  '+Math.ceil(distance(p,target)-(unsafe?z.radius:0))+' m':''
  $('mission').textContent=unsafe?'Return to safety'+direction:g.messageTime?g.message:g.elapsed<15&&w?'Protected · '+Math.ceil(15-g.elapsed)+' s':(!w&&!c?'Find pistol':'Infected')+direction
  $('hurt').style.opacity=unsafe?.8:g.damage*2
  $('blaster').hidden=!g.first||!w||g.riding||!!g.world.cast?.field
  hud.classList.toggle('shot',!!g.flash)
  $('sight').hidden=g.riding;$('sight').classList.toggle('locked',!!g.target())
  $('hitMark').hidden=!g.hit
  $('camMode').textContent=c?g.vehicleView:first?'3P':'1P'
  $('swap').textContent=c?Math.round(Math.abs(c.speed)*3.6)+' km/h · '+Math.ceil(c.hp)+'% '+(c.stalled?' · '+Math.ceil(c.repairIn)+'s':''):
   w?(g.slot+1)+' · '+w.name+'   '+(g.reload?'Reloading':w.energy+' / '+g.cells):'Unarmed'
  $('reload').hidden=!w||g.riding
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
