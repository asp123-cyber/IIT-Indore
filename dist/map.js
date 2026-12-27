import {places,hostelPins,anchors} from './places.js'
import {clamp} from './world.js'
const $=id=>document.getElementById(id)
export function atlas(s,icon){
 const {geo,cam}=s,canvas=$('bigmap'),mini=$('compass'),pins=[],map=$('atlas')
 let focus={x:179,z:126},zoom=1,scale=1,drag=null,high=-1
 const base=document.createElement('canvas')
 base.width=3300;base.height=2880
 const g=base.getContext('2d')
 g.fillStyle='#254238';g.fillRect(0,0,base.width,base.height);g.scale(1.2,1.2);g.translate(1010,1060)
 function poly(p,fill,stroke,w){
  g.beginPath();p.forEach(([x,z],j)=>j?g.lineTo(x,z):g.moveTo(x,z))
  if(fill){g.fillStyle=fill;g.fill()}
  if(stroke){g.lineWidth=w;g.strokeStyle=stroke;g.stroke()}
 }
 poly(geo.boundary,'#375749','#70956c',1.8)
 for(let i=0;i<2600;i++){
  let x=Math.sin(i*36)*1310+358,z=Math.sin(i*7.236)*1210+94
  g.fillStyle=i%2?'#24463444':'#52705142';g.beginPath();g.arc(x,z,4+i%16,0,7);g.fill()
 }
 for(let [id,type,p] of geo.roads)poly(p,null,/path|footway/.test(type)?'#92a893':'#90a294',/path|footway/.test(type)?2.2:6)
 for(let [id,name,p] of geo.lots){
  let color=/pond|Lake|Pool/.test(name)?'#549da8':/Ground|ground/.test(name)?'#719561':name.includes('Parking')?'#718277':'#dcdac4'
  let mark=Object.values(hostelPins).find(entry=>entry[0]===id)
  poly(p,mark?mark[1]+'c9':color,'#233528',1.5)
 }
 g.beginPath();g.arc(115,-113,51,0,Math.PI*2);g.strokeStyle='#e1c59e';g.lineWidth=5;g.stroke()
 function paint(c,x,z,m,small){
  let w=c.width,h=c.height,g=c.getContext('2d')
  g.fillStyle='#244539';g.fillRect(0,0,w,h)
  g.drawImage(base,w/2-(x+1010)*m,h/2-(z+1060)*m,2750*m,2400*m)
  g.save();g.translate(w/2+(cam.x-x)*m,h/2+(cam.z-z)*m);g.rotate(cam.yaw)
  let a=small?33:23,fade=g.createRadialGradient(0,0,0,0,0,a*5);fade.addColorStop(0,'#fff6bdc9');fade.addColorStop(1,'#fbdf7f00')
  g.beginPath();g.moveTo(0,0);g.arc(0,0,a*5,-.58,.58);g.fillStyle=fade;g.fill()
  g.beginPath();g.moveTo(a,0);g.lineTo(-a*.62,-a*.63);g.lineTo(-a*.31,0);g.lineTo(-a*.62,a*.63);g.closePath()
  g.fillStyle='#f0aa44';g.strokeStyle='white';g.lineJoin='round';g.lineWidth=small?6:4;g.fill();g.stroke();g.restore()
  return g
 }
 function minimap(){paint(mini,cam.x,cam.z,Math.max(.38,1.26-cam.y*.0025),true)}
 function draw(){
  if(!map.open)return
  const w=canvas.width=canvas.clientWidth*2,h=canvas.height=canvas.clientHeight*2
  scale=Math.min(w/1350,h/1370)*zoom
  const g=paint(canvas,focus.x,focus.z,scale,false)
  pins.length=0
  const used=[]
  let ids=places.map((_,i)=>i).filter(i=>i!==21).sort((i,j)=>(i!==high)-(j!==high)||(i!==s.idx)-(j!==s.idx))
  for(let i of ids){
   let [name,,pose]=places[i],x=w/2+(anchors[i][0]-focus.x)*scale,y=h/2+(anchors[i][1]-focus.z)*scale
   if(x<0||y<0||x>w||y>h)continue
   let selected=i===s.idx||i===high
   g.beginPath();g.arc(x,y,selected?16:10,0,7);g.fillStyle=selected?'#ffcb77':hostelPins[i]?.[1]||'#fffce8';g.fill();g.lineWidth=4;g.strokeStyle='#1c3931';g.stroke()
   pins.push([i,x-22,y-22,44,44])
   if(i%2===1&&i!==1&&!selected&&scale<1.3)continue
   let text=({1:'Library',2:'Administration',5:'Nalanda',8:'BH07',7:'Dining',9:'Hostels',10:'Bose · South',11:'Sports',13:'Athletics',15:'Guest house',16:'Residences',17:'Workshop',22:'PM-AJAY',23:'APJ',24:'VSB',27:'JC Bose',28:'Sunset'})[i]||name
   g.font='550 27px DM, sans-serif';let d=g.measureText(text).width+24,X=clamp(x-d/2,1,w-d-1),Y=y-68
   if(used.some(([a,b,c])=>Math.abs(b-Y)<51&&a<X+d&&a+c>X))continue
   if(i!==high&&places.some((row,j)=>{
    let A=w/2+(anchors[j][0]-focus.x)*scale,B=h/2+(anchors[j][1]-focus.z)*scale
    return j!==21&&j!==i&&A>X-10&&A<X+d+10&&B>Y-12&&B<Y+58
   }))continue
   used.push([X,Y,d]);g.beginPath();g.roundRect(X,Y,d,46,11)
   g.fillStyle=selected?'#ffe5a6':'#142b27dc';g.fill()
   g.fillStyle=selected?'#152f27':'white';g.fillText(text,X+12,Y+33)
   pins.push([i,X,Y,d,46])
  }
  g.lineWidth=3;g.strokeStyle='white';g.fillStyle='white';g.font='500 24px DM';let unit=scale<.78?250:scale>3.5?25:100
  g.fillRect(26,h-78,scale*unit,3);g.fillText(unit+' m',26,h-88)
  g.fillText('N',32,46)
 }
 function select(i){map.close();s.jump(i)}
 function populate(){
  let q=$('filter').value.toLowerCase().trim()
  let results=places.map(([name,tag],i)=>[name,tag,i]).filter(([n,t,i])=>(n+' '+t+' '+(hostelPins[i]?.[2]||'')+' '+(['lake water','lrc library','admin','research','lhc','auditorium','','mess cdf','bh 07 hostel','hostels','hostels'][i]||'')).toLowerCase().includes(q))
  if(q)results.sort((a,b)=>Number(a[2]===10)-Number(b[2]===10))
  $('list').innerHTML=''
  for(let [name,tag,i] of results){
   let b=document.createElement('button');b.setAttribute('aria-current',String(s.idx===i));b.innerHTML='<i>'+icon('pin')+'</i><span>'+name+'<small>'+tag+'</small></span>'
   b.onclick=()=>select(i);b.onmouseenter=()=>{high=i;draw()};b.onmouseleave=()=>{high=-1;draw()}
   $('list').append(b)
  }
  if(!results.length)$('list').textContent='No matching locations.'
 }
 function open(){
  zoom=1;high=s.idx;focus={x:176,z:110};$('filter').value='';populate();draw()
  let current=$('list').querySelector('[aria-current=true]');if(current)current.scrollIntoView({block:'nearest'})
 }
 $('filter').oninput=populate;$('filter').onkeydown=e=>{if(e.key==='Enter')$('list').querySelector('button')?.click()}
 $('plus').onclick=()=>{zoom=Math.min(zoom*1.43,10);draw()};$('minus').onclick=()=>{zoom=Math.max(zoom/1.43,.49);draw()}
 $('centre').onclick=()=>{focus={x:cam.x,z:cam.z};zoom=2.2;draw()}
 canvas.onwheel=e=>{e.preventDefault();zoom=clamp(zoom*Math.exp(-e.deltaY*.0014),.49,10);draw()}
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,focus.x,focus.z]}
 canvas.onpointermove=e=>{
  if(!drag)return
  focus.x=clamp(drag[2]+(drag[0]-e.clientX)*2/scale,-870,1600);focus.z=clamp(drag[3]+(drag[1]-e.clientY)*2/scale,-850,1150);draw()
 }
 canvas.onpointerup=e=>{
  if(drag&&Math.hypot(e.clientX-drag[0],e.clientY-drag[1])<6){
   let b=canvas.getBoundingClientRect(),x=(e.clientX-b.x)*2,y=(e.clientY-b.y)*2
   let pin=pins.find(([i,a,b,w,h])=>x>=a&&x<=a+w&&y>=b&&y<=b+h)
   if(pin)select(pin[0])
  }drag=null
 }
 canvas.onpointercancel=()=>drag=null
 return {minimap,draw,open}
}
