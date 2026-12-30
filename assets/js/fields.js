Journal.page(({on}) => {
  const strip = document.querySelector('.negatives');
  if (strip) {
    const covers = [...strip.querySelectorAll('[aria-controls]')];
    function select(active) {
      for (const cover of covers) {
        const selected = cover === active;
        cover.setAttribute('aria-expanded', selected);
        document.getElementById(cover.getAttribute('aria-controls')).hidden = !selected;
      }
    }
    for (const cover of covers) {
      cover.disabled = false;
      on(cover, 'click', () => {
        const next = cover.getAttribute('aria-expanded') === 'true' ? null : cover;
        select(next);
        history.replaceState({...history.state, entry: next?.closest('article').dataset.entry ?? null}, '');
        if (next && matchMedia('(max-width:850px)').matches) {
          next.closest('article').scrollIntoView({block:'nearest'});
        }
      });
    }
    const saved = history.state?.entry;
    select(saved === null ? null : covers.find(btn => btn.closest('article').dataset.entry === saved) || covers[0]);
    strip.classList.add('interactive');
  }

  const deck = document.querySelector('.turntable');
  if (!deck) return;
  const player = window.RiverAudio;
  const message = deck.querySelector('[data-spin-error]');
  if (!player) {
    message.textContent = '暂时没有可以播放的曲目。';
    return;
  }
  const {audio, tracks} = player;
  const play = deck.querySelector('[data-spin="play"]');
  deck.querySelector('.spin-buttons').hidden = false;
  function sync() {
    const playing = !audio.paused && !audio.error && !audio.ended;
    const waiting = playing && audio.readyState < 3;
    deck.classList.toggle('spinning', playing && !waiting);
    deck.querySelector('[data-song-name]').textContent = tracks[player.index].title;
    deck.querySelector('[data-spin-status]').textContent = waiting ? '缓冲中' : playing ? '正在听' : '随身听';
    play.setAttribute('aria-busy', waiting);
    play.setAttribute('aria-pressed', playing);
    play.textContent = audio.error ? '重试' : playing ? '暂停' : '播放';
    message.textContent = audio.error ? '没有载入这首歌，可以重试或换一首。' : '';
  }
  for (const key of deck.querySelectorAll('[data-spin]')) {
    on(key, 'click', () => {
      if (key === play && audio.error) {
        audio.load();
        player.selectTrack(player.index,true);
      } else player.control(key.dataset.spin).click();
    });
  }
  for (const event of ['play','pause','playing','waiting','trackchange','ended','error','canplay']) on(audio,event,sync);
  sync();
});
