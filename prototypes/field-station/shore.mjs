import * as T from './three.module.js';
import { buildRover } from './rover.mjs';
import { faceColors, recorderPanel, surface } from './surfaces.mjs';
import { canvas, paint, texture, shore } from './prairie.mjs';

// [standing x, distance from start, focus x, focus distance, focus height]
export const stops = {
  station: [0, 35.8, 1.2, 40, 1.86],
  meter: [-10.1, 34, -12.6, 34, 0.96],
  face: [-13.36, 29, -16.55, 29, 0.49],
  side: [-13.15, 25.9, -16.55, 29, 0.49],
  post: [-9.11, 19, -12.41, 19, 0.43],
};
export function riverWorks(scene) {
  const cube = faceColors(),
    mats = new Map();
  function box(x, y, d, w, h, l, c, parent = scene) {
    if (!mats.has(c)) mats.set(c, new T.MeshBasicMaterial({ color: c, vertexColors: true }));
    const o = new T.Mesh(cube, mats.get(c));
    o.position.set(x, y, -d);
    o.scale.set(w, h, l);
    parent.add(o);
    return o;
  }
  function plaque(x, y, d, w, h, label, bg = '#1f4a44', fg = '#fdf0b7') {
    const p = canvas(240, Math.floor((240 * h) / w)),
      H = p.canvas.height;
    paint(p, 0, 0, 240, H, fg);
    paint(p, 3, 3, 234, H - 6, bg);
    for (let x of [8, 227])
      for (let y of [8, H - 12]) {
        paint(p, x, y, 5, 5, '#354639');
        paint(p, x, y, 4, 3, '#baa783');
      }
    p.fillStyle = fg;
    p.textAlign = 'center';
    p.textBaseline = 'middle';
    p.font = 'bold ' + Math.floor(Math.min(H * 0.7, 205 / label.length)) + 'px "Microsoft YaHei"';
    p.fillText(label, 120, H * 0.52);
    const obj = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: texture(p) }));
    obj.rotation.y = Math.PI / 2;
    obj.position.set(x, y, -d);
    scene.add(obj);
    return obj;
  }
  function dock(d, a, b, width) {
    const woods = ['#aa8458', '#b49265', '#947454', '#b4956f', '#ae855d'];
    box((a + b) / 2, 0.053, d, b - a, 0.065, width, '#514734');
    const count = Math.ceil((b - a) / 0.24),
      size = (b - a) / count;
    for (let j = 0; j < count; j++) {
      let x = a + (j + 0.5) * size;
      surface(box(x, 0.099, d, size - 0.012, 0.051, width, woods[j % 5]), 'boards');
    }
    for (const side of [-1, 1])
      for (const x of [a + 0.16, b - 0.16]) {
        surface(box(x, 0.09, d + side * (width * 0.5 - 0.075), 0.13, 0.51, 0.13, '#866443'), 'oak');
        box(x, 0.275, d + side * (width * 0.5 - 0.075), 0.142, 0.041, 0.142, '#47504b');
        box(x, 0.36, d + side * (width * 0.5 - 0.075), 0.15, 0.04, 0.15, '#c3a36c');
      }
  }
  dock(34, -12.96, -9.3, 1.96);
  dock(29, -15.48, -12.5, 1.88);
  dock(25.9, -14.91, -12.24, 1.5);
  dock(19, -11.22, -8.52, 1.6);
  // Weatherproof local recorder, solar collector and guide tube.
  const steel = '#40544f',
    cream = '#c8c3a2';
  surface(box(-12.76, 0.89, 34, 0.16, 1.82, 0.16, '#66716a'), 'steel');
  for (const y of [0.19, 0.55, 0.76]) box(-12.76, y, 34, 0.19, 0.05, 0.19, '#384547');
  box(-12.76, 0.148, 34, 0.35, 0.048, 0.35, '#444948');
  surface(box(-12.76, 1.23, 34, 0.42, 0.89, 0.84, '#61685b'), 'steel');
  box(-12.54, 1.24, 34, 0.06, 0.78, 0.74, cream).material = new T.MeshBasicMaterial({
    map: recorderPanel(),
    vertexColors: true,
  });
  for (const y of [0.99, 1.53]) {
    box(-12.542, y, 33.61, 0.081, 0.13, 0.059, '#34413e');
    box(-12.521, y, 33.609, 0.068, 0.084, 0.063, '#93947d');
    box(-12.544, y, 34.393, 0.084, 0.106, 0.061, '#353c38');
    box(-12.499, y, 34.394, 0.023, 0.074, 0.047, '#a5aa92');
  }
  // Cable glands and the return lead run down the protected side of the mast.
  for (const d of [34.135, 34.255]) {
    box(-12.688, 0.763, d, 0.09, 0.096, 0.068, '#2a3334');
    box(-12.688, 0.737, d, 0.094, 0.027, 0.072, '#867b58');
  }
  const cable = new T.CatmullRomCurve3(
    [
      [0.73, 34.255],
      [0.5, 34.26],
      [0.424, 34.235],
      [0.405, 34.19],
      [0.427, 34.153],
      [0.56, 34.132],
      [0.73, 34.135],
    ].map(([y, d]) => new T.Vector3(-12.68, y, -d)),
  );
  scene.add(
    new T.Mesh(
      new T.TubeGeometry(cable, 18, 0.011, 6, false),
      new T.MeshBasicMaterial({ color: '#905026' }),
    ),
  );
  plaque(-12.504, 1.46, 34, 0.61, 0.19, 'R1 · 水弯');
  box(-12.495, 1.21, 34, 0.045, 0.192, 0.61, '#172f2a');
  const status = box(-12.464, 1.21, 34, 0.032, 0.072, 0.32, '#9bc79b');
  const idle = canvas(184, 48);
  paint(idle, 0, 0, 184, 48, '#162f2b');
  for (let y = 4; y < 48; y += 5) paint(idle, 0, y, 184, 1, '#234037');
  for (let j = 0; j < 7; j++) paint(idle, 10 + j * 5, 27 - [1, 2, 5, 13, 8, 2, 1][j], 5, 3, '#9bcd91');
  idle.fillStyle = '#bee1ab';
  idle.font = 'bold 22px "Microsoft YaHei"';
  idle.fillText('本地记录', 55, 33);
  paint(idle, 159, 19, 12, 10, '#e1ae64');
  status.material = new T.MeshBasicMaterial({ map: texture(idle) });
  status.scale.set(0.032, 0.155, 0.575);
  const display = canvas(192, 52);
  const lcd = new T.Mesh(
    new T.PlaneGeometry(0.575, 0.155),
    new T.MeshBasicMaterial({ map: texture(display) }),
  );
  lcd.position.set(-12.439, 1.21, -34);
  lcd.rotation.y = Math.PI / 2;
  scene.add(lcd);
  for (let i = 0; i < 4; i++) {
    const d = 33.8 + i * 0.135;
    box(-12.49, 1.02, d, 0.06, 0.068, 0.082, '#2b3533');
    box(-12.457, 1.027, d, 0.016, 0.052, 0.067, i === 3 ? '#b55433' : '#53615a');
    box(-12.448, 1.049, d, 0.005, 0.009, 0.062, i === 3 ? '#e79858' : '#879285');
    box(-12.447, 1.026, d, 0.005, 0.006, 0.021, '#d2d5b5');
    if (i === 1) box(-12.447, 1.026, d, 0.005, 0.021, 0.006, '#d2d5b5');
  }
  surface(box(-12.75, 1.73, 34, 0.65, 0.07, 1, '#54635a'), 'steel');
  box(-12.411, 1.742, 34, 0.024, 0.037, 1.02, '#a1926c');
  box(-12.417, 1.706, 34, 0.015, 0.017, 1.01, '#2d3835');
  box(-12.85, 2.08, 34.31, 0.03, 0.68, 0.03, steel);
  box(-12.95, 1.93, 34, 0.55, 0.06, 0.9, '#284151').rotation.z = -0.3;
  for (let j = 0; j < 6; j++)
    box(-13.17 + j * 0.085, 1.973 + 0.068 - j * 0.026, 34, 0.009, 0.009, 0.9, '#5b7582');
  for (const d of [33.57, 33.84, 34.12, 34.43])
    box(-12.942, 1.963, d, 0.55, 0.015, 0.022, '#99b4bd').rotation.z = -0.3;
  box(-13.48, 0.53, 33.37, 0.045, 1.5, 0.045, '#283b36');
  box(-13.14, 1.24, 33.37, 0.71, 0.046, 0.05, steel);
  box(-12.82, 1.24, 33.54, 0.068, 0.053, 0.39, steel);
  const float = new T.Group();
  scene.add(float);
  float.position.set(-13.48, 0, -33.37);
  for (const [h, r, y, c] of [
    [0.16, 0.145, 0, '#db712d'],
    [0.047, 0.132, 0.097, '#ffb34f'],
    [0.048, 0.08, 0.139, '#3a4946'],
    [0.038, 0.149, 0.018, '#fff3bd'],
    [0.084, 0.138, -0.109, '#984021'],
  ]) {
    const ring = new T.Mesh(new T.CylinderGeometry(r, r, h, 12), new T.MeshBasicMaterial({ color: c }));
    ring.position.y = y;
    float.add(ring);
  }
  const weeds = new T.Group();
  scene.add(weeds);
  weeds.position.x = -0.31;
  for (let j = 0; j < 9; j++)
    box(
      -13.3 + 0.03 * j,
      0.14,
      33.43 + 0.055 * Math.sin(j),
      0.027,
      0.46,
      0.029,
      '#707530',
      weeds,
    ).rotation.z = 0.8 * Math.sin(j);
  // One physical gauge is visible from both platforms. Its height follows this visit's reading.
  const gauge = new T.Group();
  scene.add(gauge);
  gauge.position.set(-16.55, 0, -29);
  surface(box(0, 0.12, 0, 0.14, 3.47, 0.37, '#866443', gauge), 'oak');
  box(0, 1.86, 0, 0.18, 0.046, 0.41, '#748074', gauge);
  box(0, 1.78, 0, 0.165, 0.053, 0.398, '#354745', gauge);
  box(0.079, 0.12, 0, 0.04, 3.08, 0.31, '#ffedbf', gauge);
  const scale = canvas(128, 944);
  paint(scale, 0, 0, 128, 944, '#ffefc2');
  scale.font = 'bold 38px Consolas, monospace';
  scale.fillStyle = '#403123';
  for (let i = 40; i <= 102; i += 2) {
    const y = (104 - i) * 14.75;
    paint(scale, 0, y - 3, i % 10 === 0 ? 64 : 34, 6, i % 10 === 0 ? '#be4b27' : '#5f3924');
    if (i % 10 === 0 && i < 100) {
      scale.fillStyle = '#453424';
      scale.fillText(String(i), 70, y + 12);
    }
  }
  const marks = new T.Mesh(
    new T.PlaneGeometry(0.31, 64 * 0.036),
    new T.MeshBasicMaterial({ map: texture(scale) }),
  );
  marks.position.set(0.102, 8 * 0.036, 0);
  marks.rotation.y = Math.PI / 2;
  gauge.add(marks);
  box(0.106, 1.57, 0, 0.03, 0.26, 0.46, '#1b4b3f', gauge);
  const plate = plaque(-16.415, 1.57, 29, 0.41, 0.205, 'R1');
  box(-16.44, 0.002, 29, 0.022, 0.013, 0.44, '#f6ffff');
  surface(box(-12.45, 0.06, 19, 0.24, 2.66, 0.27, '#715537'), 'oak');
  box(-12.45, 1.38, 19, 0.27, 0.05, 0.3, '#cbac79');
  surface(box(-12.317, 0.06, 19, 0.032, 2.4, 0.19, '#a37c50'), 'oak');
  for (const y of [1.18, 1.27]) surface(box(-12.43, y, 19, 0.291, 0.054, 0.303, '#52605a'), 'steel');
  for (const y of [1.18, 1.27]) box(-12.28, y, 19, 0.017, 0.027, 0.032, '#c9ac77');
  plaque(-12.286, 0.82, 19, 0.49, 0.2, '60 cm', '#d7bd83', '#3f3524');
  const nail = new T.Group();
  scene.add(nail);
  nail.position.set(-12.255, 0, -19);
  box(0, 0, 0, 0.104, 0.079, 0.58, '#492f1e', nail);
  box(0.054, 0, 0, 0.01, 0.045, 0.55, '#ffad36', nail);
  for (const [offset, r, color] of [
    [0.063, 0.096, '#42251a'],
    [0.073, 0.071, '#ffe485'],
    [0.082, 0.039, '#be5318'],
  ]) {
    const cap = new T.Mesh(new T.CylinderGeometry(r, r, 0.012, 8), new T.MeshBasicMaterial({ color }));
    cap.rotation.z = Math.PI / 2;
    cap.position.x = offset;
    nail.add(cap);
  }
  box(-12.157, 0, 19, 0.012, 0.016, 0.82, '#ffffff');
  // A low beacon marks the second viewpoint without duplicating the gauge.
  box(-14.87, 0.54, 25.54, 0.092, 1.16, 0.092, '#645a40');
  plaque(-14.8, 0.93, 25.54, 0.57, 0.25, '下游');
  const vehicle = buildRover(scene);
  const { rover } = vehicle;
  return {
    rover,
    refresh() {
      gauge.position.y = (64 - s.water) * 0.036;
      plate.position.y = 1.57 + gauge.position.y;
      nail.position.y = (60 - s.water) * 0.036;
      weeds.visible = s.water !== s.meter;
    },
    animate(t, dt) {
      lcd.visible = s.device;
      status.visible = !s.device;
      if (s.device && lcd.userData.value !== s.meter) {
        lcd.userData.value = s.meter;
        paint(display, 0, 0, 192, 52, '#173a32');
        display.fillStyle = '#c3f7a1';
        display.font = 'bold 43px Consolas,monospace';
        display.fillText(s.meter + ' cm', 29, 39);
        lcd.material.map.needsUpdate = true;
      }
      float.position.y = 0.139 + 0.021 * Math.sin(t * 3.4);
      vehicle.animate(dt, car() && s.stage === 'field' && where !== 'station' ? stops[where] : null, t);
    },
  };
}
