import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/usr/bin/chromium',args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})
try{
 const errors=[]
 const mobile=process.argv.includes('--mobile')
 const p=await browser.newPage({viewport:mobile?{width:844,height:390}:{width:1200,height:760},hasTouch:mobile})
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.message.slice(0,200),e.stack?.slice(0,350))})
 p.on('console',m=>{if(['error','warning'].includes(m.type()))console.log(m.text().slice(0,180))})
 p.setDefaultTimeout(90000)
 const url=new URL(process.env.SIMROL_URL||'http://127.0.0.1:8033/')
 if(!process.env.PRIVATE_BUILD)url.searchParams.set('mode','survival')
 if(mobile&&!process.env.PRIVATE_BUILD)url.searchParams.set('renderer','wasm')
 await p.goto(url.href)
 await p.waitForFunction(()=>window.simrol?.match)
 console.log(await p.evaluate(()=>simrol.info))
 const shot=name=>process.env.SHOTS?p.screenshot({path:process.env.SHOTS+'/'+name+(mobile?'-mobile':'')+'.jpg'}):null
 await shot('menu')
 await p.click('[data-level="3"]')
 await p.click('#gStart')
 await p.waitForFunction(()=>simrol.match.game.elapsed>.3)
 await shot('game')
 if(mobile){
  assert(await p.locator('#stick').isVisible())
  await p.tap('#camMode')
  await p.waitForFunction(()=>simrol.match.game.first)
 }
 if(process.env.PRIVATE_BUILD)assert(await p.evaluate(()=>document.getElementById('gameTrack').currentTime>0))
 assert.equal(await p.evaluate(()=>simrol.match.game.enemies.length),1000)
 assert(await p.evaluate(()=>document.querySelector('#soundtrack').paused))
 console.log(await p.evaluate(async()=>{
  const a=document.getElementById('gameTrack'),t=performance.now()
  for(let i=0;i<10;i++)await new Promise(requestAnimationFrame)
  return {fps:10000/(performance.now()-t),audio:a&&[a.currentTime,a.duration,a.paused]}
 }))
 await p.keyboard.press('Escape')
 await p.waitForSelector('#gStart')
 assert(await p.evaluate(()=>simrol.match.game.status==='paused'&&(!document.getElementById('gameTrack')||document.getElementById('gameTrack').paused)))
 assert.deepEqual(errors,[])
}finally{await browser.close()}
