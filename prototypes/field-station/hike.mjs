import * as T from './three.module.js';
import { fieldWorld, shore, road } from './prairie.mjs';
import { buildings } from './outpost.mjs';
import { ambience } from './sound.mjs';
import { riverWorks, stops } from './shore.mjs';
const el = (id) => document.getElementById(id);
const screen = el('approach'),
  view = el('vista'),
  hero = document.querySelector('.hero img'),
  enter = el('enter'),
  voice = el('voice');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const events = new AbortController();
const sound = ambience(el('audioSwitch'), events.signal);
const on = (o, type, f) => o.addEventListener(type, f, { signal: events.signal });
const held = new Set(),
  clamp = T.MathUtils.clamp;
let renderer,
  run,
  frame = 0,
  last = 0,
  t = 0,
  auto = false,
  started = false,
  done = false,
  arrived = false,
  crossed = false;
let x = 0,
  d = 0,
  heading = 0,
  pitch = -0.084,
  stickX = 0,
  stickY = 0,
  drag = null,
  joystick = null;
let vx = 0,
  vd = 0,
  pending = false,
  works;
const bay = [3.57, 39.01],
  junction = [0, 35.8];
const turn = [[3.57, 37.4], [3.27, 36.53], [2.48, 36.02], junction];
const obstacles = [
  [3.22, 8.41, 0.36, 1.27],
  [-4.6, 14, 0.36, 0],
  [-12.74, 34, 0.64, 0],
  [-14.87, 25.54, 0.38, 0],
  [3.57, 39.01, 0.92, 0],
];
function clearObstacles() {
  for (const [a, b, r, width] of obstacles) {
    const edge = clamp(x, a - width, a + width);
    const distance = Math.hypot(x - edge, d - b);
    if (distance >= r) continue;
    const theta = Math.atan2(d - b, x - edge);
    x = edge + Math.cos(theta) * r;
    d = b + Math.sin(theta) * r;
  }
}
const angle = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const camera = new T.PerspectiveCamera(54, 1, 0.04, 215),
  scene = new T.Scene();
