import {chromium} from 'playwright-core'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/usr/bin/chromium',args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})
try{
 const p=await browser.newPage({viewport:{width:800,height:450},reducedMotion:'reduce'})
 p.setDefaultTimeout(300000)
 p.on('pageerror',e=>console.error(e.message))
 p.on('console',m=>{if(!m.text().includes('ReadPixels'))console.log(m.text().slice(0,800))})
 const baseline=process.argv.includes('--baseline')
 await p.goto((process.env.SIMROL_URL||'http://127.0.0.1:8033/')+'?place=1&mode=walk&quality=0&light=0')
 await p.waitForFunction(()=>window.simrol)
 console.log(await p.evaluate(()=>simrol.info))
 assert.equal(await p.evaluate(()=>simrol.info.renderer),'WebGL2')
 let first,original
 for(const mode of baseline?['before']:['normal','zombie','normal']){
  const result=await p.evaluate(async mode=>{
   const s=simrol,gl=document.querySelector('#view').getContext('webgl2'),time=performance.now()
   if(mode!=='before'){
    const selector=document.querySelector('#qualities .environment select')
    selector.value=mode;selector.dispatchEvent(new Event('change'))
    if(s.environment!==mode)throw Error('Selection not applied')
   }
   s.disturb()
   await new Promise(requestAnimationFrame)
   const image=gl.canvas.toDataURL('image/jpeg',.95)
   return {image,ms:performance.now()-time,error:gl.getError(),camera:JSON.stringify(s.cam)}
  },mode)
  console.log(mode,result.ms,result.camera);assert.equal(result.error,0)
  original??=result.camera
  assert.equal(result.camera,original)
  if(mode==='normal'){
   if(first)assert(first===result.image,'Normal image changed after switch')
   first=result.image
  }else if(mode==='zombie')assert(result.image!==first)
  writeFileSync((process.env.SHOTS||'.')+'/'+mode+'.jpg',Buffer.from(result.image.split(',')[1],'base64'))
 }
}finally{await browser.close()}
