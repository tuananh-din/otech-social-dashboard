/* Các phần của trang Hiệu quả Page, từ tổng quan tới chi tiết. Mỗi hàm nhận số của Page (data), số của kỳ đang xem (now) và trả về phần tử HTML. */
'use strict';
const LEVELS = ['Chưa thấy', 'Có dấu hiệu', 'Rõ'], NONE = [null, null, null, null], half = list => { const v = list.filter(x => x != null).sort((a, b) => a - b); return v.length ? v[v.length >> 1] : null; };

/** Ô số đầu trang. Page không đọc thẳng được từ Meta thì thiếu vài số: ô đó không hiện, phần ghi chú cuối trang nói rõ. */
function tiles(data, now) {
  const page = k => now.so[k] ?? NONE, post = k => now.bai[k] ?? NONE, pace = now.nhip, many = data.nhieu, [fans, before] = page(301), each = post('xem_bai'), rate = !many && fans && each[0] ? each[0] / fans * 100 : null, old = !many && before && each[1] ? each[1] / before * 100 : null, quiet = many ? half(now.trang.map(r => r[5])) : pace?.[4];
  const own = k => many ? post(k)[2] == null ? 'Page ở giữa, chưa đủ số để so kỳ trước' : 'Page ở giữa, so với chính nó kỳ trước' : null;
  return [
    many ? ['Page có đăng bài', number(now.trang.filter(r => r[2] > 0).length, 0), null, 'trong kỳ này, theo danh sách bài của kho'] : ['Lượt xem tự nhiên cả Page', compact(page(104)[0]), page(104)[2], page(104)[3]],
    ['Xem tự nhiên mỗi bài', compact(each[0]), each[2], own('xem_bai') ?? (now.khac ? `${now.khac[1]} Page khác ${now.khac[0] > 0 ? 'tăng' : 'giảm'} ${percent(Math.abs(now.khac[0]))}` : 'bài ở giữa')],
    rate ? ['Tỉ lệ tiếp cận tự nhiên', percent(rate, 2), old && (rate / old - 1) * 100, 'xem mỗi bài ÷ người theo dõi'] : ['Thời gian xem trung bình', post('xem_tb')[0] == null ? '–' : `${number(post('xem_tb')[0], 1)} giây`, post('xem_tb')[2], own('xem_tb') ?? 'video không chạy quảng cáo'],
    ['Tương tác / 1.000 lượt xem', compact(post('tuong_tac')[0]), post('tuong_tac')[2], own('tuong_tac') ?? 'bài không chạy quảng cáo'],
    ['Số bài đăng', compact(now.so_bai[0], 0), now.so_bai[2], many ? now.so_bai[2] == null ? 'chưa đủ số để so kỳ trước' : `so ở ${now.so_bai[3]}/${now.so_bai[4]} Page đủ số` : pace ? `${number(pace[2], 1)} bài mỗi ngày, không tính story` : 'không tính story', true],
    quiet != null && ['Ngày không đăng', number(quiet, 0), null, many ? 'Page ở giữa' : pace[5] > 0 ? `nghỉ dài nhất ${pace[5]} ngày` : 'ngày nào cũng có bài'],
    ['Cuộc trò chuyện', compact(page(601)[0]), page(601)[2], page(601)[3]],
    ['Chi quảng cáo', money(page(701)[0]), page(701)[2], page(701)[3], true],
  ].filter(t => t && t[1] !== '–').map(([name, value, moved, note, neutral]) => make('div', {class: 'tile'}, make('h3', {}, name), make('p', {class: 'big'}, value), make('p', {}, delta(moved, neutral), moved != null && note ? ' ' : null, note ? make('small', {}, note) : null)));
}

const takes = now => make('ol', {class: 'takes'}, ...now.ket_luan.map(c => make('li', {class: 'card'}, make('div', {}, make('span', {class: `tag ${c.sac}`}, c.nhan)), make('h3', {}, c.tieu_de), make('p', {}, c.y), make('p', {class: 'act'}, `→ ${c.viec}`))));

