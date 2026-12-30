Journal.page(({on})=>{
  const panel = document.querySelector('.effects');
  const message = panel.querySelector('p');
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) message.textContent = '系统已开启减少动态效果，文字将直接显示。';
  for (const input of panel.querySelectorAll('[data-effect]')) {
    const key = input.dataset.effect;
    if (key === 'glow') input.value = readerEffects.glow;
    else input.checked = readerEffects[key];
    on(input,'change',()=>{
      readerEffects[key] = key === 'glow' ? Number(input.value) : input.checked;
      document.documentElement.dataset.glow = readerEffects.glow;
      document.dispatchEvent(new Event('effectschange'));
      try {
        localStorage.setItem('reader:effects',JSON.stringify(readerEffects));
        message.textContent = key === 'intro' ? '已保存，下次打开网页生效。' : '已保存。逐段解码在新段落进入视野时生效。';
      } catch { message.textContent = '无法保存，偏好只在本次浏览中生效。'; }
    });
  }
});
