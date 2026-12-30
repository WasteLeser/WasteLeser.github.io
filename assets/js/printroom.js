Journal.page(({on})=>{
  const panel = document.querySelector('.type-effects');
  const message = panel.querySelector('p');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const descriptions = {
    cover:'动态封面在首页生效。',
    intro:'开场动画在下次直接打开网页时生效。',
    decode:'逐段解码在新段落进入视野时生效。',
    glitch:'偶发失真只在停留阅读时出现。',
    glow:'高光强度应用于开场、逐段解码和失真。'
  };
  function notice(key) {
    message.textContent = motion.matches ? '系统已开启减少动态效果。偏好仍可保存，页面保持静止。'
      : key ? '已保存。'+descriptions[key] : '各项可单独设置，偏好只保存在本机。';
  }
  notice();
  on(motion,'change',()=>notice());
  for (const input of document.querySelectorAll('[data-effect]')) {
    const key = input.dataset.effect;
    if (input.tagName === 'SELECT') input.value = readerEffects[key];
    else input.checked = readerEffects[key];
    const report = input.closest('details').querySelector('p');
    on(input,'change',()=>{
      readerEffects[key] = key === 'glow' ? Number(input.value) : key === 'hour' ? input.value : input.checked;
      document.documentElement.dataset.glow = readerEffects.glow;
      document.dispatchEvent(new CustomEvent('effectschange',{detail:key}));
      try {
        localStorage.setItem('reader:effects',JSON.stringify(readerEffects));
        if (report === message) notice(key);
        else report.textContent = key === 'rain' && readerEffects.rain ? '已开启雨景，点“开启雨声”可听雨。' : '偏好已保存。';
      } catch { report.textContent = '无法保存，偏好只在本次浏览中生效。'; }
    });
  }
});