function resize() {
  const w = view.clientWidth,
    h = view.clientHeight;
  const aspect = w / h;
  camera.aspect = aspect;
  camera.fov = clamp(T.MathUtils.radToDeg(2 * Math.atan(0.59 / aspect)), 51, 110);
  camera.updateProjectionMatrix();
  const scale = Math.min(1.25, devicePixelRatio, 1512 / w, 980 / h);
  renderer.setSize(Math.round(w * scale), Math.round(h * scale), false);
}
function finish() {
  if (done) return;
  if (!renderer) {
    if (!run && enter.disabled) {
      el('skip').disabled = true;
      pending = true;
      return;
    }
    done = true;
    screen.hidden = true;
    events.abort();
    draw();
    return;
  }
  done = true;
  clear();
  screen.classList.add('onDuty');
  document.body.classList.add('survey');
  el('notes').hidden = false;
  el('skip').hidden = true;
  window.world = survey;
  el('field').append(el('pins'));
  survey.reset();
  if (crossed) s.log.push('14:18　越过最后一块路牌。收到前哨消息，水弯的回传中断了。');
  s.log.push('14:20　抵达原野观测站。');
  document.body.classList.add('arrival');
  draw();
  resize();
}
function clear() {
  held.clear();
  vx = vd = stickX = stickY = 0;
  drag = joystick = null;
  auto = false;
  el('thumb').style.transform = '';
}
function manual() {
  started = true;
  auto = false;
  aim = null;
  if (done && s.stage === 'field' && !car() && route.length) {
    route = [];
    job = '';
    paused = false;
    where = nearest();
    draw(false);
  }
}
function toggle() {
  if (reduced.matches || arrived) return finish();
  const walking = !auto;
  clear();
  started = true;
  auto = walking;
  updatePrompt();
}
function input() {
  on(enter, 'click', toggle);
  on(window, 'keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key.toLowerCase();
    if (done) {
      if (k === 'escape' && el('book').open) {
        toggleNotes();
        return;
      }
      if (s.stage !== 'field' || el('book').open) return;
      if (k === ' ' && !e.target.closest('button,summary,a')) {
        e.preventDefault();
        if (!e.repeat) survey.pause();
        return;
      }
      if (k === 'escape') {
        if (route.length && !paused) survey.pause();
        held.clear();
        return;
      }
      if (k === 'f') {
        if (!e.repeat) el('actions').querySelector('button.main')?.click();
        return;
      }
      if (car()) return;
    }
    if (k === 'escape') {
      clear();
      return;
    }
    if (
      ![
        'w',
        's',
        'a',
        'd',
        'arrowup',
        'arrowdown',
        'arrowright',
        'arrowleft',
        'q',
        'e',
        'shift',
      ].includes(k)
    )
      return;
    e.preventDefault();
    if (!e.repeat) {
      held.add(k);
      manual();
    }
  });
  on(window, 'keyup', (e) => held.delete(e.key.toLowerCase()));
  on(window, 'blur', clear);
  on(document, 'visibilitychange', () => {
    if (document.hidden) {
      last = 0;
      clear();
    }
  });
  on(view, 'pointerdown', (e) => {
    if (e.button !== 0 || drag || (done && (s.stage !== 'field' || car() || el('book').open))) return;
    view.setPointerCapture(e.pointerId);
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
  });
  on(view, 'pointermove', (e) => {
    if (!drag || drag.id !== e.pointerId) return;
    const factor = 2.65 / Math.min(view.clientWidth, view.clientHeight);
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y;
    if (!dx && !dy) return;
    manual();
    heading += dx * factor;
    pitch = clamp(pitch - dy * factor, -1.15, 1.14);
    drag.x = e.clientX;
    drag.y = e.clientY;
  });
  on(view, 'lostpointercapture', () => (drag = null));
  const stick = el('stick');
  function shift(e) {
    if (e.pointerId !== joystick) return;
    const b = stick.getBoundingClientRect(),
      a = e.clientX - b.x - b.width / 2,
      c = e.clientY - b.y - b.height / 2;
    const amp = Math.max(32, Math.hypot(a, c));
    stickX = a / amp;
    stickY = -c / amp;
    el('thumb').style.transform = 'translate(' + stickX * 26 + 'px,' + -stickY * 26 + 'px)';
  }
  on(stick, 'pointerdown', (e) => {
    if (done && (car() || s.stage !== 'field')) return;
    manual();
    joystick = e.pointerId;
    stick.setPointerCapture(joystick);
    shift(e);
  });
  on(stick, 'pointermove', shift);
  on(stick, 'lostpointercapture', () => {
    stickX = stickY = 0;
    joystick = null;
    el('thumb').style.transform = '';
  });
  on(window, 'resize', resize);
}
function update(dt) {
  const key = (a, b) => Number(held.has(a) || held.has(b));
  heading += (key('e') - key('q')) * dt * 1.72;
  const lateral = key('d', 'arrowright') - key('a', 'arrowleft') + stickX;
  const ahead = key('w', 'arrowup') - key('s', 'arrowdown') + stickY;
  const speed = (held.has('shift') ? 6.3 : 4.25) / Math.max(1, Math.hypot(lateral, ahead));
  let tx = 0,
    td = 0;
  if (auto) {
    const target = 36;
    if (Math.hypot(x, target - d) < 0.36) {
      finish();
      return;
    }
    // Approach the road along the near side of the sign or windsock first.
    const detour = (d < 8.8 && x > 1.57 && d > 3) || (d < 14.38 && x < -4.23 && d > 10);
    const dist = Math.hypot(x, detour ? 0 : target - d);
    const scale = Math.min(4.45 / dist, 2.2);
    tx = -x * scale;
    td = detour ? 0 : (target - d) * scale;
    const align = 1 - Math.exp(-dt * 4);
    heading += angle(Math.atan2(-x, 40 - d) - heading) * align;
    pitch += (-0.084 - pitch) * align;
  } else {
    tx = (Math.cos(heading) * lateral + Math.sin(heading) * ahead) * speed;
    td = (Math.cos(heading) * ahead - Math.sin(heading) * lateral) * speed;
  }
  const damp = 1 - Math.exp(-dt * 20);
  vx += (tx - vx) * damp;
  vd += (td - vd) * damp;
  if (Math.abs(vx) < 0.0001) vx = 0;
  if (Math.abs(vd) < 0.0001) vd = 0;
  const oldX = x,
    oldD = d;
  d = clamp(d + vd * dt, -9, 38.3);
  x = clamp(x + vx * dt, shore(d) + 0.35, 16);
  clearObstacles();
  if (d >= 8.4) crossed = true;
  arrived = d >= 35.6 && x >= -2.7 && x <= 6.85;
  camera.position.set(x, 1.68, -d);
  camera.rotation.set(pitch, -heading, 0, 'YXZ');
  const wind = 0.5 + 0.5 * Math.sin(0.54 * x + 0.24 * d - t * 1.85 + Math.sin(d * 0.45 + t * 0.36));
  sound(
    dt,
    t,
    wind,
    Math.hypot(x - oldX, d - oldD) / (dt || 1),
    x - shore(d),
    Math.abs(x - road(d)) > 1.6,
    heading,
  );
  const caption = arrived
    ? '檐下就是工位。'
    : x < shore(d) + 2.2
      ? '河水已经漫过岸边的草根。'
      : d < 8.4 && !crossed
        ? '过了这块路牌，就只剩前哨的灯了。'
        : d < 23
          ? '前哨来讯　·　水弯的回传断了。'
          : '灯还亮着。檐下停着一辆巡检车。';
  if (voice.textContent !== caption) voice.textContent = caption;
  updatePrompt();
}
function updatePrompt() {
  const button = auto
    ? '停下看看'
    : arrived
      ? '走进观测站　→'
      : started
        ? '沿路去前哨　↑'
        : '进入无人区　↑';
  if (enter.textContent !== button) enter.textContent = button;
  screen.classList.toggle('moving', started);
}
function tick(now) {
  const dt = last ? clamp((now - last) / 1000, 0, 0.1) : 0;
  last = now;
  if (!reduced.matches) t += dt;
  if (done) patrol(dt);
  else update(dt);
  run(t, dt);
  renderer.render(scene, camera);
  frame = requestAnimationFrame(tick);
}
async function launch() {
  const clouds = new T.TextureLoader().loadAsync('./sky-loop-v01.webp');
  const [sky] = await Promise.all([clouds, hero.decode()]);
  if (done) return;
  const context = view.getContext('webgl2', {
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  });
  if (!context) throw new Error('WebGL 2 unavailable');
  renderer = new T.WebGLRenderer({ canvas: view, context, antialias: true });
  renderer.outputColorSpace = T.SRGBColorSpace;
  scene.fog = new T.FogExp2(0xc8e3bd, 0.0068);
  scene.background = new T.Color('#a9e1ca');
  const landscape = fieldWorld(scene, sky),
    station = buildings(scene, hero);
  works = riverWorks(scene);
  works.refresh();
  works.rover.visible = true;
  park();
  run = (time, dt) => {
    landscape(time, x, d);
    station(time);
    works.animate(time, dt);
  };
  resize();
  input();
  tick(performance.now());
  enter.disabled = false;
  if (pending) finish();
}
// After the prologue the same camera and weather remain active.
let stage = '',
  aim = null,
  driveHeading = 0,
  wheelHeading = 0,
  returnEye = null;
