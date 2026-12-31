Journal.page(({on,observe,cleanup})=>{
  const deck=document.querySelector('.turntable');
  if (!deck) return;
  const find=selector=>deck.querySelector(selector);
  const player=window.RiverAudio;
  const title=find('[data-song-name]'), status=find('[data-spin-status]');
  const error=find('[data-spin-error]');
  if (!player?.tracks.length) {
    title.textContent='暂时没有曲目';
    status.textContent='NO DISC';
    for(const control of deck.querySelectorAll('button,input')) control.disabled=true;
    return;
  }
  const {audio,tracks}=player;
  const lid=find('[data-lid]'), play=find('[data-spin="play"]');
  const seek=find('[data-disc-seek]'), volume=find('[data-disc-volume]');
  const like=find('[data-disc-like]'), filter=find('[data-disc-filter]');
  const list=find('ol'), counter=find('[data-counter-time]');
  const digits=n=>String(n).padStart(2,'0');
  const clock=t=>digits(Math.floor(t/60))+':'+digits(Math.floor(t%60));
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  let view='disc', open=false, localFilter=player.favoritesOnly, active=false;
  const choices=tracks.map((track,i)=>{
    const row=document.createElement('li');
    const button=document.createElement('button');
    const number=document.createElement('b');
    number.textContent='[CD '+digits(i+1)+']';
    button.append(number,track.title);
    button.setAttribute('aria-label','播放或暂停 '+track.title);
    on(button,'click',()=>{
      setLid(false);
      track.button.click();
    });
    row.append(button);
    list.append(row);
    return button;
  });
  function selection(){
    const liked=player.liked(player.index);
    like.textContent=liked?'♥':'♡';
    like.setAttribute('aria-pressed',liked);
    like.setAttribute('aria-label',liked?'取消收藏当前歌曲':'收藏当前歌曲');
    const total=tracks.filter((_,i)=>player.liked(i)).length;
    filter.textContent=(localFilter?'全部曲目':'只看收藏')+' ('+(localFilter?tracks.length:total)+')';
    filter.setAttribute('aria-pressed',localFilter);
    find('.disc-empty').hidden=!localFilter || total>0;
    choices.forEach((button,i)=>{
      button.parentElement.hidden=localFilter && !player.liked(i);
      button.setAttribute('aria-current',player.index===i);
      button.classList.toggle('loved',player.liked(i));
    });
  }
  on(like,'click',()=>player.toggleFavorite(player.index));
  on(filter,'click',()=>{
    localFilter=!localFilter;
    player.filter(localFilter);
    selection();
  });
  on(audio,'favorites',()=>{
    if(player.favoritesOnly || tracks.some((_,i)=>player.liked(i))) localFilter=player.favoritesOnly;
    selection();
  });
  function timeline(){
    const available=Number.isFinite(audio.duration) && audio.duration>0;
    seek.disabled=!available || open || !!audio.error;
    seek.max=available ? audio.duration : 0;
    seek.value=audio.currentTime;
    counter.textContent=clock(audio.currentTime)+' / '+(available?clock(audio.duration):'--:--');
    seek.setAttribute('aria-valuetext',counter.textContent);
    seek.style.setProperty('--fill',available?audio.currentTime/audio.duration*100+'%':'0%');
  }
  function level(){
    volume.value=audio.muted?0:audio.volume;
    find('.disc-level output').textContent=Math.round(volume.value*100)+'%';
    volume.style.setProperty('--fill',Math.round(volume.value*100)+'%');
  }
  on(seek,'input',()=>{audio.currentTime=Number(seek.value);timeline()});
  on(volume,'input',()=>{audio.muted=false;audio.volume=Number(volume.value);level()});
  for(const type of ['timeupdate','durationchange','loadedmetadata','seeked']) on(audio,type,timeline);
  on(audio,'volumechange',()=>{ level(); if(!active)paint(); });

  // Playback-time visualization. The persistent audio element never changes outputs.
  const canvas=find('canvas'), ctx=canvas.getContext('2d');
  if (!ctx) find('[data-view=waves]').disabled=true;
  let frame=0, visible=false, previous=0;
  function draw(now){
    if(active && visible && !motion.matches && !document.hidden) frame=requestAnimationFrame(draw);
    if (now && now-previous<40) return;
    previous=now;
    const t=audio.currentTime;
    ctx.clearRect(0,0,960,386);
    for(let i=0;i<14;i++){
      ctx.beginPath();
      for(let x=0;x<=960;x+=3){
        const v=x/960;
        const curve=Math.sin(v*15+i*.24+t*2.4)*.67+Math.cos(v*27-i*.15-t*1.4)*.33;
        const y=193+(i-7)*5+Math.sin(Math.PI*v)*curve*(32+Number(volume.value)*120);
        ctx.lineTo(x,y);
      }
      ctx.strokeStyle='hsla('+(80+i*6)+',50%,76%,'+(.75-.036*i)+')';
      ctx.lineWidth=2;
      ctx.stroke();
    }
  }
  function paint(){
    cancelAnimationFrame(frame);
    if(view==='waves' && ctx) draw(0);
  }
  observe(([entry])=>{visible=entry.isIntersecting;paint()}).observe(canvas);
  on(document,'visibilitychange',paint);
  on(motion,'change',paint);
  cleanup(()=>cancelAnimationFrame(frame));
  function display(value){
    view=value;
    for(const button of deck.querySelectorAll('[data-view]'))button.setAttribute('aria-pressed',button.dataset.view===value);
    for(const face of deck.querySelectorAll('[data-face]')) face.hidden=face.dataset.face!==value;
    paint();
  }
  for(const button of deck.querySelectorAll('[data-view]'))on(button,'click',()=>display(button.dataset.view));
  function setLid(value){
    open=value;
    if(open){audio.pause();display('disc')}
    deck.classList.toggle('lid-open',open);
    lid.setAttribute('aria-pressed',open);
    lid.setAttribute('aria-label',open?'合上唱机盖':'打开唱机盖');
    lid.textContent=open?'▾ CLOSE LID':'▴ OPEN LID';
    for(const button of deck.querySelectorAll('[data-view]')) button.disabled=open || (!ctx && button.dataset.view==='waves');
    sync();
  }
  on(lid,'click',()=>setLid(!open));
  for(const button of deck.querySelectorAll('[data-spin]'))on(button,'click',()=>{
    const action=button.dataset.spin;
    if(action==='stop'){
      audio.pause();
      if(audio.readyState)audio.currentTime=0;
      timeline();sync();return;
    }
    if(open)setLid(false);
    if(action==='play' && audio.error){audio.load();player.selectTrack(player.index,true)}
    else player.control(action).click();
  });
  function sync(){
    const failed=!!audio.error;
    const running=!audio.paused && !audio.ended && !failed;
    if(running && open){setLid(false);return}
    const waiting=running && (audio.readyState<3 || audio.seeking);
    active=running && !waiting;
    deck.classList.toggle('spinning',active);
    title.textContent=tracks[player.index].title;
    find('[data-disc-number]').textContent='Riverbend · Track '+digits(player.index+1);
    find('.laser-disc i').textContent='RB　/　'+digits(player.index+1);
    status.textContent=failed?'ERROR':open?'LID OPEN':waiting?'LOADING':active?'PLAYING':audio.currentTime?'PAUSED':'READY';
    play.textContent=failed?'↻ RETRY':running?'Ⅱ PAUSE':'▶ PLAY';
    play.setAttribute('aria-label',failed?'重试':running?'暂停':'播放');
    play.setAttribute('aria-pressed',running);
    play.setAttribute('aria-busy',waiting);
    error.textContent=failed?'这首歌未能载入，请重试或切换曲目。':'';
    selection();timeline();paint();
  }
  for(const event of ['play','pause','playing','seeking','seeked','waiting','trackchange','ended','error','canplay'])on(audio,event,sync);
  on(audio,'storagefailure',()=>{error.textContent='浏览器无法保存收藏，偏好仅在本次浏览中生效。'});
  level();
  sync();
});
