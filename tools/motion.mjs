// Replay the walk from the LHC car park. The underside of the top landing
// used to flash dark as the camera crossed a pair of coincident faces.
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'

const url=new URL(process.env.SIMROL_URL||'http://127.0.0.1:8033/')
for(const [key,value] of Object.entries({place:4,mode:'walk',zone:'parking',light:0,quality:1}))
 url.searchParams.set(key,value)
const browser=await chromium.launch({
 ...(process.env.CHROME_BIN?{executablePath:process.env.CHROME_BIN}:{channel:process.env.BROWSER_CHANNEL||'chrome'}),
 args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist']
})
try{
 const page=await browser.newPage({viewport:{width:848,height:483},reducedMotion:'reduce'})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 if(process.argv.includes('--standard-depth'))await page.addInitScript(()=>{
  const get=WebGL2RenderingContext.prototype.getExtension
  WebGL2RenderingContext.prototype.getExtension=function(name){
   return name==='EXT_clip_control'?null:get.call(this,name)
  }
 })
 await page.goto(url.href,{waitUntil:'domcontentloaded'})
 await page.waitForFunction(()=>window.simrol,undefined,{timeout:150000})
 const info=await page.evaluate(()=>window.simrol.info)
 assert.equal(info.renderer,'WebGL2')
 assert.deepEqual([info.width,info.height],[848,482])
 const values=await page.evaluate(async()=>{
  const s=window.simrol,gl=document.querySelector('#view').getContext('webgl2')
  const data=new Uint8Array(97*8*4),values=[]
  for(let i=0;i<6;i++){
   Object.assign(s.cam,{x:378,y:1.84,z:121.46-i*.094,yaw:-Math.PI/2,pitch:Math.atan2(7.25-1.84,26)})
   s.disturb()
   // Read after the application's callback, before the frame is presented.
   await new Promise(resolve=>requestAnimationFrame(resolve))
   gl.readPixels(436,gl.drawingBufferHeight-137,97,8,gl.RGBA,gl.UNSIGNED_BYTE,data)
   if(gl.getError()!==gl.NO_ERROR||gl.isContextLost())throw Error('Invalid frame '+i)
   let sum=0
   for(let j=0;j<data.length;j+=4)sum+=data[j]+data[j+1]+data[j+2]
   values.push(Math.round(sum/(97*8*3)))
  }
  return values
 })
 console.log(info.reversed?'Reversed depth':'Standard depth','LHC ceiling brightness',values)
 assert.deepEqual(errors,[])
 assert.ok(Math.min(...values)>100&&Math.max(...values)<230,'Missing or obscured landing')
 assert.ok(Math.max(...values)-Math.min(...values)<20,'Ceiling flashed while walking')
}finally{
 await browser.close()
}
