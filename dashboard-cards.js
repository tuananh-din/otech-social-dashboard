/* Vẽ 1 thẻ từ số liệu {c: tên cột, r: các dòng, n: tổng số dòng} và cách viết từng cột mà Metabase đang dùng (the.json).
   Chữ lấy từ số liệu chỉ vào trang bằng textContent; link chỉ mở khi bắt đầu bằng https://. */
'use strict';
const COLORS = {'Kỳ này': 'var(--s1)', 'Kỳ trước': 'var(--s0)', 'Nữ': 'var(--s2)', 'Nam': 'var(--s1)', 'Không rõ': 'var(--s0)', 'Theo dõi mới': 'var(--s1)', 'Bỏ theo dõi': 'var(--s2)',
  'Số bài': 'var(--s2)', 'Chi QC (đ)': 'var(--s0)'};      // nhịp đăng: việc mình làm màu cam, tiền màu xám, kết quả để màu xanh mặc định
const SVG = 'http://www.w3.org/2000/svg', formats = {};
const number = (v, d) => (formats[d] ??= new Intl.NumberFormat('vi-VN', {maximumFractionDigits: d})).format(v);

function make(tag, attrs = {}, ...kids) {
  const e = attrs.svg ? document.createElementNS(SVG, tag) : document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) if (k !== 'svg' && v != null && v !== false) k.startsWith('on') ? e.addEventListener(k.slice(2), v) : e.setAttribute(k, v);
  e.append(...kids.filter(k => k != null));
  return e;
}
const shape = (tag, attrs, ...kids) => make(tag, {svg: true, ...attrs}, ...kids);

/** Viết 1 giá trị như Metabase: số kiểu Việt Nam, phần trăm, triệu đồng, ngày D/M/YYYY. */
function write(v, f = {}) {
  if (v == null) return '';
  if (typeof v === 'number') return f.number_style === 'percent' ? number(v * 100, f.decimals ?? 1) + '%' : number(v * (f.scale || 1), f.decimals ?? 2) + (f.suffix || '');
  const day = /^(\d{4})-(\d\d)-(\d\d)/.exec(v);
  return day ? `${+day[3]}/${+day[2]}/${day[1]}` : String(v);
}
/** Số trên trục: 2,5 triệu, 500 nghìn. top = số lớn nhất của trục, để cả trục dùng chung 1 đơn vị. */
function brief(v, f = {}, top = v) {
  if (f.number_style === 'percent') return number(v * 100, 0) + '%';
  const [size, unit] = Math.abs(top) >= 1e9 ? [1e9, ' tỷ'] : Math.abs(top) >= 1e6 ? [1e6, ' tr'] : Math.abs(top) >= 1e4 ? [1e3, ' N'] : [1, ''];
  return v ? number(v / size, 1) + unit : '0';
}
const splitTitle = name => { const m = /^(.*?) \((.+)\)$/.exec(name); return m ? [m[1], m[2]] : [name, '']; };

function change(now, before, lowerIsBetter) {
  if (!before) return null;
  const pct = (now - before) / Math.abs(before) * 100, good = lowerIsBetter ? pct < 0 : pct > 0, times = before > 0 && now / before > 10;      // kỳ trước gần bằng 0: "gấp 624 lần" dễ hiểu hơn "tăng 62.272%"
  if (Math.abs(pct) < .05) return {text: '≈\u00a00%', words: 'gần như không đổi', tone: ''};
  const size = times ? `gấp ${number(now / before, 0)} lần` : `${number(Math.abs(pct), 1)}%`;
  return {text: `${pct > 0 ? '▲' : '▼'}\u00a0${size}`, words: times ? size : `${pct < 0 ? 'giảm' : 'tăng'} ${size}`, tone: good ? 'up' : 'down'};
}

const changeText = (kpi, title) => kpi?.r.find(r => r[kpi.c.indexOf('Chỉ số')] === title)?.[kpi.c.indexOf('Thay đổi')] ?? '';
/** Chọn nhiều Page mà có Page thiếu số: bảng KPI đã viết sẵn mức thay đổi của riêng các Page đủ số.
    "▲ 15,6% ở 44/96 Page đủ số (tốt hơn)" → ['▲', '15,6% ở 44/96 Page đủ số', 'tốt'] */
const partChange = (kpi, title) => /^([▲▼]) (.+?)(?: \((tốt|kém) hơn\))?$/.exec(changeText(kpi, title))?.slice(1);
/** Biểu đồ theo ngày cộng mọi Page có số. Có Page thiếu ngày mà không nói thì 2 đường dễ bị so nhầm. */
function gapNote(kpi, title) {
  const text = changeText(kpi, title.replace(/ mỗi ngày$/, ''));
  return / Page đủ số/.test(text) ? 'Cộng mọi Page có số, kể cả Page thiếu ngày' : /chưa (đủ|có) số/.test(text) ? text : '';
}

