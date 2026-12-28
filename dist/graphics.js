import {halls} from './layout.js'
// Shared 512 px sheets fit the original CPU and WebGL texture budget.
export function graphics(g,save){
 const fill=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)}
 const disc=(x,y,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill()}
 const type=(t,x,y,w,h,c,font='bold',face='Arial, "Liberation Sans", "DejaVu Sans", "Noto Sans Devanagari", "Nirmala UI", "Mangal", sans-serif')=>{
  g.font=font+' '+h+'px '+face;g.textAlign='center';g.textBaseline='middle'
  g.fillStyle=c;g.fillText(t,x,y,w)
 }
 const white='#fffdf2',blue='#064978',red='#c02937',ink='#192b35'
 // One repeated two-tone kerb replaces thousands of individual paving faces.
 fill(0,0,512,512,'#393a39');fill(0,0,256,512,'#fff9eb');save(27)
 fill(0,0,512,512,'#f6f3e9')
 for(const h of halls){
  const y=64*h.slot
  type(h.hi,256,y+19,486,26,'#214833')
  type(h.name,256,y+47,486,27,'#343736')
 }
 save(37)
 const header=(j,title,line,bg,fg,accent)=>{
  const y=j*100
  fill(0,y,512,100,bg);fill(8,y+92,496,3,accent)
  type(title,256,y+36,464,58,fg,'900')
  type(line,256,y+77,468,18,accent)
 }
 header(0,'YEVLE   •   येवले','A M R U T T U L Y A     /     C H A I',white,'#ac2135','#732c27')
 header(1,'A-S CANTEEN','T E A     /     S N A C K S     /     M E A L S',blue,white,'#aaddf3')
 header(2,'FRESH JUICE','F R U I T    •    S H A K E S    •    L A S S I','#166659',white,'#ffd075')
 header(3,'KATHI ROLLS','W R A P S     &     R O L L S','#962c20','#ffebad',white)
 header(4,'SANDWICHES','G R I L L E D     T O     O R D E R','#f6bf53',ink,'#803424')
 save(38)
 fill(0,0,512,512,ink)
 type("Domino’s",303,67,378,83,white,'900')
 g.save();g.translate(66,64);g.rotate(Math.PI/4);fill(-32,-55,64,110,white)
 fill(-28,-51,56,49,red);fill(-28,2,56,49,'#058aba')
 disc(0,-26,7,white);disc(-13,15,7,white);disc(13,38,7,white);g.restore()
 fill(0,128,512,128,'#211e1a');type('NESCAFÉ',256,195,460,88,white,'900')
 fill(0,256,512,128,'#fdf5dc');type('Amul',256,306,395,100,'#d51e31','bold','Georgia,serif')
 type('M I L K     •     I C E   C R E A M',256,365,440,21,blue)
 fill(0,384,512,128,'#253e40');type('JUICILICIOUS Café',256,447,472,55,'#e2cea1','bold','Georgia,serif')
 save(39)
 // Left half is the lit snack cabinet. Each row has its own packaging and price strip.
 fill(0,0,512,512,ink);fill(0,0,256,512,'#2b6591')
 fill(6,6,244,414,'#c1cac5');fill(12,13,177,400,'#17222b')
 const colours=['#ca3126','#ffad17','#178f68','#fed53f','#cd6223','#813467','#2d82ce']
 for(let j=0;j<6;j++){
  for(let i=0;i<7;i++){
   const x=26+i*25,y=59+j*64
   g.save();g.translate(x,y);g.rotate(Math.sin(j*7+i)*.1)
   fill(-10,-31,20,43,colours[(i*2+j*5)%7])
   if(j>3){fill(-7,-39,14,10,'#b3c4d0');fill(-5,-41,10,5,white)}
   fill(-9,-29,3,38,'#ffffff40');disc(0,-12,7,'#ffedbc')
   type(['GO','BITS','POP'][i%3],0,-11,15,7,ink)
   fill(-8,5,16,2,white);g.restore()
  }
  fill(12,73+j*64,177,7,'#c1d4de')
 }
 fill(192,93,56,312,'#83b53c');fill(196,104,48,105,ink);fill(199,108,42,95,'#b9e7ff')
 type('go',218,42,48,34,'#56851e');type('grab',218,68,51,25,blue)
 fill(0,420,256,92,'#8ab534');fill(38,435,180,61,red);fill(42,439,172,53,ink);type('PUSH',128,468,150,31,white)
 fill(256,0,256,160,'#894e37');fill(263,7,242,146,'#1c5354')
 for(let i=0;i<7;i++){
  const x=273+(i%4)*55,y=i<4?18:87
  fill(x,y,48,58,i===1?'#ffe093':i===4?'#b4d7e1':white)
  fill(x+4,y+8,40,4,i%2?red:ink)
  for(let j=0;j<6;j++)fill(x+5,y+18+j*5,24+(j*13)%16,1,'#576373')
  disc(x+24,y+3,2,red)
 }
 type('SECURITY',384,189,234,32,white)
 fill(256,216,256,56,'#262e29');type('MENU   •   ORDER HERE',347,244,170,19,'#ffde89')
 fill(438,216,74,56,'#084485');type('ATM',475,244,66,29,'#ffffff')
 fill(256,272,256,56,'#063a79')
 fill(265,280,40,40,'#ec2435');fill(273,288,24,24,white);fill(279,294,12,12,blue)
 type('HDFC BANK',407,301,185,31,white)
 fill(256,328,256,56,'#382219');type('GCEC  CAFÉ',384,356,231,36,'#ffce73')
 fill(256,384,128,128,'#c61532');disc(320,439,51,'#fff4dc')
 type('KitKat',320,442,98,33,red,'italic bold')
 type('Have a break',320,501,113,12,white)
 fill(384,384,128,128,'#15476a');type('PIZZA',448,404,115,28,white)
 disc(448,460,41,'#c05c32');disc(448,460,34,'#fac771')
 for(let i=0;i<16;i++)disc(448+Math.cos(i*2.4)*7*Math.sqrt(i),460+Math.sin(i*2.4)*7*Math.sqrt(i),4,i%2?'#a02a18':'#3c7837')
 save(40)
 // BH07, four storeys by six bays with barred windows, olive and graphite reveals.
 fill(0,0,512,512,'#f7f2e7')
 for(let i=0;i<6;i++)for(let j=0;j<4;j++){
  const x=i*512/6,y=j*128
  fill(x,y,86,1,'#d9d6ce')
  fill(x+14,y+36,55,63,'#c5beb1');fill(x+17,y+30,52,64,i<3?'#93a442':'#5a5753')
  fill(x+20,y+33,46,58,white);fill(x+22,y+36,42,52,['#253342','#354250','#303d41'][(j*5+i)%3])
  for(let t=0;t<8;t++)fill(x+22,y+39+t*6,42,1,'#8d9393')
  fill(x+42,y+35,2,54,white);fill(x+20,y+45,45,2,white)
 }
 save(41)
}
