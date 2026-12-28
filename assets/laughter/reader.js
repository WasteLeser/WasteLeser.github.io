(() => {
 const root = document.querySelector('[data-memory]');
 const $ = id => root.querySelector('#'+id);
 const titles = [...root.querySelectorAll('h2')];
 const links = [...$('chapters').querySelectorAll('a')];
 const drawings = {
   note:'<path fill="#f7ebcc" d="M22 28 89 19l6 67-64 8Z"/><path d="m36 48 36-6m-35 18 44-6m-41 18 20-3"/><path fill="#bdcebc" d="M40 19 67 14l4 16-28 5z"/>',
   key:'<path fill="#dfb76a" fill-rule="evenodd" d="M54 60A21 21 0 1 1 65 69L37 99l-16-1-1-14 11 1-2-8h8l-1-7 10-1ZM81 42a7 7 0 1 0-14 0 7 7 0 0 0 14 0Z"/><path d="M74 40q16-35 26-13t-11 16M33 91l23-24"/>',
   sprout:'<path fill="#cc8464" d="M37 60h46l-7 37H45Z"/><path fill="#efb891" d="M33 58h53v10H33Z"/><path fill="#829a6a" d="M59 57Q54 9 25 21q1 26 31 25m5 6q6-40 34-31-1 25-34 31"/><path d="M60 60 41 34m19 20 21-21M47 74l4 15"/>',
   snow:'<g stroke="#789aa6" stroke-width="3">'+[0,60,120,180,240,300].map(n=>'<path transform="rotate('+n+' 60 60)" d="M60 60V16m-11 9 11 11 11-11M50 43l10 9 10-9"/>').join('')+'</g>',
   rain:'<path fill="#da8262" d="M12 65Q11 18 58 22q43-2 50 43-15-12-30 0-15-12-36 0-15-12-30 0Z"/><path d="M58 54v37q1 17 14 9l3-6M42 65q-1-26 16-43 18 17 20 43M58 22v-7"/><path stroke="#648799" d="m19 18-4 9m23-16-3 7m59 1-4 7m12 56-4 7m-67-9-4 9"/>',
   ear:'<path stroke-width="6" d="M22 69Q13 17 59 17q47 0 39 52"/><path fill="#789898" d="M19 53H35v35H24Q5 78 19 53Zm82 0H85v35h11q19-10 5-35Z"/><path d="M28 55v32m65-32v32M30 88q0 26 30 15"/>',
   dice:'<path fill="#f7eacb" d="m23 35 37-18 36 20-1 45-35 20-37-21Z"/><path d="m23 35 37 20 36-18M60 55v47"/><g fill="#b94332" stroke="none">'+[[60,35],[34,55],[45,80],[70,63],[84,56],[70,85],[84,77]].map(([x,y])=>'<circle cx="'+x+'" cy="'+y+'" r="4"/>').join('')+'</g>',
   post:'<path fill="#f6eac9" d="M13 31h94v59H13Z"/><path d="M15 89 53 55m16 2 36 32M13 31l47 36 47-36"/><circle fill="#b84837" cx="60" cy="65" r="9"/>'
 };
 const scenes = [
  ['toast','friend','',''],
  ['note','friend','九月十一日',''],
  ['camera','note','','那十四分钟'],
  ['toast','friend','',''],
  ['post','sprout','','那盆绿植'],
  ['camera','rain','','马孔多在下雨'],
  ['toast','friend','',''],
  ['rain','note','平安夜',''],
  ['dice','post','真心话',''],
  ['note','post','',''],
  ['toast','friend','',''],
  ['ear','note','',''],
  ['camera','boat','','后来忙着笑了。']
 ];
 const art = motif => drawings[motif] ?
   '<svg viewBox="0 0 120 120" stroke="#55483d" stroke-width="2.3" stroke-linejoin="round" stroke-linecap="round" fill="none" aria-hidden="true">'+drawings[motif]+'</svg>' : '';
 function sketch(el,motif) {
   el.dataset.motif=motif;
   el.classList.toggle('ink', !!drawings[motif]);
   el.innerHTML=art(motif);
 }
 titles.forEach((heading,i)=>{
   const el=document.createElement('i');
   el.className='mobile-sketch margin-art';
   el.setAttribute('aria-hidden','true');
   sketch(el,['note','camera','friend','sprout','rain','ear','card','dice','post','toast','note','boat'][i]);
   heading.prepend(el);
 });
 const phases = [0,...titles].map((el,i)=>({el,chapter:i,drawing:scenes[i]}));
 const line = [...root.querySelectorAll('.memory-text p')].find(p=>p.textContent.includes('ep3探险'));
 if(line) {
   phases.splice(7,0,{el:line,chapter:6,drawing:['sign','boat','找到了村庄','第一百天']});
   const print=document.createElement('i');
   print.className='mobile-sketch margin-art river-pair';
   print.setAttribute('aria-hidden','true');
   sketch(print,'boat');
   line.closest('blockquote').after(print);
 }
 phases.push(
    {el:$('line-304'),chapter:6,drawing:['snow','ear','一把雪','']},
    {el:$('line-440'),chapter:7,drawing:['snow','card','十二月二十五日','在浏览器里下雪']},
    {el:$('line-462'),chapter:7,drawing:['rain','note','','眼泪会挡住字']}
 );
 phases.sort((a,b)=>!a.el?-1:!b.el?1:(a.el.compareDocumentPosition(b.el)&4?-1:1));
 function paint(el,motif,caption) {
   el.replaceChildren();
   el.dataset.motif=motif;
   const pic=document.createElement('i');
   pic.className='margin-art';
   sketch(pic,motif);
   el.append(pic);
   if(caption) {
     const label=document.createElement('span');
     label.textContent=caption;
     el.append(label);
   }
   if (!matchMedia('(prefers-reduced-motion: reduce)').matches) el.animate([{opacity:0,translate:'0 16px'},{opacity:1,translate:'0 0'}],{duration:500});
 }
 const audio=document.querySelector('.music audio');
 $('listen').onclick=()=>audio.paused?audio.play().catch(()=>document.querySelector('.music').open=true):audio.pause();
 for(const event of ['play','pause','ended']) audio.addEventListener(event,()=>{$('listen').querySelector('b').textContent=audio.paused?'▷　播放':'Ⅱ　暂停'});
 let current=-1;
 function refresh() {
   root.classList.toggle('in-book', $('book').getBoundingClientRect().top <= 75);
   const focus=Math.max(166,innerHeight*.36);
   const points=phases.map(({el})=>el?el.getBoundingClientRect().top:-scrollY);
   let idx=0;
   points.forEach((top,i)=>{ if(top<=focus)idx=i; });
   const fraction=(focus-points[idx])/Math.max(1,(points[idx+1]??$('prose').getBoundingClientRect().bottom)-points[idx]);
   root.style.setProperty('--shift', (0.5-Math.min(1,fraction))*Math.min(148,innerHeight*.19)+'px');
   if(idx===current)return;
   current=idx;
   const {chapter:at,drawing:[a,b,c,d]}=phases[idx];
   $('chapter-name').textContent=at?titles[at-1].lastChild.textContent:'序';
   links.forEach((link,i)=>i===at-1?link.setAttribute('aria-current','location'):link.removeAttribute('aria-current'));
   paint($('left'),a,c);
   paint($('right'),b,d);
 }
 window.addEventListener('scroll',refresh,{passive:true});
 window.addEventListener('resize',refresh);
 refresh();
 $('look').onclick=()=>{
   const hidden=root.classList.toggle('quiet');
   $('look').textContent=hidden?'显示插画':'收起插画';
 };
 function menu(open) {
   $('chapters').hidden = !open;
   $('chapters-button').setAttribute('aria-expanded',String(open));
 }
 document.addEventListener('click',e => menu($('chapters-button').contains(e.target) && $('chapters').hidden));
 const panel=$('font-panel'), range=$('font-range');
 function fontPanel(open) {
   panel.hidden=!open;
   $('type').setAttribute('aria-expanded', String(open));
 }
 $('type').onclick=()=>fontPanel(panel.hidden);
 document.addEventListener('click',event=>{
   if(!panel.contains(event.target) && !$('type').contains(event.target)) fontPanel(false);
 });
 document.addEventListener('keydown',event=>{
   if(event.key==='Escape' && !panel.hidden) {
     fontPanel(false);
     $('type').focus();
   }
 });
 function setSize(value,save=true) {
   // Keep the passage under the reader's eyes in place during reflow.
   const point=innerHeight*.45;
   const anchor=save && $('prose').getBoundingClientRect().top<point &&
     [...$('prose').children].find(el=>el.getBoundingClientRect().bottom>=point);
   const top=anchor && anchor.getBoundingClientRect().top;
   if(value && value>=14 && value<=30) root.style.setProperty('--size',value+'px');
   else root.style.removeProperty('--size');
   const size=parseInt(getComputedStyle(root).getPropertyValue('--size'),10);
   range.value=size;
   $('font-value').textContent=size+' px';
   $('type').textContent='字号 '+size;
   $('smaller').disabled=size<=14;
   $('larger').disabled=size>=30;
   if(anchor) window.scrollBy({top:anchor.getBoundingClientRect().top-top,behavior:'instant'});
   if(save) {
     try {
       if(value) localStorage.setItem('reader:memory-size',size);
       else localStorage.removeItem('reader:memory-size');
     } catch {}
   }
   refresh();
 }
 let savedSize;
 try { savedSize=Number(localStorage.getItem('reader:memory-size')); } catch {}
 setSize(savedSize,false);
 matchMedia('(max-width:560px)').addEventListener('change',()=>{
   if(!root.style.getPropertyValue('--size')) setSize(null,false);
 });
 range.oninput=()=>setSize(range.valueAsNumber);
 $('smaller').onclick=()=>setSize(range.valueAsNumber-1);
 $('larger').onclick=()=>setSize(range.valueAsNumber+1);
 $('font-reset').onclick=()=>setSize(null);
 function expand(active) {
   if(!active && $('card').classList.contains('expanded')) pauseCard();
   $('card').classList.toggle('expanded',active);
   $('expand').textContent=active?'回到正文':'放大贺卡';
   $('expand').setAttribute('aria-expanded',String(active));
 }
 $('expand').onclick=()=>expand(!$('card').classList.contains('expanded'));
 document.addEventListener('keydown',e=>{
   if(e.key==='Escape'){ menu(false);expand(false) }
 });
 const frame=$('christmas');
 let interrupted;
 function pauseCard() { frame.contentWindow?.postMessage('pause-card','*'); }
 audio.addEventListener('play',()=>{
   interrupted=null;
   pauseCard();
 });
 window.addEventListener('pagehide',()=>{ interrupted=null; pauseCard(); });
 window.addEventListener('message',e=>{
   if(e.source!==frame.contentWindow) return;
   if(e.data==='card-playing' && !audio.paused) {
     interrupted=audio.src;
     audio.pause();
   } else if(e.data==='card-paused' && interrupted) {
     const resume=audio.src===interrupted;
     interrupted=null;
     if(resume && audio.paused) audio.play().catch(()=>{});
   } else if(e.data==='close-card') expand(false);
 });
 new IntersectionObserver(([entry])=>{
   if(!entry.isIntersecting) pauseCard();
 }).observe(frame);
 const watch=new IntersectionObserver(entries=>{
   if (!entries[0].isIntersecting) return;
   watch.disconnect();
   frame.src=root.dataset.memory+'card.html';
 },{rootMargin:'700px'});
 watch.observe(frame);
})();
