// Reuses the institutional entrance media, timing and .entrada transitions.
export function playOpening(onDone = () => {}) {
  const key = 'spla-immersive-opening';
  try {
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, '1');
  } catch {
    // The opening also works when storage is unavailable.
  }

  const box = document.querySelector('#opening').content.firstElementChild.cloneNode(true);
  const video = box.querySelector('video');
  const skip = box.querySelector('button');
  const logo = box.querySelector('.entrada__logo');
  const destination = document.querySelector('.lab-top .logo__mark');
  const siblings = [...document.querySelectorAll('.lab-top, main, .lab-skip')];
  const events = new AbortController();
  const options = { signal: events.signal };
  let guard;
  let hold;
  let hadKeyboardFocus = false;

  document.body.prepend(box);
  document.documentElement.classList.add('has-entrada');
  siblings.forEach(element => { element.inert = true; });
  box.classList.add('is-armed');
  skip.addEventListener('focus', () => { hadKeyboardFocus = true; }, options);

  function close(fast) {
    if (events.signal.aborted) return;
    events.abort();
    clearTimeout(guard);
    clearTimeout(hold);
    let handoff;
    if (!fast && video.videoWidth && video.videoHeight && video.readyState >= 2) {
      try {
        handoff = document.createElement('canvas');
        handoff.width = video.videoWidth;
        handoff.height = video.videoHeight;
        handoff.className = 'handoff-frame';
        handoff.getContext('2d').drawImage(video, 0, 0);
        document.querySelector('.stage').append(handoff);
      } catch { handoff?.remove(); handoff = undefined; }
    }
    video.pause();
    const a = logo.getBoundingClientRect();
    const b = destination.getBoundingClientRect();
    if (!fast && a.width && b.width) {
      logo.style.transform = `translate(${b.left + b.width / 2 - a.left - a.width / 2}px, ${b.top + b.height / 2 - a.top - a.height / 2 - 48 * (box.classList.contains('is-focus') ? 0 : 1)}px) scale(${b.width / a.width})`;
    }
    box.classList.add('is-out');
    box.classList.toggle('is-fast', fast);
    // Start the dissolve under the outgoing logo while the film is still visible.
    if (handoff) {
      setTimeout(() => handoff.classList.add('is-dissolving'), 550);
      setTimeout(() => handoff.remove(), 2700);
    }
    box.inert = true;
    document.documentElement.classList.remove('has-entrada');
    siblings.forEach(element => { element.inert = false; });
    if (hadKeyboardFocus) document.querySelector('.lab-skip').focus({ preventScroll: true });
    setTimeout(() => {
      video.replaceChildren();
      video.load();
      box.remove();
      onDone();
    }, fast ? 700 : 1300);
  }

  const armGuard = ms => {
    clearTimeout(guard);
    guard = setTimeout(() => close(true), ms);
  };
  const focusLogo = () => box.classList.add('is-focus');

  video.addEventListener('playing', () => {
    box.classList.add('is-playing');
    armGuard((video.duration - video.currentTime) * 1000 + 3200);
  }, options);
  video.addEventListener('waiting', () => armGuard(3000), options);
  video.addEventListener('timeupdate', () => {
    if (video.currentTime >= 4.8) focusLogo();
  }, options);
  video.addEventListener('ended', () => {
    focusLogo();
    hold = setTimeout(() => close(false), 700);
  }, options);
  video.addEventListener('error', () => close(true), options);
  skip.addEventListener('click', () => close(true), options);
  addEventListener('keydown', event => {
    if (['Escape', 'PageDown', 'ArrowDown'].includes(event.key)) close(true);
  }, options);
  addEventListener('wheel', () => close(true), { ...options, passive: true });
  addEventListener('touchmove', () => close(true), { ...options, passive: true });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) close(true);
  }, options);
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', event => {
    if (event.matches) close(true);
  }, options);

  const large = matchMedia('(min-width: 800px)').matches;
  const variant = large ? (matchMedia('(orientation: landscape)').matches ? 'wide' : '1080') : '720';
  for (const format of ['webm', 'mp4']) {
    const source = document.createElement('source');
    source.src = new URL(`../assets/media/entrada-v2-${variant}.${format}`, import.meta.url);
    source.type = `video/${format}`;
    video.append(source);
  }
  armGuard(3500);
  video.play().catch(() => close(true));
  return true;
}
