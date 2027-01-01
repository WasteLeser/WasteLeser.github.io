Journal.page(({on,cleanup})=>{
 const root=document.querySelector('.lastline');
 if(!root)return;
 const $=s=>root.querySelector(s),all=s=>[...root.querySelectorAll(s)];
 const control=id=>$('[data-line="'+id+'"]'),click=(id,f)=>on(control(id),'click',f);
 const canvas=$('canvas'),g=canvas.getContext('2d',{alpha:false});
 const frames=JSON.parse($('.ll-data').textContent),covers=JSON.parse($('.ll-covers').textContent).filter(c=>c.image?.startsWith('/assets/'));
 const tau=Math.PI*2,clamp=(v,l=0,h=1)=>Math.min(h,Math.max(l,v)),wrap=(x,n)=>(x%n+n)%n;
 const seq=(n,f)=>Array.from({length:n},(_,i)=>f(i));
 const seed=i=>wrap(Math.sin(i*314.136+73.35)*43758.54,1);
 const motion=matchMedia('(prefers-reduced-motion: reduce)');
 const stations=[
  ['ride','末班电车','Riverbend • Last train','河湾环线','轻点车窗，翻看一段旧文'],
  ['wind','风的形状','Where the wind goes','风见原','划过田野，留下风的笔迹'],
  ['sea','蓝色海洋','Below the blue','深水港','轻触水面，让水母衔来一句话'],
  ['lens','记忆万花筒','Kaleidoscope','棱镜馆','拖动旋转，双击更换底片'],
  ['lab','数字暗房','The darkroom','照相馆','把相纸拖进下方的显影盘']
 ];
 const photos=[
  ['/assets/images/fields/song.webp','午后的随身听'],['/assets/images/fields/river.webp','河岸的尽头'],
  ['/assets/images/fields/summer.webp','盛夏'],['/assets/images/series/tape.webp','隔窗的雨'],
  ['/assets/images/series/lastcoast.webp','落日航线'],['/assets/images/series/winterbank.webp','雪夜之前']
 ];
 const landscapes=[photos[4][0],'/assets/images/series/bayview.webp',photos[5][0],photos[1][0]];
 const images=new Map();
 for(const [image,title] of photos.slice(0,3))covers.push({image,title});
 let scene='ride',W,H,U,dpr,disposed=false,raf,prev=0,paused=motion.matches,notice;
 let drag=null,dirty=true,reading=-1,quoteIndex=0;
 const ride={leg:0,time:0,rail:0,rain:false,lap:0};
 const wind={force:55,dir:1,marks:[],birds:[]};
 const sea={depth:30,waves:[],text:-1};
 const lens={i:0,prism:6,angle:0};
 const lab={i:0,mode:'dry',progress:0,tone:false,x:.5,y:.33};
 const sceneTime={ride:0,wind:0,sea:0,lens:0,lab:0};
 const caption=$('.ll-caption'),progress=$('.ll-progress span');
 const dust=seq(800,i=>[seed(i),seed(i+855),seed(i+1660)]);
 function say(message){
  clearTimeout(notice);$('.ll-toast').textContent=message;
  notice=setTimeout(()=>$('.ll-toast').textContent='',2350);
 }
 function asset(path){
  if(!path)return null;
  if(!images.has(path)){
   const img=new Image();images.set(path,img);
   on(img,'load',()=>{dirty=true});
   on(img,'error',()=>{dirty=true});
   img.src=path;
  }
  return images.get(path);
 }
 function artPath(){
  if(scene==='ride')return landscapes[ride.leg%4];
  if(scene==='lab')return photos[lab.i][0];
  if(scene==='lens')return covers[lens.i]?.image||photos[0][0];
 }
 function fit(im,x=0,y=0,w=W,h=H,fx=.5,fy=.5){
  if(!im?.naturalWidth)return;
  const k=Math.max(w/im.naturalWidth,h/im.naturalHeight),sw=w/k,sh=h/k;
  g.drawImage(im,(im.naturalWidth-sw)*fx,(im.naturalHeight-sh)*fy,sw,sh,x,y,w,h);
 }
 function grad(y,h,...colors){
  const fill=g.createLinearGradient(0,y,0,y+h);
  colors.forEach((c,i)=>fill.addColorStop(i/(colors.length-1),c));return fill;
 }
 function rect(c,x,y,w,h){g.fillStyle=c;g.fillRect(x,y,w,h)}
 function dot(c,x,y,r){g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,tau);g.fill()}
 function glow(x,y,r,col){
  const c=g.createRadialGradient(x,y,0,x,y,r);c.addColorStop(0,col);c.addColorStop(1,col.slice(0,7)+'00');rect(c,x-r,y-r,2*r,2*r);
 }
 function path(color,width,...p){
  g.beginPath();g.moveTo(p[0],p[1]);for(let j=2;j<p.length;j+=2)g.lineTo(p[j],p[j+1]);
  g.strokeStyle=color;g.lineWidth=width;g.stroke();
 }
 function word(n){
  const f=frames[wrap(n,frames.length)];
  caption.hidden=!f;
  if(!f)return;
  const a=$('.ll-caption a');
  a.textContent=f.text;a.href=f.url+'#'+f.anchor;a.title='阅读《'+f.title+'》';
 }
 function update(){
  const n=stations.findIndex(s=>s[0]===scene);
  const [id,name,english,station,hint]=stations[n];
  root.dataset.scene=id;root.toggleAttribute('data-still',paused);
  $('.ll-name small').textContent='RIVERBEND   /   0'+n;
  $('h1').textContent=name;$('.ll-name i').textContent=english;
  all('[data-place]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.place===id));
  all('[data-deck]').forEach(d=>d.hidden=d.dataset.deck!==id);
  control('rain').hidden=n!==0;
  control('rain').setAttribute('aria-pressed',ride.rain);
  control('rain').textContent=ride.rain?'停雨':'听雨';
  control('pause').hidden=n===4;
  control('pause').textContent=paused?'继续':'暂停';
  control('pause').setAttribute('aria-pressed',paused);
  const dest=stations[ride.leg+1];
  control('exit').textContent=dest[1]+' · 下车 ↗';
  $('.ll-info small').textContent=n?'0'+n+'   /   '+station:'下一站　0'+(ride.leg+1)+'  /  '+dest[3];
  $('.ll-info strong').textContent=hint;
  canvas.setAttribute('aria-label',name+'。'+hint+'，回车或空格互动');
  caption.hidden=true;
  progress.parentElement.hidden=n!==0&&n!==4;
  if(id==='ride'){
   if(reading>=0)word(reading);
   asset(landscapes[(ride.leg+1)%4]);
  }
  if(id==='sea'){
   all('.ll-tide a').forEach((a,i)=>{
    const f=frames[(sea.text+2+i)%frames.length];
    const phrase=f.text.split(/[。！？；，、]/).find(s=>s.length>4)||f.title;
    a.textContent=phrase.length>13?phrase.slice(0,12)+'…':phrase;
    a.href=f.url+'#'+f.anchor;a.title='阅读《'+f.title+'》';
   });
   $('.ll-info small').textContent=station+'   /   '+(sea.depth*3)+' m';
   if(sea.text>=0)word(sea.text);
  }
  if(id==='lens'){
   $('.ll-info small').textContent='底片 0'+(lens.i+1)+'　/　'+(covers[lens.i]?.title.slice(0,19)||'河岸');
  }
  if(id==='lab'){
   const developing=lab.mode==='bath',done=lab.mode==='print';
   if(done)word([2,1,0,4,5,3][lab.i]);
   control('tone').setAttribute('aria-pressed',lab.tone);
   control('tone').textContent=lab.tone?'彩色':'黑白';
   control('develop').disabled=developing;control('tone').disabled=developing;
   control('develop').textContent=developing?'正在显影…':done?'再洗一张':'放入显影液';
   $('.ll-info small').textContent='NO. 0'+(lab.i+1)+'　/　'+photos[lab.i][1];
   $('.ll-info strong').textContent=developing?'轻轻晃动显影盘…':done?'相片已洗好，点留影保存':hint;
  }
  dirty=true;
 }
 function board(to){
  if(to===scene)return;
  drag=null;say('');scene=to;
  if(to==='ride'&&ride.rain)rainAudio(true);else if(noiseBus){noiseBus.gain.cancelScheduledValues(audio.currentTime);noiseBus.gain.value=0}
  update();
  if(!motion.matches)$('.ll-stage').animate([{opacity:.38},{opacity:1}],{duration:420});
 }
 function nextLeg(){
  ride.time=0;ride.leg=(ride.leg+1)%4;
  if(!ride.leg)ride.lap++;
  reading=-1;update();
 }
 function quote(){
  reading=quoteIndex++%frames.length;word(reading);
 }
 let audio,noiseBus;
 async function rainAudio(enable){
  try{
   if(enable&&!audio){
    audio=new AudioContext();
    const data=audio.createBuffer(1,audio.sampleRate*4,audio.sampleRate),wave=data.getChannelData(0);
    let prev=0;
    for(let i=0;i<wave.length;i++){prev=prev*.91+(Math.random()-.5)*.3;wave[i]=prev}
    const src=audio.createBufferSource();src.buffer=data;src.loop=true;
    noiseBus=audio.createGain();noiseBus.gain.value=0;src.connect(noiseBus).connect(audio.destination);src.start();
   }
   if(audio){
    if(enable)await audio.resume();
    noiseBus.gain.setTargetAtTime(enable&&scene==='ride'&&ride.rain&&!document.hidden ? .148 : 0,audio.currentTime,.1);
   }
  }catch{say('浏览器无法播放雨声，仍可看雨')}
 }
 // The distance travelled drives the foreground; the sun stays on the horizon.
 function houses(x,y,i){
  const w=68+seed(i)*59,h=40+seed(i+400)*85;
  g.save();g.translate(x,y);
  rect('#192744',0,-h,w,h+100);rect('#253253',w*.64,-h,w*.36,h+100);
  rect('#0a1532',-3,-h-5,w+6,6);
  if(i%3)rect('#091539',w*.58,-h-20,w*.25,16);
  path('#0e1b3c',1.8,w*.35,-h,w*.35,-h-38);path('#0e1b3c',1,w*.22,-h-34,w*.47,-h-34);
  for(let r=0;r<h/22;r++)for(let c=0;c<5;c++){
   const on=seed(i*56+c+r*5)>.55;
   rect(on?'#ffc786':'#0a1737',6+c*w*.18,-h+6+r*22,w*.11,10);
   if(on)glow(9+c*w*.18,-h+11+r*22,15,'#ffaf5433');
   rect('#0c1c3d',5+c*w*.18,-h+11+r*22,w*.13,1);
  }
  g.restore();
 }
 function wires(t,y){
  const spacing=660,offset=wrap(t,spacing);
  g.save();g.translate(-offset,y);
  for(let i=0;i<W/scale()+spacing;i+=spacing){
   const c='#101830';
   rect(c,i-5,-41,10,980);
   rect('#676070',i-4,-36,2,980);
   for(const k of [0,43]){
    rect(c,i-46,k,92,5);
    for(const z of [-39,-22,22,39]){
     rect(c,i+z,k-12,5,12);rect(c,i+z-2,k-11,9,3);
     g.strokeStyle=c;g.lineWidth=k?1.1:1.4;g.beginPath();g.moveTo(i+z,k-10);
     g.quadraticCurveTo(i+spacing*.45,115+k+z*.4,i+spacing+z,k-10);g.stroke();
    }
   }
   rect(c,i+5,61,24,43);rect('#293249',i+7,64,5,37);
   path(c,2,i-46,1,i,36,i+46,1);
   path(c,2,i+19,105,i+19,123,i,139);
  }
  g.restore();
 }
 const scale=()=>clamp(H/670,.64,1.55);
 function rideScene(im){
  const s=scale(),w=W/s,h=H/s,d=ride.rail,t=ride.time,night=ride.leg===1||ride.leg===2;
  fit(im,0,0,W,H,.56,.5);
  if(ride.leg===3)rect('#4a19453b',0,0,W,H);
  if(ride.leg===0||ride.leg===2){
   for(let i=0;i<235;i++){
    const [a,b,c]=dust[i];
    rect(night?'#ffd48b6b':'#ffd89880',W*(.56+(a-.5)*b*.55),H*((night?.86:.68)+b*(night?.14:.31)),c*9*Math.sin(d*.023+i),1);
   }
  }
  g.save();g.scale(s,s);
  const slide=d*.34+ride.leg*600;
  for(let j=Math.floor(slide/104);j<(w+slide)/104+2;j++){
   if(wrap(j,18)<(night?11:5))houses(j*104-slide,h*.96+seed(j)*42,j);
  }
  wires(d*.86+140,h*.12);
  for(let i=-wrap(d*1.17,192);i<w;i+=192){
   rect('#101935',i,h*.81,9,h*.19);rect('#c3a290',i,h*.81,1,h*.19);
  }
  for(let i=0;i<3;i++)rect('#101733',0,h*.815+i*30,w,i?3:8);
  rect('#a18675',0,h*.815,w,1.5);
  for(let j=0;j<230;j++){
   const [a,b,c]=dust[j],x=wrap(a*(w+45)-d*1.36,w+45);
   path('#0a1734',2,x,h,x-c*26,h-14-b*69);
  }
  g.restore();
  if(t>21){
   const fade=clamp((t-21)*1.25);
   rect('rgba(3,9,24,'+fade*.966+')',0,0,W,H);
   g.save();g.globalAlpha=fade;
   for(let i=0;i<4;i++){
    const x=wrap(i*W*.4-d*2,W*1.6)-W*.3;
    rect('#ffbe7377',x,H*.39,50,5);glow(x+25,H*.39,66,'#ff9d4333');
   }
   for(let i=0;i<3;i++)rect('#e4d5b219',i*W*.44,H*.11,W*.32,6);
   g.restore();
  }
  if(ride.rain){
   rect('#0b214d38',0,0,W,H);
   for(let i=0;i<375;i++){
    const [a,b,c]=dust[i],x=wrap(a*W-d*.045*c,W),y=wrap(b*H+d*.018*c,H),r=1+c*2;
    path('#cee6ff4d',.8,x,y,x+5*c,y-18*c);
    dot('#101f3850',x,y,r);dot('#f7fbffb5',x+.26*r,y+.42*r,r*.43);
   }
  }
  progress.style.transform='scaleX('+t/29+')';
 }
function bird(x,y,size,phase){
  g.save();g.translate(x,y);g.rotate(-.19+.25*Math.cos(phase*.33));g.scale(size,size);
  const wing=6+7*Math.sin(phase);
  g.fillStyle='#fff6c9';g.beginPath();g.moveTo(-18,-wing);g.quadraticCurveTo(-5,-wing-1,0,0);
  g.quadraticCurveTo(5,-wing-5,18,-wing-1);g.quadraticCurveTo(8,-wing,1,4);g.lineTo(-2,3);
  g.quadraticCurveTo(-7,-wing+2,-18,-wing);g.fill();g.restore();
 }
 function windScene(t){
  const flow=wind.dir*(.24+wind.force*.021);
  rect(grad(0,H,'#091640','#1a4d95','#f98661','#203861','#03112f'),0,0,W,H);
  const x=W*.66,y=H*.36;
  glow(x,y,U*.32,'#ffb84575');dot('#ffdc89',x,y,U*.118);
  for(let i=0;i<170;i++){
   const [a,b,c]=dust[i];
   rect('#fcf3d452',wrap(a*W+t*flow*5,W),b*H*.56,c**5*115+1,c*1.6);
  }
  for(let j=0;j<4;j++){
   g.beginPath();g.moveTo(0,H);
   for(let x=0;x<=W+5;x+=4)g.lineTo(x,H*(.49+j*.045+.045*Math.sin(x/W*7+j)+.019*Math.sin(x*.025+j)+.005*seed(x)));
   g.lineTo(W,H);g.fillStyle=['#984c6880','#403e71b0','#20325a','#111d48'][j];g.fill();
  }
  const head=wind.marks.at(-1);
  for(let i=0;i<1550;i++){
   const [a,b,c]=dust[i%800],x=wrap(a+(i>=800?.373:0),1)*W,y=(.59+b*.55)*H;
   const height=H*(.024+b*.22)*(.6+c*.8);
   const sway=Math.sin(x*.008-b*2.4+t*flow*1.7)+Math.sin(x*.016+t*2);
   const near=head?Math.max(0,1-Math.hypot(x-head.x,y-height-head.y)/(U*.35)):0;
   const dx=height*(.25*flow+.15*sway+(head?near*Math.sign(x-head.x)*.6:0));
   g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+dx*.2,y-height*.66,x+dx,y-height);
   g.strokeStyle=['#0a2044','#153f65','#e5bc8188','#76c7bb91','#fcd384b0'][i%5];g.lineWidth=.48+b;g.stroke();
   if(i%2===0)path(i%4?'#f3d8a4b0':'#a8cbbeac',1.4+b*2,x+dx,y-height,x+dx*1.22,y-height*1.13);
  }
  for(let i=0;i<1300;i++){
   const [a,b,c]=dust[i%800];
   const x=wrap(a*(W+120)+t*flow*(30+c*68)+(i>799?48:0),W+120)-65;
   const u=x/W,y=H*(.14+b*.65+.055*Math.sin(u*6+b*8+t*.5)+.025*Math.sin(u*13+b*5-t*.52));
   const l=c**3*65+3;
   path(i%3?'#fff8c27d':'#b8fff3a0',c+.3,x,y,x+l,y+l*.25*Math.cos(u*8+b*8+t*.5));
  }
  for(let i=0;i<38;i++){
   const [a,b,c]=dust[i+83],v=t*flow*(.45+c*.48)+i;
   const x=wrap(a*(W+100)+t*flow*(53+c*87),W+100)-50;
   const y=H*(.17+b*.6)+Math.sin(v)*H*.07;
   g.save();g.translate(x,y);g.rotate(.55*Math.sin(v)+.17);
   g.scale(.42+c*.73,Math.cos(v*1.34));
   rect(i%4?'#f7e6baeb':'#ff835d',-10,-4,20,8);
   path('#59392397',.7,-7,-1,5,-1);path('#59392397',.7,-7,1,2,1);
   g.restore();
  }
  for(let i=0;i<9;i++)bird(wrap(W*(.31+i*.065)+t*8,W),H*(.345+seed(i)*.077-i*.012),.25+seed(i)*.58,t*3+i);
  for(let j=1;j<wind.marks.length;j++){
   const m=wind.marks[j],p=wind.marks[j-1],age=t-m.at;
   if(m.first)continue;
   g.globalAlpha=clamp(1-age/2.7);
   for(let k=-6;k<=6;k++){
    const v=k*2+Math.sin(j*.32+k)*k*2;
    path(k%2?'#fff8b6bb':'#fffdee85',k===0?2:.85,p.x+flow*age*44,p.y+v-age*16,m.x+flow*age*44,m.y+v-age*16);
   }
   g.globalAlpha=1;
  }
  for(const b of wind.birds){
   const a=t-b.at;
   g.globalAlpha=clamp(4-a);bird(b.x+b.vx*a,b.y-a*b.vy+Math.sin(a*4+b.i)*16,b.s,b.i+t*7);g.globalAlpha=1;
  }
 }
 function flock(x,y){
  for(let i=0;i<16;i++)wind.birds.push({x:x+(Math.random()-.5)*150,y:y+Math.random()*60,i,vx:(Math.random()-.5)*160+wind.dir*38,vy:40+Math.random()*90,at:sceneTime.wind,s:.38+Math.random()*.95});
  wind.birds=wind.birds.slice(-80);
 }
 function jelly(x,y,r,t,rose){
  g.save();g.translate(x,y);g.rotate(.22*Math.sin(t*.65)+.27);
  const pulse=.93+.08*Math.sin(t*2.2);
  g.scale(r*pulse,r/pulse);
  const c=rose?'#ff9ebc':'#58ecff';
  glow(0,-.2,1.9,c+'30');
  for(let i=0;i<24;i++){
   const a=seed(i)*1.57-.81;
   const len=1.1+seed(i+70)*2.15;
   g.strokeStyle=i%3?c+'95':'#ffe9d596';g.lineWidth=.004+seed(i)*.01;
   g.beginPath();g.moveTo(a,0);
   for(let j=1;j<68;j++){
    const v=j/68,l=v*len;
    const u=a*(1-v*.37)+(.03+.09*v)*Math.sin(l*7-i+t*2)+v*.4*Math.sin(l*2-t)+.05*Math.sin(l*23+i+t);
    g.lineTo(u,l);
   }
   g.stroke();
  }
  for(let k=0;k<3;k++){
   g.beginPath();g.moveTo(-1,0);g.bezierCurveTo(-1,-1.31,1,-1.31,1,0);
   for(let j=80;j>=0;j--)g.lineTo(j/40-1,Math.sin(j*.93+t)*.037+.08*Math.sin(j/80*Math.PI));
   g.closePath();g.fillStyle=grad(-1,1.15,c+'dc',c+'1e',c+'69');
   g.fill();g.lineWidth=.009;g.strokeStyle='#e2ffffc9';g.stroke();g.scale(.86,.9);
  }
  for(let i=-11;i<=11;i++){
   g.beginPath();g.moveTo(0,-1.33);g.quadraticCurveTo(i*.13,-1.14,i*.14,0);
   g.lineWidth=.008;g.strokeStyle='#e0ffff89';g.stroke();
  }
  for(let j=0;j<130;j++){
   const [a,b,c]=dust[j];const q=(a-.5)*2.88;
   dot('#ffffffb0',q,-b*Math.sqrt(2.09-q*q)*.87,c*.021);
  }
  g.restore();
 }
 function ocean(t){
  const d=sea.depth/100;
  rect(grad(0,H,'#118ca9','#004da0','#072355','#01081b'),0,0,W,H);
  rect('rgba(0,3,32,'+(d*.8)+')',0,0,W,H);
  g.save();g.globalCompositeOperation='screen';g.globalAlpha=1-d*.8;
  for(let i=0;i<45;i++){
   const x=W*(seed(i)+Math.sin(t*.31+i)*.04),b=seed(i+90)*.54*H;
   g.fillStyle=grad(0,H,'#4fd7fc24','#54e0ed00');g.beginPath();g.moveTo(x,0);g.lineTo(x+b*.22,0);g.lineTo(x-b,H);g.lineTo(x-b*1.81,H);g.fill();
  }
  for(let i=0;i<155;i++){
   const [a,b,c]=dust[i];const y=b*b*H*.095;
   path('#93faff5e',c*2,W*a,y,W*a+Math.sin(i+t*.8)*93,y+Math.sin(t+c*32)*4);
  }
  g.restore();
  for(const [a,b,c] of dust){
   const x=a*W+Math.sin(t+b*62)*6,y=wrap(b*H-t*(c*16+4)-d*H*.74,H);
   dot(c>.88?'#adf8ff97':'#a3f2fa4a',x,y,c*c*1.62+.26);
  }
  for(let i=0;i<6;i++){
   const x=wrap(i*.29+.08,1)*W+Math.sin(t*.5+i)*28;
   jelly(x,wrap((.34+seed(i+38)*.8)*H-t*5-d*H*.44,H*1.2),U*(.02+.038*seed(i+4)),t+i,i%3===0);
  }
  jelly(.27*W+Math.sin(t*.32)*U*.085,.52*H+Math.cos(t*.62)*18,.089*U,t+2,true);
  jelly(.632*W+Math.sin(t*.35+2)*U*.075,(.31+.095*d)*H+Math.sin(t*.69)*20,.168*U,t,false);
  for(const w of sea.waves){
   const a=t-w.at;g.globalAlpha=clamp(1-a/3);
   for(let i=0;i<23;i++){
    const x=w.x+(seed(i)-.5)*(64+a*59),y=w.y-a*(46+seed(i+8)*110);
    g.strokeStyle='#b6ffffbb';g.lineWidth=1.3;g.beginPath();g.arc(x,y,1.3+seed(i)*8,0,tau);g.stroke();dot('#efffff',x-2,y-2,1);
   }
   g.globalAlpha=1;
  }
 }
 function dive(x,y){
  sea.waves.push({x,y,at:sceneTime.sea});sea.waves=sea.waves.slice(-6);
  sea.text=(sea.text+1)%frames.length;update();
 }
function prism(im,t){
  const n=lens.prism,r=Math.hypot(W,H)*.51,arc=Math.PI/n,angle=lens.angle+t*.034;
  const f=frames.find(f=>f.url===covers[lens.i]?.url)||frames[lens.i%frames.length];
  rect('#0d1635',0,0,W,H);g.save();g.translate(W/2,H/2);g.rotate(angle*.55);
  for(let i=0;i<n*2;i++){
   g.save();g.rotate(Math.ceil(i/2)*arc*2);if(i%2)g.scale(1,-1);
   g.beginPath();g.moveTo(0,-.6);g.lineTo(r,-.6);g.lineTo(r,r*Math.tan(arc)+1);g.closePath();g.clip();
   g.save();g.translate(r*.41,r*.16);g.rotate(angle*1.7);
   fit(im,-r,-r,r*2,r*2,.47+.32*Math.sin(angle),.5);
   g.restore();
   g.fillStyle='#fffbd4cc';g.font='italic '+Math.max(12,U*.026)+'px serif';
   if(f)g.fillText(f.text,U*.16,U*.078);
   path('#fff4d891',.8,0,0,r*Math.cos(arc),r*Math.sin(arc));
   g.restore();
  }
  for(let i=0;i<3;i++){
   g.strokeStyle='#fff4d397';g.lineWidth=.8;g.beginPath();g.arc(0,0,U*[.158,.35,.36][i],0,tau);g.stroke();
  }
  for(let j=0;j<n*6;j++){
   g.rotate(tau/(n*6));dot('#fff1b6',U*.35,0,j%3?1:3.6);
  }
  g.restore();glow(W/2,H/2,U*.13,'#ffce7466');
 }
 function paperSize(){
  const w=Math.min(W*.55,H*.84),h=Math.min(H*.47,w*.66);
  return W<610?[W*.72,W*.53]:[w,h];
 }
 function labScene(im,t){
  const [w,h]=paperSize(),bath=lab.mode==='bath',done=lab.mode==='print';
  const p=lab.progress,trayW=w*1.19,trayH=h*1.24,tx=(W-trayW)/2,ty=H*.555-trayH/2;
  function box(color,x,y,w,h,r){g.fillStyle=color;g.beginPath();g.roundRect(x,y,w,h,r);g.fill()}
  rect(grad(0,H,'#4d161c','#801f1d','#220915'),0,0,W,H);
  for(let i=0;i<780;i++){
   const [a,b,c]=dust[i];
   rect(i%3?'#15071924':'#ed834511',a*W,b*H,c*W*.52,1.4);
  }
  glow(W*.12,H*.3,U*.78,'#ff470059');
  for(const side of [-1,1]){
   g.save();g.translate(W*.5+side*w*.79,H*.52);g.rotate(side*.22);
   rect('#1c0712',-w*.08,-H,w*.16,H*2);
   for(let j=-5;j<5;j++){
    rect('#711d23',-w*.053,j*w*.1,w*.106,w*.089);
    for(let k=0;k<5;k++){
     for(const s of [-1,1])rect('#da6743',s*w*.066,j*w*.1+k*w*.019,w*.009,w*.011);
    }
   }
   g.restore();
  }
  g.save();g.shadowColor='#0b0006';g.shadowBlur=30;g.shadowOffsetY=12;
  box('#3e0c16',tx-13,ty-13,trayW+26,trayH+26,23);g.restore();
  box('#e18d66',tx-10,ty-10,trayW+20,trayH+20,19);
  box('#703e36',tx-5,ty-6,trayW+10,trayH+11,16);
  box(grad(ty,trayH,'#150912','#3d111c','#160b17'),tx,ty,trayW,trayH,13);
  for(let i=1;i<5;i++){
   path('#e2644659',1.5,tx+trayW*i/5,ty+7,tx+trayW*i/5,ty+trayH-7);
  }
  g.save();g.translate(lab.x*W,lab.y*H);g.rotate(lab.mode==='dry'?-.084:bath?.02*Math.sin(8*t):-.024);
  g.shadowColor='#030205cc';g.shadowBlur=25;g.shadowOffsetY=12;
  rect(lab.mode==='dry'?'#ffb587':'#fff1d1',-w/2,-h/2,w,h);g.shadowColor='transparent';
  const pad=w*.034,iw=w-pad*2,ih=h-pad*2.9;
  rect('#712629',-iw/2,-h/2+pad,iw,ih);
  g.save();g.globalAlpha=lab.mode==='dry'?.17:.18+p*.82;
  if(lab.tone||!done)g.filter=lab.tone?'grayscale(1)':'grayscale('+clamp(1-p*1.5)+')';
  fit(im,-iw/2,-h/2+pad,iw,ih);g.restore();
  g.fillStyle='#702519';g.font='italic '+clamp(pad*.87,11,22)+'px Georgia';
  g.fillText('Riverbend    /    No. 0'+(lab.i+1),-iw/2,h/2-pad*.59);
  g.restore();
  if(bath){
   for(let j=0;j<44;j++){
    const [a,b,c]=dust[j];
    path('#ffe9c795',c*1.6,tx+trayW*a,ty+trayH*b,tx+trayW*a+Math.sin(t*3+17*j)*41,ty+trayH*b+3);
   }
  }
  progress.style.transform='scaleX('+p+')';
 }
 function newPaper(change){
  if(change)lab.i=(lab.i+1)%photos.length;
  Object.assign(lab,{x:.5,y:W<610?.39:.33,mode:'dry',progress:0});update();
 }
 function develop(){
  if(lab.mode==='print'){newPaper(false);return}
  if(lab.mode!=='dry')return;
  lab.x=.5;lab.y=.555;lab.mode='bath';lab.progress=0;update();
 }
 function turn(){
  lens.i=(lens.i+1)%Math.max(1,covers.length);lens.angle+=.13;update();
 }
 function action(x,y){
  switch(scene){
   case 'ride':if(reading>=0){reading=-1;caption.hidden=true}else quote();break;
   case 'wind':flock(x,y);break;
   case 'sea':if(!caption.hidden)caption.hidden=true;else dive(x,y);break;
   case 'lens':lens.angle+=tau/12;break;
   case 'lab':develop();break;
  }
  dirty=true;
 }
 function point(e){
  const b=canvas.getBoundingClientRect();return {x:e.clientX-b.left,y:e.clientY-b.top};
 }
 on(canvas,'pointerdown',e=>{
  if(e.button!==0||!e.isPrimary)return;
  const {x,y}=point(e);const [w,h]=paperSize();
  if(scene==='lab'&&(Math.abs(x-W*lab.x)>w*.54||Math.abs(y-H*lab.y)>h*.55)){say('拿起相纸，再放进显影盘');return}
  drag={x,y,lastX:x,lastY:y,moved:false,id:e.pointerId};
  canvas.setPointerCapture(e.pointerId);
  if(scene==='wind')wind.marks.push({x,y,at:sceneTime.wind,first:true});
 });
 on(canvas,'pointermove',e=>{
  const {x,y}=point(e);
  if(scene==='wind'){
   const last=wind.marks.at(-1);
   wind.marks.push({x,y,at:sceneTime.wind,first:!last||Math.hypot(x-last.x,y-last.y)>95});
   wind.marks=wind.marks.slice(-125);dirty=true;
  }
  if(!drag||drag.id!==e.pointerId)return;
  if(Math.hypot(x-drag.x,y-drag.y)>6)drag.moved=true;
  if(scene==='lens'){
   const a=Math.atan2(y-H/2,x-W/2),b=Math.atan2(drag.lastY-H/2,drag.lastX-W/2);
   lens.angle+=a-b;
  }
  if(scene==='lab'&&lab.mode==='dry'){
   lab.x=clamp(lab.x+(x-drag.lastX)/W,.16,.84);
   lab.y=clamp(lab.y+(y-drag.lastY)/H,.16,.82);
  }
  drag.lastX=x;drag.lastY=y;dirty=true;
 });
 on(canvas,'pointerup',e=>{
  if(!drag||drag.id!==e.pointerId)return;
  const {x,y}=point(e);
  if(!drag.moved)action(x,y);
  else if(scene==='lab'&&lab.mode==='dry'){
   if(Math.abs(lab.x-.5)<.3&&lab.y>.43&&lab.y<.8)develop();
   else{newPaper(false);say('试试把相纸放在盘子中央')}
  }else if(scene==='wind')flock(x,y);
  drag=null;
 });
 on(canvas,'lostpointercapture',()=>{if(drag&&scene==='lab'&&lab.mode==='dry')newPaper(false);drag=null});
 on(canvas,'dblclick',()=>{if(scene==='lens')turn()});
 on(canvas,'keydown',e=>{
  if(['Enter',' '].includes(e.key)){e.preventDefault();if(!e.repeat)action(W*.5,H*.52)}
  if(scene==='lens'&&['ArrowLeft','ArrowRight'].includes(e.key)){
   e.preventDefault();lens.angle+=e.key==='ArrowLeft'?-.12:.12;dirty=true;
  }
 });
 on(canvas,'click',e=>{if(e.detail===0&&!e.pointerType)action(W*.5,H*.52)});
 all('[data-place]').forEach(el=>on(el,'click',()=>board(el.dataset.place)));
 click('rain',()=>{ride.rain=!ride.rain;rainAudio(ride.rain);update()});
 click('pause',()=>{paused=!paused;update()});
 click('next',nextLeg);click('exit',()=>board(stations[ride.leg+1][0]));
 click('reverse',()=>{wind.dir*=-1;control('reverse').textContent=wind.dir>0?'风向 →':'风向 ←';dirty=true});
 click('gust',()=>{flock(W*.44,H*.56);dirty=true});
 click('dive',()=>dive(W*.5,H*.55));click('cover',turn);
 click('spin',()=>{lens.angle+=tau/12;dirty=true});
 click('tone',()=>{lab.tone=!lab.tone;update()});
 click('film',()=>newPaper(true));click('develop',develop);
 for(const el of all('[data-tune]'))on(el,'input',()=>{
  const val=Number(el.value);
  if(el.dataset.tune==='wind')wind.force=val;
  if(el.dataset.tune==='depth')sea.depth=val;
  if(el.dataset.tune==='prism')lens.prism=val;
  update();
 });
function draw(){
  if(!W||!H)return;
  const im=asset(artPath()),loading=im&&!im.complete,missing=im&&im.complete&&!im.naturalWidth;
  if($('.ll-loading').hidden===Boolean(loading))$('.ll-loading').hidden=!loading;
  if(missing&&!im.failed){im.failed=true;say('这张底片未能载入，请换一张')}
  const blocked=Boolean(loading||missing||saving);
  if(control('save').disabled!==blocked)control('save').disabled=blocked;
  const t=sceneTime[scene];g.save();
  rect('#101833',0,0,W,H);
  if(scene==='ride')rideScene(im);
  if(scene==='wind')windScene(t);
  if(scene==='sea')ocean(t);
  if(scene==='lens')prism(im,t);
  if(scene==='lab')labScene(im,t);
  g.restore();dirty=false;
 }
 function size(){
  W=canvas.clientWidth;H=canvas.clientHeight;U=Math.min(W,H);
  dpr=Math.min(1.75,devicePixelRatio||1);
  canvas.width=Math.round(W*dpr);canvas.height=Math.round(H*dpr);
  g.setTransform(dpr,0,0,dpr,0,0);draw();
 }
 function tick(now){
  if(disposed||document.hidden)return;
  raf=requestAnimationFrame(tick);
  if(now-prev<29)return;
  const dt=clamp((now-prev)/1000,0,.1);prev=now;
  if(scene==='lab'){
   if(lab.mode==='bath'){
    lab.progress=clamp(lab.progress+dt/(motion.matches?.35:3.4));sceneTime.lab+=dt;dirty=true;
    if(lab.progress>=1){lab.mode='print';update();say('显影完成')}
   }
  }else if(!paused){
   sceneTime[scene]+=dt;dirty=true;
   if(scene==='ride'){
    const old=ride.time;ride.time+=dt;ride.rail+=dt*174;
    if(old<21.65&&ride.time>=21.65){
     reading=(ride.leg+ride.lap*4)%frames.length;word(reading);
    }
    if(ride.time>=29)nextLeg();
   }else if(scene==='wind'){
    wind.birds=wind.birds.filter(b=>sceneTime.wind-b.at<4);
    wind.marks=wind.marks.filter(m=>sceneTime.wind-m.at<2.7);
   }else if(scene==='sea')sea.waves=sea.waves.filter(w=>sceneTime.sea-w.at<3);
  }
  if(dirty)draw();
 }
 let saving=false;
 click('save',()=>{
  const el=control('save'),name=$('h1').textContent;
  saving=true;el.disabled=true;el.textContent='保存中';
  function finish(blob){
   if(disposed)return;
   saving=false;el.disabled=false;el.textContent='留影 ↓';
   if(!blob){say('留影失败，请稍后再试');return}
   const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name+'-'+Date.now()+'.png';a.click();
   setTimeout(()=>URL.revokeObjectURL(a.href),4000);say('留影已生成');
  }
  try{canvas.toBlob(finish)}catch{finish(null)}
 });
 on(motion,'change',()=>{paused=motion.matches;update()});
 on(document,'visibilitychange',()=>{
  cancelAnimationFrame(raf);
  if(noiseBus){noiseBus.gain.cancelScheduledValues(audio.currentTime);noiseBus.gain.value=document.hidden||scene!=='ride'||!ride.rain?0:.148}
  if(!document.hidden)raf=requestAnimationFrame(tick);
 });
 const observer=new ResizeObserver(size);
 update();size();observer.observe(canvas);raf=requestAnimationFrame(tick);
 cleanup(()=>{disposed=true;clearTimeout(notice);observer.disconnect();cancelAnimationFrame(raf);audio?.close()});
});
