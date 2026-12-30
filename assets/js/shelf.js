let Shelf;
Journal.page(({on, cleanup, ready}) => {
Shelf = (() => {
  const prefix='reader:';
  function get(name){
    try { return localStorage.getItem(prefix+name); } catch { return null; }
  }
  function put(name,value){
    try {
      if(value==null) localStorage.removeItem(prefix+name);
      else localStorage.setItem(prefix+name,value);
      return true;
    } catch { return false; }
  }
  const old='/posts/2026/12/16/百年孤独/';
  for(const path of [old,encodeURI(old)]){
    for(const kind of ['progress:','saved:']){
      const key=kind+'/stories/riverbend/';
      const prior=get(kind+path);
      if(prior && (get(key)||put(key,prior))) put(kind+path,null);
    }
  }
  function position(path){
    let value;
    try { value=JSON.parse(get('progress:'+path)); } catch {}
    if(typeof value==='number') value={ratio:value,time:0};
    return value?.ratio>0 && value.ratio<1 ? value : {ratio:0};
  }
  const banner=document.querySelector('#returning');
  if(banner){
    const library=JSON.parse(document.querySelector('#library').textContent);
    function latest(){
      const item=library.map(book=>({...position(book.url),...book}))
        .filter(book=>book.ratio).sort((a,b)=>b.time-a.time)[0];
      banner.hidden=!item;
      if(!item) return;
      banner.querySelector('a').href=item.url+'#resume';
      banner.querySelector('strong').textContent=[item.title,item.chapter].filter(Boolean).join(' · ');
      banner.querySelector('progress').value=item.ratio;
      banner.querySelector('b').textContent='接着读 '+Math.round(item.ratio*100)+'% →';
    }
    latest();
    on(window,'pageshow',latest);
    on(window,'storage',latest);
  }
  let blocks=[],content;
  function focusLine(){return Math.max(164,innerHeight*.36)}
  function capture(){
    const y=focusLine();
    let lo=0,hi=blocks.length;
    while(lo<hi){
      const mid=(lo+hi)>>1;
      if(blocks[mid].getBoundingClientRect().bottom<y) lo=mid+1;
      else hi=mid;
    }
    const block=blocks[lo];
    if(!block || content.getBoundingClientRect().top>y) return null;
    const rect=block.getBoundingClientRect();
    return {anchor:block.id,offset:(y-rect.top)/Math.max(1,rect.height)};
  }
  function restore(mark){
    if(!mark) return;
    const el=mark.anchor && document.getElementById(mark.anchor);
    if(el && content.contains(el)){
      const rect=el.getBoundingClientRect();
      scrollBy({top:rect.top+rect.height*mark.offset-focusLine(),behavior:'instant'});
    }else if(mark.ratio){
      scrollTo({top:(scrollY+content.getBoundingClientRect().bottom-innerHeight+36)*mark.ratio,behavior:'instant'});
    }
  }
  function follow(post,text){
    content=text;
    blocks=[...text.querySelectorAll('p,h2,h3,pre,li:not(:has(p)),figure,blockquote:not(:has(p)),#card')].filter(el=>!el.closest('#card')||el.id==='card');
    blocks.forEach((el,i)=>{if(!el.id) el.id='passage-'+(i+1)});
    const path=post.dataset.entry;
    const resume=post.querySelector('.continue');
    const header=document.querySelector('.site-header');
    const headings=[...text.querySelectorAll('h2')];
    function chapterTitle(){
      const y=focusLine();
      const heading=headings.findLast(el=>el.getBoundingClientRect().top<=y);
      if(!heading) return post.hasAttribute('data-memory')?'序':'';
      const n=heading.querySelector('small')?.textContent;
      if(!n) return heading.textContent;
      return (n==='尾声'?n:'第'+n+'章')+' · '+heading.lastChild.textContent;
    }
    let previous=scrollY, savedMark, pending, resized;
    function remember(){
      const rect=text.getBoundingClientRect();
      const max=rect.height-innerHeight+160;
      if(max<160 || scrollY<90 || rect.top>focusLine())return;
      const key='progress:'+path;
      if(rect.bottom<=innerHeight+24){put(key,null);return}
      const ratio=Math.min(.99,Math.max(.01,(160-rect.top)/max));
      const mark={...capture(),ratio,chapter:chapterTitle(),time:Date.now()};
      put(key,JSON.stringify(mark));
    }
    function refresh(){
      savedMark=capture();
      const delta=scrollY-previous;
      if(Math.abs(delta)>10 || scrollY<100){
        document.body.classList.toggle('deep-read',scrollY>250 && delta>0 && !header.querySelector('details[open],.open,:focus-visible'));
        previous=scrollY;
      }
    }
    function resumeHere(){
      const mark=position(path);
      if(mark.ratio)restore(mark);
      resume.hidden=true;
      refresh();
    }
    resume.onclick=e=>{e.preventDefault();resumeHere()};
    if(location.hash==='#resume')ready(()=>{
      resumeHere();
      history.replaceState(history.state,'',location.pathname+location.search);
    });
    on(window,'resize',()=>{
      const mark=savedMark;
      cancelAnimationFrame(resized);
      resized=requestAnimationFrame(()=>{restore(mark);refresh()});
    });
    on(window,'scroll',()=>{
      if(!pending) pending=requestAnimationFrame(()=>{pending=0;refresh()});
    },{passive:true});
    cleanup(()=>{ remember(); cancelAnimationFrame(pending); cancelAnimationFrame(resized); });
    on(window,'pagehide',remember);
    on(document,'visibilitychange',()=>{if(document.hidden) remember()});
    on(header,'focusin',()=>document.body.classList.remove('deep-read'));
    refresh();
  }
  return {get,put,follow,position,capture,restore};
})();
});