function trend(data, now) {
  if (data.tuan.length < 4) return make('div', {class: 'card'}, make('p', {class: 'note'}, 'Kho chưa có đủ 4 tuần trọn vẹn của Page này.'));
  const [count, days] = data.tuan_lien ?? [], say = (when, l) => l && `${when} thì lượt xem mỗi bài ${Math.abs(l[1]) < 2 ? 'chưa thấy khác' : l[0] > 0 ? 'thường cao hơn' : 'thường thấp hơn'} (tương quan ${number(l[0], 2)}).`;
  const words = [say('Tuần nhiều bài hơn các tuần gần đó', count), say('Tuần đăng nhiều ngày hơn', days)].filter(Boolean).join(' ');
  return make('div', {class: 'card'}, make('p', {class: 'note'}, `Nền xanh nhạt là kỳ đang xem. Lượt xem chỉ tính bài đã đủ 7 ngày, nên tuần gần nhất có thể còn trống. ${words}`), weekly(data, now.nay));
}

function journey(data, now, names) {
  const page = k => now.so[k] ?? NONE, post = k => now.bai[k] ?? NONE, meta = data.nguon === 'Meta', hold = post('giu')[0] != null && !data.nhieu ? ['giu', v => percent(v * 100, 1), 'người xem ở lại quá 3 giây'] : ['xem_tb', v => `${number(v, 1)} giây`, 'thời gian xem trung bình'];
  const steps = [
    ['Đăng', compact(now.so_bai[0], 0), 'bài đăng', now.so_bai[2], now.nhip ? `${number(now.nhip[2], 1)} bài mỗi ngày` : null, true],
    ['Được xem', compact(post('xem_bai')[0]), 'lượt xem tự nhiên mỗi bài', post('xem_bai')[2], page(104)[0] != null && !data.nhieu ? `Cả Page ${compact(page(104)[0])}` : null],
    ['Giữ lại', post(hold[0])[0] == null ? '–' : hold[1](post(hold[0])[0]), hold[2], post(hold[0])[2]],
    ['Tương tác', compact(post('tuong_tac')[0]), 'trên 1.000 lượt xem tự nhiên', post('tuong_tac')[2]],
    ['Ghé trang', meta ? compact(page(305)[0]) : '–', meta ? 'lượt ghé trang' : 'chỉ có ở Page đọc thẳng từ Meta', meta ? page(305)[2] : null, meta && page(302)[0] != null ? `${compact(page(302)[0], 0)} người theo dõi mới` : null],
    ['Nhắn tin', compact(page(601)[0]), 'cuộc trò chuyện', page(601)[2], page(701)[0] ? `Chi quảng cáo ${money(page(701)[0])}` : null]];
  const worst = Math.min(...steps.filter(s => !s[5] && s[3] != null).map(s => s[3])), links = data.keo.length > 3;
  return [make('div', {class: 'card'}, make('ol', {class: 'steps'}, ...steps.map(([name, value, unit, moved, note, input]) => make('li', {class: !input && moved === worst && worst <= -5 ? 'weak' : null}, make('h3', {}, name), make('p', {class: 'big'}, value), make('p', {}, unit), make('p', {}, delta(moved, input), moved != null ? make('small', {}, ' so kỳ trước') : null), note ? make('p', {}, make('small', {}, note)) : null, !input && moved === worst && worst <= -5 ? make('p', {class: 'flag'}, steps[0][3] < worst ? 'Tụt nhiều nhất, không tính số bài' : 'Tụt nhiều nhất kỳ này') : null)))),
    links ? make('div', {class: 'card'}, make('h3', {}, 'Bước nào đi cùng bước nào'), make('p', {class: 'note'}, `So từng ngày với ngày cùng thứ thường lệ của Page, trong 180 ngày. Đọc theo hàng: ngày “${names[1]}” cao hơn thường lệ thì các cột có cao theo không. Đi cùng nhau chưa chắc cái này gây ra cái kia.`), linkTable(data.keo, names)) : null];
}

