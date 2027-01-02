import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {audioHeader,localTracks} from '../dist/game-audio.js'
for(const path of ['index.html','dist/index.html']){
 const html=readFileSync(path,'utf8')
 const script=html.match(/<script(?: type="importmap")?>([\s\S]*?)<\/script>/)[1]
 const digest=createHash('sha256').update(script).digest('base64')
 assert(html.includes("'sha256-"+digest+"'"),path+' needs a new CSP hash')
 assert(!html.includes("'unsafe-eval'"))
 if(path.startsWith('dist')){
  const release=html.match(/name="simrol-build" content="([^"]+)"/)[1]
  for(const url of Object.values(JSON.parse(script).imports))assert(url.endsWith('?v='+release))
 }
}
const wav=new File(['RIFF....WAVEfmt '],'sample.wav',{type:'audio/wav'})
assert(await audioHeader(wav))
assert(!await audioHeader(new File(['not audio data'],'sample.wav',{type:'audio/wav'})))
assert(!await audioHeader(new File([wav],'sample.txt',{type:'audio/wav'})))
assert(!await audioHeader(new File([wav],'sample.wav',{type:'text/plain'})))
assert(!await audioHeader(new File([],'empty.mp3')))
assert(!await audioHeader({size:10485761,slice(){throw Error('oversized file read')}}))
let duration=150,fail=false,closed=0
globalThis.window={addEventListener(){}}
globalThis.Audio=class{
 set src(url){
  this.duration=duration
  queueMicrotask(()=>fail?this.onerror?.():this.onloadedmetadata?.())
 }
 removeAttribute(){}
 load(){closed++}
}
const track={src:'original'},input={},label={}
localTracks(track,input,label)
const select=async f=>{input.files=[f];await input.onchange()}
await select(wav)
assert(track.src.startsWith('blob:'))
const current=track.src
for(duration of [0,601,Infinity,NaN]){
 await select(wav)
 assert.equal(track.src,current)
}
duration=50;fail=true;await select(wav);assert.equal(track.src,current)
assert.equal(closed,6)
fail=false
await Promise.all([select(wav),select(new File([wav],'second.wav'))])
assert.equal(label.textContent,'second.wav')
assert.notEqual(track.src,current)
track.error={};track.onerror()
assert.equal(track.src,'original')
console.log('Hosted policies, asset versions, size, signature, duration, cancellation and recovery passed')
