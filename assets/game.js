// Game page: picture gallery (arrows, thumbnails, keys, swipe) and a full-size view
(function () {
  const gal = document.getElementById('gallery');
  if (!gal) return;
  const slides = [...gal.querySelectorAll('.gp-slide')];
  const thumbs = [...gal.querySelectorAll('.gp-thumb')];
  const count = gal.querySelector('.gp-count');
  const cap = gal.querySelector('.gp-cap');
  let cur = 0;
  function show(i) {
    cur = (i + slides.length) % slides.length;
    slides.forEach((s, k) => { const on = k === cur; s.classList.toggle('on', on); s.hidden = !on; });
    thumbs.forEach((t, k) => { const on = k === cur; t.classList.toggle('on', on); if (on) t.setAttribute('aria-current', 'true'); else t.removeAttribute('aria-current'); });
    if (count) count.textContent = (cur + 1) + ' / ' + slides.length;
    if (cap) cap.textContent = (slides[cur].querySelector('figcaption') || {}).textContent || '';
    const t = thumbs[cur];
    if (t && t.parentElement.scrollWidth > t.parentElement.clientWidth) t.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
  }
  gal.querySelector('.gp-arrow.prev').addEventListener('click', () => show(cur - 1));
  gal.querySelector('.gp-arrow.next').addEventListener('click', () => show(cur + 1));
  thumbs.forEach((t, k) => t.addEventListener('click', () => show(k)));
  gal.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') { show(cur - 1); e.preventDefault(); }
    if (e.key === 'ArrowRight') { show(cur + 1); e.preventDefault(); }
  });
  // swipe on touch screens
  let x0 = null;
  const stage = gal.querySelector('.gp-stage');
  stage.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; }, { passive: true });
  stage.addEventListener('touchend', (e) => {
    if (x0 === null) return;
    const dx = e.changedTouches[0].clientX - x0; x0 = null;
    if (Math.abs(dx) > 40) show(cur + (dx < 0 ? 1 : -1));
  });
  // click a picture to see it full size
  const lb = document.getElementById('lightbox');
  if (lb) {
    const img = lb.querySelector('img');
    const close = () => { lb.hidden = true; document.body.style.overflow = ''; };
    slides.forEach((s) => s.querySelector('img').addEventListener('click', () => {
      const src = s.querySelector('img');
      img.src = src.currentSrc || src.src; img.alt = src.alt;
      lb.hidden = false; document.body.style.overflow = 'hidden';
      lb.querySelector('.gp-lb-close').focus();
    }));
    lb.addEventListener('click', (e) => { if (e.target !== img) close(); });
    document.addEventListener('keydown', (e) => {
      if (lb.hidden) return;
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        show(cur + (e.key === 'ArrowLeft' ? -1 : 1));
        const src = slides[cur].querySelector('img'); img.src = src.currentSrc || src.src; img.alt = src.alt;
      }
    });
  }
})();