function park() {
  works.rover.position.set(bay[0], 0.004, -bay[1]);
  works.rover.rotation.y = 0;
}
function nextJob() {
  return route.find((p) => p[2])?.[2] || '';
}
function toggleNotes() {
  const open = !el('book').open;
  el('book').open = open;
  document.body.classList.toggle('reading', open);
  el('notes').textContent = open ? '合上手记' : '现场手记';
  if (open) {
    clear();
    if (route.length && !paused) survey.pause();
  }
}
el('notes').onclick = toggleNotes;
el('summary').onclick = (e) => {
  if (done) {
    e.preventDefault();
    toggleNotes();
  }
};
function aimAt(id) {
  const [, , a, b, h] = stops[id];
  aim = { angle: Math.atan2(a - x, b - d), tilt: Math.atan2(h - 1.68, Math.hypot(a - x, b - d)) };
}
function nearest() {
  return (
    Object.keys(stops).find(
      (id) => Math.hypot(x - stops[id][0], d - stops[id][1]) < (id === 'station' ? 3 : 1.59),
    ) || ''
  );
}
function changePosition(a, b, free = false) {
  d = clamp(b, -9, car() ? bay[1] : 38.3);
  x = clamp(a, shore(d) + 0.42, 16);
  if (free) clearObstacles();
  s.x = 399 + x * 12;
  s.y = 115 + (35.8 - d) * 6;
}
const survey = {
  capture(id) {
    if (s.photos[id]) return s.photos[id];
    const pic = this.lens(id);
    s.photos[id] = pic;
    return pic;
  },
  lens(id) {
    const [a, b, , h] = stops[id],
      isPost = id === 'post';
    const lens = new T.PerspectiveCamera(26, 420 / 205, 0.035, 215);
    const front = isPost ? -12.25 : -16.448;
    lens.position.set(clamp(x, a - 0.45, a + 0.45), car() ? 1.254 : 1.66, -clamp(d, b - 0.65, b + 0.65));
    const center = new T.Vector3(front, 0, -h);
    lens.lookAt(center);
    const dist = lens.position.distanceTo(center);
    lens.fov = T.MathUtils.radToDeg(2 * Math.atan((isPost ? 1.13 : 0.875) / dist));
    lens.updateProjectionMatrix();
    lens.projectionMatrix.elements[9] = 2 * (isPost ? 0.68 : (181 - (s.water - 40) * 4) / 205) - 1;
    lens.projectionMatrixInverse.copy(lens.projectionMatrix).invert();
    lens.updateMatrixWorld();
    const project = (v) => {
      const p = new T.Vector3(front, 0.036 * (v - s.water), -h).project(lens);
      return (1 - p.y) * 102.5;
    };
    const snap = document.createElement('canvas');
    snap.width = 840;
    snap.height = 410;
    const was = works.rover.visible;
    try {
      works.rover.visible = false;
      renderer.setSize(840, 410, false);
      renderer.render(scene, lens);
      snap.getContext('2d').drawImage(view, 0, 0);
    } finally {
      works.rover.visible = was;
      resize();
      renderer.render(scene, camera);
    }
    return { image: snap.toDataURL('image/png'), y: project };
  },
  reset() {
    clear();
    stop();
    changePosition(0, 35.8);
    where = 'station';
    driveHeading = -1.9;
    aim = { angle: -0.82, tilt: -0.03 };
    if (!crossed || reduced.matches) {
      heading = aim.angle;
      pitch = aim.tilt;
    }
    works.refresh();
    works.rover.visible = true;
    park();
    returnEye = null;
  },
  depart() {
    clear();
    stop();
    works.refresh();
    returnEye = null;
    changePosition(...(car() ? bay : junction));
    where = 'station';
    wheelHeading = driveHeading = Math.PI;
    aim = { angle: -1.8, tilt: -0.12 };
    if (car() || reduced.matches) {
      heading = aim.angle;
      pitch = aim.tilt;
    }
  },
  select(id) {
    if (s.stage !== 'field') return;
    if (id === 'station' && !available() && car()) return tell('还没取到资料，可以先派车去设备或水尺。');
    if (id === 'station' && where === 'station' && !route.length && available()) return home();
    this.travel([id]);
  },
  travel(ids) {
    clear();
    stop();
    aim = null;
    if (car() && x > 0.01 && ids[0] !== 'station') {
      for (const point of turn) if (point[0] < x - 0.01 || point[1] < d - 0.01) route.push(point);
    }
    for (const id of ids) {
      if (car() && id === 'station') {
        for (const point of [...turn].reverse())
          if (point[0] > x + 0.01 || point[1] > d + 0.01) route.push(point);
        route.push([...bay, id]);
      } else route.push([...stops[id].slice(0, 2), id]);
    }
    where = '';
    job = nextJob();
    draw(false);
  },
  pause() {
    if (!route.length) {
      clear();
      return;
    }
    paused = !paused;
    draw(false);
  },
  hud() {
    el('pause').disabled = !route.length;
    el('pause').textContent = paused ? '继续' : car() ? '暂停' : '停步';
    el('tips').textContent = car()
      ? '巡检车自动取证 · 选地点可改派'
      : '选地点前往 · WASD 接管 · 拖动或 Q/E 环顾 · F 操作';
    el('loc').textContent = paused
      ? '已停步'
      : route.length
        ? '前往' + sites[job][2]
        : where
          ? sites[where][2]
          : '河岸';
    for (const id in stops) el('go-' + id).classList.toggle('headingTo', id === job);
    if (!car() && !route.length && !where) el('pause').disabled = true;
  },
  sync(newStage) {
    document.body.dataset.stage = newStage;
    document.body.classList.toggle('remote', car());
    document.body.classList.toggle('observing', newStage === 'field' && !!where && !route.length);
    if (stage === newStage) return;
    stage = newStage;
    clear();
    if (el('book').open) toggleNotes();
    if (stage === 'field') el('pause').onclick = survey.pause;
    if (['home', 'desk', 'plan', 'end', 'evidence'].includes(stage)) {
      if (stage === 'desk' && car() && !reduced.matches) {
        returnEye = camera.position.clone();
        pitch = camera.rotation.x;
        heading = -camera.rotation.y;
      }
      changePosition(...junction);
      aim = { angle: -0.82, tilt: -0.03 };
      park();
    }
    if (stage === 'field' && car()) works.rover.visible = true;
  },
};
function patrol(dt) {
  const moving = s.stage === 'field' && !el('book').open;
  const ox = x,
    od = d;
  if (moving && route.length && !paused) {
    const [a, b, id] = route[0],
      distance = Math.hypot(a - x, b - d);
    const step = dt * (car() ? (x > 1.9 ? 3.65 : 6.65) : 5.35);
    if (distance > 0.01) driveHeading = Math.atan2(a - x, b - d);
    const u = distance > 0 ? Math.min(1, step / distance) : 1;
    changePosition(x + (a - x) * u, d + (b - d) * u);
    aim = { angle: driveHeading, tilt: -0.14 };
    if (distance < 3.8 && id && id !== 'station') aimAt(id);
    if (distance <= step + 0.001) {
      route.shift();
      where = route.length ? '' : id || '';
      job = nextJob();
      if (id === 'station' && available() && !route.length) {
        home();
      } else if (id) {
        if (car()) {
          if (id === 'meter') meter();
          else if (id === 'post') post();
          else if (id !== 'station') photo(id);
        }
        if (!route.length) aimAt(id);
        draw(false);
      }
    }
  } else if (moving && !route.length && !car()) {
    const key = (a, b) => Number(held.has(a) || held.has(b));
    const side = key('d', 'arrowright') - key('a', 'arrowleft') + stickX;
    const front = key('w', 'arrowup') - key('s', 'arrowdown') + stickY;
    const spin = key('e') - key('q');
    if (side || front || drag || spin) aim = null;
    heading += spin * dt * 1.72;
    const rate = (held.has('shift') ? 6.3 : 4.25) / Math.max(1, Math.hypot(side, front)),
      k = 1 - Math.exp(-dt * 20);
    vx += ((Math.cos(heading) * side + Math.sin(heading) * front) * rate - vx) * k;
    vd += ((Math.cos(heading) * front - Math.sin(heading) * side) * rate - vd) * k;
    changePosition(x + vx * dt, d + vd * dt, true);
    const id = nearest();
    if (id !== where) {
      where = id;
      draw(false);
    }
  }
  if (aim && !paused) {
    const mix = reduced.matches ? 1 : 1 - Math.exp(-dt * 5.8);
    heading += angle(aim.angle - heading) * mix;
    pitch += (aim.tilt - pitch) * mix;
  }
  const onPatrol =
    s.stage === 'field' || (['staff', 'view', 'post'].includes(s.stage) && s.from === 'field');
  const follow = car() && onPatrol;
  let eye = 1.68,
    cx = x,
    cd = d;
  if (follow) {
    const dock =
      0.125 *
      Math.max(
        0,
        1 -
          Math.min(
            ...Object.values(stops)
              .slice(1)
              .map((p) => Math.hypot(x - p[0], d - p[1])),
          ) /
            2.15,
      );
    works.rover.position.set(x, Math.max(dock, 0.004 * T.MathUtils.smoothstep(d, 38, 38.15)), -d);
    const reversing = job === 'station' && x > 2.48;
    wheelHeading +=
      angle(driveHeading + (reversing ? Math.PI : 0) - wheelHeading) * (1 - Math.exp(-dt * 9));
    works.rover.rotation.y = Math.PI - wheelHeading;
    eye = 2.22;
    const side = T.MathUtils.smoothstep(x, -1, 2.5);
    const bearing = heading + angle((job === 'station' ? 1.02 : -1.1) - heading) * side;
    const offset = Math.min(
      0.68 + 1.32 * T.MathUtils.smoothstep(-x, 5, 9),
      1.1 + T.MathUtils.smoothstep(camera.aspect, 0.65, 1.35),
    );
    cx = x - 4.18 * Math.sin(bearing) + offset * Math.cos(bearing);
    cd = d - 4.18 * Math.cos(bearing) - offset * Math.sin(bearing);
    cd = Math.min(38.45, cd);
    camera.rotation.set(-0.31, -bearing, 0, 'YXZ');
  } else {
    camera.rotation.set(pitch, -heading, 0, 'YXZ');
  }
  camera.position.set(cx, eye, -cd);
  if (returnEye) {
    returnEye.lerp(camera.position, 1 - Math.exp(-dt * 5));
    if (returnEye.distanceTo(camera.position) < 0.002) returnEye = null;
    else camera.position.copy(returnEye);
  }
  sound(
    dt,
    t,
    0.5 + 0.5 * Math.sin(0.54 * x + 0.24 * d - t * 1.85 + Math.sin(d * 0.45 + t * 0.36)),
    moving && !car() ? Math.hypot(x - ox, d - od) / (dt || 1) : 0,
    x - shore(d),
    Math.abs(x - road(d)) > 1.6,
    heading,
  );
}
el('skip').onclick = finish;
launch().catch((err) => {
  console.error(err);
  if (done) return;
  voice.textContent = '当前浏览器无法显示三维原野，可以直接进入观测站。';
  enter.textContent = '进入观测站';
  enter.disabled = false;
  enter.onclick = finish;
  renderer = null;
  if (pending) finish();
});
