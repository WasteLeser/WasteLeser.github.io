Journal.page(({on,cleanup})=>{
 const root=document.querySelector('.hanabi');
 if(!root)return;
 const $=s=>root.querySelector(s), all=s=>[...root.querySelectorAll(s)];
 const btn=n=>$('[data-h="'+n+'"]'), click=(n,f)=>on(btn(n),'click',f);
 const sky=$('canvas'), g=sky.getContext('2d'), cover=new Image();
 const mix=$('dialog'), score=$('.han-score'), shapes=all('[data-kind]');
 const motion=matchMedia('(prefers-reduced-motion: reduce)');
 const tau=Math.PI*2, rand=Math.random, clamp=(x,l,h)=>Math.max(l,Math.min(h,x));
 const defaults={kind:0,inner:'#ffae48',outer:'#fff5c6',ink:'套色',size:100,density:100,life:30,wind:0,volley:1,word:'河湾',snow:6,gap:10};
 const paints=[
  ['琥珀',defaults.inner,defaults.outer],['朱砂','#ff4528','#ffbfa3'],
  ['潮汐','#0cbdea','#b7fff7'],['紫藤','#b473ff','#ffe2fd'],
  ['薄荷金','#ffe66b','#48ffd0'],['桃汽水','#ff71ae','#fffbc5']
 ];
 const key='riverbend.hanabi.1', controls=all('[data-val]');
 function read(raw={}){
  const next={...defaults};
  if(Number.isInteger(raw.kind)&&shapes[raw.kind])next.kind=raw.kind;
  for(const el of controls){
   const k=el.dataset.val, v=raw[k];
   if(el.type==='range'&&Number.isFinite(v))next[k]=clamp(v,+el.min,+el.max);
   if(el.type==='color'&&/^#[0-9a-f]{6}$/i.test(v))next[k]=v;
   if(k==='word'&&typeof v==='string')next.word=v.slice(0,8);
   if(el.options&&[...el.options].some(o=>o.value===String(v)))next[k]=k==='volley'?+v:v;
  }
  return next;
 }
 let cfg={...defaults}, film=[], timer;
 try{
  const data=JSON.parse(localStorage.getItem(key)||'{}');
  cfg=read(data.cfg);
  if(Array.isArray(data.film))film=data.film.filter(s=>s&&Number.isFinite(s.x)&&Number.isFinite(s.y)).slice(0,12).map(s=>({x:clamp(s.x,0,1),y:clamp(s.y,0,1),recipe:read(s.recipe)}));
 }catch{}
 function tell(text){
  clearTimeout(timer);
  $('.han-message [role=status]').textContent=text;
  timer=setTimeout(()=>$('.han-message [role=status]').textContent='',2400);
 }
 function save(){
  try{localStorage.setItem(key,JSON.stringify({cfg,film}))}
  catch{tell('浏览器无法保存，本次仍可继续玩')}
 }
 let W,H,U,frame,clock=0,prev=0,auto=false,record=false,play=false,nextAt=0,index=0;
 let winter=false,aim={x:.5,y:.39},focus=false,bursts=[],audio,noise;
 let dragging=null,trail=[],cursor=null;
 const backdrop=document.createElement('canvas');
 function resize(){
  W=sky.clientWidth;H=sky.clientHeight;
  if(!W||!H)return;
  U=Math.min(W,H);
  const scale=Math.min(2,devicePixelRatio||1);
  sky.width=backdrop.width=Math.round(W*scale);
  sky.height=backdrop.height=Math.round(H*scale);
  g.setTransform(scale,0,0,scale,0,0);
  const b=backdrop.getContext('2d'), w=backdrop.width,h=backdrop.height;
  b.fillStyle='#062b88';b.fillRect(0,0,w,h);
  if(cover.naturalWidth){
   const width=Math.max(w,h*1.58);
   b.drawImage(cover,(w-width)/2,0,width,h);
  }
  if(winter){
   const wash=b.createLinearGradient(0,0,0,h);
   wash.addColorStop(0,'#0731d6dc');wash.addColorStop(.62,'#043bedd4');wash.addColorStop(1,'#03177b84');
   b.fillStyle=wash;b.fillRect(0,0,w,h);
  }
  draw();
 }
 // Sample real glyphs so each lit dot follows its own trajectory.
 function lettering(text,density){
  const plate=document.createElement('canvas');
  plate.width=690;plate.height=104;
  const c=plate.getContext('2d',{willReadFrequently:true});
  c.textAlign='center';c.textBaseline='middle';c.fillStyle='white';
  c.font='bold 80px "Microsoft YaHei",sans-serif';
  const span=Math.max(100,c.measureText(text).width);
  c.fillText(text,345,52);
  const data=c.getImageData(0,0,690,104).data,points=[];
  const step=clamp(Math.round(Math.sqrt(span*4/density)),3,5);
  for(let y=0;y<104;y+=step)for(let x=0;x<690;x+=step){
   if(data[4*(y*690+x)+3]>96)points.push([(x-345)*2.45/span,(y-52)*2.45/span]);
  }
  return points;
 }
 function heart(a){
  return [Math.sin(a)**3,-(13*Math.cos(a)-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a))/16-.12];
 }
 function sparks(c){
  const k=c.kind, points=k===6?lettering(c.word.trim()||'河湾',c.density):null;
  const n=points?points.length:Math.round([2.05,1.35,1.3,1.55,1.2,1.32][k]*c.density);
  return Array.from({length:n},(_,i)=>{
   const a=tau*i/n, b=i*2.39996, v=rand();
   let r=i%3===0?.36+v*.28:.78+v*.24, x=Math.sin(a)*r,y=Math.cos(a)*r;
   if(k===1){x=Math.cos(b)*(.25+v*.7);y=-.32-Math.sin(b)*.57*rand()}
   if(k===2){
    x=Math.cos(a);y=Math.sin(a)*(i%2?.39:1);
    if(i%2){y+=x*.31;x*=1.18}
   }
   if(k===3){
    r=.43+.56*Math.pow(.5+.5*Math.cos(5*a),.53);
    if(i%4===1)r*=.52;
    x=r*Math.sin(a);y=-r*Math.cos(a);
   }
   if(k===4)[x,y]=heart(a);
   if(k===5){
    const t=i%6*tau/6,d=i/n,f=(i%4<2?-1:1)*Math.max(0,d-.65)*.67;
    x=d*Math.sin(t)+f*Math.cos(t);y=-d*Math.cos(t)+f*Math.sin(t);
   }
   if(points)[x,y]=points[i];
   const col=c.ink==='金粉'&&v>.63?'#ffe192':Math.hypot(x,y)<.67||i%4===0?c.inner:c.outer;
   return {x,y,v,col,star:rand()<(c.ink==='星芒'?.17:.032),delay:k===6?0:k<2?rand()*.066:rand()*.023};
  });
 }
 function burst(x,y,c,offset=-.58,factor=1){
  if(motion.matches && bursts.length>=5)bursts.shift();
  bursts.push({x,y,c,start:clock-(motion.matches?.31*c.life/10:offset),factor,points:sparks(c),heard:offset>0});
  while(bursts.length>18)bursts.shift();
 }
 function launch(x,y,c){
  // Keep all glyphs visible, even when a finger taps the edge.
  if(c.kind===6){
   const ratio=clamp(c.word.trim().length/3,1,1.75);
   const reach=Math.min(W*.456,U*.346*c.size/100*ratio)/W;
   x=clamp(x,reach+.02,.98-reach);
   const margin=reach*W/H/Math.max(1.16,c.word.trim().length);
   y=clamp(y,margin+.024,.795-margin);
  }
  if(motion.matches&&!play)bursts=[];
  const a=(c.volley-1)/2;
  for(let i=-a;i<=a;i++){
   const dx=i*Math.min(.145,U/W*.29);
   const offset=-.56-Math.abs(i)*.18;
   if(c.kind===6&&i!==0){
    burst(clamp(x+dx*1.42,.06,.94),y+.18+Math.abs(i)*.035,{...c,kind:0},offset,.3);
   }else burst(clamp(x+dx,.04,.96),y+Math.abs(i)*.05,c,offset,i===0?1:.64);
  }
 }
 function glow(x,y,r,color,opacity){
  const light=g.createRadialGradient(x,y,0,x,y,r);
  light.addColorStop(0,color);light.addColorStop(1,color+'00');
  g.globalAlpha=opacity;g.fillStyle=light;g.fillRect(x-r,y-r,2*r,2*r);
 }
 function star(x,y,r){
  g.beginPath();g.moveTo(x,y-r*1.33);
  for(let i=1;i<8;i++){
   const a=tau*i/8,m=i%2?r*.23:r;
   g.lineTo(x+Math.sin(a)*m,y-Math.cos(a)*m*1.33);
  }
  g.closePath();g.fill();
 }
 function paint(b){
  const {c,points}=b, k=c.kind, age=motion.matches?.31:(clock-b.start)*10/c.life;
  const X=b.x*W,Y=b.y*H,base=U*.278*c.size/100;
  const R=(k===6?Math.min(W*.37,base*clamp(c.word.trim().length/3,1,1.75)):base)*b.factor;
  if(age<0){
   const t=1+(clock-b.start)/.56;
   if(t<0)return;
   for(let j=0;j<30;j++){
    const u=t-j*.009;
    if(u<0)break;
    const x=X+(W*.5-X)*.11*(1-u)+7*Math.sin(u*6)*(1-u),y=Y+(.825*H-Y)*(1-u)**1.38;
    g.fillStyle=j%3?c.inner:c.outer;g.globalAlpha=1-j/30;
    if(!j)star(x,y,6);else g.fillRect(x+Math.sin(j*32)*1.6,y,1.5,2);
   }
   return;
  }
  if(!b.heard){b.heard=true;thump(b.factor)}
  const fade=clamp((1-age)*2.05,0,1);
  glow(X,Y,R*1.23,c.inner,fade*(.125+.31*Math.exp(-20*age)));
  for(let i=0;i<60;i++){
   const q=i/60,t=q*26+clock*1.8;
   g.globalAlpha=(1-q*.8)*.77*fade;g.fillStyle=i%4?c.inner:c.outer;
   g.fillRect(X+Math.sin(t*4)*R*(.035+q*.12),H*(.865+q*.134),Math.cos(t*3)*R*.12,1+q*1.8);
  }
  for(let j=0;j<points.length;j++){
   const {x,y,v,star:shine,col,delay}=points[j],t=age-delay;
   if(t<=0)continue;
   const s=1-Math.exp((k===6?-13:-8)*t), fall=k===1?2.9+v: k===0?.88:k===6?.1:.42;
   const dx=R*x,dy=R*y,wind=R*c.wind*(k===6?.006:.066);
   const px=X+dx*s+wind*t,py=Y+dy*s+R*fall*t*t;
   const strength=fade*clamp((1-t-v*.32)*3,0,1);
   const light=strength*(.79+.21*Math.sin(t*42+v*80+clock*3));
   const width=clamp(R*.008, .9,2.24)*(.58+v);
   if(k<2 || t<(k===6?.115:.23)){
    const tail=Math.max(.002,t-(k===1?.38:.21)*(.62+.6*v));
    const p=1-Math.exp(-8*tail);
    const tx=X+dx*p+wind*tail,ty=Y+dy*p+R*fall*tail*tail;
    const mid=(tail+t)*.5, bend=1-Math.exp(-8*mid);
    const cx=2*(X+dx*bend+wind*mid)-(tx+px)*.5, cy=2*(Y+dy*bend+R*fall*mid*mid)-(ty+py)*.5;
    g.strokeStyle=col;g.lineWidth=width*.63;
    g.globalAlpha=light*(k>1?.19:.48);
    g.beginPath();g.moveTo(tx,ty);g.quadraticCurveTo(cx,cy,px,py);g.stroke();
    g.fillStyle=col;g.globalAlpha=light*.83;
    for(let l=1;l<7;l++){
     const m=(l+v)/7, n=1-m;
     const d=width*(.32+m);
     g.fillRect(tx*n*n+cx*2*m*n+px*m*m+Math.sin(j+l)*1.8,ty*n*n+cy*2*m*n+py*m*m,d,d);
    }
   }
   g.globalAlpha=light;g.fillStyle=col;
   const size=k===6?clamp(R*.016,1.12,3.4):width*1.42;
   g.fillRect(px-size*.65,py-size*.65,size*1.3,size*1.3);
   if(shine&&k!==6){
    g.globalAlpha=strength;g.fillStyle='#fffbed';star(px,py,size*(1.8+v*1.3));
   }else if(k<2){
    g.fillStyle='#fff6de';g.fillRect(px,py,size*.62,size*.62);
   }
  }
  if(k!==6){
   g.globalAlpha=fade;g.fillStyle='#fff9cb';star(X,Y,R*(.109*Math.exp(-10*age)+.024));
  }
 }
const flakes=Array.from({length:850},()=>[rand(),rand(),rand()**3,rand()*tau]);
 function snow(){
  const t=motion.matches?0:clock;
  const x=cursor?cursor.x*W:W*(.46+.18*Math.cos(t*.44+1.8)),y=cursor?cursor.y*H:H*(.36+.1*Math.sin(t*.7));
  g.fillStyle='#edfaff';
  for(let i=0;i<cfg.snow*68;i++){
   const [a,b,z,d]=flakes[i],q=(b+t*(.021+z*.06))%1;
   const px=(a*W+Math.sin(d+t*.47)*23+t*(7+z*14)+W)%W, py=q*H;
   const r=.42+z*z*3.6;
   if(z>.91)glow(px,py,r*2.5,'#dbedff',.72);
   else{g.globalAlpha=(.24+z*.52)*(.85+.15*Math.sin(t*3+d));g.fillStyle='#edfaff';g.fillRect(px,py,r,r)}
  }
  const tail=trail.length>1?trail:null;
  // Layers of dragged powder taper to a fine point at the light.
  for(let j=0;j<6;j++){
   g.beginPath();g.moveTo(x,y);
   for(let i=1;i<=72;i++){
    const u=i/72,pt=tail&&tail[Math.floor((1-u)*(tail.length-1))];
    const px=pt?pt.x*W:x+u*W*.43;
    const py=pt?pt.y*H:y+U*(.08*Math.sin(u*5)+.25*u);
    g.lineTo(px,py+U*u*.07*Math.sin(j+t*.31+u*5));
   }
   g.strokeStyle='#c4f1ff';g.lineWidth=.84;g.globalAlpha=.24;g.stroke();
  }
  for(let i=0;i<cfg.snow*77;i++){
   const [a,b,z,d]=flakes[i],u=a*(1+.08*Math.sin(t+d));
   const pt=tail&&tail[Math.max(0,tail.length-1-Math.floor(u*tail.length))];
   const px=(pt?pt.x*W:x+u*W*.43)+Math.sin(d+t*.34)*u*U*.165;
   const py=(pt?pt.y*H:y+U*(.08*Math.sin(u*5)+.25*u))+U*(b-.49)*u*.31;
   g.fillStyle='#fff';g.globalAlpha=(1-a*.66)*(.45+.5*z);
   const r=1.35+z*u*6;
   if(r>3)glow(px,py,r*2.5,'#f2faff',.65);
   else g.fillRect(px,py,r,r);
  }
  glow(x,y,38,'#d1eeff',.44);g.fillStyle='white';g.globalAlpha=1;star(x,y,7);
 }
 function draw(){
  if(!W||!H)return;
  g.globalAlpha=1;g.drawImage(backdrop,0,0,W,H);
  if(winter)snow();
  else for(const b of bursts)paint(b);
  if(focus){
   g.globalAlpha=1;g.strokeStyle='white';g.lineWidth=1.5;g.beginPath();
   g.arc(W*aim.x,H*aim.y,11,0,tau);g.stroke();
   g.fillStyle='white';star(W*aim.x,H*aim.y,5);
  }
  g.globalAlpha=1;
 }
 function pressed(b,active){b.setAttribute('aria-pressed',String(active))}
 function sequence(){
  const n=film.length;
  btn('score').innerHTML=(play?'停止播放':record?'结束编排':'编排')+' <small>'+n+'</small>';
  pressed(btn('score'),record||play);
  pressed(btn('auto'),auto);
  btn('auto').textContent=auto?'暂停':'自动';
  btn('auto').disabled=record||play;
  btn('record').disabled=n>=12;
  btn('play').disabled=btn('undo').disabled=btn('clear').disabled=!n;
  $('.han-empty').hidden=!!n;
  $('.han-strip').replaceChildren(...film.map(({x,y,recipe},i)=>{
   const el=document.createElement('button');
   const name=shapes[recipe.kind].textContent;
   el.textContent=(i+1)+' '+name;
   el.setAttribute('aria-label','试放第 '+(i+1)+' 格 '+name);
   const color=document.createElement('i');
   color.style.background='linear-gradient(to right,'+recipe.inner+','+recipe.outer+')';
   el.append(color);
   el.onclick=()=>{score.close();bursts=[];launch(x,y,recipe);draw()};
   return el;
  }));
 }
 let intro=true;
 on(motion,'change',()=>{if(motion.matches){auto=false;sequence()}draw()});
 function begin(){
  if(intro)bursts=[];
  intro=false;
 }
 function manual(x,y){
  if(winter)return;
  begin();auto=play=false;
  launch(x,y,cfg);
  if(record){
   film.push({x,y,recipe:{...cfg}});save();
   record=film.length<12;
   tell(record?'记下了第 '+film.length+' 格':'已存满 12 格，点「编排」可回放');
  }
  sequence();if(motion.matches)draw();
 }
 let lastGlimmer=0;
 function tick(ms){
  if(document.hidden)return;
  frame=requestAnimationFrame(tick);
  if(ms-prev<16)return;
  const dt=Math.min((ms-prev)/1000,.09);prev=ms;
  if(mix.open||score.open)return;
  if(intro){
   if(!motion.matches&&ms-lastGlimmer>80){
    lastGlimmer=ms;clock+=.085;
    for(const b of bursts)b.start+=.085;
    draw();
   }
   return;
  }
  clock+=dt;
  if(play&&clock>=nextAt){
   if(index<film.length){
    const s=film[index++];launch(s.x,s.y,s.recipe);nextAt=clock+cfg.gap/10;
    tell('回放　'+index+' / '+film.length);
   }else{play=false;sequence();tell('回放完毕')}
  }
  if(auto&&clock>=nextAt){
   launch(.22+rand()*.56,.26+rand()*.28,cfg);nextAt=clock+1.05+rand()*.55;
  }
  if(!winter&&!bursts.length)return;
  if(motion.matches&&!play&&!auto)return;
  if(!motion.matches)bursts=bursts.filter(b=>clock-b.start<b.c.life/10);
  draw();
 }
 function changeNight(){
  begin();auto=record=play=false;winter=!winter;bursts=[];trail=[];cursor=null;
  sequence();pressed(btn('snow'),winter);
  $('.han-desk').hidden=winter;$('.han-quiet').hidden=!winter;
  $('h1').textContent=winter?'河湾雪夜':'河湾花火';
  $('header i').textContent=winter?'In the hush of snow.':'A night by the river.';
  $('#han-tip').textContent=winter?'划过雪幕，留下光迹':'点亮天空　·　按住拖动，连续燃放';
  sky.setAttribute('aria-label',winter?'移动光点。方向键或拖动留下一道雪迹':'燃放烟花。方向键瞄准，空格或回车发射');
  btn('snow').textContent=winter?'✳　花火':'❅　雪夜';
  btn('sound').hidden=winter;
  tell('');resize();
  if(!winter){launch(.5,.39,cfg);draw()}
 }
 click('snow',changeNight);click('back',()=>{changeNight();btn('snow').focus()});
 click('auto',()=>{
  begin();auto=!auto;nextAt=clock;sequence();tell(auto?'按当前配方自动燃放，点天空可接管':'已暂停自动燃放');
 });
 click('fire',()=>manual(aim.x,aim.y));
 click('mix',()=>mix.showModal());
 click('test',()=>{mix.close();manual(.5,.39)});
 click('reset',()=>{
  cfg={...defaults,snow:cfg.snow,gap:cfg.gap};sync();save();
 });
 click('score',()=>{
  if(record||play){tell(record?'编排已保存':'已停止回放');record=play=false;bursts=[];begin();draw();sequence();return}
  begin();auto=false;sequence();score.showModal();
 });
 click('record',()=>{score.close();record=true;sequence();tell('正在编排　·　点天空记下落点')});
 click('play',()=>{score.close();index=0;play=true;nextAt=clock;bursts=[];sequence()});
 click('undo',()=>{film.pop();save();sequence()});
 click('clear',()=>{film=[];save();sequence()});
 for(const dialog of [score,mix]){
  on(dialog,'click',e=>{
   const {left,right,top,bottom}=dialog.getBoundingClientRect();
   if(e.target===dialog&&(e.clientX<left||e.clientX>right||e.clientY<top||e.clientY>bottom))dialog.close();
  });
 }
 // The instruments use the same radial geometry as the sky.
 shapes.forEach((el,i)=>{
  const paths=['M0 -3V-18 M-2 -12H2','M0 0 Q14 -17 17 8','M0 -18V-16','M0 0 C-20 -25 20 -25 0 0','','M0 0V-19 M-5 -14L0 -9 5 -14'];
  const count=[12,1,22,5,1,6,1][i];
  const svg=el.querySelector('svg');
  if(i===6)svg.innerHTML='<text x="0" y="11" text-anchor="middle" font-size="31" stroke="none" fill="currentColor">字</text>';
  else if(i===4)svg.innerHTML='<path stroke-width="1.6" d="M'+Array.from({length:80},(_,j)=>heart(tau*j/80).map(v=>v*17).join(',')).join('L')+'Z"/>';
  else if(i===1)svg.innerHTML=[-17,-10,-4,4,10,17].map(x=>'<path stroke-width="1.5" d="M0 3 Q'+x+' -26 '+x+' '+(11-Math.abs(x)*.4)+'"/>').join('')+'<path d="M0 3V18"/>';
  else svg.innerHTML=Array.from({length:count},(_,j)=>'<path stroke-width="1.45" transform="rotate('+360*j/count+')" d="'+paths[i]+'"/>').join('')+(i===2?'<ellipse rx="21" ry="6" transform="rotate(-23)"/>':'');
  on(el,'click',()=>{
   cfg.kind=i;sync();save();
   if(i===6){mix.showModal();$('[data-val=word]').select()}
   else if(!record)manual(.5,.39);
   else tell('已选「'+el.textContent+'」，点天空记下落点');
  });
 });
 paints.forEach(([name,inner,outer])=>{
  const el=document.createElement('button');
  el.setAttribute('aria-label',name);el.title=name;
  const i=document.createElement('i');i.style.background='linear-gradient(125deg,'+inner+' 50%,'+outer+' 50%)';el.append(i);
  $('.han-paints').append(el);
  on(el,'click',()=>{Object.assign(cfg,{inner,outer});sync();save()});
 });
 function sync(){
  root.style.setProperty('--first',cfg.inner);root.style.setProperty('--second',cfg.outer);
  shapes.forEach((el,i)=>pressed(el,i===cfg.kind));
  all('.han-paints button').forEach((el,i)=>pressed(el,cfg.inner===paints[i][1]&&cfg.outer===paints[i][2]));
  for(const el of controls){
   const k=el.dataset.val,v=cfg[k];
   if(el.value!==String(v))el.value=v;
   if(el.nextElementSibling?.tagName==='OUTPUT')el.nextElementSibling.value=
    k==='life'||k==='gap'?(v/10).toFixed(1)+'s':k==='wind'?(v===0?'无风':(v>0?'→ ':'← ')+Math.abs(v)):v+'%';
  }
 }
 for(const el of controls)on(el,'input',()=>{
  const k=el.dataset.val;
  cfg[k]=['word','ink','inner','outer'].includes(k)?el.value:+el.value;
  if(k==='word')cfg.kind=6;
  sync();save();if(winter)draw();
 });
 function trace(pt){
  const last=trail.at(-1);
  cursor=pt;
  if(!last||Math.hypot((pt.x-last.x)*W,(pt.y-last.y)*H)>Math.max(3,U*.008))trail.push(pt);
  if(trail.length>65)trail.shift();
  if(motion.matches)draw();
 }
 let lastShot=0;
 function point(e){
  const r=sky.getBoundingClientRect();
  const pt={x:clamp((e.clientX-r.left)/W,.035,.965),y:clamp((e.clientY-r.top)/H,.05,.76)};
  focus=false;
  if(winter){trace(pt);return}
  if(e.type==='pointerdown'||(e.pointerId===dragging&&e.timeStamp-lastShot>176&&Math.hypot((pt.x-aim.x)*W,(pt.y-aim.y)*H)>27)){
   aim=pt;lastShot=e.timeStamp;manual(pt.x,pt.y);
  }
 }
 on(sky,'pointerdown',e=>{
  if(e.button!==0||!e.isPrimary)return;
  dragging=e.pointerId;sky.setPointerCapture(e.pointerId);point(e);
 });
 on(sky,'pointermove',point);
 on(sky,'lostpointercapture',()=>{dragging=null});
 on(sky,'focus',()=>{focus=sky.matches(':focus-visible');draw()});
 on(sky,'blur',()=>{focus=false;draw()});
 on(sky,'keydown',e=>{
  if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Enter',' '].includes(e.key))return;
  e.preventDefault();focus=true;
  if(e.key==='Enter'||e.key===' '){
   if(!e.repeat){if(winter){trail=[];trace(aim)}else manual(aim.x,aim.y)}
  }else{
   const dx=(e.key==='ArrowRight')-(e.key==='ArrowLeft'),dy=(e.key==='ArrowDown')-(e.key==='ArrowUp');
   aim={x:clamp(aim.x+dx*.04,.05,.95),y:clamp(aim.y+dy*.04,.08,.75)};
   if(winter)trace(aim);
  }
  draw();
 });
 on(sky,'click',e=>{if(e.detail===0&&!e.pointerType){if(winter)trace(aim);else manual(aim.x,aim.y)}});
 let sound=false;
 function thump(volume){
  if(!sound||!audio)return;
  const now=audio.currentTime,src=audio.createBufferSource(),filter=audio.createBiquadFilter(),gain=audio.createGain();
  src.buffer=noise;filter.type='lowpass';
  filter.frequency.setValueAtTime(1400,now);filter.frequency.exponentialRampToValueAtTime(86,now+.19);
  gain.gain.setValueAtTime(.22*volume,now);gain.gain.exponentialRampToValueAtTime(.001,now+.8);
  src.connect(filter).connect(gain).connect(audio.destination);src.start();
 }
 click('sound',async()=>{
  try{
   if(!audio){
    audio=new AudioContext();
    noise=audio.createBuffer(1,audio.sampleRate,audio.sampleRate);
    const data=noise.getChannelData(0);
    for(let i=0;i<data.length;i++)data[i]=rand()*2-1;
   }
   await audio.resume();sound=!sound;
   pressed(btn('sound'),sound);btn('sound').textContent=sound?'音效开':'音效关';
   if(sound)thump(.6);
  }catch{tell('当前浏览器未能开启音效')}
 });
 let disposed=false;
 click('photo',()=>{
  const el=btn('photo'),title=$('h1').textContent;
  el.disabled=true;el.textContent='保存中…';
  try{
   sky.toBlob(blob=>{
    if(disposed)return;
    el.disabled=false;el.textContent='留影 ↓';
    if(!blob){tell('留影失败，请重试');return}
    const a=document.createElement('a');a.href=URL.createObjectURL(blob);
    a.download=title+'-'+Date.now()+'.png';a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),5000);
    tell('已生成留影');
   });
  }catch{el.disabled=false;el.textContent='留影 ↓';tell('留影失败，请重试')}
 });
 const observer=new ResizeObserver(resize);
 on(cover,'load',resize);
 on(cover,'error',()=>tell('河岸背景未能加载，仍可燃放'));
 cover.src='/assets/images/series/winterbank.webp';
 const narrow=sky.clientWidth<640;
 burst(narrow?.18:.265,narrow?.52:.47,{...defaults,inner:paints[2][1],outer:paints[2][2]},.66,.59);
 burst(narrow?.81:.786,narrow?.51:.38,{...defaults,inner:paints[1][1],outer:paints[1][2]},.58,.7);
 burst(.515,narrow?.352:.325,defaults,.71,1.12);
 sync();sequence();resize();observer.observe(sky);
 on(document,'visibilitychange',()=>{
  cancelAnimationFrame(frame);
  if(!document.hidden)frame=requestAnimationFrame(tick);
 });
 frame=requestAnimationFrame(tick);
 cleanup(()=>{
  disposed=true;observer.disconnect();cancelAnimationFrame(frame);clearTimeout(timer);audio?.close();
 });
});
