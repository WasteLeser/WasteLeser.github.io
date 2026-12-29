(() => {
  const music = document.querySelector('.music');
  if (music && music.querySelector('.deck')) {
    const audio = music.querySelector('audio');
    const control = name => music.querySelector('[data-' + name + ']');
    const seek = control('seek');
    const key = 'music:playlist';
    const fallback = music.querySelector('a');
    const titleLabel = music.querySelector('[data-track-title]');
    const countLabel = control('track-count');
    const tracks = Array.from(music.querySelectorAll('[data-track]')).map(button => ({
      src: button.dataset.src,
      title: button.dataset.title || '音乐',
      button
    }));
    let index = 0;
    const modes = { sequence: '顺序播放', shuffle: '随机播放', single: '单曲循环' };
    const modeNames = Object.keys(modes);
    let mode;
    function setMode(name) {
      mode = Object.hasOwn(modes, name) ? name : 'sequence';
      audio.loop = mode === 'single';
      const button = control('loop');
      button.dataset.playback = mode;
      button.title = modes[mode] + ' · 点击切换播放方式';
      button.setAttribute('aria-label', button.title);
      control('play-mode').textContent = modes[mode];
    }
    function nextTrack() {
      if (mode !== 'shuffle' || tracks.length < 2) return index + 1;
      return index + 1 + Math.floor(Math.random() * (tracks.length - 1));
    }
    function play() {
      audio.play().catch(error => {
        if (error.name === 'NotAllowedError' && audio.paused) {
          music.querySelector('summary').title = '点按播放音乐';
          const tape = document.querySelector('#listen b');
          if (tape) tape.textContent = '▷　点按播放';
          else music.open = true;
        }
        updatePlayer();
      });
    }
    const format = t => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2,'0');
    const findSrc = src => tracks.findIndex(track => track.src === src);
    function paintTrack() {
      const track = tracks[index];
      if (!track) return;
      if (titleLabel) titleLabel.textContent = track.title;
      audio.setAttribute('aria-label', track.title);
      music.querySelector('summary').title = '音乐 · ' + track.title;
      const tape = document.querySelector('#listen span');
      if (tape) tape.firstChild.textContent = track.title;
      if (fallback) {
        fallback.href = track.src;
        fallback.hidden = true;
      }
      tracks.forEach((entry, i) => {
        entry.button.classList.toggle('is-current', i === index);
        entry.button.setAttribute('aria-current', i === index ? 'true' : 'false');
      });
      if (countLabel) countLabel.textContent = (index + 1) + ' / ' + tracks.length;
    }
    function updatePlayer() {
      const playing = !audio.paused && !audio.ended;
      music.classList.toggle('playing', playing);
      const label = playing ? '暂停' : '播放';
      control('play').setAttribute('aria-label', label);
      control('play').title = label;
      control('mute').setAttribute('aria-pressed', audio.muted);
      control('volume').value = audio.muted ? 0 : audio.volume;
      const percent = Math.round(control('volume').value * 100) + '%';
      control('volume').style.setProperty('--played',percent);
      if (control('level').value !== percent) control('level').value = percent;
      if (!Number.isFinite(audio.duration)) return;
      seek.max = audio.duration;
      seek.value = audio.currentTime;
      seek.style.setProperty('--played', (audio.currentTime / audio.duration * 100) + '%');
      control('time').textContent = format(audio.currentTime);
      control('total').textContent = format(audio.duration);
      seek.setAttribute('aria-valuetext', format(audio.currentTime) + ' / ' + format(audio.duration));
    }
    function selectTrack(next, shouldPlay) {
      index = (next + tracks.length) % tracks.length;
      const track = tracks[index];
      if (audio.getAttribute('src') !== track.src) {
        audio.src = track.src;
        audio.load();
      }
      paintTrack();
      if (shouldPlay) play();
      else updatePlayer();
    }
    if (!tracks.length) {
      countLabel.textContent = '0 / 0';
      return;
    }
    tracks.forEach((track, i) => {
      track.button.addEventListener('click', () => {
        if (i === index && !audio.paused) {
          audio.pause();
          return;
        }
        if (i === index) {
          play();
          return;
        }
        selectTrack(i, true);
      });
    });
    if (control('prev')) control('prev').onclick = () => selectTrack(index - 1, true);
    if (control('next')) control('next').onclick = () => selectTrack(nextTrack(), true);
    music.addEventListener('toggle', () => {
      if (music.open && !audio.readyState) audio.preload = 'metadata';
    });
    ['play','pause','timeupdate','loadedmetadata','volumechange'].forEach(
      event => audio.addEventListener(event, updatePlayer));
    audio.addEventListener('ended', () => {
      updatePlayer();
      if (audio.loop) return;
      if (mode === 'shuffle' || index + 1 < tracks.length) selectTrack(nextTrack(), true);
    });
    audio.addEventListener('error', () => {
      music.classList.remove('playing');
      if (fallback) fallback.hidden = false;
    });
    control('play').onclick = () => audio.paused ? play() : audio.pause();
    control('loop').onclick = () => {
      setMode(modeNames[(modeNames.indexOf(mode) + 1) % modeNames.length]);
      try { localStorage.setItem('music:mode',mode); } catch {}
    };
    control('mute').onclick = () => { audio.muted = !audio.muted; updatePlayer(); };
    control('volume').oninput = e => {
      audio.volume = Number(e.target.value);
      audio.muted = false;
      updatePlayer();
    };
    control('back').onclick = () => { audio.currentTime = Math.max(0, audio.currentTime - 10); };
    control('ahead').onclick = () => {
      if (Number.isFinite(audio.duration)) audio.currentTime = Math.min(audio.duration, audio.currentTime + 10);
    };
    seek.oninput = () => { audio.currentTime = Number(seek.value); updatePlayer(); };
    window.addEventListener('pagehide', () => {
      try {
        sessionStorage.setItem(key, JSON.stringify({
          src: tracks[index]?.src || audio.getAttribute('src'),
          time: audio.ended ? 0 : audio.currentTime, playing: !audio.paused && !audio.ended,
          loop: audio.loop, muted: audio.muted, volume: audio.volume
        }));
      } catch (e) {}
      audio.pause();
    });
    const allow = control('allow-play');
    allow.onchange = () => {
      try { localStorage.setItem('music:allow',String(allow.checked)); }
      catch { allow.checked=false; allow.parentElement.append(' 无法保存偏好'); }
    };
    function restore() {
      try { allow.checked = localStorage.getItem('music:allow') === 'true'; } catch {}
      let state = {}, savedMode;
      try { state = JSON.parse(sessionStorage.getItem(key)) || {}; } catch {}
      try { savedMode = localStorage.getItem('music:mode'); } catch {}
      const {song, autoplay, volumeDefault, modeDefault} = music.dataset;
      const requested = tracks.findIndex(t => [t.button.dataset.file,t.src,t.title].includes(song));
      const prior = findSrc(state.src);
      selectTrack(requested >= 0 ? requested : Math.max(0,prior),false);
      setMode(modeDefault || savedMode || (state.loop ? 'single' : 'sequence'));
      audio.muted = !!state.muted;
      const level = Number(volumeDefault);
      audio.volume = volumeDefault && Number.isFinite(level)
        ? Math.max(0,Math.min(100,level))/100 : state.volume ?? 1;
      if (prior === index && state.time) {
        audio.preload = 'metadata';
        audio.currentTime = state.time;
      }
      updatePlayer();
      const shouldPlay = autoplay === '' ? state.playing : autoplay === 'true';
      if (allow.checked && shouldPlay && (!song || requested >= 0)) play();
    }
    audio.hidden = true;
    music.querySelector('.deck').hidden = false;
    restore();
    window.addEventListener('pageshow', event => { if (event.persisted) restore(); });
  }
})();
