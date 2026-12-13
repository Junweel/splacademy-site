import { playOpening } from './opening.js';

const { gsap, ScrollTrigger } = window;
const motion = matchMedia('(prefers-reduced-motion: no-preference)');
const connection = navigator.connection;
const saveBandwidth = connection?.saveData || ['slow-2g', '2g'].includes(connection?.effectiveType)
  || (connection?.downlink > 0 && connection.downlink < 0.7);
const story = document.querySelector('.story');
const orbit = document.querySelector('#orbita');
const globe = document.querySelector('.globe');

let pending;
let renderer;
let generation = 0;
let tried = false;
let nearOrbit = false;
let idleJob;
let idleIsNative = false;
let storyActive = false;

if (gsap && ScrollTrigger && !saveBandwidth) {
  gsap.registerPlugin(ScrollTrigger);
  gsap.matchMedia().add(motion.media, () => {
    document.documentElement.classList.add('has-story');
    storyActive = true;
    const timeline = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: {
        trigger: story,
        start: 'top top',
        endTrigger: orbit,
        end: 'top top',
        scrub: .8,
        onUpdate: ({ progress }) => {
          globe.classList.toggle('is-interactive', progress >= .96);
          nearOrbit = progress >= .58;
          if (nearOrbit) loadGlobe();
        },
      },
    });

    timeline
      .fromTo('.city', { scale: 1 }, { yPercent: 5, scale: 1.14, duration: .63 }, 0)
      .fromTo('.sky', { opacity: 0 }, { opacity: 1, duration: .25 }, .52)
      .fromTo('.cloud-far', { yPercent: -20, scale: 1.08, opacity: 0 }, { opacity: .85, duration: .12 }, .56)
      .to('.cloud-far', { yPercent: 55, opacity: 0, duration: .25 }, .70)
      .fromTo('.cloud-mid', { yPercent: -22, scale: 1.15, opacity: 0 }, { opacity: .8, duration: .13 }, .61)
      .to('.cloud-mid', { yPercent: 72, opacity: 0, duration: .22 }, .76)
      .fromTo('.cloud-near', { yPercent: -26, scale: 1.22, opacity: 0 }, { opacity: .8, duration: .13 }, .66)
      .to('.cloud-near', { yPercent: 88, opacity: 0, duration: .20 }, .80)
      .fromTo('.stars', { opacity: 0 }, { opacity: 1, duration: .22 }, .78)
      .fromTo(globe, { opacity: 0, scale: .82 }, { opacity: 1, scale: 1, duration: .18 }, .82);

    // A direct hash link can land at the end before the first scroll update.
    ScrollTrigger.refresh();
    nearOrbit = timeline.scrollTrigger.progress >= .58;
    if (nearOrbit) loadGlobe();
    globe.classList.toggle('is-interactive', timeline.scrollTrigger.progress >= .96);

    return () => {
      storyActive = false;
      document.documentElement.classList.remove('has-story');
      globe.classList.remove('is-interactive');
      releaseGlobe();
    };
  });
}


async function loadGlobe() {
  if (pending || renderer || tried || !motion.matches || !storyActive || saveBandwidth) return;
  const canvas = globe.querySelector('canvas');
  const context = canvas.getContext('webgl2', {
    alpha: true, antialias: true, powerPreference: 'low-power',
  });
  if (!context) {
    tried = true;
    return;
  }
  const current = generation;
  pending = import('./globe.js').then(async ({ mountGlobe }) => {
    if (current !== generation) return;
    const mounted = await mountGlobe(canvas, context, document.querySelector('.globe-actions'));
    if (current === generation) renderer = mounted;
    else mounted.dispose();
  }).catch(() => {
    if (current === generation) tried = true;
  }).finally(() => {
    pending = null;
    if (current !== generation && nearOrbit) loadGlobe();
  });
}

function releaseGlobe() {
  if (idleJob !== undefined) {
    if (idleIsNative) cancelIdleCallback(idleJob); else clearTimeout(idleJob);
    idleJob = undefined;
  }
  generation++;
  nearOrbit = false;
  renderer?.dispose();
  renderer = null;
  tried = false;
}

addEventListener('pagehide', event => {
  if (!event.persisted) releaseGlobe();
});

function warmGlobe() {
  if (!storyActive || saveBandwidth || !motion.matches || idleJob !== undefined) return;
  const run = () => { idleJob = undefined; if (!document.hidden) loadGlobe(); };
  idleIsNative = typeof requestIdleCallback === 'function';
  idleJob = idleIsNative ? requestIdleCallback(run, { timeout: 2500 }) : setTimeout(run, 800);
}
if (motion.matches && !saveBandwidth && !location.hash && !scrollY && !document.hidden) {
  if (!playOpening(warmGlobe)) warmGlobe();
} else warmGlobe();
document.documentElement.classList.remove('opening-pending');
