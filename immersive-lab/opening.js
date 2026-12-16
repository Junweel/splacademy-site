import { handoff } from './signature.js';

export function playOpening(motion, saveData) {
  const root = document.documentElement;
  const dialog = document.querySelector('dialog.entrada');
  const video = dialog.querySelector('video');
  const skip = dialog.querySelector('button');
  const key = 'spla-immersive-opening';
  const replay = new URLSearchParams(location.search).get('replay') === '1';
  let seen = false;
  try { seen = sessionStorage.getItem(key) === '1'; } catch {}
  if (!root.classList.contains('opening-pending') || !dialog.showModal ||
      !motion.matches || saveData || scrollY || location.hash || (seen && !replay)) return;

  const portrait = matchMedia('(orientation: portrait)');
  const cut = portrait.matches ? 'portrait' : 'wide';
  const events = new AbortController();
  const options = {signal: events.signal};
  let guard;
  let leaving = false;
  function exit(skipped = true) {
    if (leaving) return;
    leaving = true;
    events.abort();
    clearTimeout(guard);
    video.pause();
    handoff(dialog, skipped, () => {
      dialog.close();
      video.removeAttribute('src');
      video.load();
      if (skipped && !location.hash) document.querySelector('.lab-skip').focus({preventScroll:true});
    });
  }
  function watch() {
    clearTimeout(guard);
    if (!document.hidden) guard = setTimeout(exit, 4000);
  }
  function resume() {
    watch();
    video.play().catch(() => { if (!document.hidden) exit(); });
  }
  skip.addEventListener('click', () => exit(), options);
  dialog.addEventListener('cancel', event => {
    event.preventDefault();
    exit();
  }, options);
  video.addEventListener('ended', () => exit(false), options);
  video.addEventListener('error', () => exit(), options);
  video.addEventListener('timeupdate', watch, options);
  motion.addEventListener('change', () => exit(), options);
  window.addEventListener('hashchange', () => exit(), options);
  portrait.addEventListener('change', () => {
    dialog.classList.toggle('reframed', portrait.matches !== (cut === 'portrait'));
  }, options);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      clearTimeout(guard);
      video.pause();
    } else resume();
  }, options);

  dialog.showModal();
  try { sessionStorage.setItem(key,'1'); } catch {}
  video.muted = true;
  video.poster = new URL('./media/film/' + cut + '.webp', import.meta.url).href;
  video.src = new URL('./media/film/' + cut + '.mp4', import.meta.url).href;
  if (!document.hidden) resume();
}
