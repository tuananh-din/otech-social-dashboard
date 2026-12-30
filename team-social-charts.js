/* Hình vẽ của trang Hiệu quả Page: diễn biến theo tuần, thanh khoảng của từng yếu tố, cột so với mức thường, bảng thứ × giờ, bảng bước nào đi cùng bước nào.
   Dùng make, shape, number, niceStep của dashboard-cards.js. Mức thường = 100%: trên 100 màu xanh, dưới 100 màu cam, luôn kèm con số. */
'use strict';
const percent = (v, d = 0) => `${number(v, d)}%`, clamp = (v, low, high) => Math.min(high, Math.max(low, v)), shortDay = d => write(d).replace(/\/\d{4}$/, '');
/** Số gọn: 1,86 tỷ · 1,13 triệu · 270 nghìn · 4.312 */
const compact = (v, d) => v == null ? '–' : Math.abs(v) >= 1e9 ? `${number(v / 1e9, 2)} tỷ` : Math.abs(v) >= 1e6 ? `${number(v / 1e6, 2)} triệu` : Math.abs(v) >= 1e5 ? `${number(v / 1e3, 0)} nghìn` : number(v, d ?? (Math.abs(v) < 10 ? 1 : 0));
const money = v => v == null ? '–' : !v ? '0 đ' : v >= 1e9 ? `${number(v / 1e9, 2)} tỷ đ` : `${number(v / 1e6, v >= 1e8 ? 0 : 1)} triệu đ`;
/** ▲ 10% hay ▼ 10%. neutral: nhiều hay ít không tự nó là tốt hay xấu (số bài, tiền quảng cáo). */
function delta(v, neutral) {
  if (v == null) return null;
  if (Math.abs(v) < .5) return make('span', {class: 'flat'}, '≈ 0%');
  return make('span', {class: neutral ? 'flat' : v > 0 ? 'up' : 'down'}, `${v > 0 ? '▲' : '▼'} ${v >= 300 ? `gấp ${number(v / 100 + 1, 1)} lần` : percent(Math.abs(v))}`);
}
const legend = items => make('ul', {class: 'legend'}, ...items.map(([name, color, kind]) => make('li', {}, make('i', {class: kind || '', style: `background:${color}`}), name)));

