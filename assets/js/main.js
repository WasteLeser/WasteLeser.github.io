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
      if(open) siteNav.querySelector('a')?.focus();
    });
    document.addEventListener('keydown',event=>{
      if(event.key==='Escape' && siteNav.classList.contains('open')){
        siteNav.classList.remove('open');
        navToggle.setAttribute('aria-expanded','false');
        navToggle.focus();
      }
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
    const themeLabel=themeToggle.querySelector('.theme-label');
    if(themeLabel) themeLabel.textContent=document.documentElement.dataset.theme==='dark'?'日间':'夜间';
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

  function loadSearchIndex() {
    if (searchIndex) return Promise.resolve(searchIndex);
    if (!searchLoading) {
      var url = (overlay && overlay.dataset.searchUrl) || '/search.json';
      searchResults.textContent='正在载入文章…';
      searchResults.setAttribute('aria-busy','true');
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
          searchResults.textContent='搜索数据没有载入。重新输入即可重试。';
          throw error;
        }).finally(()=>searchResults.removeAttribute('aria-busy'));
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
      var haystack = [item.title, item.tags, (item.label || item.category), item.excerpt].join(' ').toLowerCase();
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
        '<span class="search-result-meta">' + escapeHtml(item.date) + ' · ' + escapeHtml((item.label || item.category)) + '</span>' +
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

Journal.page(({on, observe}) => {
  document.querySelectorAll('.header-actions details').forEach(function (panel) {
    on(document,'click', function (e) {
      if (!panel.contains(e.target)) panel.open = false;
    });
    on(document,'keydown', function (e) {
      if (!panel.open) return;
      if (e.key === 'Escape') panel.querySelector('summary').focus();
      if (e.key === 'Escape' || e.key === '/') panel.open = false;
    });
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
        var observer = observe(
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
    on(window,'scroll', updateProgress, { passive: true });
    on(window,'resize', updateProgress);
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
});
})();
