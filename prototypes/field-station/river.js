// Water's edge and places of interest share coordinates with movement.
const sites = {
  station: [399, 115, '工位'],
  meter: [227, 62, '设备'],
  face: [170, 110, '水尺'],
  side: [201, 162, '下游'],
  post: [300, 183, '旧桩'],
};
const edge = (y) =>
  181 +
  29 * Math.sin(y * 0.036 + 0.25) -
  19 * Math.exp(-(((y - 112) / 42) ** 2)) +
  Math.max(0, y - 152) * 1.42 +
  36 * Math.exp(-(((y - 184) / 13) ** 2));
const bank = (y) => Math.max(edge(y) + 6, 142);
function landscape(high, weeds) {
  const c = document.createElement('canvas');
  c.width = 480;
  c.height = 224;
  const g = c.getContext('2d');
  let seed = 89132;
  const rnd = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  function box(x, y, w, h, color) {
    g.fillStyle = color;
    g.fillRect(Math.floor(x), Math.floor(y), Math.ceil(w), Math.ceil(h));
  }
  function oval(x, y, rx, ry, col) {
    for (let i = -ry; i <= ry; i++) {
      const w = Math.round(rx * Math.sqrt(1 - (i * i) / (ry * ry)));
      box(x - w, y + i, w * 2 + 1, 1, col);
    }
  }
  const left = (y) => edge(y) - 93 + 14 * Math.cos(y * 0.07) - 70 * Math.exp(-(((y - 182) / 25) ** 2));
  for (let y = 0; y < 224; y++) {
    const a = left(y),
      b = edge(y);
    box(0, y, 480, 1, '#a7bd5b');
    box(a - 3, y, b - a + 7, 1, '#647641');
    box(a, y + 1, b - a + 1, 1, '#439b90');
    box(a + 4 + rnd() * 3, y, b - a - 10, 1, '#62b9a8');
    box(a + 10 + rnd() * 5, y, b - a - 28, 1, '#85d3bd');
    box(b - 7 - rnd() * 4, y, 11, 1, '#387f72');
    box(b - 2, y, 5, 1, '#465f42');
  }
  // Drifts of meadow grass, shadow and yellow flowers.
  for (let i = 0; i < 9500; i++) {
    let x = rnd() * 480,
      y = rnd() * 224;
    if (x > left(y) - 2 && x < edge(y) + 2) continue;
    let v =
      Math.sin(x / 39 + y / 12) +
      0.75 * Math.cos(y / 5 - x / 21) +
      0.6 * Math.sin(x / 9 + y / 3) +
      rnd();
    let p =
      v > 1.35
        ? ['#c4cd61', '#d5d371', '#bbca5c']
        : v > 0
          ? ['#aaba54', '#97b057', '#b5c55e']
          : ['#789f55', '#8da751', '#739550'];
    if (y < 18 || y > 198 || x > 433 || x < 24) p = ['#759853', '#688e50', '#8fa350'];
    box(x, y, 2 + rnd() * 8, 1 + rnd() * 2, pick(p));
  }
  for (let i = 0; i < 1050; i++) {
    let y = rnd() * 224,
      x = left(y) + rnd() * (edge(y) - left(y) - 9);
    box(x, y, 1 + rnd() * 7, 1, pick(['#b3e8c4', '#69bdaa', '#99dec5', '#559d98', '#f1f7d2']));
  }
  for (let y = 0; y < 224; y++) {
    for (const x of [left(y) - 3, edge(y) + 1]) {
      box(x - rnd() * 4, y, 3 + rnd() * 6, 2, pick(['#608149', '#859a44', '#517844']));
      if (rnd() < 0.4) box(x - 3, y + 2, 3, 1, '#d5e9ac');
    }
  }
  function tuft(x, y, dark) {
    const col = dark ? '#385f46' : pick(['#7d963f', '#8f9e3e', '#688b44']);
    box(x - 2, y, 5, 1, col);
    for (let k = -2; k < 3; k++) {
      let h = Math.floor(1 + rnd() * (dark ? 8 : 4));
      box(x + k, y - h, 1, h, col);
      box(x + k - 1, y - h, 1, 1, dark ? '#94b255' : '#d4d55e');
    }
    if (rnd() < 0.1) box(x + 1, y - 4, 2, 2, pick(['#f4da55', '#fff4b3', '#ffd058']));
  }
  for (let i = 0; i < 2500; i++) {
    let x = rnd() * 480,
      y = rnd() * 224;
    if (x < left(y) || x > edge(y)) tuft(x, y, Math.abs(x - edge(y)) < 6 || x < 25 || y > 210 || y < 9);
  }
  function path(points, width) {
    for (let j = 1; j < points.length; j++) {
      const [a, b] = points[j - 1],
        [u, v] = points[j],
        n = Math.ceil(Math.hypot(a - u, b - v));
      for (let t = 0; t < n; t++) {
        const x = a + ((u - a) * t) / n,
          y = b + ((v - b) * t) / n;
        oval(x, y, width + Math.floor(rnd() * 3), width - 2, '#b7b669');
        oval(x, y, width - 1, width - 3, '#dac381');
      }
      for (let i = 0; i < n * 2; i++) {
        let f = rnd();
        box(
          a + f * (u - a) + (rnd() - 0.5) * width * 2,
          b + f * (v - b) + (rnd() - 0.5) * width * 1.4,
          rnd() * 4,
          1,
          pick(['#efda97', '#c5ad70', '#a8ab59', '#b9ae69']),
        );
      }
    }
  }
  path(
    [
      [446, 121],
      [400, 119],
      [340, 100],
      [302, 103],
      [275, 112],
      [230, 107],
      [167, 112],
    ],
    10,
  );
  path(
    [
      [272, 110],
      [266, 87],
      [229, 65],
    ],
    6,
  );
  path(
    [
      [233, 109],
      [212, 134],
      [193, 161],
    ],
    6,
  );
  path(
    [
      [341, 101],
      [347, 132],
      [323, 162],
      [300, 183],
    ],
    6,
  );
  function fence(x, y, n) {
    box(x, y - 6, n * 14, 3, '#63533b');
    box(x, y - 7, n * 14, 1, '#c1a262');
    for (let i = 0; i <= n; i++) {
      let a = x + 14 * i;
      box(a, y - 10, 3, 12, '#554939');
      box(a, y - 10, 1, 11, '#ac8957');
      box(a, y - 11, 3, 2, '#dfca90');
      tuft(a + 2, y + 2, false);
    }
  }
  fence(282, 62, 5);
  fence(378, 153, 6);
  function shrub(x, y, r) {
    oval(x + 3, y + 1, r + 2, Math.ceil(r * 0.46), '#496a43');
    for (let i = 0; i < 24; i++) {
      const a = x + (rnd() - 0.5) * 1.75 * r,
        b = y - rnd() * r;
      oval(a, b, Math.ceil(r * 0.4), Math.ceil(r * 0.32), b > y - r * 0.38 ? '#345e47' : '#558146');
      box(a - 3, b - r * 0.31, 4, 2, pick(['#94b343', '#a7bb49', '#739936']));
    }
  }
  for (let i = 0; i < 60; i++) {
    let x = rnd() * 480,
      y = pick([rnd() * 25, 212 + rnd() * 22]);
    if (x < left(y) - 8 || x > edge(y) + 17) shrub(x, y, 7 + 10 * rnd());
  }
  for (let i = 0; i < 19; i++) shrub(3 + rnd() * 26, rnd() * 230, 13);
  function tree(x, y, r) {
    oval(x + 8, y, r, 6, '#638546');
    box(x - 2, y - 18, 5, 18, '#4e5038');
    box(x - 2, y - 16, 2, 14, '#a37a46');
    for (let i = 0; i < 110; i++) {
      const ang = rnd() * Math.PI * 2,
        k = r * Math.sqrt(rnd()),
        a = x + Math.cos(ang) * k,
        b = y - 24 + Math.sin(ang) * k * 0.8;
      let h = (a - x) * 0.46 + (b - y + 24) + rnd() * 7;
      const col = h > 8 ? '#305e45' : h > 1 ? '#417644' : h > -6 ? '#669743' : '#98b346';
      oval(a, b, 5, 4, col);
      box(a - 3, b - 4, 4, 2, h > 4 ? '#5e903e' : h > -6 ? '#89a945' : '#c2cb56');
    }
  }
  tree(66, 59, 18);
  tree(24, 91, 21);
  tree(324, 47, 20);
  tree(356, 42, 16);
  tree(472, 154, 21);
  tree(422, 203, 16);
  tree(455, 213, 24);
  // Tin roof and open shed at the station.
  oval(423, 99, 48, 10, '#55713f');
  box(375, 63, 78, 38, '#3b5043');
  box(377, 66, 72, 30, '#957e54');
  box(390, 71, 35, 29, '#233e39');
  for (let i = 0; i < 8; i++) box(391, 72 + i * 2, 32, 1, '#47594a');
  box(432, 72, 12, 13, '#314c46');
  box(433, 73, 9, 8, '#9bc1a6');
  box(437, 72, 1, 11, '#505542');
  box(378, 77, 6, 9, '#805333');
  box(379, 78, 4, 6, '#ffdd65');
  box(380, 79, 2, 4, '#fff5b2');
  for (let i = 0; i < 24; i++) {
    box(384 - i * 0.77, 40 + i, 82, 1, ['#ada877', '#b9b086', '#a69e75', '#c3bc8b'][i % 4]);
    box(466 - i * 0.77, 40 + i, i * 0.86 + 1, 1, '#5b6654');
    for (let j = 0; j < 8; j++) box(386 - i * 0.77 + 10 * j, 40 + i, 1, 1, '#d9cd94');
  }
  box(364, 64, 86, 3, '#414e40');
  box(364, 63, 86, 1, '#f8dda0');
  box(373, 99, 78, 3, '#cec089');
  box(440, 24, 2, 17, '#384d42');
  box(435, 26, 12, 2, '#48584e');
  box(440, 23, 2, 2, '#ffb358');
  // Weathered boardwalk and a single staff seen from two positions.
  function boards(x, y, n) {
    box(x - 2, y, 22, n * 4 + 2, '#494538');
    for (let i = 0; i < n; i++) {
      box(x, y + i * 4, 19, 3, pick(['#ad8b5c', '#ae935e', '#b8976a']));
      box(x, y + i * 4, 18, 1, '#eed194');
    }
  }
  boards(142, 104, 5);
  boards(167, 153, 4);
  boards(201, 56, 4);
  boards(278, 175, 5);
  box(138, 94, 6, 30, '#484739');
  box(139, 95, 4, 25, '#ffefbb');
  for (let i = 0; i < 5; i++) box(139, 96 + i * 5, 3, 2, '#b94929');
  box(135, 121, 12, 1, '#f3f5c8');
  box(208, 41, 3, 22, '#4f4938');
  box(200, 39, 17, 18, '#334b43');
  box(201, 40, 14, 14, '#d8d3a1');
  box(203, 43, 10, 5, '#385d50');
  box(210, 50, 3, 2, '#ed8649');
  box(199, 38, 19, 2, '#f6e6a5');
  box(199, 54, 2, 12, '#455749');
  box(194, 65, 7, 4, '#ffad48');
  if (weeds) tuft(197, 70, true);
  box(276, 160, 5, 27, '#4b4634');
  box(277, 160, 2, 23, '#a58448');
  box(274, 159, 8, 2, '#dec58e');
  box(273, 180, 10, 2, '#f9bd52');
  if (high) box(273, 179, 10, 5, '#539a83');
  return c;
}
