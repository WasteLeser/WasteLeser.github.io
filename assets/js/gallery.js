Journal.page(({on, cleanup}) => {
  if (!document.querySelector('.lightbox')) return;
  const box = document.querySelector('.lightbox');
  const image = box.querySelector('img');
  const strip = document.querySelector('.filmstrip');
  const frames = [...document.querySelectorAll('.filmstrip a')];
  const status = box.querySelector('output');
  const caption = box.querySelector('.film-nav span');
  let current = 0, request = 0;
  async function expose(index) {
    const id = ++request;
    current = (index+frames.length)%frames.length;
    const link = frames[current];
    image.hidden = true;
    image.classList.remove('exposed');
    image.alt = link.querySelector('img').alt;
    caption.textContent = (current+1)+' / '+frames.length+'　'+image.alt;
    status.textContent = '正在显影…';
    image.src = link.href;
    try {
      await image.decode();
      if (request !== id) return;
      status.textContent = '';
      image.hidden = false;
      void image.offsetWidth;
      image.classList.add('exposed');
    } catch {
      if (request === id) status.textContent = '这张底片未能载入，请切换后重试。';
    }
  }
  for (const [index,link] of frames.entries()) on(link,'click',event=>{
    if (!box.showModal || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    box.showModal();
    expose(index);
  });
  for (const button of box.querySelectorAll('[data-step]')) {
    button.disabled = frames.length < 2;
    on(button,'click',()=>expose(current + Number(button.dataset.step)));
  }
  on(box,'keydown',event=>{
    if (event.key === 'ArrowLeft') expose(current-1);
    if (event.key === 'ArrowRight') expose(current+1);
  });
  on(box,'close',()=>{request++;});
  on(box,'click',event=>{ if(event.target === box) box.close(); });

  const audio = document.querySelector('.music audio');
  const videos = strip.querySelectorAll('video');
  cleanup(()=>{stopVideo(); if(resume) audio?.play().catch(()=>{});});
  let active;
  let resume = false;
  function stopVideo() {
    const old = active;
    active = null;
    old?.pause();
  }
  on(audio,'play', () => { resume = false; stopVideo(); });
  on(window,'pagehide', () => { resume = false; stopVideo(); });
  for (const video of videos) {
    video.onplay = () => {
      if (active && active !== video) stopVideo();
      active = video;
      if (audio && !audio.paused) { resume = true; audio.pause(); }
    };
    video.onpause = () => {
      if (active !== video) return;
      active = null;
      if (resume) audio.play().catch(() => {});
      resume = false;
    };
  }
});
