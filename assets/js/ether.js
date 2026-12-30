// The audio graph and optional solar calibration belong to this tab, like RiverAudio.
const Ether = (() => {
  let sound, station;
  const hours = {auto:'跟随时间',day:'白昼',sunset:'黄昏',blue:'蓝调',night:'深夜'};
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  function phase(now) {
    if (readerEffects.hour !== 'auto') return readerEffects.hour;
    const minute = now.getHours()*60 + now.getMinutes();
    if (!station) return minute<300 || minute>=1170 ? 'night' : minute<360 || minute>=1110 ? 'blue' :
      minute<420 || minute>=1020 ? 'sunset' : 'day';
    // Approximate solar altitude from day, longitude and equation of time.
    const rad = Math.PI/180;
    const day = (Date.UTC(now.getFullYear(),now.getMonth(),now.getDate())-Date.UTC(now.getFullYear(),0,0))/86400000;
    const b = 360*(day-81)/364*rad;
    const offset = 9.87*Math.sin(2*b)-7.53*Math.cos(b)-1.5*Math.sin(b);
    const angle = (minute + now.getTimezoneOffset()+station.longitude*4+offset-720)*rad/4;
    const declination = 23.44*rad*Math.sin((day-81)*360/365*rad);
    const lat = station.latitude*rad;
    const altitude = Math.asin(Math.sin(lat)*Math.sin(declination)+Math.cos(lat)*Math.cos(declination)*Math.cos(angle))/rad;
    return altitude < -8 ? 'night' : altitude < -1 ? 'blue' : altitude < 9 ? 'sunset' : 'day';
  }
  async function rainSound(enable) {
    if (!enable) {
      const prior = sound;
      sound = null;
      if (prior) await prior.close();
      return;
    }
    if (sound) return;
    const context = new AudioContext();
    sound = context;
    try {
      const noise = context.createBuffer(2,context.sampleRate*5,context.sampleRate);
      for(let channel=0;channel<2;channel++) {
        const samples = noise.getChannelData(channel);
        let low=0;
        for(let i=0;i<samples.length;i++){
          const random=Math.random()*2-1;
          low=.965*low+.035*random;
          samples[i]=low+.055*random;
        }
      }
      const source=context.createBufferSource(), gain=context.createGain();
      source.buffer=noise;
      source.loop=true;
      gain.gain.value=0;
      gain.gain.linearRampToValueAtTime(.42,context.currentTime+.7);
      source.connect(gain).connect(context.destination);
      source.start();
      await context.resume();
    } catch (error) {
      if(sound===context) await rainSound(false);
      throw error;
    }
  }
  function pane(host,{on,cleanup,observe}) {
    const canvas=document.createElement('canvas');
    canvas.className='window-rain';
    canvas.setAttribute('aria-hidden','true');
    const ctx=canvas.getContext('2d');
    if(!ctx)return;
    const drops=Array.from({length:190},()=>[Math.random(),Math.random(),Math.random(),Math.random()*6]);
    let frame,visible=false,last=0,t=0;
    function render(now) {
      if(!motion.matches) frame=requestAnimationFrame(render);
      if(last && now-last<45)return;
      if(last)t+=Math.min(now-last,120)/1000;
      last=now;
      const {width:w,height:h}=canvas;
      ctx.clearRect(0,0,w,h);
      for(const [u,v,z,p] of drops){
        const y=((v*h+t*(z>.76 ? z*42 : 0))%(h+90))-35;
        const x=u*w+Math.sin(y/28+p)*z*1.6;
        const radius=.6+z*z*3;
        ctx.beginPath();
        ctx.ellipse(x,y,radius,radius*(z>.76?1.8:1.2),.09,0,Math.PI*2);
        ctx.fillStyle='rgba(24,48,56,.19)';
        ctx.fill();
        ctx.beginPath();
        ctx.arc(x,y+radius*.43,radius*.72,.22,2.55);
        ctx.strokeStyle='rgba(255,255,244,.68)';
        ctx.stroke();
        if(z>.76){
          ctx.beginPath();ctx.moveTo(x,y-radius);
          ctx.lineTo(x+1,y-45*z);ctx.strokeStyle='#e3f5ff33';ctx.stroke();
        }
      }
    }
    function update(){
      cancelAnimationFrame(frame);
      last=0;
      if(!readerEffects.rain) { canvas.remove(); return; }
      if(!canvas.isConnected)host.append(canvas);
      if(!visible || document.hidden)return;
      canvas.width=Math.min(1800,host.clientWidth);
      canvas.height=Math.min(1200,host.clientHeight);
      render(performance.now());
    }
    observe(([entry])=>{visible=entry.isIntersecting;update()}).observe(host);
    on(window,'resize',update);
    on(document,'visibilitychange',update);
    on(motion,'change',update);
    on(document,'effectschange',update);
    cleanup(()=>{cancelAnimationFrame(frame);canvas.remove()});
    update();
  }
  function lighting(scope) {
    const {on,interval,cleanup}=scope;
    const root=document.documentElement;
    const hero=document.querySelector('.overture');
    const panel=document.querySelector('.theatre');
    const calibrate=panel.querySelector('.sun-sync');
    const report=panel.querySelector('p');
    const local=document.querySelector('[data-hour]');
    const rain=document.querySelector('[data-weather]');
    const listen=panel.querySelector('[data-rain-sound]');
    const status=document.querySelector('.ether-status') || report;
    const change=(key,value)=>{
      const input=panel.querySelector('[data-effect='+key+']');
      if(input.tagName==='SELECT')input.value=value;
      else input.checked=value;
      input.dispatchEvent(new Event('change'));
    };
    function paint(){
      const current=phase(new Date());
      if(root.dataset.light && root.dataset.light !== current && !motion.matches){
        const surface=hero || document.querySelector('#meadow');
        const old=getComputedStyle(surface,'::after').backgroundImage;
        const tint=document.createElement('div');
        tint.className='last-light';
        tint.style.backgroundImage=old;
        surface.append(tint);
        tint.animate([{opacity:1},{opacity:0}],{duration:800}).finished.then(()=>tint.remove());
      }
      root.dataset.light=current;
      root.classList.toggle('rainy',readerEffects.rain);
      if(!readerEffects.rain && sound)rainSound(false);
      listen.textContent=sound?'关闭雨声':'开启雨声';
      listen.setAttribute('aria-pressed',!!sound);
      if(local)local.textContent=readerEffects.hour==='auto'?'自动 · '+hours[current]:hours[current];
      if(rain){
        rain.textContent=sound?'停雨':readerEffects.rain?'听雨':'下雨';
        rain.setAttribute('aria-pressed',!!sound);
      }
    }
    async function toggle(button) {
      button.disabled=true;
      try {
        if(!readerEffects.rain) change('rain',true);
        else if(sound && button===rain) { change('rain',false);status.textContent='';return; }
        await rainSound(!sound);
        status.textContent=sound?'雨声已开启':'雨声已关闭';
      } catch {status.textContent='无法开启声音，点按重试。'}
      finally {button.disabled=false;paint()}
    }
    on(listen,'click',()=>toggle(listen));
    on(rain,'click',()=>toggle(rain));
    on(local,'click',()=>{
      const keys=Object.keys(hours);
      change('hour',keys[(keys.indexOf(readerEffects.hour)+1)%keys.length]);
    });
    let disposed=false;
    cleanup(()=>{disposed=true;});
    on(calibrate,'click',()=>{
      if(!navigator.geolocation){report.textContent='无法定位，仍按设备时间计算。';return;}
      calibrate.disabled=true;
      report.textContent='正在校准日落时间…';
      navigator.geolocation.getCurrentPosition(({coords})=>{
        if(disposed)return;
        station={latitude:coords.latitude,longitude:coords.longitude};
        change('hour','auto');
        report.textContent='已按当地太阳高度校准，坐标不上传、不保存。';
        calibrate.disabled=false;
      },()=>{
        calibrate.disabled=false;
        report.textContent='定位未完成，保留当前光线。可手动选择黄昏或蓝调。';
      },{timeout:9000,maximumAge:3600000});
    });
    on(document,'effectschange',paint);
    interval(paint,60000);
    paint();
    pane(hero || document.getElementById('meadow'),scope);
  }

  function reel({on,interval,cleanup}) {
    const data=document.querySelector('.reel-data');
    if(!data)return;
    const page=document.querySelector('.ether');
    const box=page || document.querySelector('.cinema-line');
    const hold=box.querySelector('[data-hold]');
    const text=box.querySelector(page?'.recollection':'a');
    const entries=JSON.parse(data.textContent).filter(x=>x.url && x.text);
    let index=0,paused=motion.matches,elapsed=0;
    const length=entries.length*(page?2:1);
    if(!length){text.textContent='暂时没有摘录，去翻翻旧文。';text.href='/archive/';hold.disabled=true;box.hidden=false;return}
    function sync(){
      if(!page)box.hidden=!readerEffects.cinema;
      hold.textContent=page?(paused?'继续':'停留'):(paused?'▷':'Ⅱ');
      hold.setAttribute('aria-label',paused?'继续字幕':'暂停字幕');
      hold.setAttribute('aria-pressed',paused);
    }
    function show(step){
      elapsed=0;
      index=(index+step+length)%length;
      const entry=entries[page?Math.floor(index/2):index];
      const thought=page && index%2===0;
      text.textContent=thought ? entry.thought.replace(/。(?=.)/g,'。\n') : entry.text;
      text.href=entry.url+'#'+entry.anchor;
      text.title='读原文 · '+entry.title;
      if(page){
        page.querySelector('[data-frame]').textContent=String(index+1).padStart(2,'0')+'　/　'+String(length).padStart(2,'0')+(thought?'　　　独白':'　　　摘录');
        const link=page.querySelector('.origin');
        link.href=text.href;
        link.textContent=(thought?'想起了　':'出自　')+entry.title+' ↗';
        text.dispatchEvent(new Event('revealphrase',{bubbles:true}));
      }
      if(!motion.matches)text.animate([{opacity:.18,filter:'blur(3px)'},{opacity:1,filter:'none'}],{duration:230});
    }
    on(hold,'click',()=>{paused=!paused;sync()});
    on(document,'effectschange',sync);
    on(motion,'change',()=>{paused=motion.matches;sync()});
    on(box.querySelector('[data-back-line]'),'click',()=>show(-1));
    on(box.querySelector('[data-forward-line]'),'click',()=>show(1));
    if(page) {
      const player=window.RiverAudio;
      const music=page.querySelector('[data-song]');
      if(!player){ music.disabled=true;music.textContent='暂无音乐'; }
      else {
        const label=()=>{
          music.textContent=player.audio.error?'重试播放':player.audio.paused?'播放音乐':'暂停音乐';
          music.setAttribute('aria-pressed',!player.audio.paused);
          music.title=player.tracks[player.index]?.title || '';
        };
        on(music,'click',()=>player.control('play').click());
        for(const key of ['play','pause','error','loadedmetadata'])on(player.audio,key,label);
        label();
      }
      on(document,'keydown',e=>{
        if(e.altKey||e.ctrlKey||e.metaKey||document.querySelector('dialog[open],.search-overlay:not([hidden])'))return;
        if(e.key==='ArrowLeft'||e.key==='ArrowRight')show(e.key==='ArrowLeft'?-1:1);
        if(e.key==='Escape') page.querySelector('.ether-top a').click();
      });
    }
    sync();
    show(0);
    interval(()=>{
      if(document.hidden || paused || box.hidden || document.querySelector('dialog[open]') ||
        text.matches(':hover,:focus') || box.getBoundingClientRect().bottom<=0)return;
      elapsed++;
      if(elapsed>=Math.max(7,Math.ceil(text.textContent.length/5)))show(1);
    },1000);
  }

  function read({on,cleanup}) {
    const enter=document.querySelector('.sink');
    if(!enter)return;
    const exit=document.querySelector('.surface');
    const prose=document.querySelector('#post-content,#prose');
    let idle;
    function awake(){
      clearTimeout(idle);
      exit.classList.remove('sleep');
      idle=setTimeout(()=>exit.classList.add('sleep'),2400);
    }
    function switchMode(enabled){
      const mark=Shelf.capture();
      document.body.classList.remove('deep-read');
      document.body.classList.toggle('immersed',enabled);
      exit.hidden=!enabled;
      if(enabled){
        document.dispatchEvent(new Event('immersestart'));
        prose.tabIndex=-1;
        prose.focus({preventScroll:true});
        awake();
      }else{
        clearTimeout(idle);
        enter.focus({preventScroll:true});
      }
      if(mark)Shelf.restore(mark);
      else (enabled?prose:enter).scrollIntoView({behavior:'instant',block:'start'});
    }
    on(enter,'click',()=>switchMode(true));
    on(exit,'click',()=>switchMode(false));
    on(document,'pointermove',()=>{if(!exit.hidden)awake()});
    on(document,'pointerdown',()=>{if(!exit.hidden)awake()});
    on(document,'keydown',e=>{
      if(document.querySelector('dialog[open]') || e.target.closest('input,textarea,select,[contenteditable]'))return;
      if(e.key==='Escape'&&!exit.hidden)switchMode(false);
      else if(e.key.toLowerCase()==='i'&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey)switchMode(exit.hidden);
    });
    cleanup(()=>{clearTimeout(idle);document.body.classList.remove('immersed')});
  }
  return scope=>{lighting(scope);reel(scope);read(scope)};
})();
Journal.page(Ether);
