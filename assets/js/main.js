(function () {
  'use strict';

  var root = document.documentElement;

  /* ---------------- 移动端导航 ---------------- */
  var navToggle = document.querySelector('[data-nav-toggle]');
  var siteNav = document.querySelector('[data-site-nav]');
  if (navToggle && siteNav) {
    navToggle.addEventListener('click', function () {
      var open = siteNav.classList.toggle('open');
      navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    document.addEventListener('click', function (event) {
      if (!siteNav.classList.contains('open')) return;
      if (!siteNav.contains(event.target) && !navToggle.contains(event.target)) {
        siteNav.classList.remove('open');
        navToggle.setAttribute('aria-expanded', 'false');
      }
    });
  }

  /* ---------------- 深浅色主题 ---------------- */
  var themeToggle = document.querySelector('[data-theme-toggle]');

  function themeIsDark() {
    return root.getAttribute('data-theme') === 'dark';
  }

  function syncThemeButton() {
    if (!themeToggle) return;
    var label = themeIsDark() ? '切换到浅色模式' : '切换到深色模式';
    themeToggle.setAttribute('aria-label', label);
    themeToggle.setAttribute('title', label);
  }

  if (themeToggle) {
    let press, transition;
    themeToggle.addEventListener('pointerdown', event => {
      if (event.isPrimary && event.button === 0) press = { x: event.clientX, y: event.clientY };
    });
    themeToggle.addEventListener('pointercancel', () => { press = null; });

    function changeTheme() {
      const next = themeIsDark() ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      try {
        localStorage.setItem('theme', next);
      } catch (e) {
        /* 忽略隐私模式下的存储错误 */
      }
      syncThemeButton();
    }

    themeToggle.addEventListener('click', event => {
      const point = press || { x: event.clientX, y: event.clientY };
      press = null;
      transition?.skipTransition();
      if (!event.detail || matchMedia('(prefers-reduced-motion: reduce)').matches ||
          !document.startViewTransition || !CSS.supports('clip-path', 'circle(1px at 0 0)')) {
        changeTheme();
        return;
      }
      const {x, y} = point;
      const radius = Math.ceil(Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)));
      root.style.setProperty('--theme-origin', x + 'px ' + y + 'px');
      root.style.setProperty('--theme-radius', radius + 'px');
      root.classList.add('theme-reveal');
      const current = transition = document.startViewTransition(changeTheme);
      current.ready.catch(error => {
        if (error.name !== 'AbortError') console.warn(error);
      });
      current.finished.then(() => {
        if (current !== transition) return;
        transition = null;
        root.classList.remove('theme-reveal');
        root.style.removeProperty('--theme-origin');
        root.style.removeProperty('--theme-radius');
      });
    });
  }
  syncThemeButton();

var music = document.querySelector('.music');
  document.querySelectorAll('.header-actions details').forEach(function (panel) {
    document.addEventListener('click', function (e) {
      if (!panel.contains(e.target)) panel.open = false;
    });
    document.addEventListener('keydown', function (e) {
      if (!panel.open) return;
      if (e.key === 'Escape') panel.querySelector('summary').focus();
      if (e.key === 'Escape' || e.key === '/') panel.open = false;
    });
  });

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
    const format = t => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2,'0');
    const findSrc = src => tracks.findIndex(track => track.src === src);
    function paintTrack() {
      const track = tracks[index];
      if (!track) return;
      if (titleLabel) titleLabel.textContent = track.title;
      audio.setAttribute('aria-label', track.title);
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
      control('loop').setAttribute('aria-pressed', audio.loop);
      control('volume').value = audio.muted ? 0 : audio.volume;
      control('volume').style.setProperty('--played', (control('volume').value * 100) + '%');
      if (!Number.isFinite(audio.duration)) return;
      seek.max = audio.duration;
      seek.value = audio.currentTime;
      seek.style.setProperty('--played', (audio.currentTime / audio.duration * 100) + '%');
      control('time').textContent = format(audio.currentTime);
      control('total').textContent = format(audio.duration);
      seek.setAttribute('aria-valuetext', format(audio.currentTime) + ' / ' + format(audio.duration));
    }
    function selectTrack(next, play) {
      if (!tracks.length) return;
      index = (next + tracks.length) % tracks.length;
      const track = tracks[index];
      if (audio.getAttribute('src') !== track.src) {
        audio.src = track.src;
        audio.load();
      }
      paintTrack();
      if (play) audio.play().catch(updatePlayer);
      else updatePlayer();
    }
    if (tracks.length) {
      const initial = findSrc(audio.getAttribute('src'));
      index = initial >= 0 ? initial : 0;
      if (initial < 0) {
        audio.src = tracks[0].src;
        audio.load();
      }
      paintTrack();
    } else if (countLabel) {
      countLabel.textContent = '0 / 0';
    }
    tracks.forEach((track, i) => {
      track.button.addEventListener('click', () => {
        if (i === index && !audio.paused) {
          audio.pause();
          return;
        }
        if (i === index) {
          audio.play().catch(updatePlayer);
          return;
        }
        selectTrack(i, true);
      });
    });
    if (control('prev')) control('prev').onclick = () => selectTrack(index - 1, true);
    if (control('next')) control('next').onclick = () => selectTrack(index + 1, true);
    music.addEventListener('toggle', () => {
      if (music.open && !audio.readyState) audio.preload = 'metadata';
    });
    ['play','pause','timeupdate','loadedmetadata','volumechange'].forEach(
      event => audio.addEventListener(event, updatePlayer));
    audio.addEventListener('ended', () => {
      updatePlayer();
      if (audio.loop) return;
      if (index + 1 < tracks.length) selectTrack(index + 1, true);
    });
    audio.addEventListener('error', () => {
      music.classList.remove('playing');
      if (fallback) fallback.hidden = false;
    });
    control('play').onclick = () => audio.paused ? audio.play().catch(updatePlayer) : audio.pause();
    control('loop').onclick = () => { audio.loop = !audio.loop; updatePlayer(); };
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
          index,
          src: tracks[index]?.src || audio.getAttribute('src'),
          time: audio.ended ? 0 : audio.currentTime, playing: !audio.paused && !audio.ended,
          loop: audio.loop, muted: audio.muted, volume: audio.volume
        }));
      } catch (e) {}
      audio.pause();
    });
    window.addEventListener('pageshow', () => {
      let state;
      try { state = JSON.parse(sessionStorage.getItem(key)); } catch (e) {}
      if (!state) return;
      const restored = Number.isInteger(state.index) ? state.index : findSrc(state.src);
      if (tracks.length && restored >= 0 && restored < tracks.length) {
        index = restored;
        const track = tracks[index];
        if (audio.getAttribute('src') !== track.src) {
          audio.src = track.src;
          audio.load();
        }
      }
      paintTrack();
      audio.loop = !!state.loop;
      audio.muted = !!state.muted;
      audio.volume = state.volume ?? 1;
      if (state.time) {
        audio.preload = 'metadata';
        const seekToSaved = () => {
          try { audio.currentTime = Math.min(state.time, audio.duration || state.time); } catch (e) {}
        };
        if (audio.readyState >= 1) seekToSaved();
        else audio.addEventListener('loadedmetadata', seekToSaved, { once: true });
      }
      updatePlayer();
      if (state.playing) audio.play().catch(updatePlayer);
    });
    audio.hidden = true;
    updatePlayer();
    music.querySelector('.deck').hidden = false;
  }

  const wallpaper = document.querySelector('.wallpaper');
  if (wallpaper) {
    const input = wallpaper.querySelector('input[type="file"]');
    const notice = wallpaper.querySelector('[role=status]');
    let currentURL;
    let revision = 0;
    const fallback = wallpaper.dataset.default;
    const landscape = wallpaper.querySelector('[data-landscape]');
    const modes = [...wallpaper.querySelectorAll('[data-mode]')];
    const follow = wallpaper.querySelector('[data-follow]');
    const tags = JSON.parse(wallpaper.querySelector('.scene-grid').dataset.tags || 'null') || [];
    const normalize = tag => String(tag).trim().toLowerCase();
    const articleTags = new Set([].concat(tags).map(normalize));
    const match = modes.find(button => button.dataset.match &&
      JSON.parse(button.dataset.match).some(tag => articleTags.has(normalize(tag))));
    follow.querySelector('span').textContent = match?.textContent.trim() || (fallback ? '站点图片' : '风吹草浪');
    const pane = document.getElementById('meadow');
    const presets = {
      paper: { transparency: 5, blur: 0 },
      mica: { transparency: 20, blur: 36 },
      glass: { transparency: 32, blur: 14 },
      wired: { transparency: 46, blur: 15, mesh: true, rain: false }
    };
    const finishes = wallpaper.querySelectorAll('[data-finish]');
    const sliders = wallpaper.querySelectorAll('[data-pane]');
    const glassOptions = wallpaper.querySelectorAll('[data-wired]');
    const settingsKey = 'reader:material';
    let material = 'glass';
    let choices = {};
    try {
      const saved = JSON.parse(localStorage.getItem(settingsKey));
      if (saved && Object.hasOwn(presets,saved.material)) {
        material = saved.material;
        choices = saved.choices || {};
      }
    } catch {}
    function applyMaterial(save) {
      pane.dataset.finish = material;
      wallpaper.querySelector('.wired-options').hidden = material !== 'wired';
      glassOptions.forEach(input => {
        const key = input.dataset.wired;
        input.checked = choices.wired?.[key] ?? presets.wired[key];
        pane.dataset[key] = input.checked;
      });
      finishes.forEach(b => b.setAttribute('aria-pressed', b.dataset.finish === material));
      sliders.forEach(slider => {
        const key = slider.dataset.pane;
        const unit = key === 'blur' ? 'px' : '%';
        slider.value = choices[material]?.[key] ?? presets[material][key];
        slider.nextElementSibling.value = slider.value + unit;
        slider.setAttribute('aria-valuetext',slider.value + unit);
        pane.style.setProperty('--pane-'+key, slider.value + unit);
      });
      if (save) {
        window.refreshMeadow?.();
        try { localStorage.setItem(settingsKey,JSON.stringify({material,choices})); }
        catch { notice.textContent = '材质设置仅在当前页面生效。'; }
      }
    }
    glassOptions.forEach(input => input.onchange = () => {
      choices.wired ??= {};
      choices.wired[input.dataset.wired] = input.checked;
      applyMaterial(true);
    });
    finishes.forEach(b => b.onclick = () => {
      material = b.dataset.finish;
      applyMaterial(true);
    });
    sliders.forEach(slider => slider.oninput = () => {
      choices[material] ??= {};
      choices[material][slider.dataset.pane] = slider.valueAsNumber;
      applyMaterial(true);
    });
    applyMaterial(false);
    function paint(url, selection) {
      const automatic = !selection;
      if (automatic && !match) url = fallback;
      document.body.classList.toggle('with-wallpaper', !!url);
      document.body.style.setProperty('--wallpaper', url ? 'url("' + url + '")' : '');
      const scene = url ? 'image' : selection || match?.dataset.mode || 'wind';
      const active = modes.find(button => button.dataset.mode === scene);
      follow.setAttribute('aria-pressed',automatic);
      modes.forEach(button => {
        button.setAttribute('aria-pressed',!automatic && button === active);
        button.classList.toggle('by-tag',automatic && button === active);
      });
      const poster = active?.querySelector('img')?.src;
      if (poster) pane.style.setProperty('--poster','url("' + poster + '")');
      else pane.style.removeProperty('--poster');
      landscape.hidden = scene === 'plain';
      landscape.textContent = ['wind','still'].includes(scene) ? '展开草地 ↗' : '展开背景 ↗';
      wallpaper.querySelector('.materials').hidden = scene === 'plain';
      window.setMeadow?.(scene, url || poster, !!poster);
    }
    // Legacy entries are image blobs. Named backgrounds use the same preference slot.
    function backgroundPreference(value) {
      return new Promise((resolve,reject) => {
        const open = indexedDB.open('blog-background', 1);
        open.onupgradeneeded = () => open.result.createObjectStore('images');
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const db = open.result;
          const tx = db.transaction('images', value === undefined ? 'readonly' : 'readwrite');
          const images = tx.objectStore('images');
          const request = value === undefined ? images.get('site') :
            value ? images.put(value, 'site') : images.delete('site');
          tx.oncomplete = () => resolve(request.result);
          tx.onabort = () => reject(tx.error);
          db.close();
        };
      });
    }
    async function showImage(selection, save) {
      const number = ++revision;
      const file = selection instanceof Blob ? selection : null;
      const url = file && URL.createObjectURL(file);
      if (url) {
        const img = new Image();
        img.src = url;
        try { await img.decode(); }
        catch (e) {
          URL.revokeObjectURL(url);
          notice.textContent = '无法读取该图片，请重新选择。';
          return;
        }
      }
      if (revision !== number) {
        if (url) URL.revokeObjectURL(url);
        return;
      }
      if (currentURL) URL.revokeObjectURL(currentURL);
      currentURL = url;
      paint(url,selection);
      if (!save) return;
      try {
        await backgroundPreference(selection);
        if (revision === number) notice.textContent = selection ? '已固定背景，点「跟随文章」恢复自动选择。' : '已根据文章标签选择背景。';
      } catch (e) { notice.textContent = '浏览器无法保存设置，本次更改仅在当前页面生效。'; }
    }
    backgroundPreference().catch(() => null).then(value => {
      if (revision) return;
      const retired = typeof value === 'string' && !modes.some(button => button.dataset.mode === value);
      showImage(retired ? null : value, retired);
    });
    modes.forEach(button => {
      button.onclick = () => showImage(button.dataset.mode,true);
    });
    follow.onclick = () => showImage(null,true);
    landscape.onclick = () => {
      wallpaper.open = false;
      document.getElementById('meadow-view').showModal();
    };
    wallpaper.querySelector('[data-pick]').onclick = () => input.click();
    wallpaper.querySelector('[data-clear]').onclick = () => {
      material = 'glass';
      choices = {};
      applyMaterial(true);
      showImage(null,true);
    };
    input.onchange = () => {
      const file = input.files[0];
      input.value = '';
      if (!file) return;
      if (!['image/jpeg','image/png','image/webp','image/avif'].includes(file.type)) {
        notice.textContent = '请选择 JPG、PNG、WebP 或 AVIF 图片。';
        return;
      }
      showImage(file, true);
    };
  }

  /* ---------------- 搜索 ---------------- */
  var overlay = document.getElementById('search-overlay');
  var searchInput = document.getElementById('search-input');
  var searchResults = document.getElementById('search-results');
  var searchToggle = document.querySelector('[data-search-toggle]');
  var offlineIndex = document.getElementById('offline-index');
  var searchIndex = offlineIndex ? JSON.parse(offlineIndex.textContent) : null;
  var searchLoading = null;

  function escapeHtml(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }

  function categoryLabel(category) {
    if (category === 'logs') return '日志';
    if (category === 'essays') return '随笔';
    return category || '文章';
  }

  function loadSearchIndex() {
    if (searchIndex) return Promise.resolve(searchIndex);
    if (!searchLoading) {
      var url = (overlay && overlay.dataset.searchUrl) || '/search.json';
      searchLoading = fetch(url)
        .then(function (response) {
          if (!response.ok) throw new Error('HTTP ' + response.status);
          return response.json();
        })
        .then(function (data) {
          searchIndex = data;
          return data;
        })
        .catch(function (error) {
          searchLoading = null;
          throw error;
        });
    }
    return searchLoading;
  }

  function renderSearchResults(query) {
    if (!searchResults) return;
    var q = String(query || '').trim().toLowerCase();
    if (!q) {
      searchResults.innerHTML = '<p class="search-hint">输入关键词，搜索标题、标签或正文。按 Esc 关闭。</p>';
      return;
    }
    var keywords = q.split(/\s+/).filter(Boolean);
    var items = (searchIndex || []).filter(function (item) {
      var haystack = [item.title, item.tags, categoryLabel(item.category), item.excerpt].join(' ').toLowerCase();
      return keywords.every(function (word) {
        return haystack.indexOf(word) !== -1;
      });
    });
    if (!items.length) {
      searchResults.innerHTML = '<p class="search-empty">没有找到相关文章，换个关键词试试。</p>';
      return;
    }
    function highlight(value) {
      const lower = value.toLowerCase();
      const word = keywords.find(term => lower.includes(term));
      if (!word) return escapeHtml(value);
      const at = lower.indexOf(word);
      return escapeHtml(value.slice(0,at)) + '<mark>' + escapeHtml(value.slice(at,at+word.length)) + '</mark>' + escapeHtml(value.slice(at+word.length));
    }
    function excerpt(body) {
      const lower = body.toLowerCase();
      const word = keywords.find(term => lower.includes(term));
      const start = word ? Math.max(0,lower.indexOf(word) - 19) : 0;
      return (start ? '…' : '') + highlight(body.slice(start,start+84)) + (body.length>start+84 ? '…' : '');
    }
    var html = '<div class="search-count">找到 ' + items.length + ' 篇文章</div>';
    items.forEach(function (item) {
      html +=
        '<a class="search-result" href="' + escapeHtml(item.url) + '">' +
        '<span class="search-result-title">' + highlight(item.title) + '</span>' +
        '<span class="search-result-meta">' + escapeHtml(item.date) + ' · ' + escapeHtml(categoryLabel(item.category)) + '</span>' +
        '<span class="search-result-excerpt">' + excerpt(item.excerpt) + '</span>' +
        '</a>';
    });
    searchResults.innerHTML = html;
  }

  function openSearch() {
    if (!overlay) return;
    overlay.hidden = false;
    document.body.style.overflow = 'hidden';
    if (searchInput) searchInput.focus();
    loadSearchIndex()
      .then(function () {
        renderSearchResults(searchInput ? searchInput.value : '');
      })
      .catch(function () {
        if (searchResults) {
          searchResults.innerHTML = '<p class="search-empty">搜索数据加载失败，请刷新页面重试。</p>';
        }
      });
  }

  function closeSearch() {
    if (!overlay) return;
    overlay.hidden = true;
    document.body.style.overflow = '';
    if (searchToggle) searchToggle.focus();
  }

  if (overlay) {
    overlay.querySelector('.search-kbd').onclick = closeSearch;
    overlay.addEventListener('keydown', function (event) {
      const results = [...searchResults.querySelectorAll('a')];
      const index = results.indexOf(document.activeElement);
      if (event.isComposing) return;
      if (event.key === 'Enter' && event.target === searchInput && results[0]) results[0].click();
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        const next = index + (event.key === 'ArrowDown' ? 1 : -1);
        (results[next] || searchInput).focus();
      }
      if (event.key === 'Tab') {
        const last = results.at(-1) || overlay.querySelector('.search-kbd');
        if (event.shiftKey && event.target === searchInput) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && event.target === last) {
          event.preventDefault();
          searchInput.focus();
        }
      }
    });
    overlay.addEventListener('click', function (event) {
      if (event.target === overlay) closeSearch();
    });
  }
  if (searchToggle) searchToggle.addEventListener('click', openSearch);
  if (searchInput) {
    searchInput.addEventListener('input', function () {
      if (searchIndex) {
        renderSearchResults(searchInput.value);
      } else {
        loadSearchIndex()
          .then(function () {
            renderSearchResults(searchInput.value);
          })
          .catch(function () {
            /* 打开搜索时已处理加载失败 */
          });
      }
    });
  }

  document.addEventListener('keydown', function (event) {
    var target = event.target;
    var typing =
      target &&
      (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);
    if (event.key === 'Escape' && overlay && !overlay.hidden) {
      closeSearch();
    }
    if (event.key === '/' && !typing && overlay && overlay.hidden) {
      event.preventDefault();
      openSearch();
    }
  });

  /* ---------------- 文章目录 & 滚动高亮 ---------------- */
  var postContent = document.getElementById('post-content');
  if (postContent) {
    var headings = Array.prototype.slice.call(postContent.querySelectorAll('h2, h3'));
    var tocSidebar = document.getElementById('toc-sidebar');
    var toc = document.getElementById('toc');
    if (headings.length >= 2 && tocSidebar && toc) {
      var linkMap = {};
      headings.forEach(function (heading, index) {
        if (!heading.id) heading.id = 'section-' + (index + 1);
        var link = document.createElement('a');
        link.href = '#' + heading.id;
        link.textContent = heading.textContent;
        link.className = 'toc-link' + (heading.tagName === 'H3' ? ' toc-h3' : '');
        toc.appendChild(link);
        linkMap[heading.id] = link;
      });
      tocSidebar.hidden = false;

      if ('IntersectionObserver' in window) {
        var observer = new IntersectionObserver(
          function (entries) {
            entries.forEach(function (entry) {
              if (!entry.isIntersecting) return;
              Object.keys(linkMap).forEach(function (id) {
                linkMap[id].classList.remove('active');
              });
              var active = linkMap[entry.target.id];
              if (active) active.classList.add('active');
            });
          },
          { rootMargin: '-90px 0px -65% 0px', threshold: 0 }
        );
        headings.forEach(function (heading) {
          observer.observe(heading);
        });
      }
    }
  }

  /* ---------------- 阅读进度条 ---------------- */
  var progress = document.getElementById('reading-progress');
  if (progress) {
    var updateProgress = function () {
      var doc = document.documentElement;
      var max = doc.scrollHeight - window.innerHeight;
      var percent = max > 0 ? (window.scrollY / max) * 100 : 0;
      progress.style.width = Math.min(100, Math.max(0, percent)) + '%';
    };
    updateProgress();
    window.addEventListener('scroll', updateProgress, { passive: true });
    window.addEventListener('resize', updateProgress);
  }

  /* ---------------- 回到顶部 ---------------- */
  var backToTop = document.getElementById('back-to-top');
  if (backToTop) {
    var updateBackToTop = function () {
      backToTop.classList.toggle('show', window.scrollY > 480);
    };
    updateBackToTop();
    window.addEventListener('scroll', updateBackToTop, { passive: true });
    backToTop.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  /* ---------------- 标签页筛选 ---------------- */
  var tagPosts = document.getElementById('tag-posts');
  if (tagPosts) {
    var params = new URLSearchParams(window.location.search);
    var activeTag = params.get('tag');
    if (activeTag) {
      var cards = tagPosts.querySelectorAll('.post-card');
      var visibleCount = 0;
      Array.prototype.forEach.call(cards, function (card) {
        var tags = (card.getAttribute('data-tags') || '').split('|');
        var matches = tags.indexOf(activeTag) !== -1;
        card.hidden = !matches;
        if (matches) visibleCount += 1;
      });
      var filterHead = document.getElementById('tag-filter-title');
      if (filterHead) {
        var nameEl = filterHead.querySelector('strong span');
        if (nameEl) nameEl.textContent = activeTag;
        var countEl = filterHead.querySelector('small');
        if (countEl) countEl.textContent = visibleCount + ' 篇文章';
        filterHead.hidden = false;
      }
    }
  }
})();
