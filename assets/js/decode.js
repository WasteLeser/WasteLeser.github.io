// Keep the original text nodes intact for selection, links, screen readers and saved excerpts.
Journal.page(({on, cleanup, observe, interval}) => {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  if (motion.matches || !window.Highlight || !window.CSS?.highlights || !window.Intl?.Segmenter) return;

  const main = document.getElementById('main-content');
  const targets = 'h1,h2,h3,h4,h5,h6,p,figcaption,blockquote,li,dt,dd,td,th,.post-nav-title,.archive-title';
  const exclude = 'pre,code,kbd,samp,svg,math,rt,button,input,select,textarea,nav:not(.post-nav),[role=status],[aria-live],[aria-hidden=true],[contenteditable],.visually-hidden,[data-no-decode]';
  const symbols = Array.from('ÃÆÐØßÞøξψδΩΣЖЛЯУДΞΘｱｲｳｴｵｶｷｸｹｻﾐﾌﾕﾘﾚ₩‡※░▒▐▤▧▨■◇〓々');
  const segmenter = new Intl.Segmenter('zh', {granularity:'grapheme'});
  const mask = new Highlight(), flash = new Highlight();
  const active = new Map();
  let frame, stopped = false, begun = false;
  CSS.highlights.set('decoding',mask);
  CSS.highlights.set('decode-flash',flash);

  // Measure native glyphs once. The temporary canvas never intercepts clicks or changes line breaks.
  function prepare(block, start, glitch = false) {
    const box = block.getBoundingClientRect();
    if (!box.width || !box.height || box.top >= innerHeight || box.bottom <= 0) return;
    const {clientTop,clientLeft} = block;
    const walker = document.createTreeWalker(block,NodeFilter.SHOW_TEXT);
    const cells = [];
    const top = Math.max(0, -box.top - 160);
    const height = Math.min(box.height - top, innerHeight + 320);
    while (walker.nextNode()) {
      const node = walker.currentNode;
      const parent = node.parentElement;
      if (!node.data.trim() || parent.closest(targets) !== block || parent.closest(exclude)) continue;
      const style = getComputedStyle(parent);
      if (style.visibility !== 'visible') continue;
      const rgb = style.color.match(/[\d.]+/g);
      const lightInk = rgb && Number(rgb[1]) > 145;
      const font = [style.fontStyle,style.fontWeight,style.fontSize,style.fontFamily].join(' ');
      for (const {segment, index} of segmenter.segment(node.data)) {
        if (!segment.trim() || /\p{Extended_Pictographic}/u.test(segment)) continue;
        const range = new Range();
        range.setStart(node,index);
        range.setEnd(node,index + segment.length);
        const r = range.getBoundingClientRect();
        const y = r.top + r.height/2 - box.top - clientTop - top;
        if (!r.width || !r.height || y < 0 || y > height) continue;
        cells.push({range, font, lightInk, width:r.width, y,
          x:r.left + r.width/2 - box.left - clientLeft, next:0});
      }
    }
    if (!cells.length) return;
    if (glitch) {
      if (cells.length < 6) return;
      cells.splice(0, Math.floor(Math.random()*(cells.length-2)));
      cells.length = 3;
    }
    const layer = document.createElement('canvas');
    layer.setAttribute('aria-hidden','true');
    layer.className = 'decode-ink';
    const ctx = layer.getContext('2d');
    if (!ctx) return;
    const scale = Math.min(devicePixelRatio,2);
    layer.width = Math.ceil(box.width*scale);
    layer.height = Math.ceil(height*scale);
    layer.style.cssText = 'width:'+box.width+'px;height:'+height+'px;top:'+top+'px';
    ctx.scale(scale,scale);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const anchor = getComputedStyle(block).position === 'static';
    if (anchor) block.classList.add('decode-anchor');
    block.classList.add('decode-active');
    block.append(layer);
    for (const cell of cells) mask.add(cell.range);
    const duration = glitch ? 140 : Math.min(1750, Math.max(420,cells.length*28));
    active.set(block,{cells,layer,ctx,start,duration,anchor,glitch});
  }

  function finish(block) {
    const item = active.get(block);
    if (!item) return;

    block.classList.remove('decode-active');
    item.layer.remove();
    if (item.anchor) block.classList.remove('decode-anchor');
    for (const cell of item.cells) {
      mask.delete(cell.range);
      flash.delete(cell.range);
    }
    active.delete(block);
  }

  function draw(now) {
    for (const [block, item] of active) {
      const {cells,ctx,layer,start,duration} = item;
      const elapsed = now-start;
      if (elapsed >= duration+220 || !layer.isConnected) {
        finish(block);
        continue;
      }
      // No need to redraw these slowly changing glyphs at the display refresh rate.
      if (now < item.nextPaint) continue;
      item.nextPaint = now + 30;
      ctx.clearRect(0,0,layer.width,layer.height);
      cells.forEach((cell,i) => {
        const age = elapsed - duration*i/cells.length;
        if (age >= 0) {
          if (!cell.resolved) {
            mask.delete(cell.range);
            if (readerEffects.glow) flash.add(cell.range);
            cell.resolved = true;
          }
          if (age >= 175 && !cell.done) {
            flash.delete(cell.range);
            cell.done = true;
          }
          return;
        }
        if (now >= cell.next) {
          cell.next = now + 50 + Math.random()*170;
          cell.symbol = symbols[Math.floor(Math.random()*symbols.length)];
          cell.hot = readerEffects.glow > 0 && Math.random() < .09;
          cell.gray = Math.floor((cell.lightInk ? 144 : 52) + Math.random()*74);
          cell.jitter = Math.random()*1.6-.8;
        }
        const hot = cell.hot && readerEffects.glow > 0;
        const glyph = cell.symbol;
        const x = cell.x + cell.jitter;
        ctx.font = cell.font;
        ctx.fillStyle = hot ? '#fff' : 'rgb('+cell.gray+' '+cell.gray+' '+cell.gray+')';
        if (hot) {
          // A narrow dark penumbra keeps the white flash legible on light paper.
          ctx.shadowColor = cell.lightInk ? '#fff' : '#111';
          ctx.shadowBlur = cell.lightInk ? 6 : 5;
          ctx.fillText(glyph,x,cell.y,cell.width);
          ctx.shadowColor = '#fff';
          ctx.shadowBlur = readerEffects.glow === 1 ? 5 : 16;
        } else {
          ctx.shadowBlur = 0;
          ctx.shadowColor = 'transparent';
        }
        ctx.fillText(glyph,x,cell.y,cell.width);
      });
    }
    frame = active.size ? requestAnimationFrame(draw) : 0;
  }

  on(main,'revealphrase',event=>{
    const block=event.target.closest('h1');
    if(!block || stopped || motion.matches || !readerEffects.decode)return;
    finish(block);
    prepare(block,performance.now()+100);
    if (active.size && !frame) draw(performance.now());
  });
  const visible = new Set();
  const visited = new WeakSet();
  const observer = observe(entries => {
    if (stopped || motion.matches) return;
    let delay = 110;
    for (const {target,isIntersecting,intersectionRatio} of entries) {
      if (!isIntersecting || !intersectionRatio) {
        visible.delete(target);
        finish(target);
        continue;
      }
      if (target.matches('p')) visible.add(target);
      if (visited.has(target)) continue;
      visited.add(target);
      if (!readerEffects.decode || document.body.classList.contains("immersed")) continue;
      prepare(target,performance.now()+delay);
      if (active.has(target)) delay = Math.min(460,delay+85);

    }
    if (active.size && !frame && !document.hidden) draw(performance.now());
  }, {threshold:.001});
  function begin() {
    if (stopped || begun || document.hidden) return;
    begun = true;
    for (const block of main.querySelectorAll(targets)) {
      if (!block.closest(exclude)) observer.observe(block);
    }
  }
  function clear() {
    cancelAnimationFrame(frame);
    frame = 0;
    for (const block of active.keys()) finish(block);
  }
  function stop() {
    stopped = true;
    observer.disconnect();
    visible.clear();
    clear();
    CSS.highlights.delete('decoding');
    CSS.highlights.delete('decode-flash');
  }
  on(document,'effectschange',({detail})=>{
    if (detail === 'glow' && !readerEffects.glow) flash.clear();
    if (detail !== 'decode' && detail !== 'glitch') return;
    for (const [block,item] of active) {
      if (item.glitch === (detail === 'glitch')) finish(block);
    }
  });
  interval(()=>{
    if (document.body.classList.contains("immersed") || stopped || !readerEffects.glitch || active.size || document.hidden ||
        !getSelection()?.isCollapsed || document.querySelector('dialog[open],details[open],.search-overlay:not([hidden])')) return;
    const lines = [...visible].filter(p=>!p.matches(':hover,:focus-within') && p.isConnected);
    if (!lines.length) return;
    prepare(lines[Math.floor(Math.random()*lines.length)],performance.now()+70,true);
    if (active.size) draw(performance.now());
  }, 12000);
  on(document,'immersestart',clear);
  cleanup(stop);
  on(motion,'change',stop);
  let width = innerWidth;
  on(window,'resize',()=>{
    if (width !== innerWidth) clear();
    width = innerWidth;
  });
  on(window,'beforeprint',clear);
  on(document,'keydown',e => {
    if (e.key === 'Escape' && !document.querySelector('dialog[open]')) stop();
  });
  on(main,'pointerdown',e=>{ if (e.pointerType === 'mouse') finish(e.target.closest(targets)); },{capture:true});
  on(document,'selectionchange',()=>{ if (!getSelection()?.isCollapsed) clear(); });
  on(document,'visibilitychange',()=>{
    if (document.hidden) clear();
    else if (active.size && !frame) draw(performance.now());
  });
  const intro = document.querySelector('dialog[data-decode][open]');
  if (intro) on(intro,'close',begin,{once:true});
  else begin();
  on(document,'visibilitychange',begin);
});
