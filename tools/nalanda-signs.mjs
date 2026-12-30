// Pre-shape the bilingual sign and key legends once, independent of client fonts.
import {createCanvas,Path2D} from '@napi-rs/canvas'
import {writeFileSync} from 'node:fs'
const canvas=createCanvas(512,512),g=canvas.getContext('2d')
function rect(x,y,w,h,color){g.fillStyle=color;g.fillRect(x,y,w,h)}
function text(t,x,y,size,w,c,shadow=false){
 g.textAlign='center';g.textBaseline='middle'
 g.font='bold '+size+'px "Noto Sans Devanagari","Liberation Sans",sans-serif'
 if(shadow){g.fillStyle='#b58c46';g.fillText(t,x+1,y+2,w)}
 g.fillStyle=c;g.fillText(t,x,y,w)
}
const paper='#f8f5ea',blue='#232760'
rect(0,0,512,174,'#162331')
g.strokeStyle=paper;g.lineWidth=3.8
for(let x=0;x<=512;x+=42)for(let y=0;y<190;y+=42){
 g.beginPath()
 for(let n=0;n<=16;n++){
  let a=n*Math.PI/8,r=n%2?14:25
  g.lineTo(x+r*Math.cos(a),y+r*Math.sin(a))
 }
 g.closePath();g.stroke()
}
rect(0,111,512,10,'#252978');rect(28,5,456,69,paper)
text('भारतीय प्रौद्योगिकी संस्थान इंदौर',256,24,24,348,blue,true)
text('Indian Institute of Technology Indore',256,53,21,350,blue,true)
const logo=new Path2D('M8 32V21l8-4v13m28 2V21l-8-4v13M17 30V16q9-5 18 0v14M21 28V18m5 10V17m5 11V18M8 35q9-3 18 0t18 0M13 40q6-2 13 0t13 0')
for(const x of [55,457]){
 g.save();g.translate(x-23,16);g.scale(.88,.88);g.lineWidth=2;g.strokeStyle='#214a78'
 g.beginPath();g.arc(26,26,24,0,Math.PI*2);g.stroke();g.stroke(logo);g.restore()
}
rect(0,174,512,338,paper)
const rows=['Tab Q W E R T Y U I O P [ ]','Caps A S D F G H J K L : Enter','Shift Z X C V B N M , . ? Shift','Ctrl Alt Space Alt Ctrl ← ↑ ↓ →']
rows.forEach((line,i)=>{
 const keys=line.split(' '),units=k=>k==='Space'?6:k.length>1?1.7:1
 let x=4,y=174+i*39
 for(const key of keys){
  const w=504*units(key)/keys.reduce((s,k)=>s+units(k),0)
  rect(x+2,y+4,w-4,31,'#454447');text(key,x+w/2,y+19,17,w-9,paper);x+=w
 }
})
text('नालंदा',126,351,36,212,'#17483e')
text('सभागार',126,379,21,183,'#545658')
text('Nalanda',126,407,35,219,'#17483e')
text('A U D I T O R I U M',126,435,18,221,'#545658')
text('नालंदा सभागार',382,366,29,241,'#9c3424')
text('Nalanda Auditorium',382,405,26,242,'#9c3424')
text('NALANDA AUDITORIUM',256,480,43,484,'#253950')
writeFileSync('dist/media/nalanda.jpg',canvas.toBuffer('image/jpeg',99))
