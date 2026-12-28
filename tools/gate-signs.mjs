// Bake the bilingual lettering once so a missing browser font cannot hide it.
import {createCanvas,Path2D} from '@napi-rs/canvas'
import {writeFileSync} from 'node:fs'
const c=createCanvas(512,512),g=c.getContext('2d')
const mark=new Path2D('M10 33V22l8-4v13m26 2V22l-8-4v13M18 31V16q9-5 18 0v15M22 29V18m5 11V17m5 12V18M9 35q9-3 18 0t18 0M14 40q6-2 13 0t13 0')
for(const blue of [true,false]){
 g.save();g.translate(0,blue?0:256);g.scale(1,blue?1.45:1.93)
 g.fillStyle=blue?'#133f96':'#201c1b';g.fillRect(0,0,512,256)
 g.save();g.translate(14,blue?41:23)
 if(blue){g.fillStyle='#f6f6f2';g.fillRect(0,0,92,92)}
 g.scale(1.7,1.7);g.strokeStyle=blue?'#184390':'#ebc77d';g.lineWidth=1.6
 g.beginPath();g.arc(27,27,25,0,Math.PI*2);g.stroke();g.stroke(mark);g.restore()
 function line(text,y,size){
  g.font='bold '+size+'px "Noto Sans Devanagari", "Liberation Sans", sans-serif'
  g.textAlign='center';g.textBaseline='middle'
  g.fillStyle='#111621';g.fillText(text,311,y+3,366)
  const grad=g.createLinearGradient(0,y-size*.45,0,y+size*.45)
  grad.addColorStop(0,blue?'#fff':'#ffe9ad');grad.addColorStop(1,blue?'#b1becf':'#d6a04f')
  g.fillStyle=grad;g.fillText(text,309,y,366)
 }
 line(blue?'आय. आय. टी. इन्दौर':'भारतीय प्रौद्योगिकी संस्थान इन्दौर',blue?54:44,blue?47:35)
 line(blue?'IIT INDORE':'Indian Institute of Technology Indore',blue?123:96,blue?64:32)
 g.restore()
}
writeFileSync('dist/media/gate-signs.jpg',c.toBuffer('image/jpeg',98))
