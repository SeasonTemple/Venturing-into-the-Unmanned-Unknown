import * as T from './three.module.js';
import { canvas, paint, texture } from './prairie.mjs';

// The shaded service bay in hero-v04 supplies the rear view. Side hatches,
// cable and camera follow the cast sheet. Coordinates use +Z as forward.
export function buildRover(scene) {
  const rover = new T.Group();
  scene.add(rover);
  const body = new T.Group();
  body.scale.z = 1.14;
  rover.add(body);
  const wheels = [],
    cube = new T.BoxGeometry(),
    painted = new Map();
  const metal = '#434e51',
    dark = '#202630',
    olive = '#74816d',
    rim = '#9a9e83',
    black = '#171c26';
  const sunlight = new T.Vector3(-0.5, 0.8, -0.23).normalize();
  function element(parent, geo, color, x, y, z) {
    if (!painted.has(color)) painted.set(color, new T.MeshBasicMaterial({ color, vertexColors: true }));
    const obj = new T.Mesh(geo, painted.get(color));
    obj.position.set(x, y, z);
    parent.add(obj);
    return obj;
  }
  function shade(geo) {
    const a = geo.attributes.normal,
      c = [];
    for (let i = 0; i < a.count; i++) {
      const light = Math.max(0, sunlight.dot(new T.Vector3().fromBufferAttribute(a, i)));
      const l = Math.round(light * 5) / 5;
      c.push(0.43 + l * 0.83, 0.49 + l * 0.65, 0.62 + l * 0.34);
    }
    geo.setAttribute('color', new T.Float32BufferAttribute(c, 3));
    return geo;
  }
  shade(cube);
  function box(x, y, z, w, h, d, color, parent = body) {
    const m = element(parent, cube, color, x, y, z);
    m.scale.set(w, h, d);
    return m;
  }
  function rod(parent, p, q, r, col) {
    const a = new T.Vector3(...p),
      b = new T.Vector3(...q),
      mid = a.clone().lerp(b, 0.5);
    const m = box(mid.x, mid.y, mid.z, r, r, a.distanceTo(b) + 0.003, col, parent);
    m.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), b.sub(a).normalize());
    return m;
  }
  function wire(points, col, r = 0.013) {
    for (let i = 1; i < points.length; i++) rod(body, points[i - 1], points[i], r, col);
  }
  // Pixel plates stay on the machine's surfaces as the camera circles it.
  function plate(w, h, x, y, z, rotation, draw) {
    const p = canvas(w, h);
    draw((...args) => paint(p, ...args));
    const map = texture(p);
    map.magFilter = T.NearestFilter;
    const m = new T.Mesh(new T.PlaneGeometry(w / 96, h / 96), new T.MeshBasicMaterial({ map }));
    m.position.set(x, y, z);
    m.rotation.y = rotation;
    body.add(m);
    return m;
  }
  function hatch(fill, trim, w, h) {
    fill(0, 0, w, h, '#293339');
    fill(1, 1, w - 2, h - 2, trim);
    fill(2, 2, w - 4, h - 4, '#394442');
    fill(2, 2, w - 5, h - 6, '#657465');
    fill(3, 3, w - 6, h - 7, '#59695f');
    for (const x of [3, w - 5])
      for (const y of [3, h - 6]) {
        fill(x, y, 2, 2, '#303839');
        fill(x, y, 1, 1, '#bbb392');
      }
  }
  box(0, 0.29, 0, 0.53, 0.16, 0.89, dark);
  box(0, 0.233, -0.471, 0.35, 0.048, 0.038, metal);
  box(0, 0.231, -0.491, 0.24, 0.014, 0.012, '#888977');
  box(0, 0.398, 0, 0.8, 0.074, 1.04, black);
  box(0, 0.448, 0, 0.845, 0.044, 1.085, metal);
  box(0, 0.654, 0, 0.77, 0.39, 0.975, olive);
  box(0, 0.852, 0, 0.8, 0.034, 1.006, metal);
  box(0, 0.875, 0, 0.768, 0.022, 0.968, rim);
  box(0, 0.889, 0, 0.728, 0.012, 0.932, olive);
  plate(74, 37, 0, 0.659, -0.49, Math.PI, (f) => {
    hatch(f, '#82948a', 74, 37);
    f(3, 4, 38, 28, '#7d9485');
    f(3, 4, 38, 2, '#acb8a0');
    f(41, 2, 3, 33, '#2d3b3c');
    f(45, 5, 25, 27, '#435356');
    f(45, 5, 25, 1, '#728886');
    for (let j = 0; j < 4; j++) f(48, 8 + j * 2, 18, 1, '#29363b');
    f(56, 19, 3, 3, '#99a7a0');
    f(5, 28, 10, 2, '#53685c');
    for (const x of [6, 34]) {
      f(x, 17, 4, 8, '#5b3937');
      f(x + 1, 18, 2, 5, '#d08d64');
    }
    f(38, 13, 9, 7, '#263437');
    f(39, 14, 7, 4, '#789087');
    f(40, 15, 5, 3, '#1c272a');
  });
  plate(73, 36, 0, 0.65, 0.49, 0, (f) => {
    hatch(f, '#758679', 73, 36);
    for (let i = 0; i < 5; i++) f(16, 10 + 3 * i, 41, 2, '#2d373b');
    for (const x of [6, 60]) {
      f(x, 13, 7, 8, '#272e30');
      f(x + 1, 14, 5, 5, '#d5c8a1');
    }
  });
  for (const side of [-1, 1]) {
    const X = side * 0.389;
    plate(92, 36, X, 0.66, 0, (side * Math.PI) / 2, (f) => {
      hatch(f, '#929878', 92, 36);
      f(62, 2, 2, 32, '#303838');
      for (let k = 0; k < 6; k++) f(68, 8 + 3 * k, 16, 1, '#343e3c');
      f(9, 6, 11, 3, '#344040');
      f(10, 6, 9, 1, '#a6ae97');
      // Stencilled equipment number.
      const glyphs = ['111101101101111', '110010010010111'];
      glyphs.forEach((glyph, i) =>
        [...glyph].forEach((v, k) => {
          if (v === '1') f(36 + i * 8 + (k % 3) * 2, 11 + Math.floor(k / 3) * 2, 2, 2, '#743b2b');
        }),
      );
      f(34, 23, 18, 1, '#743b2b');
      f(34, 24, 8, 1, '#9b6749');
      f(7, 30, 28, 1, '#4c5a4a');
      f(22, 31, 18, 1, '#485544');
    });
    box(side * 0.418, 0.454, 0, 0.03, 0.032, 1.32, '#798481');
    box(side * 0.418, 0.472, 0, 0.026, 0.008, 1.32, '#aaac94');
    box(side * 0.355, 0.9, 0, 0.025, 0.028, 0.942, '#b1aa87');
    box(side * 0.311, 0.432, -0.55, 0.059, 0.044, 0.021, '#b35036');
    box(side * 0.357, 0.91, -0.396, 0.048, 0.04, 0.074, metal);
    for (const j of [-1, 1]) {
      const z = 0.501 * j;
      box(side * 0.31, 0.25, z, 0.23, 0.074, 0.073, metal);
      rod(body, [side * 0.282, 0.4, z - 0.1 * j], [side * 0.352, 0.21, z], 0.067, '#56615f');
      box(side * 0.421, 0.462, z, 0.052, 0.066, 0.059, rim);
      box(side * 0.421, 0.462, j * 0.635, 0.057, 0.06, 0.052, metal);
      const hub = new T.Group();
      hub.position.set(side * 0.398, 0.206, z * body.scale.z);
      rover.add(hub);
      wheels.push(hub);
      function disc(r, width, offset, col) {
        const geo = new T.CylinderGeometry(r, r, width, 16);
        geo.rotateZ(Math.PI / 2);
        return element(hub, shade(geo), col, side * offset, 0, 0);
      }
      disc(0.192, 0.176, 0, black);
      disc(0.161, 0.184, 0, '#282e34');
      disc(0.102, 0.192, 0, '#121922');
      disc(0.076, 0.201, 0, '#616764');
      disc(0.042, 0.21, 0, metal);
      for (let i = 0; i < 16; i++) {
        const a = (i * Math.PI) / 8;
        box(
          0,
          0.195 * Math.cos(a),
          0.195 * Math.sin(a),
          0.186,
          0.023,
          0.041,
          i % 2 ? '#2c3135' : '#24292e',
          hub,
        ).rotation.x = a;
        if (i % 4 === 0)
          box(side * 0.105, 0.055 * Math.cos(a), 0.055 * Math.sin(a), 0.012, 0.014, 0.014, rim, hub);
      }
    }
  }
  // Short service jumper clipped into the two sockets on the back.
  box(0.314, 0.817, -0.498, 0.054, 0.089, 0.047, dark);
  box(-0.055, 0.649, -0.508, 0.052, 0.035, 0.048, '#282f30');
  wire(
    [
      [0.314, 0.81, -0.528],
      [0.314, 0.652, -0.54],
      [0.185, 0.576, -0.548],
      [0.011, 0.576, -0.548],
      [-0.055, 0.649, -0.527],
    ],
    '#c19954',
    0.018,
  );
  // Stowed handle and folded inspection arm.
  box(0.075, 0.937, -0.235, 0.342, 0.088, 0.245, dark);
  box(0.075, 0.988, -0.235, 0.294, 0.029, 0.205, '#5f6360');
  for (const side of [-1, 1]) box(0.075 + side * 0.088, 1.017, -0.235, 0.026, 0.06, 0.041, metal);
  box(0.075, 1.054, -0.235, 0.205, 0.026, 0.046, black);
  box(0.075, 0.939, -0.364, 0.214, 0.049, 0.02, '#606661');
  box(0.075, 0.942, -0.377, 0.148, 0.023, 0.009, '#2b3037');
  box(0.075, 0.962, -0.38, 0.18, 0.008, 0.009, '#a2a08d');
  box(-0.267, 0.925, -0.09, 0.071, 0.055, 0.53, '#4a5150');
  box(-0.267, 0.967, -0.116, 0.054, 0.034, 0.455, '#777970');
  box(-0.267, 0.953, 0.114, 0.088, 0.091, 0.081, '#323c3d');
  box(-0.237, 0.995, 0.281, 0.023, 0.204, 0.023, metal);
  box(-0.237, 1.181, 0.281, 0.016, 0.208, 0.015, black);
  box(-0.237, 1.279, 0.281, 0.023, 0.038, 0.023, '#ad5f3c');
  // Pan head. The barrel points toward the item being recorded.
  box(0.188, 0.929, 0.302, 0.143, 0.071, 0.132, dark);
  box(0.188, 1.028, 0.302, 0.069, 0.157, 0.064, metal);
  const head = new T.Group();
  head.position.set(0.188, 1.129, 0.302 * body.scale.z);
  rover.add(head);
  for (const sign of [-1, 1]) {
    box(0.088 * sign, 0, -0.008, 0.009, 0.072, 0.128, metal, head);
    box(0.094 * sign, 0, -0.008, 0.009, 0.035, 0.091, '#88957d', head);
  }
  box(0, 0, 0, 0.172, 0.145, 0.227, '#778373', head);
  box(0, 0.076, -0.009, 0.163, 0.015, 0.23, '#a4a686', head);
  box(0, -0.022, -0.117, 0.129, 0.059, 0.015, metal, head);
  for (const [z, r, c] of [
    [0.137, 0.073, metal],
    [0.175, 0.062, black],
    [0.18, 0.046, '#3e676d'],
    [0.184, 0.026, '#162a32'],
  ]) {
    const geo = new T.CylinderGeometry(r, r, 0.052, 12);
    geo.rotateX(Math.PI / 2);
    element(head, shade(geo), c, 0, 0, z);
  }
  box(-0.013, 0.012, 0.214, 0.014, 0.011, 0.005, '#c5e7d1', head);
  // Batch fixed details by applying the local transforms once.
  for (const parent of [body, ...wheels, head]) {
    const pos = [],
      rgb = [];
    for (const obj of [...parent.children]) {
      if (!obj.isMesh || obj.material.map) continue;
      obj.updateMatrix();
      const geo = obj.geometry,
        attr = geo.attributes,
        v = new T.Vector3(),
        color = obj.material.color;
      for (let i = 0; i < geo.index.count; i++) {
        const j = geo.index.getX(i);
        v.fromBufferAttribute(attr.position, j).applyMatrix4(obj.matrix);
        pos.push(v.x, v.y, v.z);
        rgb.push(
          color.r * attr.color.getX(j),
          color.g * attr.color.getY(j),
          color.b * attr.color.getZ(j),
        );
      }
      parent.remove(obj);
    }
    const merged = new T.BufferGeometry();
    merged.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    merged.setAttribute('color', new T.Float32BufferAttribute(rgb, 3));
    element(parent, merged, 0xffffff, 0, 0, 0);
  }
  const shadePad = canvas(64, 64);
  for (let j = 0; j < 64; j++)
    for (let i = 0; i < 64; i++) {
      const a = Math.abs(i - 32),
        b = Math.abs(j - 32);
      const contact = Math.exp(-(((a - 17) / 5) ** 2 + ((b - 19) / 6) ** 2));
      const shade = Math.max(0, 1 - (a / 31) ** 4 - (b / 31) ** 4);
      paint(
        shadePad,
        i,
        j,
        1,
        1,
        'rgba(11,23,31,' + Math.min(0.91, contact * 0.48 + shade * 0.48) + ')',
      );
    }
  const shadow = new T.Mesh(
    new T.PlaneGeometry(1.46, 1.94),
    new T.MeshBasicMaterial({ map: texture(shadePad), transparent: true, depthWrite: false }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.set(0.016, 0.009, 0.016);
  rover.add(shadow);
  const previous = new T.Vector3();
  const coatings = new Map();
  rover.traverse((obj) => {
    if (obj.isMesh && obj !== shadow) coatings.set(obj.material, obj.material.color.clone());
  });
  function animate(dt, target, time) {
    const x = rover.position.x,
      d = -rover.position.z;
    const roof = T.MathUtils.smoothstep(d, 37.5, 38.85);
    const cloud =
      Math.sin(x * 0.181 - time * 0.34 + d * 0.11) +
      0.58 * Math.sin(x * 0.31 - d * 0.2 - time * 0.61) +
      0.34 * Math.cos(d * 0.3 + x * 0.09 - time * 0.17);
    const sun = T.MathUtils.smoothstep(cloud, -1.12, 0.55) * (1 - roof);
    for (const [m, c] of coatings) {
      m.color.setRGB(
        c.r * (0.59 + 0.57 * sun - 0.25 * roof),
        c.g * (0.68 + 0.37 * sun - 0.24 * roof),
        c.b * (0.83 + 0.17 * sun - 0.23 * roof),
      );
    }
    const dx = rover.position.x - previous.x,
      dz = rover.position.z - previous.z;
    const distance = dx * Math.sin(rover.rotation.y) + dz * Math.cos(rover.rotation.y);
    if (Math.abs(distance) < 0.8) for (const w of wheels) w.rotation.x += distance / 0.206;
    previous.copy(rover.position);
    const yaw = target
      ? Math.atan2(target[2] - previous.x, -target[3] - previous.z) - rover.rotation.y
      : 0;
    head.rotation.y +=
      Math.atan2(Math.sin(yaw - head.rotation.y), Math.cos(yaw - head.rotation.y)) *
      (1 - Math.exp(-dt * 6));
    head.rotation.x += ((target?.[4] < 1 ? 0.19 : 0) - head.rotation.x) * (1 - Math.exp(-dt * 5));
  }
  return { rover, animate };
}
