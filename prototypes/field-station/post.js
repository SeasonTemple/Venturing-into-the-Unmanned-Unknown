function postView(review) {
  const high = s.water > 60,
    equal = s.water === 60;
  const desc = equal ? '水面与铜钉齐平' : high ? '铜钉在水下' : '铜钉在水面上';
  panel(
    '旧桩 · 铜钉',
    'R1 / ' + stamp(),
    '<canvas id="closePost" width="228" height="124" role="img" aria-label="' +
      desc +
      '"></canvas>' +
      shade('桩上的铜钉与 R1 水尺的 60 cm 刻线齐平。'),
  );
  const g = $('closePost').getContext('2d');
  const water = equal ? 78 : high ? 63 : 94;
  function r(x, y, w, h, c) {
    g.fillStyle = c;
    g.fillRect(x | 0, y | 0, w | 0, h | 0);
  }
  let seed = 492;
  function rnd() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  r(0, 0, 228, 124, '#c5efe0');
  for (let x = 0; x < 228; x += 4) {
    const y = 13 + Math.sin(x / 26) * 10 + rnd() * 3;
    r(x, y, 4, 50, '#84b588');
    r(x, y + 6 + rnd() * 4, 4, 50, '#7c9b58');
    r(x, 30 + rnd() * 3, 4, 52, '#b9c15e');
    r(x, 38 + rnd() * 4, 4, 80, '#649657');
  }
  for (let i = 0; i < 540; i++) {
    const x = rnd() * 228,
      y = 40 + rnd() * 65;
    r(x, y, 1, 3 + rnd() * 12, '#477248');
    r(x - 1, y, 1, 3, '#c9c35d');
  }
  r(87, 9, 54, 115, '#493b2b');
  r(91, 9, 39, 115, '#a97a48');
  r(129, 9, 9, 115, '#70472e');
  for (let i = 0; i < 56; i++)
    r(
      91 + rnd() * 37,
      15 + rnd() * 100,
      1 + rnd() * 2,
      5 + rnd() * 18,
      rnd() < 0.5 ? '#b98a56' : '#946337',
    );
  r(84, 9, 60, 7, '#674c32');
  r(86, 6, 56, 6, '#e3ba7d');
  r(90, 6, 49, 4, '#b78b56');
  r(94, 27, 40, 22, '#523924');
  r(93, 26, 39, 21, '#f6e2ad');
  r(95, 28, 2, 2, '#976946');
  r(128, 43, 2, 2, '#976946');
  g.fillStyle = '#593d28';
  g.font = 'bold 12px monospace';
  g.fillText('60 cm', 95, 41);
  r(76, 75, 77, 9, '#462d22');
  r(76, 75, 75, 6, '#da7f28');
  r(77, 75, 73, 2, '#ffe188');
  r(106, 71, 16, 15, '#553423');
  r(107, 72, 14, 12, '#c3651d');
  r(109, 73, 10, 9, '#ec9a36');
  r(109, 73, 8, 3, '#ffed98');
  r(0, water, 228, 124 - water, '#187a75a0');
  r(0, water, 228, 2, '#fffdd5');
  for (let i = 0; i < 110; i++) {
    let x = rnd() * 228;
    if (x > 62 && x < 155) continue;
    r(x, water + rnd() * (124 - water), 1 + rnd() * 12, 1, rnd() < 0.5 ? '#72c7b4' : '#acdcbc');
  }
  for (let i = 0; i < 24; i++) {
    const x = rnd() * 34 + (i % 2 ? 0 : 194),
      y = 54 + rnd() * 75;
    r(x, y, 2, 98, '#365f41');
    r(x - 1, y - 3, 2, 12, '#68854a');
    if (i % 4 === 0) r(x - 1, y - 5, 4, 14, '#854821');
  }
  if (window.world) {
    const shot = s.photos.post || window.world.lens('post');
    if (!review) s.pendingShot = { id: 'post', shot };
    const img = new Image();
    img.id = 'closePost';
    img.src = shot.image;
    img.alt = desc;
    $('closePost').replaceWith(img);
  }
  scene(
    '下游　 /　旧桩',
    review ? postText() + '。' : '水面和铜钉，哪个高？',
    review
      ? '这张照片能给出一个范围，不能读出准确水位。'
      : '沿白色水线看过去。横钉可以帮你排除一部分读数。',
  );
  if (!review) {
    function answer(v) {
      if (v !== Math.sign(s.water - 60)) return tell('再看看白色水线与横钉中间那颗钉帽的位置。');
      post();
      move('field');
    }
    action('higher', '水面更高', () => answer(1));
    action('lower', '铜钉更高', () => answer(-1));
    action('level', '两者齐平', () => answer(0));
  }
  action('closePostView', review ? '返回' : '先不记', () => move(s.from), review);
}
