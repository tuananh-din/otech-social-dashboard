/* Trang Hiệu quả Page: chọn Page và kỳ, tải số, dựng các phần. Địa chỉ có #mã-page/kỳ nên gửi link là mở đúng chỗ. */
'use strict';
const $ = id => document.getElementById(id);
let index, pool, data, asked = 0;

const part = (id, order, title, sub, ...content) => make('section', {class: 'part', id, 'aria-labelledby': `${id}-h`}, make('header', {}, make('b', {'aria-hidden': 'true'}, order), make('h2', {id: `${id}-h`}, title), make('p', {class: 'sub'}, sub)), ...content.flat().filter(Boolean));
const address = () => { let page, period; try { [page, period] = decodeURIComponent(location.hash.slice(1)).split('/'); } catch { /* địa chỉ bị cắt hỏng: mở Page mặc định */ } return [index.trang.some(p => p.ma === page) ? page : index.trang.find(p => p.mac_dinh)?.ma ?? index.trang[0].ma, index.ky.some(k => k[0] === period) ? period : index.ky[0][0]]; };
const go = (page, period) => { location.hash = `${page}/${period}`; };

function draw() {
  const [code, period] = address(), now = data.ky[period], many = data.nhieu, span = (d, z) => `${shortDay(d)} – ${write(z)}`;
  document.title = `${data.ten} · Hiệu quả Page`;
  $('page').value = code;
  [...$('period').children].forEach(b => b.setAttribute('aria-pressed', b.dataset.ky === period));
  $('range').textContent = `${span(...now.nay)}, so với ${span(...now.truoc)}`;
  $('name').textContent = data.ten;
  $('name').className = data.ten.length > 26 ? 'long' : '';
  $('verdict').textContent = now.cau;
  const empty = !many && !now.so_bai[0], stop = data.dung;
  $('warn').hidden = !stop && !empty;
  $('warn').textContent = stop ? `Kho chỉ có bài của Page này tới ${write(stop[0])} (${stop[1]}). Từ sau ngày đó là thiếu số, không phải bằng 0. Phần yếu tố và pattern vẫn đo được trên các bài đã có.` : 'Kỳ này chưa có bài nào của Page trong kho.';
  $('tiles').replaceChildren(...tiles(data, now));
  const parts = [
    ['ket-luan', 'Kết luận', 'Kết luận chính', 'Mỗi thẻ là một điều rút ra từ số, có bằng chứng và một việc nên thử.', takes(now)],
    ['dien-bien', 'Diễn biến', 'Diễn biến theo tuần', 'Lượt xem mỗi bài lên hay xuống, cùng lúc với số bài và số ngày có đăng.', trend(data, now)],
    ['qua-trinh', 'Quá trình', 'Từ lúc đăng tới lúc khách nhắn tin', 'Kỳ này mạnh yếu ở bước nào, và bước nào thường lên xuống cùng nhau.', ...journey(data, now, index.buoc)],
    ['yeu-to', 'Yếu tố', 'Yếu tố ảnh hưởng tới lượt xem', `Đo trên ${number(data.bai_do, 0)} bài đăng từ ${write(data.do_tu)} tới ${write(data.do_den)}, không đổi theo kỳ đang chọn. 100% là mức thường của Page.`, factors(data, index.yeu_to, pool)],
    ['pattern', 'Pattern', 'Pattern lặp lại', 'Đăng lúc nào, làm kiểu gì thì hay cao, hay thấp. Cùng 180 ngày với mục 4.', patterns(data, index.thu, index.khung)],
    ['chi-tiet', many ? 'Từng Page' : 'Từng bài', many ? 'Từng Page' : 'Từng bài', many ? 'Bấm tên Page để mở trang riêng của Page đó. Bấm tên cột để sắp xếp.' : 'Bấm vào chữ của bài để mở bài trên Facebook. Bấm tên cột để sắp xếp.', make('div', {class: 'card'}, ...(many ? pageTable(now.trang, to => { go(to, period); scrollTo(0, 0); }) : postTable(data, now.nay)))],
    ['cach-tinh', 'Cách tính', 'Cách tính và số còn thiếu', 'Đọc khi thấy con số lạ hoặc khác nơi khác.', notes(data)]];
  $('sections').replaceChildren(...parts.map(([id, , title, sub, ...content], i) => part(id, i + 1, title, sub, ...content)));
  $('jump').replaceChildren(...parts.map(([id, short], i) => make('a', {href: `#${id}`, onclick: e => { e.preventDefault(); $(id).scrollIntoView(); }}, `${i + 1}. ${short}`)));
  watch();
}

