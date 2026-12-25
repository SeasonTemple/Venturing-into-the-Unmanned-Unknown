import * as T from './three.module.js';
import { canvas, paint, texture, road } from './prairie.mjs';
import { faceColors, surface } from './surfaces.mjs';
export function buildings(scene, hero) {
  const cube = faceColors(),
    mats = new Map();
  function solid(color) {
    if (!mats.has(color)) mats.set(color, new T.MeshBasicMaterial({ color, vertexColors: true }));
    return mats.get(color);
  }
  function box(x, y, d, w, h, l, color, parent = scene) {
    const o = new T.Mesh(cube, solid(color));
    o.position.set(x, y, -d);
    o.scale.set(w, h, l);
    parent.add(o);
    return o;
  }
  function panel(p, x, y, d, w, h) {
    const o = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: texture(p) }));
    o.position.set(x, y, -d);
    scene.add(o);
    return o;
  }
  const board = canvas(384, 144);
  paint(board, 0, 0, 384, 144, '#e5d499');
  paint(board, 5, 5, 374, 134, '#304e45');
  paint(board, 9, 9, 366, 126, '#365950');
  for (let j = 0; j < 73; j++)
    paint(
      board,
      10 + ((j * 195) % 320),
      14 + ((j * 73) % 117),
      4 + (j % 28),
      3,
      j % 2 ? '#3e6055' : '#305249',
    );
  for (let x of [16, 361]) for (let y of [15, 123]) paint(board, x, y, 6, 6, '#bdc291');
  board.fillStyle = '#fff3cc';
  board.font = 'bold 65px "Microsoft YaHei",sans-serif';
  board.fillText('无人区', 36, 82);
  board.font = 'bold 26px Consolas,monospace';
  board.fillText('U N M A P P E D', 39, 117);
  paint(board, 294, 35, 11, 78, '#ffe388');
  for (let i = 0; i < 33; i++) {
    paint(board, 294 - i, 30 + i, 11, 12, '#ffe388');
    paint(board, 294 + i, 30 + i, 11, 12, '#ffe388');
  }
  surface(box(3.22, 1.06, 8.5, 0.16, 2.12, 0.16, '#785c3c'), 'oak');
  box(3.18, 1.06, 8.413, 0.055, 2.12, 0.018, '#bf9b5a');
  for (const y of [0.85, 1]) box(3.22, y, 8.5, 0.17, 0.07, 0.17, '#f0b75a');
  box(3.22, 1.85, 8.36, 2.55, 0.99, 0.1, '#534933');
  panel(board, 3.22, 1.85, 8.304, 2.54, 0.966);
  for (let d = -8; d < 39; d += 5.5) {
    const x = road(d) - 2.08;
    box(x, 0.39, d, 0.105, 0.78, 0.115, '#5d5137');
    box(x - 0.029, 0.39, d - 0.06, 0.042, 0.78, 0.01, '#b1995c');
    box(x, 0.75, d, 0.11, 0.15, 0.12, '#f7eecb');
    box(x, 0.63, d, 0.11, 0.09, 0.12, '#af512d');
    box(x + 0.34, 0.008, d - 0.15, 0.8, 0.008, 0.125, '#727738').rotation.y = -0.41;
  }
  // Keep the original door. The service bay is clear for the moving rover.
  const wall = canvas(320, 166);
  wall.drawImage(hero, 1318, 536, 598, 331, 0, 0, 320, 166);
  // Continue the shade under the awning behind the movable rover.
  paint(wall, 177, 21, 87, 145, '#222831');
  for (let i = 0; i < 7; i++) {
    let u = 178 + 12 * i;
    paint(wall, u, 22, 11, 132, i % 2 ? '#293039' : '#313840');
    paint(wall, u, 22, 1, 132, '#414850');
  }
  paint(wall, 177, 145, 90, 21, '#292e30');
  paint(wall, 179, 151, 84, 2, '#353a39');
  for (const u of [180, 249]) {
    paint(wall, u, 24, 4, 122, '#293337');
    paint(wall, u, 24, 1, 121, '#505858');
  }
  // The charging point and hook above the open bay.
  paint(wall, 195, 44, 40, 32, '#1a222a');
  paint(wall, 195, 44, 37, 30, '#485053');
  paint(wall, 196, 44, 36, 2, '#626a6a');
  paint(wall, 199, 49, 29, 11, '#1e2d31');
  for (let i = 0; i < 4; i++) paint(wall, 202 + 4 * i, 53, 3, 4, '#94b392');
  paint(wall, 199, 65, 8, 4, '#bd894b');
  paint(wall, 212, 65, 12, 4, '#303c3f');
  for (let i = 0; i < 56; i++)
    paint(wall, 204 + Math.sin(i * 0.112) * 12, 86 + Math.cos(i * 0.112) * 17, 2, 3, '#171e26');
  paint(wall, 201, 71, 8, 4, '#7c7962');
  for (let j = 0; j < 3; j++)
    paint(wall, 183, 22 + j * 3, 75, 3, ['#111b26bb', '#141c2788', '#10182333'][j]);
  const roof = canvas(320, 94);
  roof.drawImage(hero, 1550, 380, 344, 137, 0, 0, 320, 94);
  box(2.35, 1.6, 42.63, 8.2, 3.2, 5.2, '#424c42');
  panel(wall, 2.35, 1.63, 40.015, 8.2, 3.23);
  box(2.35, 0.07, 42.84, 8.9, 0.14, 5.72, '#948e6a');
  // Recessed parking space between the two raised sections of the sill.
  for (const [a, b] of [
    [-2.06, 2.54],
    [4.6, 6.76],
  ]) {
    box((a + b) / 2, 0.07, 39.54, b - a, 0.14, 0.88, '#948e6a');
    const tiles = Math.ceil((b - a) / 0.78),
      size = (b - a) / tiles;
    for (let j = 0; j < tiles; j++)
      surface(box(a + (j + 0.5) * size, 0.15, 39.48, size - 0.011, 0.04, 0.89, '#a49a7c'), 'steel');
  }
  box(3.57, 0.002, 39.05, 2.06, 0.004, 1.84, '#585b4f');
  for (const x of [2.65, 4.49]) {
    box(x, 0.006, 39.02, 0.046, 0.004, 1.76, '#bfb583');
    box(x, 0.006, 38.15, 0.18, 0.004, 0.045, '#bfb583');
  }
  for (let i = 0; i < 17; i++) box(-1.765, 1.64, 40.14 + i * 0.305, 0.035, 3.18, 0.047, '#69715b');
  for (let i = 0; i < 2; i++) {
    let d = i ? 43.96 : 41.26;
    const slope = box(2.35, 3.96, d, 8.99, 0.18, 3.58, '#544f3e');
    slope.rotation.x = i ? -0.45 : 0.45;
    const metal = panel(roof, 2.35, 4.074, d, 9, 3.6);
    metal.rotation.x = slope.rotation.x - Math.PI / 2;
    for (let j = 0; j < 10; j++)
      box(-2.12 + j, 4.086, d, 0.033, 0.032, 3.61, '#948862').rotation.x = slope.rotation.x;
  }
  for (let i = 0; i < 12; i++) box(2.35, 3.24 + i * 0.12, 42.6, 8.18, 0.132, 5.42 - i * 0.45, '#4a5549');
  box(2.35, 4.84, 42.62, 9.03, 0.14, 0.24, '#796d4e');
  box(2.35, 3.25, 39.58, 9.08, 0.17, 0.23, '#383f38');
  for (const x of [-1.8, 6.48]) {
    surface(box(x, 1.69, 39.67, 0.15, 3.25, 0.15, '#555f5c'), 'steel');
    box(x - 0.066, 1.62, 39.583, 0.018, 2.98, 0.021, '#938d72');
    for (const y of [0.28, 2.69, 3.07]) box(x, y, 39.67, 0.184, 0.069, 0.2, '#343e42');
    box(x, 0.21, 39.67, 0.24, 0.33, 0.26, '#343d40');
  }
  box(2.35, 3.319, 39.445, 9.12, 0.027, 0.055, '#b0a076');
  box(2.35, 3.19, 39.46, 9.12, 0.034, 0.068, '#212f33');
  for (let i = 0; i < 8; i++) {
    const x = -1.69 + i * 1.15;
    box(x, 3.256, 39.413, 0.053, 0.139, 0.027, '#5e6558');
    box(x, 3.28, 39.395, 0.019, 0.025, 0.018, '#bbb68e');
  }
  for (const x of [-1.74, 6.42]) box(x, 1.66, 39.91, 0.16, 3.17, 0.46, '#394339');
  box(5.25, 4.71, 42.5, 0.3, 1, 0.35, '#3b423c');
  box(5.25, 5.21, 42.5, 0.39, 0.11, 0.43, '#424438');
  box(-2.12, 2.84, 39.62, 0.69, 0.052, 0.055, '#363934');
  box(-2.45, 2.69, 39.62, 0.043, 0.31, 0.044, '#35352f');
  box(-2.45, 2.5, 39.62, 0.32, 0.13, 0.33, '#5e573b');
  box(-2.45, 2.32, 39.62, 0.23, 0.25, 0.23, '#fff4a2');
  box(-2.45, 2.173, 39.62, 0.285, 0.047, 0.285, '#3c3e37');
  for (const x of [-2.566, -2.334])
    for (const d of [39.504, 39.736]) box(x, 2.32, d, 0.02, 0.264, 0.02, '#60543a');
  box(-2.45, 2.424, 39.62, 0.354, 0.032, 0.357, '#83805f');
  const glow = canvas(64, 64),
    gr = glow.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, '#fff5aeda');
  gr.addColorStop(0.24, '#ffc64da6');
  gr.addColorStop(1, '#ffc83e00');
  glow.fillStyle = gr;
  glow.fillRect(0, 0, 64, 64);
  const lamp = new T.Sprite(
    new T.SpriteMaterial({ map: texture(glow), transparent: true, opacity: 0.75, depthWrite: false }),
  );
  lamp.position.set(-2.45, 2.32, -39.42);
  lamp.scale.setScalar(1.12);
  scene.add(lamp);
  box(-0.18, 5.48, 42.4, 0.055, 1.62, 0.062, '#3b4844');
  const vane = new T.Group();
  scene.add(vane);
  vane.position.set(-0.18, 6.02, -42.4);
  box(0, 0, 0, 1.93, 0.055, 0.05, '#414e47', vane);
  box(0.64, 0, 0, 0.61, 0.34, 0.05, '#706c50', vane);
  box(0.77, 0.01, 0, 0.12, 0.34, 0.06, '#ebe6a6', vane);
  const rotor = new T.Group();
  scene.add(rotor);
  rotor.position.set(-0.18, 6.32, -42.4);
  box(0, 0, 0, 0.93, 0.04, 0.04, '#455042', rotor);
  for (const x of [-0.46, 0.46]) box(x, 0, 0, 0.13, 0.15, 0.18, '#574f39', rotor);
  // Windsock on the riverbank. Each ring follows the preceding one.
  box(-4.6, 1.82, 14, 0.065, 3.64, 0.065, '#505647');
  box(-4.6, 0.55, 14, 0.16, 1.1, 0.16, '#7d6343');
  const sock = [];
  for (let i = 0; i < 12; i++) {
    const radius = 0.215 - 0.011 * i;
    const el = new T.Mesh(
      new T.CylinderGeometry(radius, radius + 0.011, 0.146, 8, 1, true),
      new T.MeshBasicMaterial({
        color: Math.floor(i / 3) % 2 ? '#fff2c7' : '#da582a',
        side: T.DoubleSide,
      }),
    );
    scene.add(el);
    sock.push(el);
  }
  const n = new T.Vector3(),
    axis = new T.Vector3(0, 1, 0);
  return (time) => {
    const wind = (x, d) =>
      0.5 + 0.5 * Math.sin(0.54 * x + 0.24 * d - time * 1.85 + Math.sin(d * 0.45 + time * 0.36));
    const k = wind(-4.6, 14);
    rotor.rotation.y = time * 3.7 + 0.55 * Math.sin(time * 1.84);
    vane.rotation.y = 0.32 * Math.sin(time * 0.9) + 0.31 * wind(-0.18, 42.4);
    let x = -4.6,
      y = 3.49,
      z = -14;
    sock.forEach((o, i) => {
      n.set(
        1,
        -0.67 + 0.58 * k + 0.12 * Math.sin(time * 5.6 - i * 0.72),
        -0.22 + 0.18 * Math.cos(time * 2.57 - i * 0.32),
      ).normalize();
      o.position.set(x + 0.07 * n.x, y + 0.07 * n.y, z + 0.07 * n.z);
      o.quaternion.setFromUnitVectors(axis, n);
      x += 0.134 * n.x;
      y += 0.134 * n.y;
      z += 0.134 * n.z;
    });
  };
}