function tile(spec, data, kpi) {
  const [title, unit] = splitTitle(spec.ten), rows = data?.r ?? [], f = spec.cot[spec.ten] || {}, now = rows.at(-1)?.[1], before = rows.length > 1 ? rows[0][1] : null;
  const diff = change(now, before, spec.giam_la_tot), neutral = spec.k === 't701';      // chi nhiều hay ít không tự nó là tốt hay xấu
  const part = diff || now == null ? null : partChange(kpi, title), why = changeText(kpi, title);
  return make('div', {class: 'tile'}, make('small', {}, title), make('p', {class: 'big'}, now == null ? '—' : write(now, f), unit && now != null ? make('small', {}, ` ${unit}`) : null),
    make('p', {}, now == null ? make('small', {}, spec.k === 't102' ? 'Số người chỉ tính được cho từng Page' : why || 'Kho chưa có số này')
      : diff ? make('span', {class: neutral ? '' : diff.tone}, diff.text)
      : part ? make('span', {class: part[2] === 'tốt' ? 'up' : part[2] ? 'down' : ''}, `${part[0]}\u00a0${part[1]}`) : make('small', {}, why || 'Chưa đủ số để so với kỳ trước'),
    now != null && diff ? make('small', {}, ` từ ${write(before, /^0\D*$/.test(write(before, f)) ? {...f, decimals: 2} : f)}`) : null));      // 0,03 triệu không được viết thành 0
}

const niceStep = max => { const raw = max / 4 || 1, p = 10 ** Math.floor(Math.log10(raw)); return [1, 2, 2.5, 5, 10].find(m => m * p >= raw) * p; };

