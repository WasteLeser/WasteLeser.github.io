Journal.page(({on,interval,cleanup})=>{
 const bay=document.querySelector('.bay');
 if(!bay)return;
 const $=s=>bay.querySelector(s);
 const canvas=$('canvas'), ctx=canvas.getContext('2d');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const repeat=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
 const pane=(x,y,w,h)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="var(--lamp)" stroke="#392d29" stroke-width="3"/><path d="M${x+w/2} ${y}v${h}M${x} ${y+h*.4}h${w}" stroke="#604634" stroke-width="2"/>`;
 const resize=new ResizeObserver(size);
 let w,h,particles=[],frame,last=0;
const ripples=[];
 let lastDrop=0,drift=0,wind=0;
 function breeze(e){
   if(reduced.matches)return;
   const box=canvas.getBoundingClientRect(),x=e.clientX-box.left,y=e.clientY-box.top;
   wind=Math.max(-1,Math.min(1,wind+e.movementX*.018));
   if(y<h*.53||y>h*.84||e.timeStamp-lastDrop<48&&e.type==='pointermove')return;
   lastDrop=e.timeStamp;
   ripples.push({x,y,start:performance.now(),power:e.type==='pointerdown'?1.7:1});
 }
 const surface=$('.bay-stage');
 on(surface,'pointerdown',breeze);on(surface,'pointermove',breeze);
 function river(ms){
   drift+=(wind-drift)*.12;wind*=.91;
   surface.style.setProperty('--gust',drift.toFixed(3));
   ctx.save();
   ctx.beginPath();ctx.rect(0,h*.53,w,h*.31);ctx.clip();
   while(ripples.length&&ms-ripples[0].start>1450)ripples.shift();
   for(const drop of ripples){
     const t=(ms-drop.start)/1450;
     ctx.strokeStyle='#e8ffff';ctx.lineWidth=1.3;
     for(let j=0;j<3;j++){
       const f=t-j*.09;if(f<0)continue;
       const rad=94*Math.sqrt(f)*drop.power;
       ctx.globalAlpha=(1-t)*.9;
       ctx.beginPath();ctx.ellipse(drop.x+18*t,drop.y,rad,rad*.23,0,.26+j,5.9+j);ctx.stroke();
     }
   }
   ctx.restore();
   if(reduced.matches)return;
   const seconds=ms/1000;
   ctx.save();ctx.strokeStyle='#fff4cf';ctx.lineCap='round';
   for(let i=0;i<48;i++){
     const right=i%2,x=right?w-(i*15%128):i*17%126;
     const length=h*(.1+.14*Math.abs(Math.sin(i*7.24)));
     const dx=(right?-1:1)*length*.29+length*(.06*Math.sin(seconds*1.8+x*.026)+.29*drift);
     ctx.globalAlpha=.35+.4*Math.abs(Math.cos(i));ctx.lineWidth=.9;
     ctx.beginPath();ctx.moveTo(x,h);ctx.quadraticCurveTo(x+dx*.12,h-length*.8,x+dx,h-length);ctx.stroke();
     for(let k=0;k<12;k++){
       const u=k/12;
       ctx.beginPath();ctx.moveTo(x+dx*u*.45+dx,h-length-u*length*.17);
       ctx.lineTo(x+dx*u*.45+dx+(k%2?1:-1)*4,h-length-u*length*.17-5);ctx.stroke();
     }
   }
   ctx.restore();
 }
 function size(){
   w=canvas.clientWidth;h=canvas.clientHeight;
   const d=Math.min(devicePixelRatio,2);
   canvas.width=w*d;canvas.height=h*d;
   ctx.scale(d,d);
   particles=Array.from({length:Math.round(w/7)},()=>[Math.random(),Math.random(),Math.random()]);
   draw(performance.now());
 }
 function draw(ms){
   const t=reduced.matches?0:ms*.001;
   const season=bay.dataset.season;
   ctx.clearRect(0,0,w,h);river(ms);
   if(!reduced.matches && document.documentElement.dataset.light==='night' && t%14<1){
     const u=t%14,x=w*(.74-.28*u),y=h*(.02+.19*u);
     ctx.globalAlpha=Math.sin(u*Math.PI);
     const tail=ctx.createLinearGradient(x,y,x+w*.08,y-h*.054);
     tail.addColorStop(0,'#fff9de');tail.addColorStop(1,'#fff9de00');
     ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+w*.08,y-h*.054);
     ctx.lineWidth=1.6;ctx.strokeStyle=tail;ctx.stroke();
   }
   particles.forEach(([a,b,c],i)=>{
     if(i%3===0){
       ctx.globalAlpha=.28+.22*Math.sin(t*2+i);
       ctx.fillStyle='#fff9d8';ctx.fillRect(a*w+6*Math.cos(t+i),h*(.56+.26*b),4+14*c,1);
     }
     if(season==='off')return;
     const summer=season==='summer',winter=season==='winter';
     const x=w*a+13*Math.sin(t*c+i),y=h*(summer?.72+b*.25+.018*Math.cos(i+t):(b+t*(.03+c*.04))%1);
     ctx.globalAlpha=summer?.54+.46*Math.sin(i+t*2):.83;
     ctx.fillStyle=({spring:'#ffcee0',summer:'#fff99e',autumn:'#ff923d',winter:'#fff'})[season];
     ctx.beginPath();ctx.ellipse(x,y,(winter||summer?1:2)+2*c,1+c,Math.sin(t+i)*2,0,Math.PI*2);ctx.fill();
     if(summer){ctx.globalAlpha*=.2;ctx.beginPath();ctx.arc(x,y,6,0,Math.PI*2);ctx.fill()}
   });
 }
 function animate(t){
   if(t-last>40){draw(t);last=t}
   frame=requestAnimationFrame(animate);
 }
 function start(){
   cancelAnimationFrame(frame);draw(performance.now());
   if(!reduced.matches&&!document.hidden)frame=requestAnimationFrame(animate);
 }
 size();resize.observe(canvas);
 const observer=new MutationObserver(()=>draw(performance.now()));
 observer.observe(bay,{attributes:true,attributeFilter:['data-season']});
 on(reduced,'change',start);on(document,'visibilitychange',start);start();
 cleanup(()=>{observer.disconnect();resize.disconnect();cancelAnimationFrame(frame)});
 const clock=()=>{$('time').textContent=new Date().toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit',hour12:false})};
 clock();interval(clock,10000);draw();
 const train=$('.bay-rail button span'),go=$('[data-train]');
 train.innerHTML=repeat(2,()=>`<svg viewBox="0 0 134 32"><rect x="1" y="2" width="132" height="28" rx="5" fill="#f9e7ba" stroke="#25333c" stroke-width="2"/><path d="M2 24H132" stroke="#bc3e28" stroke-width="6"/>${repeat(8,i=>pane(7+15*i,7,11,10))}<circle cx="128" cy="24" r="3" fill="white"/></svg>`);
 const items=JSON.parse($('.bay-data').textContent).filter(x=>x.url&&x.text);
 const key='bay:bottles',id=x=>x.url+'#'+x.anchor;
 let saved=new Set();
 try{saved=new Set(JSON.parse(localStorage.getItem(key)||'[]'))}catch{}
 const modal=$('.bay-letter'),save=$('[data-save]'),next=$('[data-another]'),kept=$('[data-kept]');
 let current,onlySaved=false;
 function count(){kept.textContent='收藏的瓶子 · '+items.filter(x=>saved.has(id(x))).length}
 function paint(){
   count();
   $('blockquote').textContent=current?'“'+current.text+'”':onlySaved?'还没收藏过漂流瓶。去河边捞一个吧。':'暂时没有可打捞的旧文。';
   const link=$('.bay-letter a');
   link.hidden=save.hidden=!current;
   if(current){
     link.href=id(current);link.textContent='读《'+current.title+'》 ↗';
     save.textContent=saved.has(id(current))?'取消收藏':'收藏这句';
     save.setAttribute('aria-pressed',saved.has(id(current)));
   }
   next.textContent=onlySaved&&current?'下一只':'再捞一个';
   next.disabled=!items.length;
   if(!modal.open)modal.showModal();
 }
 function pick(only){
   onlySaved=only;
   const pool=items.filter(x=>!only||saved.has(id(x)));
   const choices=pool.filter(x=>x!==current);
   current=choices.length?choices[Math.floor(Math.random()*choices.length)]:pool[0];
   $('.bay-letter p').textContent='';
   paint();
 }
 count();
 on($('.bay-bottle'),'click',()=>pick(false));
 on(kept,'click',()=>pick(true));
 on(next,'click',()=>pick(onlySaved&&!!current));
 on(save,'click',()=>{
   const value=id(current);
   if(saved.has(value))saved.delete(value);else saved.add(value);
   if(onlySaved){pick(true);if(!current)next.focus()}else paint();
   try{localStorage.setItem(key,JSON.stringify([...saved]))}
   catch{$('.bay-letter p').textContent='浏览器未允许保存，本次收藏仅在当前页面有效。'}
 });
 on($('.bay-letter a'),'click',()=>modal.close());
const stations=[...bay.querySelectorAll('.bay-house')];
 const stage=$('.bay-stage'),book=$('.passbook'),punch=$('.punch'),rail=$('.stubs div');
 const stops=stations.map(a=>{
   const b=document.createElement('button');
   b.textContent=a.querySelector('strong').childNodes[1].textContent;
   b.dataset.number=a.dataset.station;
   rail.append(b);return b;
 });
 const diary='riverbend:stamps';
 let marks=new Set(),station=0,ride,opener;
 try{marks=new Set(JSON.parse(localStorage.getItem(diary)||'[]'))}catch{}
 const name=i=>stops[i].textContent;
 function refresh(){
   let n=0;
   stations.forEach((a,i)=>{
     const stamped=marks.has(a.pathname);
     if(stamped)n++;
     a.classList.toggle('stamped',stamped);
     stops[i].classList.toggle('stamped',stamped);
     stops[i].setAttribute('aria-pressed',i===station);
     stops[i].setAttribute('aria-label',name(i)+(stamped?'，已盖章':'，未盖章'));
   });
   const done=marks.has(stations[station].pathname);
   $('.journey span').textContent=n===stations.length?'全线留念':n+' / '+stations.length+' 枚';
   $('[data-pass]').textContent='车票　'+n+'/'+stations.length;
   punch.setAttribute('aria-pressed',done);
   punch.textContent=done?'已到站':'盖章';
   punch.setAttribute('aria-label',done?'撤销本站印章':'盖上本站印章');
 }
 function ticket(i){
   station=(i+stations.length)%stations.length;
   const a=stations[station];
   $('.station-note small').textContent='RB – 0'+(station+1)+'　/　'+a.querySelector('small').textContent;
   $('.station-note h2').textContent=name(station);
   $('.station-note p').textContent=a.dataset.letter;
   $('.ticket a').href=a.href;
   $('.ticket a').textContent=a.dataset.action+' ↗';
   $('.station-art').style.backgroundPosition=(station%3)*50+'% '+Math.floor(station/3)*100+'%';
   refresh();
   if(!book.open)book.showModal();
   if(!reduced.matches) $('.ticket').animate([{transform:'translateY(12px)',opacity:.1},{transform:'none',opacity:1}],{duration:220,easing:'ease-out'});
 }
 const route=[3,0,1,4,2,5];
 const driver=$('.bay-rail button'),sign=$('.rail-note');
 let grip=null,suppress=false,stopIndex=0;
 const offset=n=>(n+.5)/route.length;
 function park(n){
   stopIndex=n;
   driver.style.left=(offset(n)*100)+'%';
   driver.setAttribute('aria-label','列车 · '+name(route[n])+'，左右键选站，回车打开车票');
 }
 function preview(n){
   sign.textContent='0'+(route[n]+1)+'　'+name(route[n]);
   sign.style.left=Math.min(86,Math.max(14,offset(n)*100))+'%';
   stage.classList.add('routing');
   stations.forEach((a,j)=>a.classList.toggle('arriving',j===route[n]));
 }
 function endPreview(){
   stage.classList.remove('routing');
   stations.forEach(a=>a.classList.remove('arriving'));
 }
 function depart(i,source){
   if(grip)return;
   ride?.cancel();
   opener=source;station=i;
   const n=route.indexOf(i);
   const from=driver.offsetLeft;
   preview(n);
   go.disabled=true;go.textContent='开往 '+name(i)+' …';
   park(n);
   const distance=from-driver.offsetLeft;
   const duration=reduced.matches?0:Math.min(1350,320+Math.abs(distance)*1.3);
   ride=driver.animate([{transform:'translateX('+distance+'px)'},{transform:'translateX(0)'}],{duration,easing:'cubic-bezier(.27,.56,.25,1)'});
   ride.onfinish=()=>{
     go.disabled=false;go.textContent='▷　搭下一班车';
     endPreview();ticket(i);
   };
 }
 function leave(){
   ride?.cancel();endPreview();
   go.disabled=false;go.textContent='▷　搭下一班车';
 }
 park(0);
 on(driver,'pointerdown',e=>{
   if(e.button!==0||grip)return;
   leave();suppress=false;
   grip={id:e.pointerId,x:e.clientX,start:driver.offsetLeft};
   driver.setPointerCapture(e.pointerId);
 });
 on(driver,'pointermove',e=>{
   if(!grip||grip.id!==e.pointerId)return;
   const dx=e.clientX-grip.x;
   if(!suppress&&Math.abs(dx)<4)return;
   suppress=true;
   const u=Math.min(.96,Math.max(.04,(grip.start+dx)/stage.clientWidth));
   driver.style.left=u*100+'%';
   preview(Math.floor(u*route.length));
 });
 on(driver,'pointerup',e=>{
   if(grip?.id!==e.pointerId)return;
   grip=null;
   if(suppress)depart(route[Math.min(5,Math.floor(6*driver.offsetLeft/stage.clientWidth))],driver);
 });
 on(driver,'lostpointercapture',()=>{if(grip){grip=null;park(stopIndex);endPreview()}});
 on(driver,'click',e=>{if(!e.detail||!suppress)depart(route[stopIndex],driver);suppress=false});
 on(driver,'keydown',e=>{
   if(!['ArrowRight','ArrowLeft'].includes(e.key))return;
   e.preventDefault();leave();
   park((stopIndex+(e.key==='ArrowRight'?1:5))%6);preview(stopIndex);
 });
 on(driver,'blur',()=>{if(!go.disabled&&!grip)endPreview()});
 stations.forEach((a,i)=>{
   on(a,'click',e=>{
     if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
     e.preventDefault();depart(i,a);
   });
   on(stops[i],'click',()=>ticket(i));
 });
 on(go,'click',()=>depart(route[(stopIndex+1)%route.length],go));
 on($('[data-pass]'),'click',e=>{leave();opener=e.currentTarget;ticket(station)});
 on($('.bay-bottle'),'click',leave);
 on(kept,'click',leave);
 on($('[data-stop-prev]'),'click',()=>ticket(station-1));
 on($('[data-stop-next]'),'click',()=>ticket(station+1));
 on(book,'keydown',e=>{
   if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();ticket(station+(e.key==='ArrowLeft'?-1:1))}
 });
 on(punch,'click',()=>{
   const url=stations[station].pathname;
   if(marks.has(url))marks.delete(url);else marks.add(url);
   refresh();
   if(!reduced.matches&&marks.has(url))punch.animate([{scale:1.55,opacity:0},{scale:.9,opacity:1,offset:.7},{scale:1}],210);
   try{localStorage.setItem(diary,JSON.stringify([...marks]))}catch{$('.journey span').textContent='仅本次有效'}
 });
 on(book,'close',()=>{leave();opener?.focus({preventScroll:true})});
 on(book,'click',e=>{
   if(e.target===book){const b=book.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)book.close()}
 });
 on($('.ticket a'),'click',()=>book.close());
 on(document,'keydown',e=>{if(e.key==='Escape'&&go.disabled)leave()});
 cleanup(leave);refresh();
});
