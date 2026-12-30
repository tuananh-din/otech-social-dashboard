/* Bảng chi tiết của trang Hiệu quả Page: từng bài của 1 Page, hoặc từng Page của cả nhóm. Có tìm, lọc, bấm tên cột để sắp xếp, xem thêm 50 dòng một. */
'use strict';
const WEEKDAY = ['Chủ nhật', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'], plain = s => String(s ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');

/** cols: {ten, get, show, text, more}. Cột không có số nào thì bỏ. filters: {ten, chon: [[tên, hàm lọc]]}. words(row) = chữ để tìm. */
function dataTable({name, cols, rows, unit, filters = [], words, sort}) {
  const keep = cols.filter(c => rows.some(r => c.get(r) != null && c.get(r) !== '')), picks = filters.map(() => 0), body = make('tbody'), count = make('p', {'aria-live': 'polite'}), more = make('button', {class: 'more', type: 'button', onclick: () => { shown += 50; fill(); }}, 'Xem thêm');
  let key = keep.find(c => c.ten === sort) ?? keep[0], down = true, shown = 50, find = '';
  const fill = () => {
    const some = rows.filter(r => filters.every((f, i) => f.chon[picks[i]][1](r)) && (!find || plain(words(r)).includes(find)));
    some.sort((a, b) => { const x = key.get(a), y = key.get(b); return (x == null) - (y == null) || (typeof x === 'number' ? x - y : String(x).localeCompare(String(y), 'vi')) * (down ? -1 : 1); });
    body.replaceChildren(...some.slice(0, shown).map(r => make('tr', {}, ...keep.map(c => { const v = c.get(r), cell = c.show ? c.show(v, r) : v == null ? '–' : typeof v === 'number' ? number(v, 1) : v; return make('td', {class: c.text ? c.more ? 'text' : '' : 'num'}, ...[cell].flat()); }))));
    count.textContent = `${number(Math.min(shown, some.length), 0)}/${number(some.length, 0)} ${unit}`;
    more.hidden = some.length <= shown;
    heads.forEach((h, i) => keep[i] === key ? h.setAttribute('aria-sort', down ? 'descending' : 'ascending') : h.removeAttribute('aria-sort'));
  };
  const heads = keep.map(c => make('th', {scope: 'col', class: c.text ? '' : 'num'}, make('button', {type: 'button', onclick: () => { down = key === c ? !down : !c.text || c.moi_truoc === true; key = c; fill(); }}, c.ten)));
  const tools = make('div', {class: 'tools'}, ...filters.map((f, i) => make('select', {'aria-label': f.ten, onchange: e => { picks[i] = e.target.selectedIndex; shown = 50; fill(); }}, ...f.chon.map(([label]) => make('option', {}, label)))),
    make('input', {type: 'search', placeholder: `Tìm ${unit}`, 'aria-label': `Tìm ${unit}`, oninput: e => { find = plain(e.target.value.trim()); shown = 50; fill(); }}), count);
  fill();
  return [tools, make('div', {class: 'scroll data', tabindex: 0, role: 'region', 'aria-label': name}, make('table', {}, make('thead', {}, make('tr', {}, ...heads)), body)), more];
}