/** 3 khung chung 1 trục tuần, mỗi khung 1 thang đo riêng. Nền xanh nhạt = kỳ đang xem. Rê chuột hay bấm ← → để đọc số. */
function weekly(data, period) {
  const rows = data.tuan, many = data.nhieu, end = r => { const d = new Date(`${r[0]}T00:00Z`); d.setUTCDate(d.getUTCDate() + 6); return d.toISOString().slice(0, 10); };
  const frames = [{name: many ? 'Xem mỗi bài (100% = mức riêng mỗi Page)' : 'Lượt xem tự nhiên mỗi bài (bài ở giữa)', size: 180, line: 3, color: 'var(--s1)', say: v => many ? percent(v) : number(v, 0)},
    {name: many ? 'Số bài trung bình mỗi Page' : 'Số bài đăng', size: 84, bar: 1, color: 'var(--q1)', say: v => number(v, 1)},
    {name: 'Số ngày có đăng trong tuần', size: 52, bar: 2, color: 'var(--s0)', top: 7, step: 7, say: v => `${number(v, 1)} ngày`}];
  const height = frames.reduce((h, f) => h + f.size + 38, 26), box = make('div', {class: 'plot', style: `height:${height}px`}), tip = make('div', {class: 'tip', role: 'status', hidden: ''});
  let picked = -1;
  const draw = () => {
    const w = box.clientWidth, left = 52, right = w - 8, band = (right - left) / rows.length, cx = i => left + band * (i + .5);
    if (!w) return;
    const root = shape('svg', {viewBox: `0 0 ${w} ${height}`, role: 'img', tabindex: 0, 'aria-label': `Từng tuần từ ${write(rows[0][0])} tới ${write(end(rows.at(-1)))}: ${frames.map(f => f.name).join('; ')}`}), now = rows.map((r, i) => [i, end(r) >= period[0] && r[0] <= period[1]]).filter(x => x[1]).map(x => x[0]);
    box.replaceChildren(root, tip);
    tip.hidden = true;
    let from = 0;
    for (const f of frames) {
      const top = from + 28, floor = top + f.size, most = f.top ?? Math.max(...rows.map(r => r[f.line ?? f.bar] ?? 0)), step = f.step ?? niceStep(most * (f.line ? 1 : 1.8)), high = f.top ?? Math.ceil(most / step - 1e-9) * step, y = v => floor - v / high * f.size;
      if (now.length) root.append(shape('rect', {x: left + band * now[0], y: top, width: band * now.length, height: f.size, fill: 'var(--tint)', rx: 4}));
      for (let v = 0; v <= high + 1e-9; v += step) root.append(shape('line', {x1: left, x2: right, y1: y(v), y2: y(v), stroke: 'var(--line)'}), shape('text', {x: left - 8, y: y(v) + 4, 'text-anchor': 'end'}, many && f.line ? percent(v) : number(v, 0)));
      root.append(shape('text', {x: left, y: from + 18, class: 'frame'}, f.name));
      if (f.bar) rows.forEach((r, i) => r[f.bar] > 0 && root.append(shape('rect', {x: cx(i) - band * .36, width: Math.max(band * .72, 1), y: y(r[f.bar]), height: Math.max(floor - y(r[f.bar]), 1), rx: Math.min(3, band / 6), fill: f.color})));
      else {
        let path = '', pen = false;
        rows.forEach((r, i) => { const v = r[f.line]; path += v == null ? '' : `${pen ? 'L' : 'M'}${cx(i).toFixed(1)} ${y(v).toFixed(1)}${pen ? '' : 'h0'}`; pen = v != null; });
        root.append(shape('path', {d: path, fill: 'none', stroke: f.color, 'stroke-width': 2.5, 'stroke-linejoin': 'round', 'stroke-linecap': 'round'}));
      }
      from = floor + 10;
    }
    const every = Math.max(1, Math.ceil(rows.length / Math.max(2, Math.floor((right - left) / 58))));
    rows.forEach((r, i) => i % every || root.append(shape('text', {x: cx(i), y: height - 6, 'text-anchor': 'middle'}, shortDay(r[0]))));
    const mark = root.appendChild(shape('rect', {y: 28, width: Math.max(band, 2), height: from - 38, fill: 'var(--ink)', opacity: 0}));
    const show = i => {
      picked = i;
      tip.hidden = i < 0;
      mark.setAttribute('opacity', i < 0 ? 0 : .1);
      if (i < 0) return;
      const r = rows[i], words = [`${many ? 'Page ở giữa' : 'Xem mỗi bài'}: ${r[3] == null ? 'chưa đủ bài' : frames[0].say(r[3])}`, `${many ? 'Mỗi Page' : 'Số bài'}: ${number(r[1], 1)} bài`, `Có đăng: ${number(r[2], 1)}/7 ngày`];
      mark.setAttribute('x', cx(i) - Math.max(band, 2) / 2);
      tip.replaceChildren(make('b', {}, `Tuần ${shortDay(r[0])} – ${shortDay(end(r))}`), ...words.flatMap(t => [make('br'), t]));
      tip.style.left = `${clamp(cx(i) < w / 2 ? cx(i) + band / 2 + 8 : cx(i) - band / 2 - 8 - tip.offsetWidth, 0, Math.max(0, w - tip.offsetWidth))}px`;
    };
    root.addEventListener('pointermove', e => show(clamp(Math.floor((e.clientX - root.getBoundingClientRect().left - left) / band), 0, rows.length - 1)));
    root.addEventListener('pointerleave', () => show(-1));
    root.addEventListener('blur', () => show(-1));
    root.addEventListener('keydown', e => { const move = {ArrowLeft: -1, ArrowRight: 1}[e.key]; if (move) { e.preventDefault(); show(clamp(picked + move, 0, rows.length - 1)); } });
  };
  new ResizeObserver(draw).observe(box);
  return box;
}

/** 1 yếu tố thu gọn thành 1 thanh: mỗi chấm là 1 nhóm, vạch đứng là 100%. Thang 50–160% dùng chung để so các yếu tố với nhau. */
function span(factor) {
  const [low, high] = [50, 160], at = v => `${clamp((v - low) / (high - low), 0, 1) * 100}%`, by = Object.fromEntries(factor.r.map(g => [g[0], g[2]])), lo = by[factor.thap], hi = by[factor.cao], known = factor.r.filter(g => g[2] != null && g[0] !== factor.thap && g[0] !== factor.cao);
  return make('div', {class: 'span'}, make('span', {}, `${factor.thap} `, make('b', {}, percent(lo))),
    make('div', {class: 'rail', 'aria-hidden': 'true'}, make('i', {class: 'run', style: `left:${at(lo)};width:calc(${at(hi)} - ${at(lo)})`}), make('i', {class: 'base', style: `left:${at(100)}`}), ...known.map(g => make('i', {class: 'dot', style: `left:${at(g[2])}`})), make('i', {class: 'dot lo', style: `left:${at(lo)}`}), make('i', {class: 'dot hi', style: `left:${at(hi)}`})),
    make('span', {}, make('b', {}, percent(hi)), ` ${factor.cao}`));
}

/** Cột ngang từ vạch 100%. rows: [tên, số bài hay null, %, t]; pool: {tên: %} của cả nhóm đại lý để so. Cột nhạt = chênh chưa chắc chắn. */
function normalBars(rows, pool = {}, unit = 'bài') {
  const known = rows.flatMap(r => [r[2], pool[r[0]]]).filter(v => v != null), low = Math.min(70, ...known.map(v => v - 6)), high = Math.max(130, ...known.map(v => v + 6)), at = v => (v - low) / (high - low) * 100;
  return make('div', {class: 'bars'}, ...rows.flatMap(([name, n, v, t]) => [make('span', {}, name),
    make('div', {class: 'bar'}, v == null ? null : make('i', {class: `fill${v < 100 ? ' lo' : ''}${t != null && Math.abs(t) < 3 ? ' weak' : ''}`, style: `left:${Math.min(at(v), at(100))}%;width:${Math.max(Math.abs(at(v) - at(100)), .6)}%`}), make('i', {class: 'base', style: `left:${at(100)}%`}), pool[name] == null ? null : make('i', {class: 'mark', title: `Cả nhóm đại lý: ${percent(pool[name])}`, style: `left:calc(${at(pool[name])}% - 1px)`})),
    make('span', {class: 'v'}, v == null ? '–' : percent(v)), make('span', {class: 'n'}, n == null ? '' : `${number(n, 0)} ${unit}${v == null ? ', chưa đủ để đo' : ''}`)]));
}

