const $ = (id) => document.getElementById(id);
const conditions = [
  [64, 42],
  [58, 58],
  [66, 62],
  [56, 68],
];
const map = $('map'),
  g = map.getContext('2d');
const keys = new Set();
let s,
  ground,
  route = [],
  where = '',
  frame = 0,
  last = 0,
  paused = false,
  job = '';
const car = () => s.role === 'car';
const stamp = () =>
  new Date(Date.UTC(2000, 0, 1, 14, 20 + (s.visit - 1) * 5)).toISOString().slice(11, 16);
const log = (t) => s.log.push(stamp() + '　' + t);
const readout = (v) => (v == null ? '—' : v + ' cm');
const sight = () => s.face ?? s.side;
const both = () => s.face != null && s.side != null;
const available = () => s.device || sight() != null || s.post;
const mismatch = () => s.device && sight() != null && s.meter !== sight();
const separates = () => s.post && mismatch() && s.meter >= 60 !== sight() >= 60;
const basis = () => (both() ? '正面与下游复读' : '水尺与旧桩横钉');
const postText = () =>
  s.water === 60 ? '水面与横钉齐平' : s.water > 60 ? '水面没过横钉' : '横钉露在水面上';
function start(n = 0) {
  window.world?.reset();
  stop();
  s = {
    n,
    role: '',
    visit: 1,
    log: ['12:10　雨前最后一条回传，水位 42 cm。'],
    choice: '',
    stage: 'home',
    history: [],
  };
  fresh();
  draw(false);
}
function fresh() {
  s.pendingShot = null;
  const [water, meter] = conditions[s.n],
    d = [0, 2, -2][(s.visit - 1) % 3];
  Object.assign(s, {
    water: water + d,
    meter: meter === water ? water + d : meter,
    device: false,
    face: null,
    side: null,
    post: false,
    inspected: false,
    mark: 50,
    choice: '',
    photos: {},
  });
}
function move(stage) {
  s.stage = stage;
  draw();
}
function scene(where, title, story) {
  $('where').textContent = where;
  $('place').textContent = title;
  $('story').textContent = story;
}
function book() {
  $('summary').textContent = (car() ? '巡检档案' : '现场手记') + ' · ' + s.log.length + ' 条';
  $('entries').replaceChildren(
    ...s.log.map((t) => {
      let l = document.createElement('li');
      l.textContent = t;
      return l;
    }),
  );
}
function materials() {
  const flag = mismatch()
    ? '相差 ' + Math.abs(s.meter - sight()) + ' cm'
    : s.device && sight() != null
      ? '两处读数相符'
      : '';
  panel(
    car() ? '巡检车 · 现场资料' : '随身记录器',
    'R1 / ' + stamp(),
    row('设备快照', s.device ? readout(s.meter) : '—') +
      row('水尺 · 正面', readout(s.face)) +
      row('水尺 · 下游', readout(s.side)) +
      row('旧桩 · 60 cm', s.post ? postText() : '—') +
      (s.inspected
        ? shade(s.meter !== s.water ? '浮子上缠着水草，偏差原因待查。' : '浮子周围没有杂物。')
        : '') +
      (flag ? shade('<b class="' + (mismatch() ? 'warm' : '') + '">' + flag + '</b>') : ''),
  );
}
function meter() {
  if (!s.device) {
    s.device = true;
    log('设备离线快照　' + readout(s.meter) + '。');
  }
}
function photo(id) {
  if (s[id] != null) return;
  if (s.pendingShot?.id === id) s.photos[id] = s.pendingShot.shot;
  else window.world?.capture(id);
  s[id] = s.water;
  log(
    (car() ? '巡检车' : '我') +
      (id === 'face' ? '从正面' : '从下游') +
      '拍下水尺，' +
      readout(s.water) +
      '。',
  );
}
function post() {
  if (!s.post) {
    if (s.pendingShot?.id === 'post') s.photos.post = s.pendingShot.shot;
    else window.world?.capture('post');
    s.post = true;
    log('旧桩的横钉在 60 cm 处，' + postText() + '。');
  }
}
function inspect() {
  s.inspected = true;
  log(s.meter !== s.water ? '浮子上挂着水草。' : '浮子周围没有杂物。');
  draw(false);
}
function accept(which) {
  if (which !== 'hold') {
    if (!s.device) return tell('缺少 R1 设备快照。两张水尺照片也只能说明水尺读了多少。');
    if (sight() == null) return tell('还缺一张能读出水位的水尺照片，旧桩只能给出范围。');
    if (which === 'sensor' && mismatch())
      return tell('设备与水尺相差 ' + Math.abs(s.meter - sight()) + ' cm，不能把设备值写进曲线。');
    if (which === 'manual') {
      if (!mismatch()) return tell('两份读数相符，按站里的约定归档设备快照，水尺照片随附。');
      if (!both() && !separates())
        return tell(
          s.post
            ? '两份读数在横钉同一侧，旧桩无法分辨。需要换个位置复读水尺。'
            : '还缺复核依据。换角度拍水尺，或查看两份读数是否分居旧桩横钉两侧。',
        );
    }
  }
  s.choice = which;
  log(
    which === 'hold'
      ? '曲线留空，材料存疑。'
      : which === 'sensor'
        ? '采用设备快照，照片随附。'
        : '采用现场读数，依据为' + basis() + '。设备列入复检。',
  );
  move('end');
}
function trip(tasks = []) {
  if (s.stage === 'desk') {
    s.history.push({ time: stamp(), device: s.device, face: s.face, side: s.side, post: s.post });
    s.visit++;
    fresh();
    log('新一轮测量。上次的材料留在手记，不混用两个时刻的样本。');
  }
  stop();
  s.x = 399;
  s.y = 115;
  where = 'station';
  if (window.world) window.world.depart();
  else ground = landscape(s.water >= 60, s.water !== s.meter);
  log(car() ? '巡检车出站。' : '带上记录器出站。');
  move('field');
  if (tasks.length) {
    if (window.world) window.world.travel(tasks);
    else travel(tasks);
  }
}
function stop() {
  cancelAnimationFrame(frame);
  frame = 0;
  last = 0;
  keys.clear();
  route = [];
  job = '';
  paused = false;
}
const near = (x, y) =>
  Object.keys(sites).find((id) => Math.hypot(sites[id][0] - x, sites[id][1] - y) < 20) || '';
