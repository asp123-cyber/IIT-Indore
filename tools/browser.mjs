// Chrome integration tests, performance sampling and unedited viewport captures.
// npm run test:browser [-- --proofs | --capture | --bench]
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {mkdirSync} from 'node:fs'
import {places} from '../dist/places.js'
const args=process.argv.slice(2)
const proofs=args.includes('--proofs'),capture=args.includes('--capture'),bench=args.includes('--bench')
const target=process.env.SIMROL_URL||new URL('../IIT-Indore.html',import.meta.url).href
const browser=await chromium.launch({...(process.env.CHROME_BIN?{executablePath:process.env.CHROME_BIN}:{channel:process.env.BROWSER_CHANNEL||'chrome'}),headless:true,
 args:['--enable-unsafe-swiftshader','--enable-gpu','--ignore-gpu-blocklist','--disable-background-timer-throttling','--disable-renderer-backgrounding','--force_high_performance_gpu']})
const errors=[]
async function open(width,height,disable=false,animate=false){
 const p=await browser.newPage({viewport:{width,height},reducedMotion:animate?'no-preference':'reduce'})
 p.setDefaultTimeout(40000)
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
 p.on('console',m=>{if(m.type()==='error'||/INVALID_|software rendering/i.test(m.text())){console.log(m.text());if(!disable)errors.push(m.text())}})
 if(disable)await p.addInitScript(()=>{
  const native=HTMLCanvasElement.prototype.getContext
  HTMLCanvasElement.prototype.getContext=function(t,...rest){
   return t==='webgl2'?null:native.call(this,t,...rest)
  }
 })
 if(target.startsWith('file:')){
  await p.context().setOffline(true)
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('External request '+r.url())})
 }
 await p.goto(target)
 await p.waitForSelector('#loading[hidden]',{state:'attached'})
 const info=await p.evaluate(()=>window.simrol.info)
 console.log(info.renderer,info.width,info.height,info.effective||'CPU',target.split('/').pop())
 assert.equal(info.renderer,disable?'WASM':'WebGL2')
 if(!disable)console.log(await p.evaluate(()=>{
   const gl=document.querySelector('#view').getContext('webgl2')
   const ext=gl.getExtension('WEBGL_debug_renderer_info')
   return ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER)
 }))
 return p
}
async function settle(p){
 await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))
 await p.waitForFunction(()=>!window.simrol.info.moving)
}
async function pose(p,i,light=1,mode='fly',quality=2){
 await p.evaluate(([i,l,m,q])=>{
  const s=window.simrol
  if(s.quality!==q)s.setQuality(q)
  if(s.light!==l)s.lighting(l)
  if(s.mode!==m)s.control(m)
  s.jump(i,false)
 },[i,light,mode,quality])
 await settle(p)
 const [name,info,error]=await p.evaluate(()=>{
  const s=window.simrol
  const gl=s.info.renderer==='WebGL2'&&document.querySelector('#view').getContext('webgl2')
  return [document.querySelector('#name').textContent,s.info,gl?gl.getError():0]
 })
 assert.equal(error,0);assert.equal(name,places[i][0]);assert.ok(info.triangles>1200)
 assert.equal(info.quality,quality)
}
async function soundtrack(p){
 const audio=()=>p.evaluate(()=>{
  const a=document.getElementById('soundtrack')
  return {position:a.currentTime,duration:a.duration,enabled:!a.paused,loop:a.loop,volume:a.volume,
   error:a.error?.code,decoded:a.webkitAudioDecodedByteCount,embedded:a.currentSrc.startsWith('data:audio/')}
 })
 assert.equal((await audio()).enabled,false)
 await p.mouse.click(340,300)
 await p.waitForFunction(()=>document.getElementById('soundtrack').currentTime>.28)
 const state=await audio()
 assert.ok(state.loop&&state.enabled&&!state.error&&state.duration>3713&&state.duration<3715)
 assert.equal(state.embedded,target.startsWith('file:'))
 assert.ok(state.decoded===undefined||state.decoded>0)
 assert.equal(state.volume,.35)
 await p.click('#music')
 const paused=await audio()
 assert.equal(paused.enabled,false)
 await p.click('#next');await settle(p)
 assert.equal((await audio()).enabled,false)
 await p.keyboard.press('b')
 await p.waitForFunction(t=>document.getElementById('soundtrack').currentTime>t+.15,paused.position)
 await p.click('#graphics')
 await p.locator('#volume').press('ArrowRight')
 assert.equal((await audio()).volume,.36)
 await p.keyboard.press('Escape')
 await p.click('#music')
 assert.equal((await audio()).enabled,false)
 console.log('First interaction, full music duration, playback, looping flag, pause, keyboard and volume passed',state)
}
async function controls(p){
 await soundtrack(p)
 for(let q of [0,1,3,2]){
  await p.click('#graphics')
  await p.locator('#levels button').nth(q).click()
  await settle(p)
  assert.equal(await p.evaluate(()=>simrol.info.quality),q)
 }
 await p.click('#lighting');await p.locator('#lights button').last().click()
 assert.equal(await p.evaluate(()=>simrol.light),2)
 await p.keyboard.press('m');await p.click('#plus');await p.click('#minus');await p.click('#centre')
 await p.click('[data-layer=food]')
 assert.equal(await p.locator('#list button').count(),10)
 await p.click('[data-layer=halls]')
 assert.equal(await p.locator('#list button').count(),8)
 await p.click('[data-layer=all]')
 for(const [term,wanted] of [['la fresco',1],['lafresco',1],['dominos',1],['nescafe',1],['as canteen',1],['bh07',1],['dah',3],['pmajay',1],['jc bose',1],['apj',1],['hjb',1],['gcec',0],['juicilicious',1],['hdfc',1],['badminton',7],['cvr',1],['bh 07',1],['vsb',1]]){
  await p.fill('#filter',term)
  assert.equal(await p.locator('#list button').count(),wanted,term)
  if(['bh07','bh 07','vsb'].includes(term))assert.match(await p.locator('#list button').textContent(),/VSB HostelBH07/)
  if(term==='dah')assert.deepEqual(await p.locator('#list button span').evaluateAll(rows=>rows.slice(0,2).map(r=>r.firstChild.textContent)),['DAH North','DAH South'])
 }
 await p.press('#filter','Enter')
 assert.equal(await p.evaluate(()=>simrol.idx),24)
 assert.equal(await p.locator('#vsbSpot option[value="R10"],#vsbSpot option[value="R20"]').count(),0)
 await p.selectOption('#vsbSpot','view')
 const opening=await p.evaluate(()=>[simrol.cam.x,simrol.cam.z])
 await p.selectOption('#vsbLevel','4')
 assert.deepEqual(await p.evaluate(()=>[simrol.cam.x,simrol.cam.z]),opening)
 for(const [level,room] of [[0,1],[4,19],[3,21],[6,38],[4,46],[2,44],[6,47]]){
  await p.selectOption('#vsbLevel',String(level))
  await p.selectOption('#vsbSpot','R'+room)
  const [floor,travelled]=await p.evaluate(()=>{
   const {cam,travel}=simrol,{x,z,yaw}=cam
   travel(3*Math.cos(yaw),3*Math.sin(yaw),0)
   return [simrol.vsbLevel,Math.hypot(cam.x-x,cam.z-z)]
  })
  assert.equal(floor,level)
  assert(travelled>2.95,'VSB door blocked at '+level+'/'+room)
 }
 await p.click('#lounge')
 assert.equal(await p.textContent('#lounge'),'Entrance')
 assert.equal(await p.evaluate(()=>simrol.mode),'walk')
 const before=await p.evaluate(()=>({...simrol.cam}))
 await p.click('#ping')
 await p.click('#begin')
 await p.waitForSelector('#begin',{state:'hidden'})
 await p.click('#leave')
 await p.waitForFunction(()=>!document.querySelector('dialog[open]')&&simrol.cam.pitch===-.115)
 await p.click('#run')
 await p.click('#faster');await p.click('#begin')
 await p.waitForFunction(()=>document.querySelector('#score').textContent.includes('9 km/h'))
 await p.click('#begin')
 assert.equal(await p.textContent('#begin'),'Resume')
 await p.keyboard.press('Escape')
 await p.waitForFunction(()=>simrol.cam.pitch===-.115)
 assert.deepEqual(await p.evaluate(()=>({...simrol.cam})),before)
 await p.click('#lounge')
 assert.equal(await p.textContent('#lounge'),'Common room')
 await p.evaluate(()=>simrol.jump(26,false))
 await p.click('#court');await p.click('#walk')
 assert.ok(await p.evaluate(()=>simrol.world.clear(simrol.cam.x,simrol.cam.z)))
 await p.click('#ride');await p.keyboard.down('w')
 await p.waitForFunction(()=>simrol.bike.metres>.2)
 await p.keyboard.up('w');await p.click('#park')
 assert.ok(await p.evaluate(()=>!simrol.bike.active&&simrol.mode==='walk'))
 await p.click('#prev');await p.click('#next')
 await p.click('#walk');await p.click('#home');await settle(p)
 assert.deepEqual(await p.evaluate(()=>[simrol.idx,simrol.mode]),[0,'fly'])
 await p.click('#tour');assert.equal(await p.evaluate(()=>simrol.tour),true)
 await p.keyboard.down('w');await p.waitForTimeout(340);await p.keyboard.up('w')
 assert.equal(await p.evaluate(()=>simrol.tour),false)
 await p.keyboard.press('h');assert.ok(await p.locator('#restore').isVisible())
 await p.click('#restore')
 await p.click('#guide')
 if(target.startsWith('file:')){
  await p.click('#refsOpen')
  await p.frameLocator('#refs iframe').locator('h1').waitFor()
  await p.click('#refs .close')
 }
 await p.click('#help .close')
 console.log('Quality, lighting, map, search, navigation, tour and guide passed')
}
async function benchmark(p){
 for(const [idx,q] of [[0,2],[3,2],[8,2],[21,2],[0,1],[0,0]]){
  await pose(p,idx,1,'fly',q)
  const stats=await p.evaluate(async()=>{
   const s=window.simrol,frames=[]
   const start=performance.now()
   let t=start
   do{
    s.look(.002,0)
    await new Promise(r=>requestAnimationFrame(r))
    frames.push(performance.now()-t);t=performance.now()
   }while(t-start<3000)
   frames.sort((a,b)=>a-b)
   return {fps:Math.round(1000*frames.length/(t-start)),p95ms:Math.round(frames[Math.floor(frames.length*.95)]),
    size:[s.info.width,s.info.height],submitted:s.info.triangles}
  })
  console.log(places[idx][0],q,stats)
 }
 await pose(p,0)
 await p.click('#tour')
 await p.waitForFunction(()=>simrol.idx===3,null,{timeout:28000})
 await p.click('#tour')
 assert.equal(await p.evaluate(()=>simrol.tour),false)
 console.log('Animated tour passed')
}
try{
 if(bench){
  await benchmark(await open(1366,768,false,true))
 }else if(capture){
  mkdirSync('screenshots',{recursive:true})
  const p=await open(1920,1080)
  for(let [name,i,l,m] of [['01-amrit-sarovar',0,1],['02-sunset',28,1],['03-library',1,0,'walk'],
       ['04-twilight',0,2],['05-bh07',24,0],['06-pm-ajay',22,1],['07-pod-bridges',3,0,'walk'],
       ['08-abhinandan',2,2],['09-campus',21,0]]){
   await pose(p,i,l,m,3)
   await p.screenshot({path:'screenshots/'+name+'.png'})
   console.log(name)
  }
 }else{
  const p=await open(proofs?540:1120,proofs?324:696)
  if(!proofs)await controls(p)
  else{
   mkdirSync('proofs',{recursive:true})
   await p.keyboard.press('h')
  }
  for(let mode of ['fly','walk']){
   for(let i=0;i<places.length;i++){
    await pose(p,i,1,mode)
    if(proofs)await p.screenshot({path:'proofs/'+mode+'-'+String(i).padStart(2,'0')+'.jpg',quality:88})
   }
   console.log('Rendered all '+places.length+' '+mode+' views')
  }
  if(!proofs){
   await p.setViewportSize({width:390,height:844})
   await pose(p,0)
   await p.click('#graphics');await p.locator('#levels button').first().click()
   await p.click('#map');await p.fill('#filter','library');await p.press('#filter','Enter')
   assert.equal(await p.evaluate(()=>simrol.idx),1)
   console.log('Portrait controls passed')
   await p.close()
   const cpu=await open(900,560,true)
   await pose(cpu,28,1,'walk',0)
   await pose(cpu,8,0,'fly',2)
   console.log('Automatic WASM fallback passed')
  }
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
