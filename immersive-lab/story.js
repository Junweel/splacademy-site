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

if (gsap && ScrollTrigger && !saveBandwidth) {
  gsap.registerPlugin(ScrollTrigger);
  gsap.matchMedia().add(motion.media, () => {
    document.documentElement.classList.add('has-story');
    const timeline = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: {
        trigger: story,
        start: 'top top',
        endTrigger: orbit,
        end: 'top top',
        scrub: true,
        onUpdate: ({ progress }) => {
          globe.classList.toggle('is-interactive', progress >= .88);
          nearOrbit = progress >= .66;
          if (nearOrbit) loadGlobe();
        },
      },
    });

    timeline
      .fromTo('.city', { scale: 1 }, { yPercent: 27, scale: 1.27, duration: .53 }, 0)
      .fromTo('.sky', { opacity: 0 }, { opacity: 1, duration: .32 }, .12)
      .fromTo('.cloud-far', { yPercent: -50, scale: 1.12, opacity: 0 }, { opacity: 1, duration: .25 }, .12)
      .to('.cloud-far', { yPercent: 80, duration: .65 }, .20)
      .fromTo('.cloud-near', { yPercent: -58, scaleX: -1.3, scaleY: 1.3, opacity: 0 }, { opacity: .85, duration: .2 }, .27)
      .to('.cloud-near', { yPercent: 99, duration: .62 }, .29)
      .fromTo('.stars', { opacity: 0 }, { opacity: 1, duration: .34 }, .47)
      .fromTo(globe, { opacity: 0, scale: .74 }, { opacity: 1, scale: 1, duration: .39 }, .61);

    // A direct hash link can land at the end before the first scroll update.
    ScrollTrigger.refresh();
    nearOrbit = timeline.scrollTrigger.progress >= .66;
    if (nearOrbit) loadGlobe();
    globe.classList.toggle('is-interactive', timeline.scrollTrigger.progress >= .88);

    return () => {
      document.documentElement.classList.remove('has-story');
      globe.classList.remove('is-interactive');
      releaseGlobe();
    };
  });
}


async function loadGlobe() {
  if (pending || renderer || tried || !motion.matches) return;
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
  generation++;
  nearOrbit = false;
  renderer?.dispose();
  renderer = null;
  tried = false;
}

addEventListener('pagehide', event => {
  if (!event.persisted) releaseGlobe();
});

if (motion.matches && !saveBandwidth && !location.hash && !scrollY && !document.hidden) playOpening();
