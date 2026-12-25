function action(id, text, fn, main = false) {
  const b = document.createElement('button');
  b.id = id;
  b.textContent = text;
  b.type = 'button';
  b.className = main ? 'main' : '';
  b.onclick = fn;
  $('actions').append(b);
}
function tell(text) {
  $('notice').textContent = text;
}
function panel(name, tag, body) {
  $('instrument').innerHTML =
    '<div class="top"><span>' + name + '</span><span class="tag">' + tag + '</span></div>' + body;
}
const row = (a, b) => '<div class="line"><span>' + a + '</span><b>' + b + '</b></div>';
const shade = (t) => '<p class="meta">' + t + '</p>';
function graph() {
  const posted = ['sensor', 'manual'].includes(s.choice),
    level = s.choice === 'sensor' ? s.meter : s.water;
  const y = 129 - (level - 35) * 2.6;
  let grid = '';
  for (const k of [40, 50, 60, 70]) {
    const yy = 129 - (k - 35) * 2.6;
    grid +=
      '<path stroke="#c2ccb8" d="M35 ' + yy + 'H416"/><text x="5" y="' + (yy + 5) + '">' + k + '</text>';
  }
  const mark = posted
    ? '<circle cx="358" cy="' +
      y +
      '" r="6" fill="#a9471d"/><text x="358" y="' +
      (y - 13) +
      '" fill="#843913" text-anchor="middle" font-weight="bold">' +
      level +
      ' cm</text>'
    : '<circle cx="358" cy="75" r="12" fill="none" stroke="#9a5536" stroke-dasharray="3 3"/><text x="358" y="80" text-anchor="middle" fill="#93421d">?</text>';
  panel(
    '水位记录　·　R1',
    'cm / 站端',
    '<svg viewBox="0 0 428 162" role="img" aria-label="雨前最后水位 42 厘米，' +
      (posted ? '新增 ' + level + ' 厘米' : '雨后记录空缺') +
      '"><g font-size="13" fill="#486058">' +
      grid +
      '<rect x="181" y="14" width="103" height="113" fill="#8ca8ab" opacity=".18"/><text x="232" y="68" text-anchor="middle">降雨</text><text x="232" y="87" text-anchor="middle">缺测</text><path d="M38 119L77 115L119 116L163 111" stroke="#217460" stroke-width="3" fill="none"/><circle cx="163" cy="111" r="4" fill="#195440"/><text x="159" y="97" text-anchor="middle">42</text>' +
      mark +
      '<text x="35" y="150">11:40</text><text x="143" y="150">12:10</text><text x="339" y="150">' +
      stamp() +
      '</text></g></svg>' +
      shade(
        posted
          ? s.choice === 'manual'
            ? '现场观测 · ' + basis() + ''
            : '离线读入 · 水尺已核对'
          : '最后收到　12:10　 /　雨后尚无新记录',
      ),
  );
}
