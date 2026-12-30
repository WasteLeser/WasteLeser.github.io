Journal.page(()=>{
  document.querySelectorAll('[data-album]').forEach(button=>button.onclick=event=>{
    event.stopPropagation();
    const player=document.querySelector('.music');
    player.open=true;
    const track=[...player.querySelectorAll('[data-track]')].find(t=>t.dataset.file===button.dataset.album);
    if(track && !track.classList.contains('is-current')) track.click();
    else if(track && player.querySelector('audio').paused) player.querySelector('[data-play]').click();
  });
});

// Sleep timer belongs to the audio element, even when the station is closed.
const sleepTimer = (() => {
  let timer, deadline=0, minutes=0;
  function check(){
    if(!deadline || Date.now()<deadline) return;
    reset(0);
    window.RiverAudio.audio.pause();
  }
  function reset(value){
    clearTimeout(timer);
    minutes=value;
    deadline=value ? Date.now()+value*60000 : 0;
    if(value) timer=setTimeout(check,value*60000);
  }
  document.addEventListener('visibilitychange',check);
  return {reset,check,get minutes(){return minutes},get deadline(){return deadline}};
})();

Journal.page(({on,interval})=>{
  const root=document.querySelector('.stereo');
  if(!root) return;
  const $=s=>root.querySelector(s);
  const player=window.RiverAudio;
  if(!player){
    $('[data-current]').textContent='曲库里还没有歌';
    root.querySelectorAll('button,input,select').forEach(el=>el.disabled=true);
    $('.play-status span').textContent='添加第一首歌后，就可以开始播放。';
    return;
  }
  const {audio,tracks,control,format}=player;
  const radio=root.id==='midnight';
  const lines=radio?JSON.parse($('#fragments').textContent):[];
  const output=$('output');
  const play=$('[data-command="play"]');
  const scrub=$('[data-scrub]');
  const volume=$('[data-level-knob]');
  const timer=$('[data-timer]');
  const like=$('[data-like]');
  let afterHours=false, prior=-1, showLiked=player.favoritesOnly;
  const live=$('.play-status span');
  const retry=$('[data-replay]');
  function playbackStatus(phase,text=''){
    const loading=phase==='loading', failed=phase==='error';
    root.dataset.state=phase;
    live.textContent=text;
    live.classList.toggle('is-waiting',loading);
    retry.hidden=!failed;
    if(scrub) scrub.disabled=!Number.isFinite(audio.duration) || failed;
    play.setAttribute('aria-busy',loading);
  }
  function failed(){
    playbackStatus('error','这首歌没能播放，请重试或切换歌曲。');
  }
  retry.onclick=()=>{
    play.focus();
    audio.load();
    player.selectTrack(player.index,true);
  };
  for(const event of ['waiting','loadstart','seeking','play']){
    on(audio,event,()=>{if(!audio.paused && audio.readyState<3)playbackStatus('loading','缓冲中…')});
  }
  for(const event of ['canplay','playing','pause','seeked']){
    on(audio,event,()=>{if(!audio.error) playbackStatus('ready')});
  }
  on(audio,'storagefailure',()=>playbackStatus('warning','无法写入浏览器，收藏只在本次浏览中有效。'));
  on(audio,'error',failed);
  for(const button of root.querySelectorAll('[data-command]')){
    button.onclick=()=>control(button.dataset.command).click();
  }
  function state(){
    const playing=!audio.paused && !audio.ended;
    root.classList.toggle('on-air',playing);
    play.textContent=radio?(playing?'暂停':afterHours?'收听':'日间试听'):(playing?'Ⅱ':'▶');
    play.setAttribute('aria-label',playing?'暂停':radio?play.textContent:'播放');
    play.setAttribute('aria-pressed',playing);
    if(radio){
      $('[data-onair]').textContent=playing?(afterHours?'正在播出':'正在试听'):afterHours?'夜间档':'日间重播';
    }else{
      $('[data-order]').textContent=player.mode;
      volume.value=audio.muted?0:audio.volume;
      output.textContent=Math.round(volume.value*100)+'%';
      $('[data-wheel-volume]').textContent='VOL '+output.textContent;
      $('.wheel').style.setProperty('--rotation',(volume.value*300-150)+'deg');
    }
  }
  function progress(){
    const total=Number.isFinite(audio.duration)?audio.duration:0;
    scrub.disabled=!total || !!audio.error;
    scrub.max=total;
    scrub.value=audio.currentTime;
    $('[data-elapsed]').textContent=format(audio.currentTime);
    $('[data-duration]').textContent=total?format(total):'00:00';
  }
  function favorites(){
    const total=tracks.filter((_,i)=>player.liked(i)).length;
    const only=showLiked;
    $('.empty-songs').hidden=!only || total>0;
    $('ol').hidden=only && total===0;
    const liked=player.liked(player.index);
    like.textContent=liked?'♥':'♡';
    like.setAttribute('aria-pressed',liked);
    $('[data-all]').setAttribute('aria-pressed',!only);
    $('[data-liked]').setAttribute('aria-pressed',only);
    $('[data-liked]').textContent='我喜欢的 ('+total+')';
    root.querySelectorAll('li').forEach((li,i)=>{
      li.hidden=only && !player.liked(i);
      li.firstChild.setAttribute('aria-current',i===player.index);
      li.firstChild.setAttribute('aria-label','播放或暂停 '+tracks[i].title);
      li.lastChild.textContent=player.liked(i)?'♥':'♡';
      li.lastChild.setAttribute('aria-pressed',player.liked(i));
    });
  }
  function update(){
    const i=player.index;
    const name=tracks[i].title;
    $('[data-current]').textContent=name;
    $('[data-current]').title=name;
    if(radio && i!==prior && lines.length){
      const line=lines[i%lines.length];
      $('blockquote').textContent=line.text;
      $('.source').textContent='读原文　'+line.title;
      $('.source').href=line.url+'#'+line.anchor;
    }else if(!radio){
      $('[data-number]').textContent=String(i+1).padStart(2,'0')+' / '+tracks.length;
      favorites();
      progress();
      const list=$('ol');
      const current=$('li [aria-current="true"]');
      if(current && !current.parentElement.hidden){
        const row=current.getBoundingClientRect();
        const bounds=list.getBoundingClientRect();
        if(row.top<bounds.top) list.scrollTop+=row.top-bounds.top;
        else if(row.bottom>bounds.bottom) list.scrollTop+=row.bottom-bounds.bottom;
      }
      $('[data-current]').classList.toggle('long-title',name.length>27);
    }
    prior=i;
    state();
  }
  const clock=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Shanghai',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
  function airTime(){
    const now=clock.format(new Date());
    $('time').textContent=now;
    afterHours=now<'05:00'||now>='23:00';
    sleepTimer.check();
    timer.value=sleepTimer.minutes;
    const left=Math.ceil((sleepTimer.deadline-Date.now())/60000);
    output.textContent=left>0?'将在 '+left+' 分钟后暂停，离开电台仍生效。':'';
    state();
  }
  if(radio){
    if(!lines.length){
      $('blockquote').textContent='今晚暂时没有摘录。';
      $('.source').hidden=true;
    }
    timer.onchange=()=>{sleepTimer.reset(Number(timer.value));airTime()};
    interval(airTime,10000);
    on(document,'visibilitychange',airTime);
    airTime();
  }else{
    tracks.forEach((track,i)=>{
      const row=document.createElement('li');
      const song=document.createElement('button');
      const number=document.createElement('small');
      number.textContent=String(i+1).padStart(2,'0');
      song.title=track.title;
      song.append(number,track.title);
      song.onclick=()=>track.button.click();
      const heart=document.createElement('button');
      heart.setAttribute('aria-label','喜欢 '+track.title);
      heart.onclick=()=>{
        player.toggleFavorite(i);
        if(row.hidden) $('[data-liked]').focus();
      };
      row.append(song,heart);
      $('ol').append(row);
    });
    $('[data-all]').onclick=()=>{showLiked=false;player.filter(false)};
    $('[data-liked]').onclick=()=>{showLiked=true;player.filter(true)};
    like.onclick=()=>player.toggleFavorite(player.index);
    scrub.oninput=()=>{audio.currentTime=Number(scrub.value)};
    volume.oninput=()=>{audio.volume=Number(volume.value);audio.muted=false};
    const wheel=$('.wheel');
    let angle,dragging=false;
    function direction(e){
      const r=wheel.getBoundingClientRect();
      return Math.atan2(e.clientY-r.y-r.height/2,e.clientX-r.x-r.width/2);
    }
    wheel.onpointerdown=e=>{
      dragging=false;
      angle=undefined;
      if(e.target===play || e.button!==0) return;
      e.target.setPointerCapture(e.pointerId);
      angle=direction(e);
    };
    wheel.onpointermove=e=>{
      if(angle===undefined || !e.buttons) return;
      const next=direction(e);
      const delta=Math.atan2(Math.sin(next-angle),Math.cos(next-angle));
      if(!dragging && Math.abs(delta)<.11) return;
      dragging=true;
      angle=next;
      audio.volume=Math.min(1,Math.max(0,audio.volume+delta/(2*Math.PI)));
      audio.muted=false;
    };
    wheel.onpointerup=wheel.onpointercancel=()=>{angle=undefined};
    on(wheel,'click',e=>{
      if(e.detail && dragging){e.stopPropagation(); dragging=false}
    },{capture:true});
    on(audio,'favorites',()=>{
      if(showLiked && !player.favoritesOnly && tracks.some((_,i)=>player.liked(i))){
        showLiked=false;
      }
      favorites();
    });
    for(const ev of ['loadedmetadata','durationchange','timeupdate']) on(audio,ev,progress);
    if(navigator.getBattery) navigator.getBattery().then(b=>{
      const meter=$('[data-battery]');
      const battery=()=>{meter.style.setProperty('--charge',Math.round(b.level*100)+'%'); meter.title=Math.round(b.level*100)+'%'};
      on(b,'levelchange',battery);
      battery();
    }).catch(()=>{});
  }
  on(audio,'trackchange',update);
  for(const ev of ['play','pause','ended','volumechange','modechange'])on(audio,ev,state);
  update();
  if(audio.error) failed();
  else if(!audio.paused && audio.readyState<3) playbackStatus('loading','缓冲中…');
});