/** Vòng đời: sau mấy ngày thì video đã có bao nhiêu phần trăm lượt xem của 14 ngày đầu. */
function life(share) {
  return make('div', {class: 'bars'}, ...[['Tới 15h hôm sau', 0], ['Sau 2 ngày', 1], ['Sau 3 ngày', 2], ['Sau 5 ngày', 4], ['Sau 7 ngày', 6], ['Sau 14 ngày', 13]].flatMap(([name, i]) => [make('span', {}, name), make('div', {class: 'bar'}, make('i', {class: 'fill', style: `left:0;width:${share[i] * 100}%`})), make('span', {class: 'v'}, percent(share[i] * 100)), make('span', {class: 'n'})]));
}

const tinted = (v, zero, reach, cap = 62) => `background:color-mix(in srgb, var(${v < zero ? '--low' : '--s1'}) ${(Math.min(Math.abs(v - zero) / reach, 1) * cap).toFixed(0)}%, var(--soft))`;
/** Thứ × khung giờ: % so mức thường của bài ở giữa trong ô. */
function heatmap(cells, days, hours) {
  const by = new Map(cells.map(([d, h, n, v]) => [`${d}-${h}`, [n, v]])), used = hours.map((_, h) => h).filter(h => cells.some(c => c[1] === h));
  return make('div', {class: 'scroll', tabindex: 0, role: 'region', 'aria-label': 'Thứ và khung giờ'}, make('table', {class: 'heat'}, make('thead', {}, make('tr', {}, make('th', {}, make('span', {class: 'off'}, 'Thứ')), ...used.map(h => make('th', {scope: 'col'}, hours[h])))),
    make('tbody', {}, ...days.map((day, d) => make('tr', {}, make('th', {scope: 'row'}, day), ...used.map(h => {
      const [n, v] = by.get(`${d}-${h}`) ?? [0, null];
      return v == null ? make('td', {class: 'none'}, n ? make('small', {}, `${n} bài`) : '·') : make('td', {style: tinted(v, 100, 50)}, make('b', {}, percent(v)), make('small', {}, `${n} bài`));
    }))))));
}

/** Bước ở hàng cao hơn ngày thường thì bước ở cột có cao theo không. */
function linkTable(links, names) {
  const by = new Map(links.map(([i, j, r, level]) => [`${i}-${j}`, [r, level]])), cols = names.map((_, j) => j).filter(j => links.some(l => l[1] === j)), rows = names.map((_, i) => i).filter(i => links.some(l => l[0] === i)), words = ['Chưa thấy', 'Nhẹ', 'Rõ', 'Rất rõ'];
  return make('div', {class: 'scroll', tabindex: 0, role: 'region', 'aria-label': 'Bước nào đi cùng bước nào'}, make('table', {class: 'links'}, make('thead', {}, make('tr', {}, make('th', {}, 'Ngày này cao hơn thường lệ thì…'), ...cols.map(j => make('th', {scope: 'col'}, names[j])))),
    make('tbody', {}, ...rows.map(i => make('tr', {}, make('th', {scope: 'row'}, names[i]), ...cols.map(j => {
      const [r, level] = by.get(`${i}-${j}`) ?? [];
      return r == null ? make('td', {class: j > i ? 'none' : 'void'}, j > i ? 'Chưa đủ số' : '') : !level ? make('td', {class: 'none'}, words[0]) : make('td', {style: tinted(r, 0, .7)}, make('b', {}, words[level]), make('small', {}, `${r < 0 ? 'thấp đi' : 'cao theo'} ${number(r, 2)}`));
    }))))));
}

/** 1/5 bài cao nhất và 1/5 bài thấp nhất: mỗi dấu hiệu có ở bao nhiêu phần trăm số bài. */
function traits(found) {
  return [legend([['1/5 bài được xem nhiều nhất', 'var(--s1)', 'dot'], ['1/5 bài được xem ít nhất', 'var(--low)', 'dot']]),
    make('div', {class: 'bars'}, ...found.r.flatMap(([name, top, low]) => [make('span', {}, name), make('div', {class: 'rail', 'aria-hidden': 'true'}, make('i', {class: 'run', style: `left:${Math.min(top, low)}%;width:${Math.abs(top - low)}%`}), make('i', {class: 'dot lo', style: `left:${low}%`}), make('i', {class: 'dot hi', style: `left:${top}%`})),
      make('span', {class: 'v'}, percent(top)), make('span', {class: 'n'}, `so với ${percent(low)}`)]))];
}