/** Biểu đồ đường hoặc cột, 1 trục, rê chuột hay dùng phím ← → để đọc số. */
function chart(spec, data) {
  const at = name => data.c.indexOf(name), x = at(spec.truc), lines = spec.duong.map(name => ({name, i: at(name), color: COLORS[name] || 'var(--s1)'})).filter(l => l.i >= 0 && data.r.some(r => r[l.i] != null));
  const f = spec.cot[lines[0]?.name] || {}, rows = data.r, bars = spec.kieu === 'bar', label = r => write(r[x], spec.cot[spec.truc]) + (spec.truc.includes('%') ? '%' : '');
  const box = make('div', {class: 'plot'}), tip = make('div', {class: 'tip', hidden: ''}), values = rows.flatMap(r => lines.map(l => r[l.i] ?? 0)), top = Math.max(...values, 0) || 1, low = Math.min(...values, 0);
  let picked = -1;
  const draw = () => {
    const w = box.clientWidth, h = box.clientHeight, step = niceStep(top - low), ticks = [];
    if (!w) return;
    for (let v = Math.floor(low / step) * step; v < top + step; v += step) ticks.push(v);
    const root = shape('svg', {viewBox: `0 0 ${w} ${h}`, role: 'img', tabindex: 0, 'aria-label': `${spec.ten}. ${lines.map(l => `${l.name}: ${label(rows[0])} là ${write(rows[0][l.i], f)}, ${label(rows.at(-1))} là ${write(rows.at(-1)[l.i], f)}`).join('; ')}`});
    box.replaceChildren(root, tip);
    tip.hidden = true;
    const names = ticks.map(v => root.appendChild(shape('text', {}, brief(v, f, ticks.at(-1))))), left = Math.ceil(Math.max(...names.map(t => t.getComputedTextLength()))) + 10, right = w - 14;
    const y = v => 10 + (ticks.at(-1) - v) / (ticks.at(-1) - ticks[0]) * (h - 38), band = (right - left) / rows.length, cx = i => bars ? left + band * (i + .5) : left + (right - left) * i / Math.max(rows.length - 1, 1);
    ticks.forEach((v, i) => {
      for (const [k, a] of Object.entries({x: left - 8, y: y(v) + 4, 'text-anchor': 'end'})) names[i].setAttribute(k, a);
      root.append(shape('line', {x1: left, x2: right, y1: y(v), y2: y(v), stroke: 'var(--line)'}));
    });
    const every = Math.max(1, Math.ceil(rows.length / Math.max(2, Math.floor((right - left) / 78))));
    rows.forEach((r, i) => i % every || root.append(shape('text', {x: cx(i), y: h - 6, 'text-anchor': bars ? 'middle' : !i ? 'start' : i === rows.length - 1 ? 'end' : 'middle'}, label(r).replace(/\/\d{4}$/, ''))));
    const mark = shape('rect', {y: 10, height: h - 38, fill: 'var(--ink)', opacity: 0});
    root.append(mark);
    const dots = lines.map((l, k) => {
      if (bars) {
        const bw = Math.min(28, (band * .76 - 2 * (lines.length - 1)) / lines.length);
        rows.forEach((r, i) => { const v = r[l.i]; if (v) root.append(shape('rect', {x: cx(i) - (bw * lines.length + 2 * (lines.length - 1)) / 2 + k * (bw + 2), width: Math.max(bw, 1), y: Math.min(y(v), y(0)), height: Math.max(Math.abs(y(v) - y(0)), 1), rx: Math.min(4, bw / 2), fill: l.color})); });
        return null;
      }
      let path = '', pen = false;
      rows.forEach((r, i) => { const v = r[l.i]; path += v == null ? '' : `${pen ? 'L' : 'M'}${cx(i).toFixed(1)} ${y(v).toFixed(1)}${pen ? '' : 'h0'}`; pen = v != null; });      // h0 + đầu nét tròn: ngày có số nằm lẻ giữa 2 ngày trống vẫn hiện 1 chấm
      root.append(shape('path', {d: path, fill: 'none', stroke: l.color, 'stroke-width': l.name === 'Kỳ trước' ? 1.5 : 2.5, 'stroke-linejoin': 'round', 'stroke-linecap': 'round'}));
      return root.appendChild(shape('circle', {r: 4.5, fill: l.color, stroke: 'var(--card)', 'stroke-width': 2, opacity: 0}));
    });
    const show = i => {
      picked = i;
      tip.hidden = i < 0;
      mark.setAttribute('opacity', i < 0 ? 0 : .1);
      dots.forEach((d, k) => d?.setAttribute('opacity', i < 0 || rows[i][lines[k].i] == null ? 0 : 1));
      if (i < 0) return;
      const wide = bars ? band : 1.5;
      mark.setAttribute('x', cx(i) - wide / 2); mark.setAttribute('width', wide);
      dots.forEach((d, k) => { if (d && rows[i][lines[k].i] != null) { d.setAttribute('cx', cx(i)); d.setAttribute('cy', y(rows[i][lines[k].i])); } });
      tip.replaceChildren(make('b', {}, label(rows[i])), ...lines.flatMap(l => [`${l.name}: ${write(rows[i][l.i], f) || 'chưa có'}`, make('br')]).slice(0, -1));
      tip.style.left = Math.min(Math.max(cx(i) - tip.offsetWidth / 2, 0), w - tip.offsetWidth) + 'px';
    };
    root.addEventListener('pointermove', e => { const p = (e.clientX - root.getBoundingClientRect().left - left) / (right - left); show(Math.min(rows.length - 1, Math.max(0, bars ? Math.floor(p * rows.length) : Math.round(p * (rows.length - 1))))); });
    root.addEventListener('pointerleave', () => show(-1));
    root.addEventListener('blur', () => show(-1));
    root.addEventListener('keydown', e => { const move = {ArrowLeft: -1, ArrowRight: 1}[e.key]; if (move) { e.preventDefault(); show(Math.min(rows.length - 1, Math.max(0, picked + move))); } });
  };
  new ResizeObserver(draw).observe(box);
  document.fonts?.ready.then(draw);
  const legend = lines.length > 1 ? make('ul', {class: 'legend'}, ...lines.map(l => make('li', {}, make('i', {style: `background:${l.color}`}), l.name))) : null;
  const numbers = make('details', {ontoggle: e => e.target.children.length > 1 || e.target.append(table({...spec, kieu: 'table'}, data))}, make('summary', {}, 'Xem số'));
  return [legend, box, numbers];
}

