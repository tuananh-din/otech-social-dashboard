/* Lưới kiểu Lark Base: đầu bảng 2 tầng (trên là nhóm, dưới là từng trường), ghim cột đầu. Chỉ vẽ phần đang nhìn thấy nên bảng 27.000 dòng × 120 cột vẫn cuộn mượt. */
'use strict';
const safe = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const icon = name => `<svg class="i" aria-hidden="true"><use href="#i-${name}"/></svg>`;
const fold = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase();

/** Chữ hiện trong 1 ô, theo kiểu của cột. */
const say = (() => {
  const big = new Intl.NumberFormat('vi-VN', {maximumFractionDigits: 2}), small = new Intl.NumberFormat('vi-VN', {maximumFractionDigits: 4});
  const day = s => `${s.slice(8, 10)}/${s.slice(5, 7)}/${s.slice(0, 4)}`;
  const kinds = {so: v => (Math.abs(v) < 1 ? small : big).format(v), ngay: day, gio: v => `${v.slice(11, 16)} ${day(v)}`, co: v => v ? 'Có' : 'Không'};
  return (kind, v) => v == null ? '' : (kinds[kind] ?? String)(v);
})();
const cell = (kind, v) => v == null ? '' : kind === 'link' ? `<a href="${safe(v)}" target="_blank" rel="noopener noreferrer">Mở</a>` : kind === 'chon' ? `<span class="pill">${safe(v)}</span>` : safe(say(kind, v));