let seen;
/** Tô đậm phần đang đọc trên thanh mục lục. */
function watch() {
  seen?.disconnect();
  const point = id => [...$('jump').children].forEach(a => {
    if (a.getAttribute('href') !== `#${id}`) return a.removeAttribute('aria-current');
    a.setAttribute('aria-current', 'true');
    $('jump').scrollTo({left: a.offsetLeft - 24});      // điện thoại: kéo thanh mục lục theo phần đang đọc
  });
  seen = new IntersectionObserver(list => list.filter(x => x.isIntersecting).forEach(x => point(x.target.id)), {rootMargin: '-80px 0px -70% 0px'});
  document.querySelectorAll('.part').forEach(p => seen.observe(p));
}

async function open() {
  const [code] = address(), mine = ++asked;
  try {
    if (data?.ma !== code) {
      $('verdict').textContent = 'Đang tải số liệu…';
      const next = code === 'dai-ly' && pool ? pool : await loadNumbers(`team/${code}`);
      if (mine !== asked) return;      // người xem đã chọn Page khác trong lúc chờ
      data = Object.assign(next, {ma: code});
    }
    draw();
  } catch (e) {
    console.error(e);
    if (mine !== asked) return;
    data = null;      // xóa số của Page trước, để không ai đọc nhầm số Page này sang Page kia
    $('page').value = code;
    $('name').textContent = index.trang.find(p => p.ma === code).ten;
    $('verdict').textContent = 'Không tải được số liệu của Page này. Tải lại trang, hoặc chọn Page khác.';
    $('range').textContent = '';
    $('warn').hidden = true;
    for (const id of ['tiles', 'jump', 'sections']) $(id).replaceChildren();
  }
}

function theme() {
  const root = document.documentElement, dark = () => root.dataset.theme ? root.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches, label = () => { $('theme').textContent = dark() ? 'Nền sáng' : 'Nền tối'; };
  try { const kept = localStorage.getItem('nen'); if (kept === 'light' || kept === 'dark') root.dataset.theme = kept; } catch { /* trình duyệt chặn lưu: theo máy */ }
  $('theme').addEventListener('click', () => { root.dataset.theme = dark() ? 'light' : 'dark'; label(); try { localStorage.setItem('nen', root.dataset.theme); } catch { /* không lưu được thì chỉ đổi lần này */ } });
  label();
}

(async () => {
  theme();
  try {
    index = await loadNumbers('team/muc-luc');
  } catch (e) {
    console.error(e);
    $('name').textContent = 'Không tải được số liệu';
    return;
  }
  const groups = new Map();
  for (const p of index.trang) groups.set(p.nhom, [...(groups.get(p.nhom) ?? []), p]);
  $('page').append(...[...groups].map(([name, pages]) => make('optgroup', {label: name}, ...pages.map(p => make('option', {value: p.ma}, p.ten)))));
  $('period').append(...index.ky.map(([code, name]) => make('button', {type: 'button', 'data-ky': code, onclick: () => go(address()[0], code)}, name)));
  $('page').addEventListener('change', e => go(e.target.value, address()[1]));
  $('stamp').textContent = `Số cập nhật lúc ${index.luc}.`;
  addEventListener('hashchange', open);
  await open();
  loadNumbers('team/dai-ly').then(all => { pool = Object.assign(all, {ma: 'dai-ly'}); if (!data?.nhieu) $('yeu-to')?.querySelector('.card').replaceWith(factors(data, index.yeu_to, pool)); }).catch(console.error);      // số của cả nhóm chỉ để so, tới sau cũng được
})();