const level = (v, r) => v == null ? '–' : make('span', {class: r[5] === 'moi' ? 'flat' : v >= 100 ? 'up' : 'down'}, percent(v));      // bài mới còn đang tăng: để màu xám, chưa khen chê
/** Từng bài. Cột của mỗi dòng: xem post_row trong metabase/export_team_social_page.py. */
function postTable(data, period) {
  const STATE = {chung: 'Đăng chung', moi: data.dung ? 'Số chưa đủ 7 ngày' : 'Mới, còn tăng', ngoai: 'Đăng thẳng trên Facebook'}, names = i => [...new Set(data.ds.map(r => r[i]).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'vi')), one = (label, i) => ({ten: label, chon: [[`${label}: tất cả`, () => true], ...names(i).map(n => [n === 'Post' ? 'Ảnh, chữ, link' : n, r => r[i] === n])]});
  const inside = r => r[0].slice(0, 10) >= period[0] && r[0].slice(0, 10) <= period[1], short = v => v == null ? '–' : number(v, 0);
  return dataTable({name: 'Từng bài', unit: 'bài', rows: data.ds, sort: 'Đăng lúc', words: r => `${r[17]} ${r[2]} ${r[16]}`,
    filters: [{ten: 'Khoảng ngày', chon: [['Bài trong kỳ', inside], ['Cả 180 ngày', () => true]]}, {ten: 'Cao hay thấp', chon: [['Cao và thấp', () => true], ['Bài cao: từ 120%', r => r[4] >= 120], ['Bài thấp: tới 80%', r => r[4] != null && r[4] <= 80 && r[5] !== 'moi']]}, one('Định dạng', 1), one('Sản phẩm', 2),
      {ten: 'Nội dung nhắc tới', chon: [['Nội dung: tất cả', () => true], ...[...new Set(data.ds.flatMap(r => r[16] ? r[16].split('; ') : []))].sort((a, b) => a.localeCompare(b, 'vi')).map(n => [n, r => r[16].split('; ').includes(n)])]}],
    cols: [{ten: 'Đăng lúc', get: r => r[0], text: true, moi_truoc: true, show: v => [`${shortDay(v)} ${v.slice(11)}`, make('br'), make('small', {}, WEEKDAY[new Date(`${v.slice(0, 10)}T00:00Z`).getUTCDay()])]},
      {ten: 'Bài', get: r => r[17] || '(không có chữ)', text: true, more: true, show: (v, r) => [/^https:\/\//.test(r[18] || '') ? make('a', {href: r[18], target: '_blank', rel: 'noopener'}, v) : v, make('br'), ...[STATE[r[5]], r[6] ? 'Có quảng cáo' : null].filter(Boolean).map(t => make('span', {class: 'tag m0'}, t))]},
      {ten: 'So mức thường', get: r => r[4], show: level}, {ten: 'Lượt xem tự nhiên', get: r => r[3], show: short}, {ten: 'Từ người theo dõi', get: r => r[7], show: short}, {ten: 'Từ người chưa theo dõi', get: r => r[8], show: short},
      {ten: 'Xem quá 3 giây', get: r => r[14], show: v => v == null ? '–' : percent(v * 100)}, {ten: 'Xem trung bình (giây)', get: r => r[13]}, {ten: 'Cảm xúc', get: r => r[9]}, {ten: 'Bình luận', get: r => r[10]}, {ten: 'Chia sẻ', get: r => r[11]},
      {ten: 'Định dạng', get: r => r[1] === 'Post' ? 'Ảnh, chữ, link' : r[1], text: true}, {ten: 'Sản phẩm', get: r => r[2], text: true}, {ten: 'Video dài (giây)', get: r => r[12]}, {ten: 'Số bài hôm đó', get: r => r[15]}]});
}

/** Từng Page của nhóm. Cột của mỗi dòng: xem page_rows trong metabase/export_team_social_page.py. */
function pageTable(rows, open) {
  return dataTable({name: 'Từng Page', unit: 'Page', rows, sort: 'Xem tự nhiên mỗi bài', words: r => r[0],
    filters: [{ten: 'Tăng hay giảm', chon: [['Tất cả Page', () => true], ['Mỗi bài được xem nhiều hơn', r => r[8] > 0], ['Mỗi bài được xem ít đi', r => r[8] < 0], ['Nghỉ đăng từ 4 ngày liền', r => r[6] >= 4]]}],
    cols: [{ten: 'Page', get: r => r[0], text: true, more: true, show: (v, r) => r[1] ? make('button', {class: 'go', type: 'button', onclick: () => open(r[1])}, v) : v},
      {ten: 'Xem tự nhiên mỗi bài', get: r => r[7], show: v => v == null ? '–' : number(v, 0)}, {ten: 'So kỳ trước', get: r => r[8], show: v => delta(v) ?? '–'}, {ten: 'Số bài', get: r => r[2]}, {ten: 'Bài mỗi tuần', get: r => r[3]}, {ten: 'Bài mỗi tuần kỳ trước', get: r => r[4]},
      {ten: 'Ngày không đăng', get: r => r[5]}, {ten: 'Nghỉ dài nhất (ngày)', get: r => r[6]}, {ten: 'Tương tác / 1.000 lượt xem', get: r => r[9]}, {ten: 'Cuộc trò chuyện', get: r => r[10], show: v => compact(v, 0)}, {ten: 'Chi quảng cáo', get: r => r[11], show: money},
      {ten: 'Có danh sách bài tới', get: r => r[12], text: true, moi_truoc: true, show: v => v ? write(v) : '–'}]});
}
