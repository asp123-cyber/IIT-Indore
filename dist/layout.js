// Metres east and south. A positive local z points towards a front door's approach.
export function frame(x,z,a=0){
 const c=Math.cos(a),s=Math.sin(a)
 const at=(u,v)=>[x+c*u-s*v,z+s*u+c*v]
 const inverse=(X,Z)=>[c*(X-x)+s*(Z-z),-s*(X-x)+c*(Z-z)]
 const point=(u,y,v)=>{const [X,Z]=at(u,v);return [X,y,Z]}
 const rect=(l,t,w,d)=>[[-1,-1],[1,-1],[1,1],[-1,1],[-1,-1]].map(([i,j])=>at(l+i*w/2,t+j*d/2))
 return {x,z,a,c,s,at,inverse,point,rect}
}
// One plan drives slabs, doors, destinations and the walkable outline.
// Suites are 12 m across by 11.6 m deep. Rotate the narrow block's sets
// towards its rear courtyard gallery instead of shrinking the bedrooms.
export const unitDepth=11.6
export const unitHalfW=6
function suitePlan(index,D){
 const narrow=index===22,short=index===10
 const floors=short?9:narrow||index===27?6:5
 const inner=narrow?14.8:short?27.6:20,outer=inner+2.4
 const front=D-12,lobby=front+2.6
 const rear=narrow?1+unitDepth-D:4.8-D,bridge=rear+(narrow?2.6:3.8)
 // End the corridor just past the last doorway, flush with the rear bridge.
 const end=narrow?lobby:D-5.4,start=rear
 const gap=narrow?outer-12:4.6
 const rearStair=narrow?0:short?15:7.6
 const stairs=[[-15.2,lobby],[15.2,lobby]],lifts=[],units=[],galleries=[]
 const rows=narrow?[]:short?[D-7,7-D]:[D-7,0,7-D]
 for(const s of [-1,1]){
  const side=s<0?'Left':'Right'
  if(narrow)units.push([units.length+1,s*(outer-unitHalfW),rear,0,side])
  else for(const z of rows){
   const wing=z>0?'Front':z<0?'Rear':'Middle'
   units.push([units.length+1,s*outer,z,s*Math.PI/2,wing+' · '+side])
  }
  for(const x of [9.975,12.125])lifts.push([s*x,lobby,Math.PI])
  if(rearStair)stairs.push([s*rearStair,bridge])
  // Rectangles use centre x, centre z, width, depth.
  galleries.push([s*(inner+outer)/2,(start+end)/2,outer-inner,end-start],
                 [s*(8.9+inner)/2,(front+lobby)/2,inner-8.9,lobby-front],
                 [s*(gap+inner)/2,(rear+bridge)/2,inner-gap,bridge-rear])
 }
 // PM-AJAY L3 opens beside the glass entrance on every floor.
 if(narrow)lifts[2]=[2.98,D-2.45,Math.PI]
 const upper=[...galleries]
 if(gap)upper.push([0,(rear+bridge)/2,2*gap,bridge-rear])
 return {floors,units,stairs,lifts,galleries,upper,inner,outer,front,lobby,rear,bridge,
         end,start,gap,rearStair,narrow,rows}
}
export function suiteFloor(x,z,n,h){
 const p=h.plan
 if(!p||n<0||n>=p.floors||Math.abs(x)>h.w/2||Math.abs(z)>h.d/2)return false
 if(Math.abs(x)<=8.9&&z>=p.front&&z<=h.front)return true
 for(const [u,v,w,d] of n?p.upper:p.galleries)
  if(Math.abs(x-u)<=w/2+1e-6&&Math.abs(z-v)<=d/2+1e-6)return true
 for(const [u,v] of p.stairs)if(Math.abs(x-u)<=2&&z>=v&&z<=v+5.6)return true
 for(const [,u,v,a] of p.units){
  const across=a?z-v:x-u,depth=a?Math.sign(a)*(x-u):v-z
  if(Math.abs(across)<=unitHalfW&&depth>=0&&depth<=unitDepth)return true
 }
 return false
}
// The seven colour-coded pins use the student map key, plus the older southern Bose footprint.
// Columns: place, way, centre, width/depth, distance to road, name in both scripts.
// Use the line joining the mapped DAH centres as the common entrance axis.
const north=[378.92,-380.23],south=[345.53,-304.41]
const dahAxis=Math.atan2(north[0]-south[0],south[1]-north[1])
export const halls=[
 [8,1369523315,409.915,-450.235,74,54,43,'CVR Hostel','सी वी आर छात्रावास'],
 [22,1595241763,681.085,-398.74,37,43,26,'PM-AJAY Hostel','पी एम अजय छात्रावास'],
 [23,1369517385,488.48,-413.195,74,54,40,'Homi Jehangir Bhabha Hostel','होमी जहाँगीर भाभा छात्रावास'],
 [24,1595241771,518.495,-488.2,68,54,34,'VSB Hostel · BH07','विश्वेश्वरैया छात्रावास'],
 [25,1369517512,...north,74,54,38,'DAH North','डी ए एच उत्तर'],
 [26,1369516802,...south,74,54,38,'DAH South','डी ए एच दक्षिण'],
 [27,1369518080,428.215,-257.69,74,52,34,'A P J Abdul Kalam Hostel','ए पी जे अब्दुल कलाम छात्रावास'],
 [10,1369519125,579.02,26.45,87,38,31,'J. C. Bose · South','जे सी बोस दक्षिण']
].map(([index,id,x,z,w,d,road,name,hi],slot)=>{
 const heading=index===22?.374+Math.PI/2:index===25||index===26?dahAxis:index===10?.053:.374
 const site=frame(x,z,heading+([8,23,26].includes(index)?Math.PI:0))
 const front=index===24?10:d/2,door=frame(...site.at(0,front),site.a)
 const distance=index===24?20:index===23?15:11
 const court=index===24?null:frame(x,z,site.a+(index===22?0:Math.PI/2))
 return {plan:index===24?null:suitePlan(index,front),index,id,site,door,court,w,d,road,front,name,hi,slot,
         walk:[...door.at(0,distance),...door.point(0,1.92,0)]}
})
export const residenceAt=i=>halls.find(h=>h.index===i)
export const row=frame(226,-208,-1.187)
const stall=(i)=>frame(...row.at(i*15.6,0),row.a)
// Facing the road-side LRC gate, +x is right and +z points out to the street.
export const lrc=frame(237.1,-113.4,1.608-Math.PI)
export const lrcSteps={back:24.65,depth:.39,count:6,rise:.11,base:.12,half:8,edge:18.5}
export const lrcDeck=lrcSteps.base+lrcSteps.count*lrcSteps.rise
// West (lake) approach. Coordinates here are measured out from the library.
export const westSteps={back:25.95,depth:.44,count:6,half:9.1}
export function westLevel(u,z){
 const x=Math.abs(u)
 const {back,depth,count,half}=westSteps
 if(x<=half&&z>=back&&z<=back+depth*count)return lrcDeck-(z-back)*lrcSteps.rise/depth
 if(x<=half&&z>=19.9&&z<back||x<=16.5&&z>=14.2&&z<=23.9||u>16.5&&u<=26.1&&z>=14.2&&z<=17.9)return lrcDeck
}
export function lrcLevel(u,v){
 const {back,depth,count,rise,base,half,edge}=lrcSteps
 const x=Math.abs(u),front=back+depth*count
 if(v< -14.2){const y=westLevel(u,-v);if(y!==undefined)return y}
 if((x<26&&v>=-11.1&&v<7.8)||(x<11&&v>=-20&&v<0)||(x<19&&v>=7.8&&v<12)||(x<5&&v>=12&&v<15.5))return lrcDeck
 if(x>edge||v>front||v<(x<5?15.5:20))return
 if(x>half||v<=back)return lrcDeck
 return base+rise*(front-v)/depth
}
export const messSite=frame(574,-148,Math.PI/2)
export const deckHeight=4.4
const podE=frame(351.3,-76.9,.038)
const coffee=frame(...podE.at(43.22+.595+1.755,0),podE.a-Math.PI/2)
// Keep the service loop outside the rotated PM-AJAY wings and porch.
export function campusRoads(geo){
 const {site}=residenceAt(22)
 const junction=site.at(21,29)
 return geo.roads.map(([id,type,p])=>{
  if(id!==1154572704)return [id,type,p]
  const loop=[junction,site.at(-30,29),site.at(-30,-26),site.at(30,-26),site.at(30,29),junction]
  return [id,type,p.length===6?loop:[...p.slice(0,-1),junction]]
 })
}
// Shop coordinates are measured from the centre of the sliding doors.
// Positive z looks out towards the back of DAH South.
export const fresco=frame(...frame(302.7,-246.7,.395+Math.PI).at(1.45,9),.395+Math.PI)
export const cafes=[
 ['Yevle Amruttulya','01 · Chai',stall(0),'yevle yevale yewale yevle tea'],
 ['A-S Canteen','02 · Snacks',stall(1),'as canteen a s canteen'],
 ['Juice stall','03 · Fresh juice',stall(2),'drinks'],
 ['Rolls stall','04 · Kathi rolls',stall(3),'wraps'],
 ['Sandwich stall','05 · Grilled sandwiches',stall(4),'toast'],
 ["Domino’s",'POD 1E · Pizza',frame(478,-69,.048),'dominos domino pizza parking'],
 ['Nescafé','POD 1E · Coffee',coffee,'nescafe coffee kitkat'],
 ['Amul','Dining arcade · HDFC ATM & bank',frame(...messSite.at(-32,10),messSite.a),'milk ice cream bank hdfc atm'],
 ['Juicilicious Café','Near the dining hall bend',frame(509.85,-169.6,-1.74),'juicilicious cafe juice'],
 ['La Fresco','Suvidha Bhawan · General store',fresco,'lafresco lavish fruits groceries bank post office']
].map(([name,tag,site,alias],i)=>{
 if(site===fresco)return {name,tag,site,alias,i,place:[name,tag,
   [...site.point(6,3.6,13.8),...site.point(.5,2.83,0)],
   [...site.at(0,7.7),...site.point(0,1.94,0)]]}
 const pizza=i===5
 const fly=i===6?site.point(-3.7,3.1,10):i===7?messSite.point(-32,3.15,43):site.point(pizza?9:i<5?-3.65:5,pizza?5.1:i<5?4.3:3.6,pizza?18:i<5?13.6:10.7)
 const look=site.point(0,pizza?2.25:1.75,1.5)
 return {name,tag,site,alias,i,number:i<5?i+1:null,
   place:[name,tag,[...fly,...look],[...site.at(0,pizza?10:i===7?31.8:7.3),...look]]}
})
export const parking=frame(487,-16,.048)
export const shade=frame(...row.at(31.2,22.7),row.a)
// Trace the hostel-side footpath in the same coordinate system as the food stalls.
// Continue round CVR at the north end, and turn toward the PODs at the south end.
const bends=[[13.03,79.94],[1,48],[-8.49,22.7],[70.89,22.7],[175,23.8],[252,25.4],[316,24.2],[322,26],[331,35],[335,42],[337,67]]
// Trim the canopy itself at road mouths, so the map, roof and columns agree.
// Inset the east walk from the road, then turn west to meet the Food Street shade.
const east=[[546.85,-431.21],[515.83,-354.10],[485.68,-277.87],[457.38,-205.27],
 [446,-184.65],[402.74,-186.34]]