/** Từng yếu tố: 1 dòng tóm tắt, bấm vào để xem từng nhóm. pool = kết quả của cả nhóm đại lý để so. */
function factors(data, all, pool) {
  const list = [...data.yeu_to].sort((a, b) => b.muc - a.muc || b.chenh - a.chenh), missing = Object.entries(all).filter(([code]) => code !== 'chung' && !list.some(f => f.ma === code)).map(x => x[1]), of = code => data.nhieu ? {} : Object.fromEntries((pool?.yeu_to.find(f => f.ma === code)?.r ?? []).map(g => [g[0], g[2]]));
  if (!list.length) return make('div', {class: 'card'}, make('p', {class: 'note'}, 'Page này chưa đủ bài để đo.'));
  const first = list.find(f => f.muc && f.ma !== 'chung' && f.ma !== 'bai_ngay');      // mở sẵn yếu tố mạnh nhất và số bài trong ngày
  const row = f => {
    const near = of(f.ma), whole = f.ma === 'bai_ngay' && data.ca_page?.filter(v => v != null).length > 2;
    return make('details', {class: 'factor', ...(f === first || whole ? {open: ''} : {})}, make('summary', {}, make('b', {}, f.ten, make('small', {}, f.nhom)), span(f), make('span', {class: `tag m${f.muc}`}, LEVELS[f.muc])),
      make('div', {class: 'inside'}, make('p', {class: 'note'}, f.hoi), whole ? make('h4', {}, 'Từng bài: lượt xem tự nhiên của bài ở giữa') : null, normalBars(f.r.map(g => [g[0], g[1], g[2], g[3]]), near, f.ma === 'nghi' ? 'lần' : 'bài'),
        whole ? make('h4', {}, `Cả Page: lượt xem tự nhiên trong ngày${data.nhieu ? ' (các Page đọc được số từ Meta)' : ''}`) : null, whole ? normalBars(['Không đăng', '1–2 bài', '3–4 bài', '5–6 bài', 'Từ 7 bài'].map((n, k) => [n, null, data.ca_page[k] == null ? null : data.ca_page[k] * 100])) : null));
  };
  return make('div', {class: 'card'}, legend([['Cao hơn mức thường', 'var(--s1)', 'dot'], ['Thấp hơn mức thường', 'var(--low)', 'dot'], ['Vạch xám: 100%', 'var(--mute)', 'tick'], ...(data.nhieu || !pool ? [] : [['Vạch tím: cả nhóm đại lý', 'var(--s3)', 'tick']])]),
    make('p', {class: 'note'}, 'Bấm vào từng dòng để xem đủ các nhóm. Cột nhạt là chênh lệch còn có thể do ngẫu nhiên.'), ...list.map(row), missing.length ? make('p', {class: 'note'}, `Chưa đủ số để đo ở đây: ${missing.join(', ')}.`) : null);
}

function patterns(data, days, hours) {
  const best = data.luoi.filter(c => c[2] >= 10 && c[3] != null).sort((a, b) => b[3] - a[3])[0], found = data.khac;
  return make('div', {class: 'pair'},
    make('div', {class: 'card'}, make('h3', {}, 'Thứ và khung giờ'), make('p', {class: 'note'}, best ? `Ô cao nhất có từ 10 bài: ${days[best[0]]}, ${hours[best[1]].replace('Trước', 'trước')}, đạt ${percent(best[3])} mức thường. Ô ít bài dễ lệch, nên đọc cả hàng và cả cột.` : 'Chưa ô nào có từ 10 bài.'), heatmap(data.luoi, days, hours)),
    make('div', {}, make('div', {class: 'card'}, make('h3', {}, 'Bài cao nhất khác bài thấp nhất ở đâu'), found?.r.length ? make('p', {class: 'note'}, `So ${number(found.n, 0)} bài cao nhất với ${number(found.n, 0)} bài thấp nhất so với mức thường. Ví dụ: “${found.r[0][0]}” có ở ${percent(found.r[0][1])} bài cao và ${percent(found.r[0][2])} bài thấp.`) : null, ...(found?.r.length ? traits(found) : [make('p', {class: 'note'}, 'Chưa đủ 75 bài đo được, hoặc hai nhóm gần như giống nhau.')])),
      data.doi ? make('div', {class: 'card'}, make('h3', {}, 'Một video sống được bao lâu'), make('p', {class: 'note'}, `Phần lượt xem tự nhiên quá 3 giây đã có, so với 14 ngày đầu. Video ở giữa trong ${number(data.doi.n, 0)} video. Tới 15h hôm sau đã có ${percent(data.doi.r[0] * 100)}, nên bình luận cần được trả lời ngay trong ngày đăng.`), life(data.doi.r)) : null));
}

