(() => {
  const box = document.querySelector('.lightbox');
  const image = box.querySelector('img');
  const strip = document.querySelector('.filmstrip');
  strip.parentElement.addEventListener('click', event => {
    const link = event.target.closest('a');
    if (!link?.closest('.filmstrip') || !box.showModal || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    image.src = link.href;
    image.alt = link.querySelector('img').alt;
    box.showModal();
  });
  box.onclick = event => { if (event.target === box) box.close(); };

  const audio = document.querySelector('.music audio');
  const videos = strip.querySelectorAll('video');
  let active;
  let resume = false;
  function stopVideo() {
    const old = active;
    active = null;
    old?.pause();
  }
  audio?.addEventListener('play', () => { resume = false; stopVideo(); });
  window.addEventListener('pagehide', () => { resume = false; stopVideo(); });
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
})();
