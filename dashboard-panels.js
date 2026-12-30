/* Nhiều khung nhỏ chung 1 trục ngày: mỗi chỉ số 1 khung, 1 trục riêng, để thấy chúng lên xuống cùng nhau mà không phải đặt 2 trục trong 1 hình.
   Khung đầu là giờ đăng của từng bài (chỉ có khi xem 1 Page). Rê chuột hay bấm ← → để đọc số của cả ngày. */
'use strict';
function panels(spec, data) {
  const at = name => data.c.indexOf(name), rows = data.r, day = at(spec.truc), weekday = at('Thứ'), said = at('Đăng lúc');
  const clock = rows.map(r => [...String(r[said] ?? '').matchAll(/(\d\d):(\d\d)/g)].map(m => +m[1] + m[2] / 60)), first = Math.min(6, Math.floor(Math.min(...clock.flat())));
  const frames = spec.duong.map(name => ({name, i: at(name), size: 58, color: COLORS[name] || 'var(--s1)', bars: spec.cot_dung.includes(name), f: spec.cot[name] || {}})).filter(f => f.i >= 0 && rows.some(r => r[f.i] != null));
  if (clock.flat().length) frames.unshift({name: 'Giờ đăng của từng bài', size: 96, color: 'var(--s2)', clock: true});
  const height = frames.reduce((h, f) => h + f.size + 36, 24), box = make('div', {class: 'plot', style: `height:${height}px`}), tip = make('div', {class: 'tip', hidden: ''});
  let picked = -1;
  const draw = () => {
    const w = box.clientWidth, left = 58, right = w - 6, band = (right - left) / rows.length, cx = i => left + band * (i + .5);
    if (!w) return;
    const root = shape('svg', {viewBox: `0 0 ${w} ${height}`, role: 'img', tabindex: 0, 'aria-label': `${spec.ten}, từ ${write(rows[0][day])} đến ${write(rows.at(-1)[day])}: ${frames.map(f => f.name).join(', ')}. Số từng ngày ở bảng bên dưới`});
    box.replaceChildren(root, tip);
    tip.hidden = true;
    let from = 0;
    for (const f of frames) {
      const top = from + 26, end = top + f.size, percent = f.f?.number_style === 'percent', most = f.clock ? 24 : Math.max(percent ? 1 : 0, ...rows.map(r => r[f.i] ?? 0)) || 1, step = f.clock ? 6 : niceStep(most * 2), low = f.clock ? first : 0, high = f.clock ? 24 : Math.ceil(most / step - 1e-9) * step;
      const y = v => f.clock ? top + (v - low) / (high - low) * f.size : end - v / high * f.size;      // giờ đăng xếp như lịch: sáng ở trên, tối ở dưới
      rows.forEach((r, i) => /7|Chủ/.test(r[weekday]) && root.append(shape('rect', {x: left + band * i, y: top, width: band, height: f.size, class: 'weekend'})));
      for (let v = Math.ceil(low / step) * step; v <= high; v += step) root.append(shape('line', {x1: left, x2: right, y1: y(v), y2: y(v), stroke: 'var(--line)'}), shape('text', {x: left - 8, y: y(v) + 4, 'text-anchor': 'end'}, f.clock ? `${v}h` : brief(v, f.f, high)));
      if (percent) root.append(shape('line', {x1: left, x2: right, y1: y(1), y2: y(1), stroke: 'var(--mute)', 'stroke-dasharray': '4 3'}));      // 100% = ngày thường: trên vạch là hơn, dưới là kém
      root.append(shape('text', {x: left, y: from + 17, class: 'frame'}, f.name));
      if (f.clock) clock.forEach((times, i) => times.forEach(t => root.append(shape('circle', {cx: cx(i), cy: y(t), r: Math.min(4.5, Math.max(2.2, band / 2.4)), fill: f.color, stroke: 'var(--card)', 'stroke-width': band > 9 ? 1.5 : .5}))));
      else if (f.bars) rows.forEach((r, i) => f.name === 'Số bài' && r[f.i] === 0 ? root.append(shape('rect', {x: cx(i) - Math.min(24, band * .7) / 2, width: Math.min(24, band * .7), y: end - 3, height: 3, fill: 'var(--low)'})) : r[f.i] > 0 && root.append(shape('rect', {x: cx(i) - Math.min(24, band * .7) / 2, width: Math.min(24, band * .7), y: y(r[f.i]), height: Math.max(end - y(r[f.i]), 1), rx: Math.min(3, band / 5), fill: f.color})));
      else {
        let path = '', pen = false;
        rows.forEach((r, i) => { const v = r[f.i]; path += v == null ? '' : `${pen ? 'L' : 'M'}${cx(i).toFixed(1)} ${y(v).toFixed(1)}${pen ? '' : 'h0'}`; pen = v != null; });
        root.append(shape('path', {d: path, fill: 'none', stroke: f.color, 'stroke-width': 2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round'}));
      }
      from = end + 10;
    }
    const every = Math.max(1, Math.ceil(rows.length / Math.max(2, Math.floor((right - left) / 62))));
    rows.forEach((r, i) => i % every || root.append(shape('text', {x: cx(i), y: height - 6, 'text-anchor': 'middle'}, write(r[day]).replace(/\/\d{4}$/, ''))));
    const mark = root.appendChild(shape('rect', {y: 26, width: Math.max(band, 2), height: from - 36, fill: 'var(--ink)', opacity: 0}));
    const show = i => {
      picked = i;
      tip.hidden = i < 0;
      mark.setAttribute('opacity', i < 0 ? 0 : .12);
      if (i < 0) return;
      const r = rows[i], lines = [r[said] && `Đăng lúc ${r[said]}`, ...frames.filter(f => !f.clock).map(f => `${f.name}: ${write(r[f.i], f.f) || 'chưa có'}`)].filter(Boolean);
      mark.setAttribute('x', cx(i) - Math.max(band, 2) / 2);
      tip.replaceChildren(make('b', {}, `${r[weekday]}, ${write(r[day])}`), ...lines.flatMap(l => [l, make('br')]).slice(0, -1));
      tip.style.left = Math.max(0, cx(i) < w / 2 ? Math.min(cx(i) + band / 2 + 8, w - tip.offsetWidth) : cx(i) - band / 2 - 8 - tip.offsetWidth) + 'px';      // đứng cạnh ngày đang xem, không che nó
    };
    root.addEventListener('pointermove', e => show(Math.min(rows.length - 1, Math.max(0, Math.floor((e.clientX - root.getBoundingClientRect().left - left) / band)))));
    root.addEventListener('pointerleave', () => show(-1));
    root.addEventListener('blur', () => show(-1));
    root.addEventListener('keydown', e => { const move = {ArrowLeft: -1, ArrowRight: 1}[e.key]; if (move) { e.preventDefault(); show(Math.min(rows.length - 1, Math.max(0, picked + move))); } });
  };
  new ResizeObserver(draw).observe(box);
  const has = name => frames.some(f => f.name === name), notes = [clock.flat().length && 'Mỗi chấm là 1 bài.', rows.some(r => r[at('Số bài')] === 0) && 'Vạch đỏ là ngày không đăng bài nào.', 'Nền xám là thứ Bảy, Chủ nhật.',
    has('Mỗi bài so ngày thường') && 'Mỗi bài so ngày thường: lượt xem tự nhiên của bài giữa hôm đó so với các ngày cùng thứ của chính Page đó, vạch đứt là 100%. Vài ngày cuối để trống vì bài mới còn tăng lượt xem.',
    (has('Lượt xem tự nhiên') || has('Tương tác')) && 'Lượt xem và tương tác: Meta tính 1 ngày từ 15h hôm đó tới 15h hôm sau.'];
  return [make('p', {class: 'note'}, notes.filter(Boolean).join(' ')), box];
}