function tick(now) {
  frame = 0;
  if (s.stage !== 'field' || paused) return;
  const dt = last ? Math.min(50, now - last) : 16;
  last = now;
  const step = dt * (car() ? 0.12 : 0.098);
  const dx =
    Number(keys.has('d') || keys.has('arrowright')) - Number(keys.has('a') || keys.has('arrowleft'));
  const dy =
    Number(keys.has('s') || keys.has('arrowdown')) - Number(keys.has('w') || keys.has('arrowup'));
  const target = route[0];
  if (!target && !dx && !dy) {
    last = 0;
    paint();
    return;
  }
  const vx = target ? target[0] - s.x : dx,
    vy = target ? target[1] - s.y : dy,
    len = Math.hypot(vx, vy);
  const k = target && len <= step ? 1 : step / (len || 1);
  const pos = limit(s.x + vx * k, s.y + vy * k);
  s.x = pos[0];
  s.y = pos[1];
  if (target && len <= step) {
    route.shift();
    if (target[2] && car()) {
      const id = target[2];
      if (id === 'meter') meter();
      else if (id === 'post') post();
      else if (id !== 'station') photo(id);
      book();
      materials();
    }
    if (!route.length && job === 'station' && available()) {
      return home();
    }
  }
  const newPlace = near(s.x, s.y);
  if (where !== newPlace || (!route.length && target)) {
    where = newPlace;
    if (!route.length) job = '';
    draw(false);
  }
  paint();
  if (route.length || keys.size) frame = requestAnimationFrame(tick);
  else last = 0;
}
function limit(x, y) {
  y = Math.min(188, Math.max(54, y));
  x = Math.max(bank(y), Math.min(452, x));
  if (x > 362 && y < 106) y = 106;
  return [x, y];
}
function go() {
  if (!frame) frame = requestAnimationFrame(tick);
}
function travel(ids) {
  stop();
  let x = s.x,
    y = s.y;
  for (const id of ids) {
    const [a, b] = limit(...sites[id]);
    if (x > 360 && a < 360) {
      route.push([340, 101]);
      if (id !== 'post') route.push([273, 110]);
    }
    if (a > 360 && x < 360) {
      if (y <= 170) route.push([273, 110]);
      route.push([340, 101]);
    }
    if ((id === 'post' || y > 170) && a < 360 && x < 360) route.push([294, 130]);
    route.push([a, b, id]);
    x = a;
    y = b;
  }
  job = ids.at(-1);
  draw(false);
  go();
}
function select(id) {
  if (window.world) return window.world.select(id);
  if (id === 'station' && available() && where === 'station' && !route.length) return home();
  if (car() && id === 'station' && !available())
    return tell('巡检车还没取到材料，可以点一处测点派它过去。');
  travel([id]);
}
function home() {
  stop();
  log(car() ? '巡检车送回材料。' : '回到檐下。');
  move('desk');
}
function paint() {
  g.drawImage(ground, 0, 0);
  g.beginPath();
  g.moveTo(s.x, s.y);
  for (const p of route) g.lineTo(p[0], p[1]);
  g.setLineDash([2, 4]);
  g.lineWidth = 1.6;
  g.strokeStyle = '#fffad6';
  g.stroke();
  g.setLineDash([]);
  const x = Math.round(s.x),
    y = Math.round(s.y);
  g.save();
  g.translate(x, y);
  const ratio = map.clientWidth / 480 / (map.clientHeight / 224);
  g.scale(1 / Math.sqrt(ratio), Math.sqrt(ratio));
  g.translate(-x, -y);
  g.fillStyle = '#143d32a3';
  g.fillRect(x - 6, y + 3, 14, 3);
  if (car()) {
    g.fillStyle = '#203e39';
    g.fillRect(x - 8, y - 6, 16, 12);
    g.fillStyle = '#f3efcf';
    g.fillRect(x - 6, y - 8, 12, 13);
    g.fillStyle = '#27736b';
    g.fillRect(x - 5, y - 6, 10, 6);
    g.fillStyle = '#ff9a33';
    g.fillRect(x - 4, y + 2, 8, 2);
  } else {
    for (const [r, col] of [
      [7, '#613e2c'],
      [6, '#fffad9'],
      [4, '#ea5c1d'],
    ]) {
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.fillStyle = col;
      g.fill();
    }
  }
  g.restore();
  $('pause').disabled = !route.length && !keys.size;
  $('pause').textContent = paused ? '继续' : car() ? '暂停' : '停步';
}
function pause() {
  if (!route.length && !keys.size) return;
  if (keys.size) {
    stop();
    paint();
    return;
  }
  paused = !paused;
  last = 0;
  if (!paused) go();
  draw(false);
}
$('pause').onclick = pause;
map.onclick = (e) => {
  const r = map.getBoundingClientRect(),
    x = ((e.clientX - r.left) * 480) / r.width,
    y = ((e.clientY - r.top) * 224) / r.height;
  const id = near(x, y);
  if (id) return select(id);
  if (car()) return tell('点击地名，给巡检车指定工作地点。');
  stop();
  route.push(limit(x, y));
  draw(false);
  go();
};
const directions = ['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'a', 's', 'd', 'w'];
window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (k === 'escape') {
    if (s.stage === 'staff') move('field');
    else if (['view', 'post'].includes(s.stage)) move(s.from);
    else if (s.stage === 'evidence') move('end');
    return;
  }
  if (s.stage !== 'field' || window.world || e.altKey || e.metaKey || e.ctrlKey) return;
  if (k === ' ' && !e.target.closest('button,summary,a')) {
    e.preventDefault();
    if (!e.repeat) pause();
    return;
  }
  if (k === 'e' && !route.length && !e.repeat) {
    $('actions').querySelector('button.main')?.click();
    return;
  }
  if (car() || !directions.includes(k)) return;
  e.preventDefault();
  if (route.length) {
    stop();
    draw(false);
  }
  keys.add(k);
  go();
});
window.addEventListener('keyup', (e) => {
  keys.delete(e.key.toLowerCase());
  if (!window.world && !keys.size && s.stage === 'field') paint();
});
window.addEventListener('blur', () => {
  keys.clear();
  if (!window.world && s.stage === 'field') paint();
});
window.addEventListener('resize', () => {
  if (!window.world && s.stage === 'field') fieldTips();
});
function pins() {
  if (!$('pins').children.length) {
    for (const [id, [x, y, name]] of Object.entries(sites)) {
      const b = document.createElement('button');
      b.id = 'go-' + id;
      b.innerHTML = '<span>' + name + '</span>';
      b.style.left = (x * 100) / 480 + '%';
      b.style.top = ((y - 11) * 100) / 224 + '%';
      b.onclick = () => select(id);
      $('pins').append(b);
    }
  }
  for (const id in sites) {
    const b = $('go-' + id),
      done = id === 'meter' ? s.device : id === 'post' ? s.post : s[id] != null;
    b.className = (where === id ? 'active ' : '') + (done ? 'got' : '');
    b.setAttribute(
      'aria-label',
      (id === 'station' ? '返回' : car() ? '委派巡检车前往' : '前往') +
        sites[id][2] +
        (done ? '，已记录' : ''),
    );
  }
}