/** host: khung cuộn. open(i): người xem bấm vào dòng i. sort(j): bấm vào tên cột j. mark(f): nút ngôi sao của trường f. */
function dataGrid(host, {open, sort, mark}) {
  const ROW = 36, SPARE = 6, WIDTH = {chu: 180, so: 112, ngay: 112, gio: 150, link: 84, co: 112};
  let fields = [], columns = [], order = [], none = '', sorted = null, left = [0, 0], bands = [], hit = -1, drawn = '';
  host.innerHTML = '<div class="head" role="rowgroup"></div><div class="rows" role="rowgroup"></div>';
  const [head, body] = host.children, width = j => left[j + 1] - left[j];

  /** Cột đủ rộng cho tên cột; cột lựa chọn thì đủ cho giá trị dài nhất, tới 210. */
  function fit(f, j) {
    if (!j) return innerWidth < 700 ? 190 : ['chu', 'chon'].includes(f.k) ? 270 : 200;
    const longest = f.k === 'chon' ? Math.max(...[...new Set(columns[j])].map(v => String(v ?? '').length)) * 7.5 + 38 : WIDTH[f.k];
    return Math.round(Math.max(Math.min(longest, 210), Math.min(f.t.length * 8 + 46, 290), 84));
  }

  function headCell(f, j) {
    const way = sorted?.j === j ? sorted.down ? 'descending' : 'ascending' : 'none';
    return `<div class="cell name${j ? '' : ' pin'}${last(j)}${j === hit ? ' hit' : ''}" role="columnheader" aria-colindex="${j + 1}" aria-sort="${way}" style="width:${width(j)}px" title="${safe([f.t, f.m, f.n].filter(Boolean).join('\n'))}">
      <button type="button" data-col="${j}">${icon(f.k)}<span>${safe(f.t)}</span>${way === 'none' ? '' : way === 'descending' ? ' ▼' : ' ▲'}</button><small>${safe(f.m)}</small>${mark(f)}</div>`;
  }
  const last = j => j && fields[j + 1] && fields[j].g !== fields[j + 1].g ? ' last' : '';      // sau cột cuối của mỗi nhóm có vạch đậm
  function draw() {
    if (!fields.length || !host.clientHeight) return;
    const from = Math.max(0, Math.floor(host.scrollTop / ROW) - SPARE), to = Math.min(order.length, from + Math.ceil(host.clientHeight / ROW) + 2 * SPARE), x = host.scrollLeft, end = x + host.clientWidth;
    let a = 1, b = 1;
    while (a < fields.length - 1 && left[a + 1] <= x + left[1]) a++;      // cột đầu tiên còn ló ra sau cột ghim
    for (b = a; b < fields.length && left[b] < end; b++);
    const now = `${from},${to},${a},${b}`, seen = bands.filter(r => r.a < b && r.b > a);
    if (now !== drawn) render(from, to, a, b, seen);
    drawn = now;
    seen.forEach((r, n) => {      // tên nhóm luôn nằm giữa phần đang nhìn thấy của nhóm đó
      const start = Math.max(left[r.a], x + left[1]);
      head.firstChild.children[n + 1].firstChild.style.cssText = `margin-inline-start:${start - left[r.a]}px;width:${Math.max(0, Math.min(left[r.b], end) - start)}px`;
    });
  }
  function render(from, to, a, b, seen) {
    const gap = `<div class="gap" style="width:${left[a] - left[1]}px"></div>`, shown = Array.from({length: Math.max(0, b - a)}, (_, k) => a + k);
    head.innerHTML = `<div class="line" aria-hidden="true"><div class="gap" style="width:${left[seen[0]?.a ?? 1]}px"></div>${seen.map(r => `<div class="group${r.g === fields[hit]?.g ? ' hit' : ''}" style="width:${left[r.b] - left[r.a]}px"><span>${icon('bang')}${safe(r.g)}</span></div>`).join('')}</div>
      <div class="line" role="row">${headCell(fields[0], 0)}${gap}${shown.map(j => headCell(fields[j], j)).join('')}</div>`;
    let rows = '';
    for (let n = from; n < to; n++) {
      const i = order[n], one = j => `<div class="cell ${fields[j].k}${last(j)}" role="cell" aria-colindex="${j + 1}" style="width:${width(j)}px">${cell(fields[j].k, columns[j][i])}</div>`;
      rows += `<div class="line row" role="row" aria-rowindex="${n + 2}" data-i="${i}" style="top:${n * ROW}px"><div class="cell pin ${fields[0].k}" role="rowheader" style="width:${left[1]}px"><button type="button" aria-label="Mở dòng ${n + 1}">${n + 1}</button><span>${cell(fields[0].k, columns[0][i])}</span></div>${gap}${shown.map(one).join('')}</div>`;
    }
    body.innerHTML = rows || `<div class="none" role="row"><span role="cell">${safe(none)}</span></div>`;
  }
  const redraw = () => { drawn = ''; draw(); };
  let waiting = 0;
  host.addEventListener('scroll', () => { waiting ||= requestAnimationFrame(() => { waiting = 0; draw(); }); }, {passive: true});
  new ResizeObserver(redraw).observe(host);
  head.addEventListener('click', e => { const b = e.target.closest('[data-col]'); if (b) { sort(+b.dataset.col); head.querySelector(`[data-col="${b.dataset.col}"]`)?.focus({preventScroll: true}); } });
  body.addEventListener('click', e => { const row = e.target.closest('.row'); if (row && !e.target.closest('a') && !getSelection().toString()) open(+row.dataset.i); });

  return {
    /** Bảng mới, hoặc bảng cũ với bộ lọc mới (keep: giữ nguyên chỗ đang cuộn ngang). */
    show(table, keep) {
      ({fields, columns, order, sorted, none} = table);
      hit = -1;
      left = [0];
      fields.forEach((f, j) => left.push(left[j] + fit(f, j)));
      bands = [];      // nhóm: từ cột a tới trước cột b. Cột ghim đứng riêng như Lark
      for (let j = 1; j < fields.length; j++) if (bands.at(-1)?.g === fields[j].g) bands.at(-1).b = j + 1; else bands.push({g: fields[j].g, a: j, b: j + 1});
      head.style.width = body.style.width = `${left.at(-1)}px`;
      body.style.height = order.length ? `${order.length * ROW}px` : '';
      host.setAttribute('aria-rowcount', order.length + 1);
      host.setAttribute('aria-colcount', fields.length);
      host.scrollTo(keep ? host.scrollLeft : 0, 0);
      redraw();
    },
    /** Cuộn tới 1 cột, tô nền tên cột đó và nhóm của nó. */
    jump(j) {
      hit = j;
      host.scrollLeft = j ? left[j] - left[1] : 0;
      redraw();
    },
  };
}