/** Bảng: bấm tên cột để sắp xếp; bảng trên 20 dòng có ô tìm. Bảng từng ngày: cột trống hết thì bỏ, ghi tên ở dưới. */
function table(spec, all) {
  const empty = all.c.includes('Thứ') ? all.c.map((_, i) => i).filter(i => all.r.every(r => r[i] == null)) : [], full = row => row.filter((_, i) => !empty.includes(i)), data = empty.length ? {...all, c: full(all.c), r: all.r.map(full)} : all;
  const kpi = data.c.includes('Thay đổi'), daily = data.c.includes('Thứ'), f = data.c.map(c => spec.cot[c] || {}), isNumber = data.c.map((_, i) => data.r.some(r => typeof r[i] === 'number')), isDate = data.c.map((c, i) => c === 'Thứ' || data.r.some(r => /^\d{4}-\d\d-\d\d/.test(r[i]))), isLong = data.c.map((_, i) => data.r.some(r => String(r[i] ?? '').length > 48 && !/^https:/.test(r[i]))), first = kpi && data.c.includes('Chỉ số') ? data.c.indexOf('Chỉ số') : daily ? data.c.indexOf('Ngày') : isNumber.findIndex((n, i) => !n && !isDate[i]);
  const right = data.c.map((_, i) => isNumber[i] || f[i].text_align === 'right'), most = data.c.map((_, i) => isNumber[i] ? Math.max(...data.r.map(r => r[i] || 0)) : 0);
  const twoSided = spec.nen === 3, heat = spec.nen ? Math.max(...data.r.flatMap(r => r.filter((v, i) => i && typeof v === 'number' && data.c[i] !== 'Số bài'))) : 0, name = daily ? 'name day' : data.r.some(r => String(r[first] ?? '').length > 12) ? 'name wide' : 'name', body = make('tbody');
  const cell = (v, i) => {
    const text = write(v, f[i]), link = f[i].view_as === 'link', td = make('td', {class: [right[i] ? text.length > 26 ? 'num say' : 'num' : isDate[i] ? 'date' : isLong[i] ? 'text long' : 'text', i === first ? name : ''].join(' ').trim()});
    td.append(link && /^https:\/\//.test(v || '') ? make('a', {href: v, target: '_blank', rel: 'noopener'}, 'Mở') : link ? '' : text);
    if (/\(tốt hơn\)$/.test(text) || (data.c[i] === 'Tình trạng' && /^Có/.test(text))) td.classList.add('good');
    if (/\(kém hơn\)$/.test(text) || (data.c[i] === 'Tình trạng' && text === 'Chưa có') || (data.c[i] === 'Số bài' && v === 0)) td.classList.add('bad');
    if (text === 'Phải chụp màn hình') td.classList.add('todo');
    if (twoSided && f[i].number_style === 'percent' && v != null) td.style.background = `color-mix(in srgb, var(${v < 1 ? '--low' : '--s1'}) ${(Math.min(Math.abs(v - 1) * 2, 1) * 60).toFixed(0)}%, transparent)`;      // 100% = không màu, từ 50% trở xuống hay 150% trở lên = đậm nhất
    else if (heat && !twoSided && i && typeof v === 'number' && data.c[i] !== 'Số bài') { const p = v / heat * 100; td.style.background = `color-mix(in srgb, var(--s1) ${p.toFixed(0)}%, transparent)`; td.classList.toggle('strong', p > 58); }
    if (f[i].show_mini_bar && v > 0) td.style.background = `linear-gradient(to right, color-mix(in srgb, var(--s1) 26%, transparent) ${v / most[i] * 100}%, transparent 0)`;
    return td;
  };
  let rows = data.r, sorted = null, down = true, words = '';
  const fill = () => body.replaceChildren(...rows.filter(r => !words || r.some(v => typeof v === 'string' && v.toLowerCase().includes(words))).map(r => make('tr', {}, ...r.map(cell))));
  const sort = i => {
    down = sorted === i ? !down : isNumber[i] || isDate[i]; sorted = i;
    rows = [...data.r].sort((a, b) => (a[i] == null) - (b[i] == null) || (isNumber[i] ? a[i] - b[i] : String(a[i]).localeCompare(String(b[i]), 'vi')) * (down ? -1 : 1));
    heads.forEach((h, k) => k === i ? h.setAttribute('aria-sort', down ? 'descending' : 'ascending') : h.removeAttribute('aria-sort'));
    fill();
  };
  const heads = data.c.map((c, i) => make('th', {scope: 'col', class: [right[i] ? 'num' : '', i === first ? name : ''].join(' ').trim()}, kpi ? c : make('button', {type: 'button', onclick: () => sort(i)}, c)));
  fill();
  const find = data.r.length > 20 && !spec.duong ? make('input', {class: 'find', type: 'search', placeholder: 'Tìm trong bảng', 'aria-label': `Tìm trong bảng ${spec.ten}`, oninput: e => { words = e.target.value.trim().toLowerCase(); fill(); }}) : null;
  return make('div', {}, find, make('div', {class: 'table', tabindex: 0, role: 'region', 'aria-label': spec.ten}, make('table', {}, make('thead', {}, make('tr', {}, ...heads)), body)),
    data.n > data.r.length ? make('p', {class: 'note'}, `Hiện ${data.r.length} dòng đầu trong ${number(data.n, 0)} dòng.`) : null,
    empty.length ? make('p', {class: 'note'}, `Lựa chọn này không có: ${empty.map(i => all.c[i]).join(', ')}.`) : null);
}
