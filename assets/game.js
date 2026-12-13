// Game page: picture gallery (arrows, thumbnails, keys, swipe) and a full-size view.
// A slide with class "gp-video" opens the gameplay video. The page link + "#video" opens it straight away,
// so the video can be shared (the Copy link button copies that link).
(function () {
  const gal = document.getElementById('gallery');
  if (!gal) return;
  const slides = [...gal.querySelectorAll('.gp-slide')];
  const thumbs = [...gal.querySelectorAll('.gp-thumb')];
  const count = gal.querySelector('.gp-count');
  const cap = gal.querySelector('.gp-cap');
  const VIDEO_HASH = '#video';
  const videoIndex = slides.findIndex((s) => s.classList.contains('gp-video'));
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

  // click a picture to see it full size; click the video to watch it
  const lb = document.getElementById('lightbox');
  if (!lb) return;
  const img = lb.querySelector('img');
  const vbox = lb.querySelector('.gp-lb-video');
  const video = vbox ? vbox.querySelector('video') : null;
  const unmute = vbox ? vbox.querySelector('.gp-unmute') : null;
  const copyBtn = vbox ? vbox.querySelector('.gp-copy') : null;
  const copied = vbox ? vbox.querySelector('.gp-copied') : null;
  const isVideo = (k) => !!video && slides[k].classList.contains('gp-video');
  const pageUrl = () => location.href.split('#')[0];
  const setHash = (on) => {
    const want = on ? pageUrl() + VIDEO_HASH : pageUrl();
    if (location.href !== want) history.replaceState(null, '', want);
  };

  function play() {
    if (!video) return;
    video.muted = false;
    const p = video.play();
    // Browsers may block sound until you click; then it starts muted with a "Tap for sound" button.
    if (p && p.catch) p.catch(() => { video.muted = true; video.play().catch(() => {}); if (unmute) unmute.hidden = false; });
  }
  function fill(autoplay) {
    if (isVideo(cur)) {
      img.hidden = true;
      vbox.hidden = false;
      setHash(true);
      if (autoplay) play();
    } else {
      if (video) video.pause();
      if (vbox) vbox.hidden = true;
      img.hidden = false;
      const src = slides[cur].querySelector('img');
      img.src = src.currentSrc || src.src; img.alt = src.alt;
      setHash(false);
    }
  }
  function open(autoplay) {
    fill(autoplay);
    lb.hidden = false;
    document.body.style.overflow = 'hidden';
    lb.querySelector('.gp-lb-close').focus({ preventScroll: true });
  }
  function close() {
    lb.hidden = true;
    document.body.style.overflow = '';
    if (video) video.pause();
    setHash(false);
  }

  slides.forEach((s, k) => {
    const targets = [s.querySelector('img'), s.querySelector('.gp-play')].filter(Boolean);
    targets.forEach((el) => el.addEventListener('click', () => { show(k); open(true); }));
  });
  lb.querySelector('.gp-lb-close').addEventListener('click', close);
  lb.addEventListener('click', (e) => { if (e.target === lb) close(); });
  document.addEventListener('keydown', (e) => {
    if (lb.hidden) return;
    if (e.key === 'Escape') close();
    // arrow keys flip through pictures, but not while the video has focus (they seek it)
    if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && document.activeElement !== video) {
      show(cur + (e.key === 'ArrowLeft' ? -1 : 1));
      fill(false);
    }
  });

  if (unmute) {
    unmute.addEventListener('click', () => { video.muted = false; unmute.hidden = true; if (video.paused) video.play().catch(() => {}); });
    video.addEventListener('volumechange', () => { if (!video.muted) unmute.hidden = true; });
  }

  // Copy link: this page's address + #video
  if (copyBtn) {
    copyBtn.addEventListener('click', async () => {
      const link = pageUrl() + VIDEO_HASH;
      let ok = false;
      try { await navigator.clipboard.writeText(link); ok = true; } catch { /* use the fallback below */ }
      if (!ok) {
        const t = document.createElement('textarea');
        t.value = link; t.setAttribute('readonly', ''); t.style.position = 'fixed'; t.style.opacity = '0';
        document.body.appendChild(t); t.select();
        try { ok = document.execCommand('copy'); } catch { ok = false; }
        t.remove();
      }
      copied.textContent = ok ? 'Link copied' : link;
      copyBtn.classList.toggle('done', ok);
      clearTimeout(copyBtn._t);
      copyBtn._t = setTimeout(() => { copied.textContent = ''; copyBtn.classList.remove('done'); }, 2500);
    });
  }

  // A shared link (…#video) opens the video right away.
  function fromHash() {
    if (location.hash === VIDEO_HASH && videoIndex >= 0) {
      show(videoIndex);
      if (lb.hidden) open(true);
    }
  }
  window.addEventListener('hashchange', fromHash);
  fromHash();
})();
