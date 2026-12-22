import * as T from 'three';
import { lens } from './finish';
import { buildOscar } from './oscar';
import { barWall, screenWall, centreX } from './layout';
import { D, H, PI } from './reconstruct';

type CameraPose = { name: string; x: number; z: number; y: number; heading: number; pitch: number };
const stops: CameraPose[] = [
  { name: 'От входа', x: -1.84, z: 0.035, y: 1.47, heading: 0.824, pitch: -0.117 },
  { name: 'Кресла', x: 0.08, z: 0.061, y: 1.17, heading: 0.135, pitch: -0.055 },
  { name: 'У статуэтки', x: 1.17, z: -0.92, y: 1.45, heading: 0.425, pitch: -0.146 },
  { name: 'Банкетный стол', x: 0.03, z: -1.623, y: 1.5, heading: PI, pitch: -0.167 },
  { name: 'У экрана', x: 2.156, z: -0.15, y: 1.374, heading: -2.09, pitch: -0.094 },
  { name: 'Проектор', x: -1.54, z: -1.416, y: 1.31, heading: 1.955, pitch: -0.073 },
  { name: 'Входная дверь', x: -0.78, z: -0.61, y: 1.41, heading: -1.013, pitch: -0.12 },
];
const rooms: Record<string, { build: typeof buildOscar; views: CameraPose[]; images: number[] }> = {
  'premiya-oskar': { build: buildOscar, views: stops, images: [1, 4, 7] },
};
const { clamp, lerp } = T.MathUtils;
const shortest = (from: number, to: number) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from));
type Motion = Omit<CameraPose, 'name'> & { overview: number; az: number; el: number; range: number };
export async function mount(stage: HTMLElement, slug: string, signal: AbortSignal, fail: () => void) {
  const { build, views, images } = rooms[slug];
  const ui = (s: string) => stage.querySelector<HTMLElement>(s)!;
  const btn = (s: string) => stage.querySelector<HTMLButtonElement>('[data-do=' + s + ']')!;
  const surface = ui('.scene'),
    pins = ui('.spots'),
    help = ui('.help'),
    status = ui('.status'),
    nav = ui('.nav');
  const compact = matchMedia('(max-width:760px),(pointer:coarse)').matches;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const root = import.meta.env.BASE_URL.replace(/\/$/, '') + '/img/rooms/' + slug + '/';
  const loader = new T.TextureLoader();
  const photos = new Map<number, T.Texture>();
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('webgl2', {
    alpha: false,
    antialias: false,
    powerPreference: 'high-performance',
  });
  if (!context) throw Error('WebGL2 unavailable');
  const renderer = new T.WebGLRenderer({ canvas, context, antialias: false });
  const optics = lens(compact);
  let room: ReturnType<typeof build> | undefined;
  const camera = new T.PerspectiveCamera(61, 1, 0.022, 75);
  let width = 0,
    height = 0,
    index = 0,
    frame = 0,
    last = 0,
    tip = 0,
    quality = 0;
  let isPlan = false;
  const observer = new ResizeObserver(resize);
  const target: Motion = { ...views[0], overview: 0, az: -0.64, el: 0.864, range: 1 };
  const pose = { ...target };
  const fields: (keyof Motion)[] = ['x', 'y', 'z', 'heading', 'pitch', 'overview', 'az', 'el', 'range'];
  let flight: { from: Motion; to: Motion; start: number; duration: number } | null = null;
  const keys = new Set<string>();
  const fingers = new Map<number, { x: number; y: number }>();
  const marks: HTMLButtonElement[] = [];
  const cast = new T.Raycaster(),
    floor = new T.Plane(new T.Vector3(0, 1, 0), 0);
  const plinth = () => room!.scene.getObjectByName('plinth')!;
  function clearHint() {
    help.style.opacity = '0';
    window.clearTimeout(tip);
  }
  signal.addEventListener(
    'abort',
    () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      clearHint();
      if (room) room.dispose();
      else photos.forEach((t) => t.dispose());
      optics.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      surface.replaceChildren();
      pins.replaceChildren();
      ui('.dock').hidden = help.hidden = true;
      stage.querySelectorAll<HTMLButtonElement>('.dock button').forEach((button) => (button.onclick = null));
    },
    { once: true },
  );
  canvas.addEventListener('webglcontextlost', fail, { signal });
  status.textContent = 'Собираем 3D-модель…';
  await Promise.all(
    images.map(async (id) => {
      const key = String(id).padStart(2, '0') + '-1600.webp';
      const texture = await loader.loadAsync(root + key);
      if (signal.aborted) {
        texture.dispose();
        return;
      }
      texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      photos.set(id, texture);
    }),
  );
  if (signal.aborted) return;
  room = build(photos, compact);
  surface.replaceChildren(canvas);
  room.paint.probe(renderer, room.scene);
  function request() {
    if (!frame && !signal.aborted) frame = requestAnimationFrame(draw);
  }
  function resize() {
    width = surface.clientWidth;
    height = surface.clientHeight;
    if (!width || !height) return;
    camera.aspect = width / height;
    quality = 0;
    request();
  }
  function constrain(m: Motion) {
    m.x = clamp(m.x, barWall + 0.74, 2.295);
    const corner = clamp((m.x - 1.42) / 0.67, 0, 1);
    m.z = clamp(m.z, -1.69 + 0.87 * corner, 0.15);
    m.pitch = clamp(m.pitch, -1.36, 1.31);
    m.range = clamp(m.range, 0.69, 1.18);
    m.el = clamp(m.el, 0.3, 1.47);
  }
  function motion(forward: number, right: number) {
    const h = target.heading;
    target.x += Math.sin(h) * forward + Math.cos(h) * right;
    target.z += -Math.cos(h) * forward + Math.sin(h) * right;
    constrain(target);
  }
  function draw(now: number) {
    frame = 0;
    if (!room || !height || !width) return;
    const dt = clamp((now - last) / 1000, 0.003, 0.055);
    last = now;
    if (keys.size && !isPlan) {
      const key = (a: string, b: string) => Number(keys.has(a) || keys.has(b));
      motion(
        (key('KeyW', 'ArrowUp') - key('KeyS', 'ArrowDown')) * dt * 1.58,
        (key('KeyD', '') - key('KeyA', '')) * dt * 1.58,
      );
      target.heading += dt * 1.65 * (key('ArrowRight', '') - key('ArrowLeft', ''));
      request();
    }
    if (flight) {
      const t = clamp((now - flight.start) / flight.duration, 0, 1);
      const smooth = t * t * t * (t * (t * 6 - 15) + 10);
      for (const k of fields) pose[k] = lerp(flight.from[k], flight.to[k], smooth);
      if (t >= 1) flight = null;
      request();
    } else {
      for (const k of fields) {
        const diff = target[k] - pose[k];
        if (reduced || Math.abs(diff) < 0.00025) pose[k] = target[k];
        else {
          pose[k] += diff * (1 - Math.exp(-dt * 13));
          request();
        }
      }
    }
    constrain(pose);
    const far = pose.overview;
    const ratio = camera.aspect;
    const vfov = clamp((2 * Math.atan(1.09 / ratio) * 180) / PI, 53, 78);
    const overviewFov = 36;
    const distance = pose.range * Math.max(17.34, 15.58 / ratio);
    const offset = new T.Vector3().setFromSphericalCoords(distance, PI / 2 - pose.el, pose.az);
    const from = new T.Vector3(pose.x, pose.y, pose.z);
    // Lift through the roof before the outward orbital move.
    const slide = far * far;
    const camHeight = lerp(pose.y, offset.y + 0.66, slide) + 1.6 * Math.sin(far * PI);
    camera.position.copy(from).lerp(new T.Vector3(centreX + offset.x, offset.y + 0.66, offset.z), slide);
    camera.position.y = camHeight;
    // Follow a point in front of the guest as the camera rises. At the end
    // of the crane shot the focus coincides with the centre of the model.
    const focus = new T.Vector3(
      2.6 * Math.sin(pose.heading) * Math.cos(pose.pitch),
      2.6 * Math.sin(pose.pitch),
      -2.6 * Math.cos(pose.heading) * Math.cos(pose.pitch),
    ).add(from);
    focus.lerp(new T.Vector3(centreX, 0.66, 0), far);
    camera.lookAt(focus);
    camera.fov = lerp(vfov, overviewFov, far);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    room.shell[4].visible = camHeight < H - 0.48;
    room.shell[0].visible = camera.position.z > -D + 0.12;
    room.shell[1].visible = camera.position.z < D - 0.12;
    room.shell[2].visible = camera.position.x > barWall + 0.12;
    room.shell[3].visible = camera.position.x < screenWall - 0.12;
    plinth().visible = far > 0.25;
    const moving = frame !== 0;
    const pixels = (moving ? (compact ? 0.49 : 0.95) : compact ? 1.35 : 2.26) * 1e6;
    const density = Math.min(
      window.devicePixelRatio,
      compact ? 1.85 : 2,
      Math.sqrt(pixels / (width * surface.clientHeight)),
    );
    if (quality !== density) {
      renderer.setPixelRatio(density);
      renderer.setSize(width, surface.clientHeight, false);
      quality = density;
    }
    room.paint.reflect(
      renderer,
      room.scene,
      camera,
      room.ground,
      far < 0.23 && pose.pitch < (vfov * PI) / 360,
    );
    optics.draw(renderer, room.scene, camera, far);
    stage.dataset.camera = [camera.position.x, camera.position.y, camera.position.z, pose.heading]
      .map((x) => x.toFixed(3))
      .join(',');
    marks.forEach((b, i) => {
      b.hidden = far < 0.995;
      if (b.hidden) return;
      const stop = views[i],
        p = new T.Vector3(stop.x, 0.115, stop.z).project(camera);
      const x = ((p.x + 1) * width) / 2,
        y = ((1 - p.y) * surface.clientHeight) / 2;
      b.style.setProperty('--pin-size', compact ? '36px' : '46px');
      b.style.transform =
        'translate3d(' + (x - (compact ? 18 : 23)) + 'px,' + (y - (compact ? 18 : 23)) + 'px,0)';
      b.style.setProperty('--label-x', clamp(x, 89, width - 89) - x + 'px');
      b.setAttribute('aria-current', String(i === index));
    });
  }
  function renderUI() {
    stage.toggleAttribute('data-plan', isPlan);
    ui('.position strong').textContent = isPlan ? 'Макет зала' : views[index].name;
    ui('.steps').replaceChildren(
      ...views.map((_, i) => {
        const dot = document.createElement('i');
        if (i === index) dot.className = 'current';
        return dot;
      }),
    );
    ui('.steps').hidden = isPlan;
    btn('plan').setAttribute('aria-pressed', String(isPlan));
    btn('plan').ariaLabel =
      btn('plan').title =
      ui('.plan span').textContent =
        isPlan ? 'Войти в зал' : '3D-макет';
    for (const [key, name] of [
      ['plus', isPlan ? 'Приблизить' : 'Шаг вперёд'],
      ['minus', isPlan ? 'Отдалить' : 'Шаг назад'],
    ]) {
      btn(key).title = name;
      btn(key).ariaLabel = name;
    }
    nav.querySelectorAll('button').forEach((el) => {
      el.hidden = isPlan;
    });
  }
  function hint(text: string) {
    clearHint();
    ui('.help span').textContent = text;
    help.hidden = false;
    help.style.opacity = '1';
    tip = window.setTimeout(clearHint, 4800);
  }
  function startFlight(ms: number) {
    flight = reduced
      ? null
      : { from: { ...pose }, to: { ...target }, start: performance.now(), duration: ms };
    if (reduced) Object.assign(pose, target);
    request();
  }
  function jump(i: number, overview = false) {
    clearHint();
    keys.clear();
    fingers.clear();
    const switchMode = isPlan !== overview;
    isPlan = overview;
    index = (i + views.length) % views.length;
    if (!overview) {
      const v = views[index];
      Object.assign(target, v);
      target.heading = shortest(pose.heading, v.heading);
      if (pose.overview === 1) Object.assign(pose, v, { heading: target.heading });
    } else {
      target.az = shortest(pose.az, -0.64);
      target.range = 1;
      target.el = 0.864;
      hint('Вращайте макет и выберите точку');
    }
    target.overview = overview ? 1 : 0;
    renderUI();
    startFlight(switchMode ? 1510 : 1370);
  }
  function interrupt() {
    clearHint();
    if (flight) {
      Object.assign(target, pose);
      target.overview = isPlan ? 1 : 0;
      flight = null;
    }
  }
  function step(d: number) {
    interrupt();
    if (isPlan) target.range -= d * 0.28;
    else motion(d, 0);
    constrain(target);
    request();
  }
  function aim(dx: number, dy: number) {
    if (isPlan) {
      target.az -= dx * 4.62;
      target.el = clamp(target.el + dy * 2, 0.3, 1.47);
    } else {
      target.heading -= ((dx * camera.fov * PI) / 180) * Math.max(camera.aspect, 1.05);
      target.pitch = clamp(target.pitch + (dy * camera.fov * PI) / 180, -1.36, 1.31);
    }
    request();
  }
  function walkTo(x: number, y: number) {
    if (isPlan) return;
    const rect = canvas.getBoundingClientRect();
    cast.setFromCamera(
      new T.Vector2(((x - rect.left) * 2) / width - 1, 1 - ((y - rect.top) * 2) / height),
      camera,
    );
    const hit = cast.ray.intersectPlane(floor, new T.Vector3());
    if (!hit || hit.x < barWall || hit.x > screenWall || Math.abs(hit.z) > D) return;
    target.x = hit.x;
    target.z = hit.z;
    constrain(target);
    startFlight(clamp(Math.hypot(target.x - pose.x, target.z - pose.z) * 550, 380, 1680));
  }
  function separation() {
    const [a, b] = [...fingers.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  }
  let downX = 0,
    downY = 0,
    moved = false;
  surface.addEventListener(
    'pointerdown',
    (e) => {
      if (e.button !== 0 || fingers.size >= 2) return;
      interrupt();
      surface.setPointerCapture(e.pointerId);
      downX = e.clientX;
      downY = e.clientY;
      moved = fingers.size > 0;
      fingers.set(e.pointerId, { x: downX, y: downY });
      request();
    },
    { signal },
  );
  surface.addEventListener(
    'pointermove',
    (e) => {
      const old = fingers.get(e.pointerId);
      if (!old) return;
      const dist = fingers.size === 2 ? separation() : 0;
      fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 4) moved = true;
      if (dist) step((separation() - dist) * 0.009);
      else if (moved) aim((e.clientX - old.x) / width, (e.clientY - old.y) / height);
    },
    { signal },
  );
  surface.addEventListener(
    'pointerup',
    (e) => {
      if (!moved && fingers.has(e.pointerId)) walkTo(e.clientX, e.clientY);
      fingers.delete(e.pointerId);
    },
    { signal },
  );
  for (const evt of ['pointercancel', 'lostpointercapture'] as const)
    surface.addEventListener(evt, (e) => fingers.delete(e.pointerId), { signal });
  surface.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      step(-clamp(e.deltaY, -180, 180) * 0.0036);
    },
    { passive: false, signal },
  );
  stage.addEventListener(
    'keydown',
    (e) => {
      if (e.altKey || e.metaKey || e.ctrlKey) return;
      if (
        ['KeyW', 'KeyS', 'KeyD', 'KeyA', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.code)
      ) {
        e.preventDefault();
        interrupt();
        if (!isPlan) keys.add(e.code);
        else
          aim(
            (+(e.code === 'ArrowRight') - +(e.code === 'ArrowLeft')) * 0.05,
            (+(e.code === 'ArrowDown') - +(e.code === 'ArrowUp')) * 0.05,
          );
        request();
        return;
      }
      const actions: Record<string, () => void> = {
        Home: () => jump(0),
        PageUp: () => jump(index - 1),
        PageDown: () => jump(index + 1),
        '+': () => step(0.45),
        '-': () => step(-0.45),
      };
      if (Object.hasOwn(actions, e.key)) {
        e.preventDefault();
        actions[e.key]();
      }
    },
    { signal },
  );
  window.addEventListener('keyup', (e) => keys.delete(e.code), { signal });
  window.addEventListener(
    'blur',
    () => {
      keys.clear();
      fingers.clear();
    },
    { signal },
  );
  btn('plan').onclick = () => jump(index, !isPlan);
  btn('prev').onclick = () => jump(index - 1);
  btn('next').onclick = () => jump(index + 1);
  btn('reset').onclick = () => jump(0);
  btn('plus').onclick = () => step(0.57);
  btn('minus').onclick = () => step(-0.57);
  views.forEach((v, i) => {
    const b = document.createElement('button'),
      label = document.createElement('span');
    label.textContent = v.name;
    b.ariaLabel = 'Войти — ' + v.name;
    b.type = 'button';
    b.className = 'pin';
    b.hidden = true;
    b.append(label);
    b.onclick = () => {
      surface.focus({ preventScroll: true });
      jump(i);
    };
    pins.append(b);
    marks.push(b);
  });
  resize();
  observer.observe(surface);
  renderUI();
  if (!reduced) {
    pose.x = -1.4;
    pose.z = -1.52;
    pose.y = 1.24;
    pose.heading = 1.93;
    pose.pitch = -0.056;
  }
  status.hidden = true;
  ui('.dock').hidden = false;
  hint(
    compact
      ? 'Ведите пальцем, чтобы осмотреться. Коснитесь пола, чтобы пройти.'
      : 'Потяните мышью · нажмите на пол, чтобы пройти',
  );
  startFlight(2880);
}
