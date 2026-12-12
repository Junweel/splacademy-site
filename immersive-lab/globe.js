import {
  AmbientLight, DirectionalLight, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  PerspectiveCamera, Scene, SphereGeometry, SRGBColorSpace, TextureLoader, Vector3, WebGLRenderer,
} from './vendor/three-globe-core.js';

const radians = Math.PI / 180;
const latitude = -23.55 * radians;
const longitude = -46.63 * radians;
const saoPaulo = new Vector3(
  Math.cos(latitude) * Math.cos(longitude),
  Math.sin(latitude),
  -Math.cos(latitude) * Math.sin(longitude),
);

export async function mountGlobe(canvas, context, actions) {
  const host = canvas.parentElement;
  const scene = new Scene();
  const camera = new PerspectiveCamera(33, 1, .1, 30);
  camera.position.copy(saoPaulo);
  camera.lookAt(0, 0, 0);
  const orientation = camera.quaternion.clone().invert();
  camera.position.set(0, 0, 4.32);
  camera.lookAt(0, 0, 0);

  const map = await new TextureLoader().loadAsync(new URL('./media/earth-map.webp', import.meta.url).href);
  map.colorSpace = SRGBColorSpace;
  let renderer;
  try {
    renderer = new WebGLRenderer({ canvas, context });
  } catch (error) {
    map.dispose();
    throw error;
  }

  const surface = new Mesh(new SphereGeometry(1, 48, 32), new MeshStandardMaterial({ map, roughness: 1 }));
  const marker = new Mesh(new SphereGeometry(.022, 12, 8), new MeshBasicMaterial({ color: 0xf5c518 }));
  marker.position.copy(saoPaulo).multiplyScalar(1.004);
  const earth = new Group();
  earth.quaternion.copy(orientation);
  earth.add(surface, marker);
  const pivot = new Group();
  pivot.add(earth);
  scene.add(pivot, new AmbientLight(0x9ebaff, 1.05));

  const sun = new DirectionalLight(0xffdec4, 2.25);
  sun.position.set(-3, 4, 5);
  scene.add(sun);

  const events = new AbortController();
  const options = { signal: events.signal };
  let frame = 0;
  let drag;
  let disposed = false;
  let visible = false;
  let needsResize = true;
  const resize = new ResizeObserver(() => {
    needsResize = true;
    requestRender();
  });
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    requestRender();
  });

  function requestRender() {
    if (frame || !visible || document.hidden || disposed || context.isContextLost()) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      if (!visible || disposed || document.hidden || context.isContextLost()) return;
      if (needsResize) {
        const width = host.clientWidth;
        const height = host.clientHeight;
        if (!width || !height) return;
        renderer.setPixelRatio(Math.min(devicePixelRatio, matchMedia('(pointer: coarse)').matches ? 1 : 1.5));
        renderer.setSize(width, height, false);
        camera.aspect = width / height;
        camera.updateProjectionMatrix();
        needsResize = false;
      }
      renderer.render(scene, camera);
      host.classList.add('is-ready');
      actions.hidden = false;
    });
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    cancelAnimationFrame(frame);
    resize.disconnect();
    observer.disconnect();
    events.abort();
    host.classList.remove('is-ready');
    actions.hidden = true;
    map.dispose();
    surface.geometry.dispose();
    surface.material.dispose();
    marker.geometry.dispose();
    marker.material.dispose();
    renderer.dispose();
  }

  actions.addEventListener('click', event => {
    const button = event.target.closest('button[data-turn]');
    if (!button) return;
    const turn = Number(button.dataset.turn);
    pivot.rotation.y = turn ? pivot.rotation.y + turn * .33 : 0;
    requestRender();
  }, options);
  canvas.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    drag = { x: event.clientX, id: event.pointerId };
    canvas.setPointerCapture(event.pointerId);
  }, options);
  canvas.addEventListener('pointermove', event => {
    if (event.pointerId !== drag?.id) return;
    pivot.rotation.y += (event.clientX - drag.x) * .009;
    drag.x = event.clientX;
    requestRender();
  }, options);
  canvas.addEventListener('lostpointercapture', () => { drag = null; }, options);
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    host.classList.remove('is-ready');
    actions.hidden = true;
  }, options);
  canvas.addEventListener('webglcontextrestored', () => {
    needsResize = true;
    requestRender();
  }, options);
  document.addEventListener('visibilitychange', requestRender, options);
  resize.observe(host);
  observer.observe(host);

  return { dispose };
}