function notes(data) {
  return make('div', {class: 'card'}, make('ul', {class: 'list'}, ...[
    'Mức thường (100%): lượt xem tự nhiên của bài ở giữa, cùng Page, cùng loại video hay ảnh, đăng trong 28 ngày trước và sau bài đó, không tính chính nó. Cách so này bỏ được chuyện cả Page lên hay xuống theo mùa.',
    'Bài ở giữa: xếp mọi bài từ thấp tới cao rồi lấy bài nằm giữa, để vài bài lan truyền không kéo lệch.',
    '“Rõ” và “Có dấu hiệu”: đã thử xáo ngẫu nhiên lượt xem của các bài rồi đo lại. Mức “Rõ” báo nhầm dưới 1% số yếu tố, “Có dấu hiệu” khoảng 7%. Vì vậy dấu hiệu là để thử, chưa phải để tin.',
    '“Chưa phải thay đổi rõ” ở thẻ Kỳ này: chênh giữa hai kỳ chưa vượt khỏi mức lên xuống từng tuần của chính Page. Chỉ so hai kỳ khi kho có danh sách bài của từ 80% số ngày mỗi kỳ.',
    'Hai điều đi cùng nhau chưa chắc điều này gây ra điều kia. Muốn chắc thì đổi một thứ mỗi lần, đo lại sau 2–4 tuần.',
    'Bài dưới 7 ngày còn đang tăng lượt xem nên chưa đem ra so. Bài đăng chung với nhà sáng tạo được đo riêng, không trộn vào các yếu tố khác.',
    data.nguon === 'Meta' ? 'Page này đọc thẳng từ Meta nên có đủ số cả Page, từng bài và tỉ lệ xem quá 3 giây.' : data.nhieu ? 'Page đại lý lấy bài qua So9. Từ 04/11/2026 chỉ thấy bài đăng qua So9, không thấy bài đăng thẳng trên Facebook. Lượt xem từng bài dừng khoảng 2 tuần sau khi đăng.' : `Page này lấy bài qua So9${data.nguon === 'Meta một phần' ? ' và một phần từ Meta' : ''}: không có số cả Page (người theo dõi, lượt ghé trang), từ 04/11/2026 không thấy bài đăng thẳng trên Facebook, lượt xem từng bài dừng khoảng 2 tuần sau khi đăng.`,
    'Tương tác / 1.000 lượt xem = (cảm xúc + bình luận + chia sẻ) ÷ lượt xem tự nhiên × 1.000, chỉ tính bài không chạy quảng cáo.' + (data.nguon === 'Meta' ? '' : ' Phần lớn bài của Page đại lý chỉ có 0–2 tương tác, nên tỉ lệ này dễ nhảy, chỉ để tham khảo.'),
    data.nhieu ? null : 'Lượt xem từ người theo dõi và chưa theo dõi để trống ở bài có chạy quảng cáo, vì Meta gộp cả lượt xem quảng cáo vào hai số này.',
  ].filter(Boolean).map(t => make('li', {}, t))));
}
