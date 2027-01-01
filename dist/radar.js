import {campusRoads} from './layout.js'
import {distance} from './hunt.js'
export function radar(g,canvas){
 const c=canvas.getContext('2d'),geo=g.world.geo,roads=campusRoads(geo)
 let last=-1,mode
 return function draw(full){
  if(mode===full&&last<=g.elapsed&&g.elapsed-last<.1)return
  last=g.elapsed;mode=full
  const p=g.player,s=full?.18:3.6
  c.setTransform(1,0,0,1,0,0)
  c.fillStyle='#0c1920';c.fillRect(0,0,600,600)
  c.translate(300,300)
  if(!full)c.rotate(-p.yaw-Math.PI/2)
  c.scale(s,s);c.translate(full?-375:-p.x,full?-160:-p.z)
  function poly(points,color,fill,width){
   c.beginPath()
   for(const [x,z] of points)c.lineTo(x,z)
   c.strokeStyle=color;c.lineWidth=width;c.stroke()
   if(fill){c.fillStyle=fill;c.fill()}
  }
  function circle(a,r,color,fill=true){
   c.beginPath();c.arc(a.x,a.z,r,0,Math.PI*2)
   if(fill){c.fillStyle=color;c.fill()}
   else{c.strokeStyle=color;c.lineWidth=(full?3:7)/s;c.stroke()}
  }
  poly(geo.boundary,'#516965','#233537',2)
  for(const [,,line] of roads)poly(line,'#768788',null,full?7:4)
  for(const [,name,line] of geo.lots)poly(line,'#344247',/pond|Lake|Pool/.test(name)?'#3984a6':'#657471',1)
  circle(g.zone,g.zone.radius,'#5dc7ff',false)
  c.setLineDash([10/s,10/s]);circle(g.zone.next,g.zone.next.radius,'#fff',false);c.setLineDash([])
  for(const a of g.enemies)if(a.hp&&(full||distance(p,a)<80))circle(a,(full?4:10)/s,'#ff6944')
  for(const a of g.loot)if(!a.taken&&distance(p,a)<44)circle(a,10/s,'#ffdc75')
  for(const a of g.world.cars)if(full||distance(p,a.pose)<80)circle(a.pose,(full?4:8)/s,'#61f6d2')
  if(full){
   c.font='bold 77px DM';c.fillStyle='white'
   for(const [x,z,label] of [[-165,-480,'SPORTS'],[375,-560,'HOSTELS'],[165,-55,'LRC'],[365,200,'LHC'],[610,-175,'DINING'],[90,650,'RESIDENCES']])c.fillText(label,x,z)
  }
  c.translate(p.x,p.z);c.rotate(p.yaw);c.scale(1/s,1/s)
  const k=full?12:24
  poly([[k,0],[-k,k*.78],[-k*.55,0],[-k,-k*.78],[k,0]],'#121417','white',3)
 }
}
