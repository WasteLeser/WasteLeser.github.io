Journal.page(({on})=>{
  const panel = document.querySelector('.effects');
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
  for (const input of panel.querySelectorAll('[data-effect]')) {
    const key = input.dataset.effect;
    if (key === 'glow') input.value = readerEffects.glow;
    else input.checked = readerEffects[key];
    on(input,'change',()=>{
      readerEffects[key] = key === 'glow' ? Number(input.value) : input.checked;
      document.documentElement.dataset.glow = readerEffects.glow;
      document.dispatchEvent(new CustomEvent('effectschange',{detail:key}));
      try {
        localStorage.setItem('reader:effects',JSON.stringify(readerEffects));
        notice(key);
      } catch { message.textContent = '无法保存，偏好只在本次浏览中生效。'; }
    });
  }
});
