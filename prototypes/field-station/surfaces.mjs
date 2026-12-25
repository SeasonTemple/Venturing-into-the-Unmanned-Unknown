import * as T from './three.module.js';
import { canvas, paint, texture } from './prairie.mjs';

// Paint marks at the scale of the object. A shared white texture carries
// value, the mesh supplies the actual pigment. Keep lettering separate.
let seed = 490;
const random = (n) => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296) * n;
const cache = new Map();
export function finish(kind) {
  if (cache.has(kind)) return cache.get(kind);
  const wood = kind === 'oak' || kind === 'boards',
    horizontal = kind === 'boards';
  const w = wood ? 48 : 96,
    h = wood ? 192 : 96;
  const p = canvas(w, h);
  paint(p, 0, 0, w, h, '#ebebec');
  if (wood) {
    for (let i = 0; i < 115; i++) {
      const x = random(w),
        y = random(h),
        size = 3 + random(76);
      const shade = ['#532f2134', '#211d262c', '#fffbcb84', '#1c182240', '#d0a4674d'][i % 5];
      paint(p, x, y, 1 + random(3), size, shade);
      if (i % 4 === 0) paint(p, x - 1, y + size, 1, 11, shade);
    }
    for (let x of [1, 9, 42]) {
      const from = x === 1 ? 7 : 134;
      paint(p, x, from, 1, 45, '#2e272c77');
      paint(p, x + 1, from - 1, 1, 16, '#fffce37a');
    }
    if (horizontal) {
      for (let y of [13, 177])
        for (let x of [9, 35]) {
          paint(p, x - 1, y - 1, 4, 4, '#594839');
          paint(p, x, y - 1, 2, 2, '#bcb9a7');
        }
      for (let i = 0; i < 3; i++) paint(p, 0, i * 7, w, 4, '#4f775725');
    }
  } else {
    for (let i = 0; i < 63; i++)
      paint(p, random(w), random(h), random(11) + 1, random(2) + 1, i % 2 ? '#ffdfba55' : '#48435120');
    if (kind === 'steel') {
      paint(p, 3, 3, 3, h - 5, '#fff9d46c');
      paint(p, w - 7, 1, 5, h - 1, '#27344458');
      for (let i = 0; i < 9; i++) paint(p, random(w), h - random(13), 2 + random(4), 11, '#75523a40');
    }
  }
  paint(p, 0, 0, w, 2, '#fffcdf');
  paint(p, 0, 0, 2, h, '#fff6d8');
  paint(p, w - 3, 0, 3, h, '#2730406b');
  paint(p, 0, h - 3, w, 3, '#2323316b');
  const map = texture(p);
  cache.set(kind, map);
  return map;
}
export function faceColors() {
  const cube = new T.BoxGeometry();
  const n = cube.attributes.normal,
    rgb = [];
  for (let i = 0; i < n.count; i++) {
    const x = n.getX(i),
      y = n.getY(i),
      z = n.getZ(i);
    rgb.push(
      ...(y > 0
        ? [1.48, 1.31, 1.01]
        : y < 0
          ? [0.23, 0.29, 0.46]
          : x > 0
            ? [0.91, 0.91, 0.92]
            : z > 0
              ? [0.65, 0.74, 0.89]
              : x < 0
                ? [1.14, 1.08, 1]
                : [0.42, 0.51, 0.68]),
    );
  }
  cube.setAttribute('color', new T.Float32BufferAttribute(rgb, 3));
  return cube;
}
export function surface(object, kind) {
  const key = object.material.color.getHex() + '-' + kind;
  if (!cache.has(key))
    cache.set(
      key,
      new T.MeshBasicMaterial({ map: finish(kind), color: object.material.color, vertexColors: true }),
    );
  object.material = cache.get(key);
  return object;
}
export function recorderPanel() {
  const p = canvas(148, 156),
    r = (...a) => paint(p, ...a);
  r(0, 0, 148, 156, '#414a46');
  r(1, 1, 145, 153, '#919989');
  r(3, 3, 141, 149, '#d9d2ac');
  r(6, 5, 135, 144, '#bdb693');
  r(6, 5, 3, 140, '#817e69');
  r(9, 9, 130, 137, '#c9c2a0');
  r(9, 10, 130, 7, '#938f79');
  r(9, 17, 130, 3, '#afa68a');
  for (let i = 0; i < 110; i++)
    r(9 + random(123), 20 + random(120), 1 + random(5), 1, i % 2 ? '#fff0be78' : '#593b3226');
  for (const x of [5, 135])
    for (const y of [5, 142]) {
      r(x, y + 2, 7, 6, '#4b4d44');
      r(x + 1, y, 5, 6, '#767764');
      r(x + 1, y, 4, 1, '#efe7c8');
      r(x + 2, y + 3, 3, 1, '#353c37');
    }
  r(12, 57, 124, 46, '#ffedc3');
  r(12, 56, 124, 44, '#636453');
  r(14, 59, 120, 40, '#2c3e37');
  r(14, 60, 120, 2, '#1e2929');
  r(13, 109, 122, 1, '#9f987a');
  r(13, 110, 122, 1, '#e7dcb4');
  for (let i = 0; i < 4; i++) {
    r(22 + 27 * i, 114, 20, 18, '#80775c');
    r(22 + 27 * i, 132, 20, 1, '#eee4bf');
  }
  for (let i = 0; i < 11; i++) r(19 + 6 * i, 139, 4, 2, '#857958');
  r(107, 138, 20, 3, '#a04b32');
  r(107, 141, 20, 2, '#eac66f');
  return texture(p);
}
