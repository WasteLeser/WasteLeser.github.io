// One short sequence per full document. The persistent player and Journal never restart it.
(() => {
  const dialog = document.querySelector('[data-decode]');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  if (!readerEffects.intro || !dialog.showModal || motion.matches || location.hash || document.hidden ||
      performance.getEntriesByType('navigation')[0]?.type === 'back_forward') {
    dialog.remove();
    return;
  }
  const symbols = Array.from('ÃÆÐØßÞøξψδΩΣЖЛЯУДΞΘßｱｲｳｴｵｶｷｸｹｻﾐﾌﾕﾘﾚ₩‡※░▒▐▤▧▨■◇〓々');
  const pick = () => symbols[Math.floor(Math.random() * symbols.length)];
  const glyphs = [];
  const counter = dialog.querySelector('[data-counter]');
  for (const line of dialog.querySelectorAll('.dispatch p')) {
    const text = line.textContent;
    line.setAttribute('aria-label', text);
    line.replaceChildren();
    for (const char of text) {
      const cell = document.createElement('span');
      cell.setAttribute('aria-hidden', 'true');
      cell.className = char.codePointAt(0) < 128 ? 'narrow' : 'wide';
      cell.textContent = char === ' ' ? '\u00a0' : pick();
      if (char !== ' ') glyphs.push({cell, char, next:0});
      line.append(cell);
    }
  }
  let frame, timeout, fixed = 0;
  const events = new AbortController();
  const options = {signal:events.signal};
  function finish() {
    cancelAnimationFrame(frame);
    clearTimeout(timeout);
    events.abort();
    if (dialog.open) dialog.close();
    dialog.remove();
  }
  const start = performance.now();
  const total = glyphs.length;
  function draw(now) {
    const elapsed = now - start;
    const count = Math.min(total, Math.floor(Math.max(0, elapsed-240) * total / 1450));
    while (fixed < count) {
      const {cell, char} = glyphs[fixed++];
      cell.textContent = char;
      cell.classList.remove('spark');
      cell.classList.add('resolved');
    }
    counter.textContent = fixed === total ? '已接收' : fixed + ' / ' + total;
    for (let i = fixed; i < total; i++) {
      const glyph = glyphs[i];
      if (now < glyph.next) continue;
      glyph.cell.textContent = pick();
      glyph.cell.classList.toggle('spark', readerEffects.glow > 0 && Math.random() < .09);
      glyph.next = now + 60 + Math.random() * 135;
    }
    if (elapsed >= 2050) {
      dialog.classList.add('leaving');
      return;
    }
    frame = requestAnimationFrame(draw);
  }
  dialog.querySelector('button').addEventListener('click',finish,options);
  dialog.addEventListener('cancel',finish,options);
  window.addEventListener('pagehide',finish,options);
  document.addEventListener('visibilitychange',finish,options);
  motion.addEventListener('change',finish,options);
  timeout = setTimeout(finish, 2260);
  dialog.showModal();
  draw(start);
})();
