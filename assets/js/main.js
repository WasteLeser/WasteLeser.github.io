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
    themeToggle.addEventListener('click', function () {
      var next = themeIsDark() ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      try {
        localStorage.setItem('theme', next);
      } catch (e) {
        /* 忽略隐私模式下的存储错误 */
      }
      syncThemeButton();
    });
  }
  syncThemeButton();

  var music = document.querySelector('.music');
  if (music) {
    var audio = music.querySelector('audio');
    var loop = music.querySelector('[data-loop]');
    var trackKey = 'music:' + audio.src;

    music.addEventListener('toggle', function () {
      if (music.open && !audio.readyState) audio.preload = 'metadata';
    });
    function updateMusicIcon() {
      music.classList.toggle('playing', !audio.paused && !audio.ended);
    }
    audio.addEventListener('play', updateMusicIcon);
    audio.addEventListener('pause', updateMusicIcon);
    audio.addEventListener('error', function () {
      music.classList.remove('playing');
      music.querySelector('a').hidden = false;
    });
    loop.addEventListener('change', function () { audio.loop = loop.checked; });
    document.addEventListener('click', function (event) {
      if (!music.contains(event.target)) music.open = false;
    });
    document.addEventListener('keydown', function (event) {
      if (!music.open) return;
      if (event.key === 'Escape') {
        music.open = false;
        music.querySelector('summary').focus();
      }
      if (event.key === '/') music.open = false;
    });
    window.addEventListener('pagehide', function () {
      try {
        sessionStorage.setItem(trackKey, JSON.stringify({
          time: audio.ended ? 0 : audio.currentTime,
          playing: !audio.paused && !audio.ended,
          loop: audio.loop,
          volume: audio.volume,
          muted: audio.muted
        }));
      } catch (e) {}
      audio.pause();
    });
    window.addEventListener('pageshow', function () {
      var state;
      try { state = JSON.parse(sessionStorage.getItem(trackKey)); } catch (e) {}
      if (!state) return;
      loop.checked = audio.loop = state.loop;
      audio.volume = state.volume;
      audio.muted = state.muted;
      if (state.time || audio.currentTime) audio.currentTime = state.time;
      if (state.playing) audio.play().catch(updateMusicIcon);
    });
  }

  /* ---------------- 搜索 ---------------- */
  var overlay = document.getElementById('search-overlay');
  var searchInput = document.getElementById('search-input');
  var searchResults = document.getElementById('search-results');
  var searchToggle = document.querySelector('[data-search-toggle]');
  var searchIndex = null;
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
      var haystack = [item.title, item.tags, item.category, item.excerpt].join(' ').toLowerCase();
      return keywords.every(function (word) {
        return haystack.indexOf(word) !== -1;
      });
    });
    if (!items.length) {
      searchResults.innerHTML = '<p class="search-empty">没有找到相关文章，换个关键词试试。</p>';
      return;
    }
    var html = '<div class="search-count">找到 ' + items.length + ' 篇文章</div>';
    items.slice(0, 20).forEach(function (item) {
      html +=
        '<a class="search-result" href="' + escapeHtml(item.url) + '">' +
        '<span class="search-result-title">' + escapeHtml(item.title) + '</span>' +
        '<span class="search-result-meta">' + escapeHtml(item.date) + ' · ' + escapeHtml(categoryLabel(item.category)) + '</span>' +
        '<span class="search-result-excerpt">' + escapeHtml(item.excerpt) + '</span>' +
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
  }

  if (overlay) {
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
