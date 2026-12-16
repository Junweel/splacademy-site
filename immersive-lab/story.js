import { playOpening } from './opening.js';

const motion = matchMedia('(prefers-reduced-motion: no-preference)');
const connection = navigator.connection;
const saveData = connection?.saveData || ['slow-2g','2g'].includes(connection?.effectiveType)
  || (connection?.downlink > 0 && connection.downlink < .7);

try {
  playOpening(motion, saveData);
} finally {
  document.documentElement.classList.remove('opening-pending');
}

// Act II remains ordinary HTML. The globe owns its own lifecycle and never drives the film.
const host = document.querySelector('.globe');
const canvas = host.querySelector('canvas');
let mounted;
let generation = 0;
let near = false;
let loading = false;
async function refreshGlobe() {
  if (!motion.matches || saveData) {
    generation++;
    mounted?.dispose();
    mounted = null;
    host.classList.remove('is-interactive');
    return;
  }
  if (!near || loading || mounted) return;
  const token = generation;
  const context = canvas.getContext('webgl2', {
    alpha: true, antialias: true, powerPreference: 'low-power'
  });
  if (!context) return;
  loading = true;
  try {
    const {mountGlobe} = await import('./globe.js');
    if (token !== generation) return;
    const result = await mountGlobe(canvas, context, document.querySelector('.globe-actions'));
    if (token !== generation) return result.dispose();
    mounted = result;
    mounted.setApproach(1);
    host.classList.add('is-interactive');
  } catch {
    // The same labelled poster is available without WebGL or a successful module load.
  } finally {
    loading = false;
    if (token !== generation && motion.matches) refreshGlobe();
  }
}
if ('IntersectionObserver' in window && !saveData) {
  const observer = new IntersectionObserver(([entry]) => {
    near = entry.isIntersecting;
    refreshGlobe();
  }, {rootMargin:'380px'});
  observer.observe(host);
  // Only a completed screening opts into an idle first draw. Skips stay demand-loaded.
  const dialog = document.querySelector('dialog.entrada');
  dialog.addEventListener('close', () => {
    if (dialog.classList.contains('is-skipped')) return;
    const prepare = () => {
      if (document.hidden || !motion.matches) return;
      near = true;
      refreshGlobe();
    };
    if ('requestIdleCallback' in window) requestIdleCallback(prepare);
    else setTimeout(prepare, 300);
  }, {once:true});
  motion.addEventListener('change', refreshGlobe);
  window.addEventListener('pagehide', event => {
    if (event.persisted) return;
    generation++;
    observer.disconnect();
    mounted?.dispose();
  });
}
