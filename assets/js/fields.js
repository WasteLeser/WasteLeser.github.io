Journal.page(({on}) => {
  const strip = document.querySelector('.negatives');
  if (strip) {
    const covers = [...strip.querySelectorAll('[aria-controls]')];
    function select(active) {
      for (const cover of covers) {
        const selected = cover === active;
        cover.setAttribute('aria-expanded', selected);
        document.getElementById(cover.getAttribute('aria-controls')).hidden = !selected;
      }
    }
    for (const cover of covers) {
      cover.disabled = false;
      on(cover, 'click', () => {
        const next = cover.getAttribute('aria-expanded') === 'true' ? null : cover;
        select(next);
        history.replaceState({...history.state, entry: next?.closest('article').dataset.entry ?? null}, '');
        if (next && matchMedia('(max-width:850px)').matches) {
          next.closest('article').scrollIntoView({block:'nearest'});
        }
      });
    }
    const saved = history.state?.entry;
    select(saved === null ? null : covers.find(btn => btn.closest('article').dataset.entry === saved) || covers[0]);
    strip.classList.add('interactive');
  }
});
