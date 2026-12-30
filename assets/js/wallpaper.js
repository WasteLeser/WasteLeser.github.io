Journal.page(({observe, cleanup}) => {
  const wallpaper = document.querySelector('.wallpaper');
  if (wallpaper) {
    const input = wallpaper.querySelector('[data-reading-file]');
    const notice = wallpaper.querySelector('[data-reading-notice]');
    let currentURL;
    let revision = 0;
    cleanup(()=>{revision++; if(currentURL) URL.revokeObjectURL(currentURL)});
    const fallback = wallpaper.dataset.default;
    const landscape = wallpaper.querySelector('[data-landscape]');
    const modes = [...wallpaper.querySelectorAll('[data-mode]')];
    const pane = document.getElementById('meadow');
    const snow = wallpaper.querySelector('[data-night]');
    if (snow) {
      const thumbnail = snow.querySelector('img');
      const day = thumbnail.src;
      function syncSky() {
        thumbnail.src = document.documentElement.dataset.theme === 'dark' ? snow.dataset.night : day;
        if (pane.dataset.scene === 'snow') {
          pane.style.setProperty('--poster','url("' + thumbnail.src + '")');
          if (pane.querySelector('canvas').hidden || matchMedia('(prefers-reduced-motion: reduce)').matches)
            window.setMeadow?.('snow', thumbnail.src, true);
        }
      }
      syncSky();
      const observer = new MutationObserver(syncSky);
      cleanup(()=>observer.disconnect());
      observer.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
    }
    const follow = wallpaper.querySelector('[data-follow]');
    const tags = JSON.parse(wallpaper.querySelector('.scene-grid').dataset.tags || 'null') || [];
    const normalize = tag => String(tag).trim().toLowerCase();
    const articleTags = new Set([].concat(tags).map(normalize));
    const explicit = modes.find(b => b.dataset.mode === wallpaper.dataset.background);
    const match = explicit || (fallback ? undefined : modes.find(button => button.dataset.match &&
      JSON.parse(button.dataset.match).some(tag => articleTags.has(normalize(tag)))));
    follow.querySelector('span').textContent = match?.textContent.trim() || (fallback ? '站点图片' : '风吹草浪');
    const presets = {
      paper: { transparency: 5, blur: 0 },
      mica: { transparency: 20, blur: 36 },
      glass: { transparency: 32, blur: 14 },
      wired: { transparency: 46, blur: 15, mesh: true, rain: false }
    };
    const finishes = wallpaper.querySelectorAll('[data-finish]');
    const sliders = wallpaper.querySelectorAll('[data-pane]');
    const glassOptions = wallpaper.querySelectorAll('[data-wired]');
    const configured = wallpaper.dataset.material;
    const initial = Object.hasOwn(presets,configured) ? configured : 'glass';
    const options = JSON.parse(wallpaper.dataset.options || 'null') || {};
    const defaults = {};
    for (const key of ['mesh','rain']) {
      if (typeof options[key] === 'boolean') defaults[key] = options[key];
    }
    for (const slider of sliders) {
      const key = slider.dataset.pane;
      if (Number.isFinite(options[key])) defaults[key] = Math.min(+slider.max, Math.max(+slider.min, options[key]));
    }
    const scoped = Object.hasOwn(presets,configured) || Object.keys(defaults).length;
    const settingsKey = 'reader:material' + (scoped ? ':' + location.pathname : '');
    let material = initial;
    let choices = { [initial]: {...defaults} };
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
    const picker = wallpaper.querySelector('.plain-picker');
    const color = picker.querySelector('input');
    const colorKey = 'reader:plain-color';
    function paintColor(value) {
      color.value = value || '#e6e3d6';
      picker.querySelector('output').value = color.value.toUpperCase();
      document.body.style.setProperty('--plain',color.value);
    }
    let savedColor;
    try { savedColor = localStorage.getItem(colorKey); } catch {}
    paintColor(savedColor);
    color.oninput = () => {
      paintColor(color.value);
      try { localStorage.setItem(colorKey,color.value); } catch {}
    };
    function paint(url, selection) {
      const automatic = !selection;
      if (automatic && !match) url = fallback;
      document.body.classList.toggle('with-wallpaper', !!url);
      document.body.style.setProperty('--wallpaper', url ? 'url("' + url + '")' : '');
      const scene = url ? 'image' : selection || match?.dataset.mode || 'wind';
      const active = modes.find(button => button.dataset.mode === scene);
      follow.setAttribute('aria-pressed',automatic);
      pane.toggleAttribute('data-automatic',automatic);
      modes.forEach(button => {
        button.setAttribute('aria-pressed',!automatic && button === active);
        button.classList.toggle('by-tag',automatic && button === active);
      });
      const poster = active?.hasAttribute('data-match') && active.querySelector('img').src;
      picker.hidden = scene !== 'plain';
      if (poster) pane.style.setProperty('--poster','url("' + poster + '")');
      else pane.style.removeProperty('--poster');
      landscape.hidden = scene === 'plain';
      landscape.textContent = ['wind','still'].includes(scene) ? '展开草地' : '展开背景';
      wallpaper.querySelector('.materials').hidden = scene === 'plain';
      window.setMeadow?.(scene, url || poster, !!poster);
    }
    // Legacy entries are image blobs. Named backgrounds use the same preference slot.
    function backgroundPreference(value, key = 'site') {
      return new Promise((resolve,reject) => {
        const open = indexedDB.open('blog-background', 1);
        open.onupgradeneeded = () => open.result.createObjectStore('images');
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const db = open.result;
          const tx = db.transaction('images', value === undefined ? 'readonly' : 'readwrite');
          const images = tx.objectStore('images');
          const request = value === undefined ? images.get(key) :
            value ? images.put(value, key) : images.delete(key);
          tx.oncomplete = () => resolve(request.result);
          tx.onabort = () => reject(tx.error);
          db.close();
        };
      });
    }
    // A personal cover never changes the shared default or the reading preference.
    const cover = document.querySelector('.overture .summer');
    if (cover && wallpaper.querySelector('[data-cover-file]')) {
      const pick = wallpaper.querySelector('[data-cover-pick]');
      const reset = wallpaper.querySelector('[data-cover-restore]');
      const file = wallpaper.querySelector('[data-cover-file]');
      const status = wallpaper.querySelector('[data-cover-notice]');
      const original = {src:cover.src, alt:cover.alt};
      let objectURL, version = 0;
      cleanup(() => { version++; if (objectURL) URL.revokeObjectURL(objectURL); });
      function busy(pending) {
        pick.disabled = pending;
        reset.disabled = pending || !objectURL;
        pick.setAttribute('aria-busy', pending);
      }
      async function applyCover(blob, save) {
        const task = ++version;
        const url = blob ? URL.createObjectURL(blob) : null;
        busy(true);
        if (url) {
          const preview = new Image();
          preview.src = url;
          try { await preview.decode(); }
          catch {
            URL.revokeObjectURL(url);
            if (task === version) {
              status.textContent = '图片无法打开，原封面已保留。请另选图片。';
              busy(false);
              if (!save) reset.disabled = false;
            }
            return;
          }
        }
        if (task !== version) {
          if (url) URL.revokeObjectURL(url);
          return;
        }
        if (objectURL) URL.revokeObjectURL(objectURL);
        objectURL = url;
        cover.src = url || original.src;
        cover.alt = url ? '我选择的首页封面' : original.alt;
        status.textContent = url ? '正在使用本机封面，仅自己可见。' : '已还原博客封面。';
        try {
          if (save) await backgroundPreference(blob, 'cover');
        } catch {
          status.textContent = '当前浏览器无法保存，刷新后会恢复原设置。';
        } finally {
          if (task === version) busy(false);
        }
      }
      backgroundPreference(undefined,'cover').then(blob => {
        if (!version && blob instanceof Blob) applyCover(blob,false);
      }).catch(() => { status.textContent = '当前浏览器只支持临时预览。'; });
      pick.onclick = () => file.click();
      reset.onclick = () => applyCover(null,true);
      file.onchange = () => {
        const selected = file.files[0];
        file.value = '';
        if (!selected) return;
        if (!file.accept.split(',').includes(selected.type)) {
          status.textContent = '请选 JPG、PNG、WebP 或 AVIF 图片。';
          return;
        }
        applyCover(selected,true);
      };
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
        if (revision === number) notice.textContent = selection ? '已固定背景，点「跟随文章」恢复自动选择。' : '已恢复站点的阅读背景。';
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
      document.dispatchEvent(new Event('seasonreset'));
      material = initial;
      choices = { [initial]: {...defaults} };
      paintColor();
      try {
        localStorage.removeItem(colorKey);
        localStorage.removeItem(settingsKey);
      } catch {}
      applyMaterial(false);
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
});
