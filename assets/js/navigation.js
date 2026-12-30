// The header and its audio element live for the lifetime of this tab.
const Journal = (() => {
  const initializers = [];
  let scope = makeScope(), pending, path = location.pathname + location.search;
  function makeScope() {
    const controller = new AbortController();
    const {signal} = controller;
    const cleanup = fn => signal.addEventListener('abort',fn,{once:true});
    const on = (el,type,fn,opts) => el?.addEventListener(type,fn,{...opts,signal});
    function observe(callback,options) {
      const observer = new IntersectionObserver(callback,options);
      cleanup(()=>observer.disconnect());
      return observer;
    }
    function interval(fn,ms) {
      const id = setInterval(fn,ms);
      cleanup(()=>clearInterval(id));
    }
    function ready(fn) {
      if(document.readyState !== 'complete') on(window,'load',fn,{once:true});
      else requestAnimationFrame(()=>{ if(!signal.aborted) fn(); });
    }
    return {on,cleanup,interval,observe,ready,dispose:()=>controller.abort()};
  }
  function page(init) {
    initializers.push(init);
    init(scope);
  }
  const positions = new Map();
  let key = history.state?.visit || Date.now();
  history.replaceState({...history.state, visit:key},'');
  history.scrollRestoration = 'manual';
  function fragment(hash){
    let target=hash.slice(1);
    try { target=decodeURIComponent(target); } catch {}
    return document.getElementById(target);
  }
  function position(hash){
    fragment(hash)?.scrollIntoView({behavior:'instant'});
  }
  const metadata='meta[name="description"],meta[property^="og:"],meta[name^="twitter:"],link[rel="canonical"],script[type="application/ld+json"]';
  // Space follows a focused link without stealing typing, native selects or range keys.
  document.addEventListener('keydown',event=>{
    if(event.defaultPrevented || event.isComposing || event.altKey || event.ctrlKey || event.metaKey)return;
    const target=event.target;
    if(event.key===' ' && target.matches('a[href]') ||
       event.key==='Enter' && target.matches('input[type=checkbox]')){
      event.preventDefault();
      if(!event.repeat)target.click();
    }
  });
  async function visit(url,back,link) {
    pending?.abort();
    const request = pending = new AbortController();
    const status=document.querySelector('.site-notice');
    link?.setAttribute('aria-busy','true');
    status.textContent='';
    let replaced=false;
    try {
      const response = await fetch(url,{signal:request.signal});
      if(!response.ok) throw Error('unavailable');
      if(response.redirected || !response.headers.get('Content-Type')?.includes('text/html')) throw Error('full navigation');
      const html = await response.text();
      if(request.signal.aborted) return;
      const doc = new DOMParser().parseFromString(html,'text/html');
      const main = doc.getElementById('main-content');
      const wallpaper = doc.querySelector('.wallpaper');
      if(!main || !wallpaper || !doc.querySelector('script[src^="/assets/js/navigation.js"]')) throw Error('different layout');
      positions.set(key,scrollY);
      replaced=true;
      scope.dispose();
      scope = makeScope();
      key = back ? history.state?.visit ?? Date.now() : Date.now();
      if(!back) history.pushState({visit:key},'',url);
      path = location.pathname + location.search;
      document.title = doc.title;
      document.head.querySelectorAll(metadata).forEach(n=>n.remove());
      document.head.append(...doc.head.querySelectorAll(metadata));
      document.querySelectorAll('details[open]').forEach(n=>n.open=false);
      document.querySelector('.site-nav').classList.remove('open');
      document.querySelector('[data-nav-toggle]').setAttribute('aria-expanded','false');
      document.querySelectorAll('.site-nav a').forEach(a=>{
        const current = a.pathname === url.pathname;
        a.classList.toggle('active',current);
        if(current) a.setAttribute('aria-current','page');
        else a.removeAttribute('aria-current');
      });
      document.querySelector('#search-overlay').hidden = true;
      document.body.style.overflow = '';
      document.body.classList.remove('deep-read');
      document.querySelector('.wallpaper').replaceWith(wallpaper);
      document.getElementById('main-content').replaceWith(main);
      if (readerEffects.film && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        const flare = document.createElement('div');
        flare.className = 'film-change';
        flare.setAttribute('aria-hidden','true');
        document.body.append(flare);
        scope.cleanup(()=>flare.remove());
        flare.addEventListener('animationend',()=>flare.remove(),{once:true});
        setTimeout(()=>flare.remove(),720);
      }
      main.tabIndex = -1;
      main.focus({preventScroll:true});
      scrollTo({top:0,behavior:'instant'});
      for(const init of initializers) init(scope);
      window.RiverAudio?.enter(doc.querySelector('.music')?.dataset);
      if(back && positions.has(key)) scrollTo({top:positions.get(key),behavior:'instant'});
      else if(url.hash) position(url.hash);
    } catch(error) {
      if(!request.signal.aborted) {
        if(back) location.reload();
        else if(replaced || error.message==='different layout' || error.message==='full navigation') location.assign(url);
        else {
          status.textContent='暂时无法打开，请检查网络后重试。';
          link?.setAttribute('data-state','error');
          link?.focus({preventScroll:true});
        }
      }
    } finally {
      link?.removeAttribute('aria-busy');
    }
  }
  document.addEventListener('click',event=>{
    const a=event.target.closest('a[href]');
    if(!a || event.defaultPrevented || event.button || event.ctrlKey || event.shiftKey || event.altKey || event.metaKey ||
       a.hasAttribute('download') || a.target || a.relList.contains('external')) return;
    const url=new URL(a.getAttribute('href'),location.href);
    if(url.origin!==location.origin || !url.pathname.endsWith('/')) return;
    if(path===url.pathname+url.search){
      pending?.abort();
      if(url.hash && fragment(url.hash)) {
        event.preventDefault();
        if(url.hash!==location.hash){
          positions.set(key,scrollY);
          key=Date.now();
          history.pushState({visit:key},'',url);
        }
        position(url.hash);
      } else if(!url.hash && !location.hash) {
        event.preventDefault();
        scrollTo({top:0,behavior:'instant'});
        document.querySelector('.music').open=false;
        document.querySelector('.site-nav').classList.remove('open');
        document.querySelector('[data-nav-toggle]').setAttribute('aria-expanded','false');
      }
      return;
    }
    event.preventDefault();
    if(a.getAttribute('aria-busy')==='true')return;
    a.removeAttribute('data-state');
    visit(url,false,a);
  });
  window.addEventListener('popstate',()=>{
    pending?.abort();
    if(path!==location.pathname+location.search) visit(new URL(location.href),true);
    else {
      positions.set(key,scrollY);
      key=history.state?.visit;
      if(positions.has(key)) scrollTo({top:positions.get(key),behavior:'instant'});
      else if(location.hash) position(location.hash);
    }
  });
  return {page};
})();
