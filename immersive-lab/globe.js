import {
  TubeGeometry, CatmullRomCurve3, AdditiveBlending, mergeGeometries,
  AmbientLight, DirectionalLight, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  PerspectiveCamera, Scene, SphereGeometry, SRGBColorSpace, TextureLoader, Vector3, WebGLRenderer,
} from './vendor/three-globe-core.js';

const radians = Math.PI / 180;
function point(lat, lon) {
  const a = lat*radians, b = lon*radians;
  return new Vector3(Math.cos(a)*Math.cos(b), Math.sin(a), -Math.cos(a)*Math.sin(b));
}
const saoPaulo = point(-23.55, -46.63);

// Latitude and east-positive longitude of representative national capitals.
const capitals = [
  ['Brasília', -15.79, -47.88], ['Buenos Aires', -34.60, -58.38],
  ['Santiago', -33.45, -70.67], ['Lima', -12.05, -77.04],
  ['Bogotá', 4.71, -74.07], ['Mexico City', 19.43, -99.13],
  ['Washington DC', 38.91, -77.04], ['Ottawa', 45.42, -75.70],
  ['Lisbon', 38.72, -9.14], ['London', 51.51, -.13],
  ['Paris', 48.86, 2.35], ['Berlin', 52.52, 13.41],
  ['Dakar', 14.72, -17.47], ['Cairo', 30.04, 31.24],
  ['Nairobi', -1.29, 36.82], ['Pretoria', -25.75, 28.19],
  ['New Delhi', 28.61, 77.21], ['Tokyo', 35.68, 139.69],
  ['Beijing', 39.90, 116.41], ['Canberra', -35.28, 149.13],
];

function connections() {
  const paths = [];
  const dots = [];
  for (const [, lat, lon] of capitals) {
    const end = point(lat, lon);
    const angle = saoPaulo.angleTo(end);
    const points = [];
    // Spherical interpolation follows the short great-circle path, even at the date line.
    for (let i = 0; i <= 40; i++) {
      const t = i/40;
      const radius = 1.004 + Math.min(.16, angle*.115)*Math.sin(t*Math.PI);
      points.push(saoPaulo.clone().multiplyScalar(Math.sin((1-t)*angle))
        .addScaledVector(end, Math.sin(t*angle)).normalize().multiplyScalar(radius));
    }
    paths.push(new CatmullRomCurve3(points));
    const pos = end.multiplyScalar(1.006);
    dots.push(new SphereGeometry(.012, 8, 6).translate(pos.x, pos.y, pos.z));
  }
  const group = new Group();
  function batch(parts, color, opacity) {
    const geometry = mergeGeometries(parts);
    parts.forEach(part => part.dispose());
    const material = new MeshBasicMaterial({
      color, opacity, transparent: true, depthWrite: false, blending: AdditiveBlending
    });
    group.add(new Mesh(geometry, material));
  }
  // A bright filament and a wider, translucent sheath avoid a fullscreen bloom pass.
  batch(paths.map(path => new TubeGeometry(path, 40, .012, 5)), 0xffac05, .16);
  batch(paths.map(path => new TubeGeometry(path, 40, .0036, 5)), 0xffcc19, .95);
  batch(dots, 0xffdb42, 1);
  return group;
}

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
  const routes = connections();
  earth.add(surface, marker, routes);
  const pivot = new Group();
  const arrival = new Group();
  arrival.add(earth);
  pivot.add(arrival);
  scene.add(pivot, new AmbientLight(0x9ebaff, 1.05));

  const sun = new DirectionalLight(0xffdec4, 2.25);
  sun.position.set(-3, 4, 5);
  scene.add(sun);

  const events = new AbortController();
  const options = { signal: events.signal };
  let frame = 0;
  let drag;
  let disposed = false;
  // Draw once on mount to compile shaders before the first interaction.
  let visible = true;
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
        const dpr = matchMedia('(pointer: coarse)').matches ? 1 : 1.5;
        renderer.setPixelRatio(Math.min(devicePixelRatio, dpr, 640/width));
        renderer.setSize(width, height, false);
        camera.aspect = width / height;
        camera.updateProjectionMatrix();
        needsResize = false;
      }
      renderer.render(scene, camera);
      if (!host.classList.contains('is-ready')) observer.observe(host);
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
    routes.children.forEach(mesh => {
      mesh.geometry.dispose();
      mesh.material.dispose();
    });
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

  let approach = -1;
  function setApproach(value) {
    if (value === approach) return;
    approach = value;
    // Move the camera east over the Atlantic, revealing the curvature of the arcs.
    arrival.rotation.y = -.54 * value;
    arrival.rotation.x = .2 * value;
    routes.visible = value > .01;
    routes.children.forEach((mesh, index) => {
      mesh.material.opacity = [.15, .85, 1][index] * value;
    });
    requestRender();
  }
  return { dispose, setApproach };
}
