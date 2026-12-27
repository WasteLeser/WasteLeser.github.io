(() => {
  const notice = document.querySelector('.site-notice');
  let timer;
  function tell(text) {
    clearTimeout(timer);
    notice.textContent = text;
    timer = setTimeout(() => { notice.textContent = ''; }, 2400);
  }
  const read = key => {
    try { return localStorage.getItem('reader:' + key); }
    catch { return null; }
  };
  function save(key, value) {
    try {
      if (value == null) localStorage.removeItem('reader:' + key);
      else localStorage.setItem('reader:' + key, value);
      return true;
    } catch { return false; }
  }

  const entries = [...document.querySelectorAll('[data-entry]')];
  const archive = document.querySelector('.archive-tools');
  const post = document.querySelector('.post[data-entry]');
  const text = document.querySelector('#post-content');
  const saved = entry => read('saved:' + entry.dataset.entry) === '1';
  function syncEntries() {
    const filterSaved = archive && archive.querySelector('[data-filter=saved]').getAttribute('aria-pressed') === 'true';
    let count = 0;
    for (const entry of entries) {
      const checked = saved(entry);
      if (checked) count++;
      const button = entry.querySelector('.bookmark');
      const title = entry.querySelector('h1, h2, a').textContent;
      const label = checked ? '取消收藏' : '收藏';
      button.hidden = false;
      button.setAttribute('aria-pressed', checked);
      button.setAttribute('aria-label', label);
      button.title = label + '《' + title + '》';
      const ratio = Number(read('progress:' + entry.dataset.entry));
      const link = entry.querySelector('.continue');
      link.hidden = !(ratio > 0 && ratio < 1);
      if (!link.hidden) link.textContent = '接着读 · ' + Math.round(ratio * 100) + '%';
      if (archive) entry.hidden = filterSaved && !checked;
    }
    if (archive) {
      archive.querySelector('[data-filter=saved]').textContent = '我的收藏 (' + count + ')';
      document.querySelectorAll('.archive-year').forEach(year => {
        year.hidden = !year.querySelector('li:not([hidden])');
      });
      document.querySelector('#no-saved').hidden = !filterSaved || count > 0;
    }
  }
  entries.forEach(entry => {
    const button = entry.querySelector('.bookmark');
    button.onclick = () => {
      const remove = saved(entry);
      if (!save('saved:' + entry.dataset.entry, remove ? null : '1')) {
        tell('当前浏览器无法保存收藏。');
        return;
      }
      syncEntries();
      tell(remove ? '已取消收藏' : '已存到归档中的「我的收藏」');
    };
  });
  if (archive) {
    archive.hidden = false;
    const filters = archive.querySelectorAll('button');
    filters.forEach(filter => {
      filter.onclick = () => {
        filters.forEach(item => item.setAttribute('aria-pressed', item === filter));
        syncEntries();
      };
    });
  }
  syncEntries();
  window.addEventListener('pageshow', syncEntries);
  window.addEventListener('storage', syncEntries);

  if (!post || !text) return;
  const key = 'progress:' + post.dataset.entry;
  const restore = () => {
    const ratio = Number(read(key));
    if (ratio > 0 && ratio < 1) {
      window.scrollTo({top: ratio * maxScroll(), behavior: 'instant'});
      post.querySelector('.continue').hidden = true;
    }
  };
  function maxScroll() {
    return Math.max(0, text.getBoundingClientRect().bottom + window.scrollY - innerHeight + 36);
  }
  function remember() {
    const max = maxScroll();
    if (max < 200 || window.scrollY < 100) return;
    const ratio = window.scrollY / max;
    save(key, ratio < .985 ? ratio.toFixed(4) : null);
  }
  window.addEventListener('pagehide', remember);
  document.addEventListener('visibilitychange', () => { if (document.hidden) remember(); });
  post.querySelector('.continue').onclick = event => {
    event.preventDefault();
    restore();
  };
  if (location.hash === '#resume') {
    window.addEventListener('load', () => {
      restore();
      history.replaceState(null, '', location.href.split('#')[0]);
    }, {once:true});
  }

  const size = Number(read('size'));
  if (size >= 15 && size <= 24) text.style.setProperty('--read-size', size + 'px');
  post.querySelector('.reading-tools').hidden = false;
  post.querySelectorAll('[data-size]').forEach(button => {
    button.onclick = () => {
      const next = Math.min(24, Math.max(15, parseFloat(getComputedStyle(text).fontSize) + Number(button.dataset.size)));
      text.style.setProperty('--read-size', next + 'px');
      save('size', next);
      tell('字号 ' + next);
    };
  });
  text.querySelectorAll('pre > code').forEach(code => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'copy-code';
    button.textContent = '复制代码';
    button.onclick = async () => {
      try {
        await navigator.clipboard.writeText(code.textContent);
        tell('已复制代码');
      } catch {
        const range = document.createRange();
        range.selectNodeContents(code);
        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
        tell('已选中代码，请手动复制');
      }
    };
    code.parentElement.prepend(button);
  });
})();

const letter = document.querySelector('.postcard');
if (letter && letter.showModal) {
  const opener = document.querySelector('.letter-open');
  opener.hidden = false;
  opener.onclick = () => letter.showModal();
  letter.addEventListener('click', event => {
    if (event.target !== letter) return;
    const r = letter.getBoundingClientRect();
    if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) letter.close();
  });
}
