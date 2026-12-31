// The shop and the PM lobby share one atlas. Each product row costs two triangles.
export function shopAtlas(g,save,r){
 g.save()
 const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)}
 const text=(s,x,y,w,h,c,font='bold')=>{
  g.font=font+' '+h+'px Arial';g.textAlign='center';g.textBaseline='middle'
  g.fillStyle=c;g.fillText(s,x,y,w)
 }
 const disc=(x,y,a,b,c)=>{g.beginPath();g.ellipse(x,y,a,b,0,0,Math.PI*2);g.fillStyle=c;g.fill()}
 const white='#fffdf6',ink='#172941'
 rect(0,0,512,512,white)
 rect(0,0,256,78,'#fff2b2')
 text('LA FRESCO',128,34,235,40,'#b23824','italic bold')
 text('C A M P U S   S T O R E',128,62,198,11,'#754629')
 for(let i=0;i<2;i++){
  rect(256,39*i,256,39,i?'#bc3027':'#204676')
  text(i?'डाकघर    POST OFFICE':'बैंक    BANK',384,20+39*i,230,21,white)
 }
 const palette=['#ec9d14','#ab2316','#5e3383','#008060','#1d6fbc','#f06530','#ffcb36','#97bf34','#cc4372','#093f71']
 for(let j=0;j<5;j++){
  const y=80+j*62
  rect(0,y,512,62,j===4?'#7e919a':'#c7bfaf')
  for(let i=0;i<16;i++){
   const x=i*32+1,c=palette[(Math.floor(i/(j+1))+j*4)%10],h=36+Math.floor(r()*18),top=y+60-h
   rect(x+2,top,30,h,'#1919254f')
   if(j<2){
    rect(x,top,29,h,c)
    for(const b of [top,top+h-3])rect(x,b,29,2,'#ffedb6a1')
    disc(x+14,top+14,12,9,'#f4da6a');disc(x+14,top+14,13,6,i%2?'#ac251d':'#1d4585')
    text(i%2?'Chips':'Fresh',x+14,top+14,23,8,white,'bold italic')
    for(let n=0;n<4;n++)disc(x+7+15*r(),top+26+r()*(h-30),5,3,'#ffc658')
   }else if(j===2){
    rect(x,top,29,h,white);rect(x,top,29,6,c);rect(x,top+h-7,29,7,c)
    disc(x+14,top+18,9,9,c);text('Pure',x+14,top+18,20,9,white)
   }else{
    const liquid=j===3?(i%2?'#f7f9fe':'#48c0ca'):['#3c2019','#f99d19','#117840','#356780'][Math.floor(i/4)]
    rect(x+9,top-2,12,12,liquid);rect(x+8,top-4,14,5,c)
    disc(x+15,top+15,11,10,liquid);rect(x+4,top+15,22,h-15,liquid)
    rect(x+4,top+19,22,16,c);text(j===3?'Care':'Fizz',x+15,top+27,21,9,white,'italic bold')
   }
   const shine=g.createLinearGradient(x,0,x+30,0)
   shine.addColorStop(0,'#1a0c2528');shine.addColorStop(.26,'#ffffff55');shine.addColorStop(.56,'#ffffff00');shine.addColorStop(1,'#24100666')
   rect(x,top,30,h,shine)
  }
 }
 rect(0,392,92,120,white);text('NOTICE',46,410,76,14,ink)
 text('Please leave',46,435,80,11,ink);text('bags on rack',46,448,80,11,ink)
 rect(8,466,76,2,ink);text('CCTV',46,485,74,13,ink);text('in operation',46,497,75,10,ink)
 rect(94,392,82,120,'#174eac');rect(97,481,76,28,'#bbefff')
 text('HYDRO',135,417,74,20,white);text('INTERNATIONAL',135,436,74,10,'#86ffff');text('2026',135,455,61,18,white)
 rect(178,392,218,120,'#5b1020')
 for(let i=0;i<14;i++){
  const x=183+i%7*30,y=397+Math.floor(i/7)*55+r()*9
  rect(x,y,27,43,i%3?white:'#f2c997');rect(x+2,y+3,23,6,palette[i%10])
  for(let m=0;m<8;m++)rect(x+3,y+13+3*m,11+r()*11,1,'#4c515c')
 }
 rect(398,392,114,40,ink);text('GROUND FLOOR',455,412,105,13,white)
 rect(398,434,114,78,'#181f55');disc(455,465,41,23,'#443bc2')
 text('SPORTS',455,460,98,20,white,'italic bold')
 text('LIVE',455,478,64,12,'#8df4ff');rect(401,495,109,9,'#df3863')
 g.restore();save(58)
}