const route=[...east,...bends.map(([x,z])=>row.at(x,z))]
// Distances to omit at the start and end of each run. Leave space for the
// diagonal path into the APJ junction and the connecting POD footpath.
const gaps=[[5,5],[5,10],[5,5],[5,4],[4,2.5],[2.5,0]]
export const walks=[]
function span(x,z,X,Z,from,to){
 const angle=Math.atan2(Z-z,X-x),w=to-from
 const site=frame(x+Math.cos(angle)*(to+from)/2,z+Math.sin(angle)*(to+from)/2,angle)
 walks.push({site,w,n:Math.max(1,Math.round(w/3.78))})
}
for(let i=0;i<route.length-1;i++){
 const [x,z]=route[i],[X,Z]=route[i+1],d=Math.hypot(X-x,Z-z)
 const [head,tail]=gaps[i]||[0,0]
 // The west road crosses three side streets between Food Street and CVR.
 const cuts=[[],[],[],[[6.6,16.6],[d-5,d]],[[0,5]],[[0,10.5]]][i-east.length]||[]
 let start=head
 for(const [lo,hi] of cuts){
  if(lo>start)span(x,z,X,Z,start,lo)
  start=hi
 }
 if(start<d-tail)span(x,z,X,Z,start,d-tail)
}
export const shadePose=[...row.point(155,167,-94),...row.point(161,0,47)]
export const vsb=residenceAt(24)
export const rise=3.65
// Matching open walkways connect the central block to the two wings.
export const wingEnd=26.5
export const stairZ=wingEnd-3
export const roomEnd=wingEnd-6
export const roomStride=47
export const liftSign=7*roomStride
export function signUV(i){
 const u=i%21*24,v=240+Math.floor(i/21)*16
 return [u,v,u+24,v+16]
}
export const link={start:16.1,end:19,x:17.55,length:2.9,half:1.35}
export function outsideLink(x,z){
 return Math.abs(x)>link.start&&Math.abs(x)<link.end&&Math.abs(z)>link.half
}
export const vsbLounge=frame(...vsb.site.at(0,-10),vsb.site.a)
export function inRoom(h,cam){
 if(h===vsb){
  const [u,v]=vsbLounge.inverse(cam.x,cam.z)
  return cam.y>rise+.6&&cam.y<rise+3.91&&Math.abs(u)<8.9&&v<=.12&&v>=-12
 }
 if(h?.plan){
  const [u,v]=h.door.inverse(cam.x,cam.z)
  if(Math.abs(u)>=8.9||v>.15||v<-12)return false
  if(cam.y<4)return true
  return cam.y>=4.25&&cam.y<4.25+3.26*(h.plan.floors-1)
 }
 if(!h||cam.y>=4)return false
 const [u,v]=h.door.inverse(cam.x,cam.z)
 return Math.abs(u)<8.9&&v<=.15&&v>=-12
}
// High views share the same frame as the ground-level destinations.
export function areaPose(i){
 if(i<5)return [294,43,-210,245,0,-233]
 if(i===5)return [446,34,-6,478,1,-49]
 if(i===9)return [...fresco.point(16,29,26),...fresco.point(4,0,-5)]
 if(i===8)return [483,35,-182,536,3,-167]
 if(i===6)return [439,29,-47,400,1,-73]
 return [470,54,-216,551,3,-164]
}
// Local heights in the Amul wing. Keep the plaza usable underneath the landing.
export function arcadeLevel(x,z,previous){
 if(x< -42||x> -24||z<7||z>40)return
 const u=-37.5-x,v=z-31,r=Math.hypot(u,v)
 const upper=.54+deckHeight
 if(previous>upper-.48){
  const terrace=x> -40.1&&x< -25.8&&z>8.5&&z<28.22
  const landing=u>=-.72&&u<=.05&&z>=28&&z<=29.57
  if(terrace||landing)return upper
 }
 if(u>=0&&r>1.34&&r<2.93){
  const level=.54+deckHeight*Math.atan2(u,v)/Math.PI
  if(Math.abs(level-previous)<.44)return level
 }
 return previous>.92?null:undefined
}
// Centre of mapped lot 1369533820.
export const mph=frame(595.185,-80.1,.046)
export function walkLevel(x,z){
 if(x>276&&x<324&&z> -270&&z< -224){
  const [u,v]=fresco.inverse(x,z)
  if(u>=-5.1&&u<=14.4&&v>=-18&&v<=4.24)
   return v<=3.1?.5:.5-.092*Math.ceil((v-3.1)/.38)
 }
 if(x>392&&x<414&&z> -90&&z< -44){
  const [a,b]=coffee.inverse(x,z)
  if(Math.abs(a)<=12&&b>=-1.75&&b<=14.25)return .34
  if(a< -12&&a>=-29.25&&b>=5&&b<=9)return .34+(a+12)*.19/17.25
 }
 if(x>560&&x<630&&z> -102&&z< -58){
  const [i,j]=mph.inverse(x,z)
  if(Math.abs(i)<=31&&Math.abs(j)<=17)return .73
  if(Math.abs(i)<=6&&j>17&&j<19.1)return .57-.15*Math.floor((j-17)/.7)
 }
 if(x>207&&x<266&&Math.abs(z+113)<28){
  const level=lrcLevel(...lrc.inverse(x,z))
  if(level!==undefined)return level
 }
 const [i,j]=vsb.site.inverse(x,z)
 if(Math.abs(i)<=34&&Math.abs(j)<=wingEnd+1){
  if(outsideLink(i,j))return
  if(Math.abs(i)>=19&&Math.abs(i)<=33&&Math.abs(j)<=wingEnd||Math.abs(j)<=6||
     Math.abs(i)<=4.5&&Math.abs(j)<=10||Math.abs(i)<=9&&j<=-10&&j>=-22)return .64
  if(Math.abs(i)<3.4&&j>10&&j<14)return .64-Math.max(0,j-12)*.25
  if(i>=3&&i<=11&&j>=10&&j<=12)return .64-(i-3)*.062
 }
 for(const h of halls){
  const {site,door,index}=h
  if(!h.plan)continue
  if(Math.abs(x-site.x)<56&&Math.abs(z-site.z)<56&&suiteFloor(...site.inverse(x,z),0,h))return .64
  if(Math.abs(x-door.x)>20||Math.abs(z-door.z)>20)continue
  const [u,v]=door.inverse(x,z)
  if(Math.abs(u)<8.9&&v>=-12&&v<=.2)return .64
  if(index===22&&v>=0&&v<=4.5){
   if(Math.abs(u)<4.5&&v<2.85)return .64
   if(u>=4.5&&u<=12&&v<2.5)return .64-(u-4.5)*.066
 }
 if(index===23&&v>0&&v<5){
   if(Math.abs(u)<5.6)return .64-Math.max(0,v-2.6)*.21
   if(u< -5.5&&u> -13&&v<2.6)return .64+(u+5.5)*.066
  }
  if(Math.abs(u)<1.57&&v< -12&&v> -13.6)return .64+.32*(v+12)
  if(Math.abs(u)<3.13&&v>=0&&v<4.4)return .64-Math.max(0,v-2.8)*.3
 }
 const [a,b]=messSite.inverse(x,z)
 if(a>=-41&&a<=-25&&b>=8&&b<41)return .54-Math.max(0,b-39)*.2
 if(a>=-25&&a<=25&&b>=-37&&b<=34)return .17
 const [u,v]=cafes[5].site.inverse(x,z)
 if(Math.abs(u)<7.3&&v>=-4.5&&v<5.6)return .57
 if(Math.abs(u+2)<1.75&&v>=5.6&&v<6.8)return .57-(v-5.6)*.33
 return undefined
}
