function gauge(view = false) {
  if (window.world) return lensGauge(view);
  const flip = s.angle === 'side',
    y = (v) => 181 - (v - 40) * 4,
    water = y(s.water);
  let ticks = '';
  for (let v = 40; v <= 80; v += 2) {
    ticks +=
      '<path d="M170 ' + y(v) + 'h' + (v % 10 === 0 ? 38 : 18) + '" stroke="#793d27" stroke-width="3"/>';
    if (v % 10 === 0)
      ticks +=
        '<text x="223" y="' +
        (y(v) + 5) +
        '" font-size="16" fill="#353c32" text-anchor="middle">' +
        v +
        '</text>';
  }
  const x = flip ? 65 : -12;
  const desc = '固定水尺，水位 ' + s.water + ' 厘米。';
  const svg =
    '<svg id="staffView" viewBox="0 0 420 205" role="img" aria-label="' +
    desc +
    '"><rect width="420" height="205" fill="#7fc9b4"/><path d="M0 50h20v-8h47v-9h63v10h50v9h120v-9h45v-9h75V120H0Z" fill="#819f58"/><path d="M0 61h56v-8h70v7h156v-7h72v-6h66V205H0Z" fill="#c5c763"/><path d="M0 72h80v-4h50v5h176v-8h114V205H0Z" fill="#87994e"/><g transform="translate(' +
    x +
    ' 0)"><rect x="161" width="92" height="205" fill="#5d4b32"/><rect x="170" width="74" height="205" fill="#fff3c9"/>' +
    ticks +
    '</g><rect y="' +
    water +
    '" width="420" height="' +
    (205 - water) +
    '" fill="#227b7a" opacity=".8"/><path d="M0 ' +
    water +
    'H420" stroke="#fffedb" stroke-width="3"/><path d="M35 159h71m174 -5h58M76 181h55m192 4h63M8 125h68m258 9h43" stroke="#92daca" stroke-width="3"/><g fill="#33544a" font-size="14"><rect x="10" y="10" width="81" height="26" fill="#fff5d6"/><text x="19" y="28">R1 · cm</text></g><g transform="' +
    (flip ? 'translate(420 0) scale(-1 1)' : '') +
    '"><path d="M406 205v-75h4v30h5V93h5v112h-48v-12h-7v-17h7v10h8v-48h4v35h5v-73h5v66h5v-36h4v75" fill="#3e593a"/><path d="M386 107h8v17h-8zm26-20h8v18h-8z" fill="#784724"/></g><g transform="' +
    (flip ? 'translate(481 0) scale(-1 1)' : 'translate(-12 0)') +
    '"><path id="pointer" d="M247 0l14 -7v5h103v4H261v5Z" fill="#ffb443" stroke="#713c29" stroke-width="1"/></g></svg>';
  panel(
    flip ? '水尺 · 下游侧' : '水尺 · 正面',
    'R1 / ' + stamp(),
    svg +
      (view
        ? row('照片读数', readout(s[s.angle]))
        : '<div class="read"><label for="depth">读数</label><input id="depth" type="range" min="40" max="80" step="2" value="' +
          s.mark +
          '"><output id="reading" for="depth"></output></div>' +
          shade('每小格 2 cm。点水线或拖动滑块，让指针贴住水面。')),
  );
  function pointer(v) {
    $('pointer').setAttribute('transform', 'translate(0 ' + y(v) + ')');
  }
  if (view) {
    pointer(s[s.angle]);
    return;
  }
  function point() {
    s.mark = Number($('depth').value);
    $('reading').value = s.mark + ' cm';
    pointer(s.mark);
    $('depth').setAttribute('aria-valuetext', s.mark + ' 厘米');
    tell('');
  }
  $('depth').oninput = point;
  point();
  const svgNode = $('staffView');
  function touch(e) {
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svgNode.getScreenCTM().inverse());
    $('depth').value = 40 + 2 * Math.round((181 - p.y) / 8);
    point();
  }
  svgNode.onpointerdown = (e) => {
    svgNode.setPointerCapture(e.pointerId);
    touch(e);
  };
  svgNode.onpointermove = (e) => {
    if (svgNode.hasPointerCapture(e.pointerId)) touch(e);
  };
}
function fieldTips() {
  $('tips').textContent = car()
    ? '点地名改派，点工位召回。'
    : matchMedia('(max-width:800px)').matches
      ? '点地面走动，点地名靠近。'
      : '点地面或地名移动　 /　方向键或 WASD 接管　 /　E 操作';
  paint();
}
function field() {
  const auto = car(),
    waiting = route.length,
    arrived = where && sites[where][2];
  $('identity').textContent = (auto ? '巡检车' : '徒步') + '　/　' + stamp();
  $('loc').textContent = paused
    ? '已暂停'
    : waiting
      ? job
        ? '前往' + sites[job][2]
        : '沿岸移动'
      : arrived || '维护路';
  pins();
  if (window.world) window.world.hud();
  else fieldTips();
  materials();
  const label = (auto ? '巡检车回报' : '原野观测站') + '　 /　' + (arrived || '维护路');
  if (waiting) {
    const todo = route.filter((p) => p[2]).map((p) => sites[p[2]][2]);
    const returning = job === 'station';
    scene(
      label,
      paused
        ? '停在路上。'
        : returning
          ? '正在返回观测站。'
          : job
            ? '正在前往' + todo[0] + '。'
            : '沿着河岸走。',
      returning
        ? '回到檐下，可以对照现场资料，决定这次的水位怎么记。'
        : auto
          ? '本次路线　' + todo.join(' → ') + '。抵达后自动取证并留在现场。'
          : '旧桩就在下游那条岔路边。绕过去，可以看见一枚钉在桩上的铜钉。',
    );
    if (paused) action('resume', '继续前进', window.world ? window.world.pause : pause, true);
    return;
  }
  if (where === 'station') {
    scene(
      label,
      '水弯就在路的另一头。',
      '木栈道旁有一台离线设备，向左走能看见水尺。要把水位记进曲线，得把设备和水尺都看一遍。',
    );
  } else if (where === 'meter') {
    scene(
      label,
      s.device ? '设备报了 ' + s.meter + ' cm。' : '本地屏幕还亮着。',
      s.inspected
        ? s.meter !== s.water
          ? '浮子旁挂着湿草。单看这丛草，还说不准读数有没有偏。'
          : '浮子在水里轻轻起伏，周围没有杂物。'
        : '雨停后远传一直没恢复。设备还在本地记录，浮子就挂在箱子下方。',
    );
    if (!s.device)
      action(
        'meter',
        '读取设备',
        () => {
          meter();
          draw(false);
        },
        true,
      );
    if (!s.inspected) action('look', auto ? '让车拍浮子' : '查看浮子', inspect, s.device);
  } else if (where === 'face' || where === 'side') {
    const id = where;
    scene(
      label,
      s[id] != null
        ? '水尺读到 ' + s[id] + ' cm。'
        : id === 'face'
          ? '岸草后露出了刻度。'
          : '从下游也能看见水线。',
      s[id] != null
        ? mismatch()
          ? '和设备的读数对不上。可以换个角度，或去旧桩找一条旁证。'
          : '水线和测点编号都留在照片里了。'
        : '从这里能看清水面贴着哪一道刻线。',
    );
    if (s[id] == null)
      action(
        'staff',
        '举起记录器',
        () => {
          stop();
          s.mark = 50;
          s.angle = id;
          move('staff');
        },
        true,
      );
    else
      action('view', '查看照片', () => {
        s.angle = id;
        s.from = 'field';
        move('view');
      });
  } else if (where === 'post') {
    scene(
      label,
      s.post ? postText() + '。' : '旧木桩上钉着一枚铜钉。',
      s.post
        ? '铜钉和 R1 水尺的 60 cm 刻线齐平。它只能分辨水面在哪一侧。'
        : '桩脚的水和水弯相通。扒开草叶，能看清横钉旁的刻字。',
    );
    action(
      'post',
      s.post ? '查看旧桩照片' : '查看横钉',
      () => {
        stop();
        s.from = 'field';
        move('post');
      },
      true,
    );
  } else
    scene(label, '风把岸草吹向下游。', '从草间能看见岸边的木栈道。靠近设备、水尺或旧桩，可以停下取证。');
  if (available())
    action('return', auto ? '召回巡检车' : '回到工位', () => select('station'), where === 'station');
}
function draw(focus = true) {
  const stage = s.stage,
    auto = car();
  document.body.dataset.mode =
    stage === 'field'
      ? 'field'
      : ['staff', 'view', 'evidence', 'post'].includes(stage)
        ? 'close'
        : 'desk';
  $('field').hidden = stage !== 'field';
  $('actions').replaceChildren();
  tell('');
  $('reset').hidden = stage === 'home';
  if (stage === 'home') {
    scene(
      '檐下工位　 /　14:20',
      '雨停了，记录还断着。',
      '水弯的最后一条回传停在雨前。带回 R1 现在的水位，给站里的记录补上一个点。',
    );
    graph();
    action(
      'walk',
      '带上记录器出发　→',
      () => {
        s.role = 'me';
        trip();
      },
      true,
    );
    action('send', '委派巡检车', () => {
      s.role = 'car';
      move('plan');
    });
  } else if (stage === 'plan') {
    scene(
      '檐下工位　 /　巡检委托',
      '让它带回什么？',
      '你留在檐下，巡检车会依次取证，停在最后一个地点。途中可以暂停，到了河岸还能追加任务。',
    );
    panel(
      '巡检任务单',
      'R1 / ' + stamp(),
      '<label class="pick"><input type="checkbox" id="file" checked>下载设备快照</label><label class="pick"><input type="checkbox" id="photo">拍摄正面水尺并读数</label><label class="pick"><input type="checkbox" id="nail">查看旧桩的横钉</label>',
    );
    action(
      'dispatch',
      '派车出站　→',
      () => {
        const tasks = [
          $('file').checked && 'meter',
          $('photo').checked && 'face',
          $('nail').checked && 'post',
        ].filter(Boolean);
        if (!tasks.length) return tell('至少委派一项工作。');
        trip(tasks);
      },
      true,
    );
    action('back', '返回', () => {
      s.role = '';
      move('home');
    });
  } else if (stage === 'field') field();
  else if (stage === 'post') postView(s.post);
  else if (stage === 'staff') {
    scene(
      '河岸　 /　水尺取景',
      '水面到哪一格？',
      '把橙色指针对准白色水线。记录器会把照片、位置和读数一起存下来。',
    );
    gauge();
    action(
      'capture',
      '拍照并记下读数',
      () => {
        if (s.mark !== s.water) return tell('指针还没有对准水线。再看一眼水面与刻度交接的地方。');
        photo(s.angle);
        move('field');
      },
      true,
    );
    action('cancel', '放下记录器', () => move('field'));
  } else if (stage === 'desk') {
    scene(
      '檐下工位　 /　' + stamp(),
      '这一格，写下什么？',
      '站里用水尺核对设备。两者相符，归档设备快照。有分歧，需另找依据才能单独采用水尺值。',
    );
    materials();
    if (s.device) action('sensor', '采用设备值', () => accept('sensor'));
    if (sight() != null) action('manual', '采用水尺值', () => accept('manual'));
    action('hold', '留空待查', () => accept('hold'));
    action('again', auto ? '派车补测' : '再去水弯', () => trip(auto ? ['meter', 'face'] : []));
    $('instrument').insertAdjacentHTML(
      'beforeend',
      shade('再次出站会开启下一时刻的巡测。先前的观测保留在手记里。'),
    );
    views();
  } else if (stage === 'end') {
    const held = s.choice === 'hold',
      manual = s.choice === 'manual';
    scene(
      '檐下工位　 /　巡测回执',
      held ? '留下一处待查。' : readout(s.water) + '，记入水弯。',
      held
        ? '原始材料收进了手记，曲线仍然空着。可以回头复核，也可以另测一个时刻。'
        : (manual
            ? '水尺照片已归档。设备读数单列，交给下一班复检。'
            : '离线取回的设备样本有了水尺照片佐证。') + '雨中的缺口仍在，远处风标还没有这次的观测。',
    );
    graph();
    if (!held) {
      $('instrument').insertAdjacentHTML(
        'beforeend',
        row('下次交接', manual ? '复检设备，排查偏差' : '测试远传链路') +
          '<button id="trace">回看这个点的依据</button>',
      );
      $('trace').onclick = () => move('evidence');
      const p = $('instrument').querySelector('circle[cx="358"]');
      p.id = 'recordPoint';
      p.onclick = $('trace').onclick;
    } else
      action(
        'review',
        '继续复核',
        () => {
          s.choice = '';
          move('desk');
        },
        true,
      );
    action('other', '换一种现场再试', () => start((s.n + 1) % conditions.length), !held);
    action('retry', auto ? '同一现场，亲自出站' : '同一现场，委派巡检车', () => {
      start(s.n);
      s.role = auto ? 'me' : 'car';
      if (auto) trip();
      else move('plan');
    });
  } else if (stage === 'evidence') {
    scene(
      'R1　 /　' + stamp(),
      readout(s.water) + ' 的来处',
      s.choice === 'sensor'
        ? '设备快照与现场照片相符，本站采用离线样本。'
        : '采用水尺值。复核依据为' + basis() + '，设备快照留待复检。',
    );
    materials();
    views();
    action('closeTrace', '回到曲线', () => move('end'), true);
  } else if (stage === 'view') {
    scene(
      'R1　 /　' + stamp(),
      s.angle === 'face' ? '正面水尺' : '下游复读',
      auto ? '巡检车在河岸拍下的照片。' : '随身记录器保存的照片。',
    );
    gauge(true);
    action('closePhoto', '返回', () => move(s.from), true);
  }
  book();
  window.world?.sync(stage);
  if (focus) {
    $('place').focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
}
function views() {
  if (s.post)
    action('pic-post', '看旧桩照片', () => {
      s.from = s.stage;
      move('post');
    });
  for (const id of ['face', 'side'])
    if (s[id] != null)
      action('pic-' + id, id === 'face' ? '看正面照片' : '看下游照片', () => {
        s.from = s.stage;
        s.angle = id;
        move('view');
      });
}
function lensGauge(review) {
  const id = s.angle,
    shot = s.photos[id] || window.world.lens(id),
    side = id === 'side';
  const label = side ? '水尺 · 下游侧' : '水尺 · 正面';
  const markup =
    '<svg id="staffView" viewBox="0 0 420 205" role="img" aria-label="固定水尺，水位 ' +
    s.water +
    ' 厘米"><image href="' +
    shot.image +
    '" width="420" height="205"/><rect x="10" y="10" width="77" height="23" fill="#153e39"/><text x="19" y="26" fill="#fff8dc" font-size="13">R1 · cm</text><path id="pointer" d="M238 0l14 -7v5h102v4H252v5Z" fill="#ffb443" stroke="#713c29" stroke-width="1"/></svg>';
  panel(
    label,
    'R1 / ' + stamp(),
    markup +
      (review
        ? row('照片读数', readout(s[id]))
        : '<div class="read"><label for="depth">读数</label><input id="depth" type="range" min="40" max="80" step="2" value="' +
          s.mark +
          '"><output id="reading" for="depth"></output></div>' +
          shade('每小格 2 cm。点水面与刻线相交处，也可以拖动滑块。')),
  );
  function point(n) {
    $('pointer').setAttribute('transform', 'translate(0 ' + Math.max(6, Math.min(199, shot.y(n))) + ')');
    if (review) return;
    s.mark = n;
    $('reading').value = readout(n);
    $('depth').setAttribute('aria-valuetext', n + ' 厘米');
    tell('');
  }
  if (review) {
    point(s[id]);
    return;
  }
  s.pendingShot = { id, shot };
  const svg = $('staffView');
  function align(e) {
    const y = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse()).y;
    let n = 40;
    for (let v = 42; v <= 80; v += 2) if (Math.abs(shot.y(v) - y) < Math.abs(shot.y(n) - y)) n = v;
    $('depth').value = n;
    point(n);
  }
  svg.onpointerdown = (e) => {
    svg.setPointerCapture(e.pointerId);
    align(e);
  };
  svg.onpointermove = (e) => {
    if (svg.hasPointerCapture(e.pointerId)) align(e);
  };
  $('depth').oninput = () => point(Number($('depth').value));
  point(s.mark);
}
$('resetMap').onclick = $('reset').onclick = () => {
  if (confirm('重新开始本次巡测？当前材料会清空。')) start(s.n);
};
start();
