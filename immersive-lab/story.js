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
let approach = 0;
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
    // Reuse the decoded picture. The roofline travels independently of the distant city.
    const city = story.querySelector('.city');
    const foreground = city.cloneNode(true);
    foreground.classList.add('facades');
    city.after(foreground);
    const timeline = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: {
        trigger: story,
        start: 'top top',
        endTrigger: orbit,
        end: 'top top',
        scrub: .45,
        onUpdate: ({ progress }) => {
          globe.classList.toggle('is-interactive', progress >= .96);
          nearOrbit = progress >= .58;
          if (nearOrbit) loadGlobe();
        },
      },
    });

    // All geographic plates share the projection and optical axis of the final camera.
    const atlas = story.querySelector('.atlas');
    const plates = ['state', 'brazil', 'world'].map(name => atlas.querySelector('.' + name));
    const origin = atlas.querySelector('.origin');
    const flight = story.querySelector('.flight');
    const ascent = story.querySelector('.ascent');
    const stage = story.querySelector('.stage');
    const clamp = gsap.utils.clamp(0, 1);
    const smooth = x => { const t = clamp(x); return t*t*(3-2*t); };
    let layout;
    function measure() {
      const w = stage.clientWidth, h = stage.clientHeight;
      const size = globe.offsetWidth;
      layout = {
        size, framing: Math.min(w,h), start: 1 - ascent.offsetHeight / (flight.offsetHeight - (innerWidth <= 720 ? h : 0)),
        dx: globe.offsetLeft + size/2 - w/2,
        dy: globe.offsetTop + size/2 - h/2
      };
    }
    const rise = gsap.timeline({ paused: true, defaults: { ease: 'none' } });
    function zoom(progress) {
      const {size, framing, start, dx, dy} = layout;
      rise.time(progress / start);
      const u = (progress - start) / (1 - start);
      if (progress <= start - .12) {
        atlas.style.opacity = globe.style.opacity = '0';
        approach = 0;
        renderer?.setApproach(0);
        return;
      }
      // Exponential pullback keeps the apparent speed roughly constant across scales.
      const settle = smooth((u - .55)/.43);
      const initial = framing*15;
      const diameter = initial * Math.pow(size / initial, Math.max(-.15, u));
      atlas.style.transform = 'translate3d(' + dx*settle + 'px,' + dy*settle + 'px,0)';
      const alpha = [1-smooth((u-.32)/.15), smooth((u+.08)/.10)*(1-smooth((u-.6)/.15)), smooth((u-.16)/.12)];
      plates.forEach((plate, i) => {
        plate.style.opacity = alpha[i];
        if (alpha[i]) plate.style.transform = 'translateZ(0) scale(' + diameter * [.15,.70,1][i] / framing + ')';
      });
      origin.style.opacity = 1 - smooth((u-.75)/.18);
      const reveal = smooth((u-.71)/.11);
      atlas.style.opacity = smooth((progress-start+.12)/.14)*(1-reveal);
      globe.style.opacity = reveal;
      if (reveal) {
        globe.style.transform = 'translate3d(' + dx*(settle-1) + 'px,' + dy*(settle-1) +
          'px,0) scale(' + diameter/size + ')';
      }
      approach = smooth((u-.79)/.21);
      renderer?.setApproach(approach);
    }
    measure();
    const position = { progress: 0 };
    timeline.eventCallback('onUpdate', () => zoom(position.progress));
    const refresh = () => { measure(); zoom(position.progress); };
    ScrollTrigger.addEventListener('refresh', refresh);
    timeline.to(position, {progress: 1, duration: 1}, 0);
    function move(target, from, to, start, duration) {
      rise.fromTo(target, from, {...to, duration}, start);
    }
    move('.city', {scale:1.36, yPercent:-7, rotationX:0}, {scale:1.12, yPercent:2, rotationX:6}, 0,.38);
    move(city, {opacity:1}, {opacity:0}, .16,.19);
    move(foreground, {opacity:0}, {opacity:1}, .13,.05);
    rise.to(foreground, {scale:1.08, yPercent:84, rotationX:8, duration:.25}, .38);
    rise.to(foreground, {opacity:0, duration:.17}, .45);
    move('.skyline', {scale:1.7,yPercent:-8}, {scale:1.02,yPercent:0}, .18,.78);
    move('.sky', {opacity:0}, {opacity:1}, .63,.37);
    move('.stars', {opacity:0}, {opacity:1}, .78,.22);
    // Separate cloud banks travel past the lens, leaving a clear central sightline.
    for (const [layer, side, at] of [['far',1,.59],['mid',-1,.68],['near',1,.77]]) {
      const target = '.cloud-' + layer;
      move(target, {scale:.86, xPercent:side*19, yPercent:-38},
        {scale:1.39, xPercent:side*56, yPercent:52}, at,.29);
      move(target, {opacity:0}, {opacity:.78}, at,.105);
      rise.to(target, {opacity:0,duration:.145}, (at+.145));
    }

    refresh();
    // A direct hash link can land at the end before the first scroll update.
    ScrollTrigger.refresh();
    nearOrbit = timeline.scrollTrigger.progress >= .58;
    if (nearOrbit) loadGlobe();
    globe.classList.toggle('is-interactive', timeline.scrollTrigger.progress >= .96);

    return () => {
      ScrollTrigger.removeEventListener('refresh', refresh);
      globe.style.removeProperty('opacity');
      globe.style.removeProperty('transform');
      foreground.remove();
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
    if (current === generation) {
      renderer = mounted;
      renderer.setApproach(approach);
    }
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
