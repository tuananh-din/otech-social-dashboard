/* Bộ lọc, tab và tải số. Mỗi Page là 1 file trong du-lieu/ (đủ 5 khoảng thời gian), chỉ tải khi người xem chọn tới. */
'use strict';
{
  const $ = id => document.getElementById(id), files = new Map(), KEY = 'social-dashboard';
  const FULL = new Set(['kpi', 'tung_page', 'phan_bo_sp', 'phan_bo_dd', 'rut_ra_lich', 'nhip', 'dang_nhieu', 'dang_thua', 'tung_ngay', 'top_video', 'chua_tra_loi', 'mat_tin', 'chien_dich', 'quang_cao', 'xep_hang', 'met_moi', 'qc_la', 'bai', 'chup_man_hinh', 'chup', 'dem', 'tu_dien']), THIRD = new Set(['tuoi', 'tinh', 'thanh_pho']), TALL = new Set(['kpi_kg', 'kpi_qc']);
  // Địa chỉ trang là #<tab>. Link gửi từ hồi trang còn mật khẩu có thêm &mo=<khóa>: vẫn mở đúng tab
  const isOpen = t => new URLSearchParams(location.hash.slice(1)).has(slug(t)), tabLink = t => `#${slug(t)}`;
  const slug = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const read = name => {
    if (!files.has(name)) files.set(name, loadNumbers(name).catch(e => { files.delete(name); throw e; }));
    return files.get(name);
  };
  let state = {page: 'roborock', ky: '30-ngay'}, turn = 0;
  try { state = {...state, ...JSON.parse(localStorage.getItem(KEY) || '{}')}; } catch { /* không nhớ được thì dùng mặc định */ }

  function headline(by, specs) {
    const say = (key, name) => {
      const r = by.get(key)?.r ?? [], c = r.length > 1 ? change(r[1][1], r[0][1]) : null, part = !c && r.length && partChange(by.get('kpi'), splitTitle(specs.find(s => s.k === key).ten)[0]);
      return c ? `${name} ${c.words}` : part && `${name} ${part[0] === '▼' ? 'giảm' : 'tăng'} ${part[1]}`;
    };
    const parts = [say('t101', 'lượt xem'), say('t601', 'cuộc trò chuyện'), say('t701', 'chi quảng cáo')].filter(Boolean).join(', ');
    return parts ? parts[0].toUpperCase() + parts.slice(1) : 'Kỳ trước chưa đủ số để so sánh';
  }

  function card(spec, data, kpi) {
    const [title, unit] = splitTitle(spec.ten), note = [unit, gapNote(kpi, title)].filter(Boolean).join('. '), size = FULL.has(spec.k) ? '' : THIRD.has(spec.k) ? ' third' : TALL.has(spec.k) ? ' half tall' : ' half';
    const blank = !data?.r.length || spec.duong && !spec.duong.some(name => data.r.some(r => r[data.c.indexOf(name)] != null));      // đủ ngày mà không ngày nào có số
    const inside = blank ? [make('p', {class: 'empty'}, 'Chưa có số cho Page và khoảng thời gian này.')] : spec.kieu === 'combo' ? panels(spec, data) : spec.duong ? chart(spec, data) : data.c.length === 1 ? [make('ul', {class: 'say'}, ...data.r.map(r => make('li', {}, r[0])))] : [table(spec, data)];
    return make('section', {class: 'card' + size, id: `the-${spec.k.replaceAll('_', '-')}`}, make('h2', {}, title), note ? make('p', {class: 'note'}, note) : null, ...inside);
  }

  /** Các số Meta không cho lấy tự động mà người xem tab này hay cần: phần của bảng "Số phải tự chụp màn hình" ở tab Từ điển. */
  function screenshots(specs, all, tab) {
    const spec = specs.find(s => s.k === 'chup_man_hinh'), keep = ['Chỉ số', 'Mở ở đâu', 'Số chụp gần nhất', 'Ngày chụp'].map(c => all.c.indexOf(c)), rows = all.r.filter(r => r[all.c.indexOf('Xem cùng tab')] === tab);
    return rows.length ? [card({...spec, k: 'chup'}, {c: keep.map(i => all.c[i]), r: rows.map(r => keep.map(i => r[i])), n: rows.length})] : [];
  }

  async function show() {
    const mine = ++turn;
    try {
      const [specs, common, data] = await Promise.all([read('the'), read('chung'), read(state.page)]);
      if (mine !== turn) return;      // người xem đã chọn cái khác trong lúc tải
      const by = new Map([...common, ...data.filter(d => d.p === state.ky)].map(d => [d.k, d])), tabs = [...new Set(specs.map(s => s.tab))], tab = tabs.find(isOpen) ?? tabs[0], info = by.get('ky')?.r[0] ?? [];
      $('tabs').replaceChildren(...tabs.map(t => make('a', {href: tabLink(t), 'aria-current': t === tab ? 'page' : null}, t)));
      $('finding').textContent = headline(by, specs);
      $('range').textContent = `${info[2]}: ${info[0]}, so với ${info[1]}. Số chụp lúc ${info[4]}.`;
      $('stamp').textContent = `Meta đã chốt số tới ${info[3]}. Kỳ nào chưa đủ số thì trang không so sánh, hoặc chỉ so các Page đủ số.`;
      $('tiles').replaceChildren(...specs.filter(s => s.kieu === 'smartscalar').map(s => tile(s, by.get(s.k), by.get('kpi'))));
      $('cards').replaceChildren(...specs.filter(s => s.tab === tab && s.k !== 'ky' && s.kieu !== 'smartscalar' && !(s.an_khi_trong && !by.get(s.k)?.r.length)).map(s => card(s, by.get(s.k), by.get('kpi'))), ...screenshots(specs, by.get('chup_man_hinh'), tab));
      for (const b of $('period').children) b.setAttribute('aria-pressed', b.value === state.ky);
      $('page').value = state.page;
    } catch {
      if (mine === turn) $('finding').textContent = 'Không tải được số liệu. Bạn tải lại trang giúp nhé.';
    }
  }
  const choose = next => { state = {...state, ...next}; try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* bỏ qua */ } show(); };

  addEventListener('hashchange', () => { show(); $('tabs').scrollIntoView({block: 'start'}); });
  $('page').addEventListener('change', e => choose({page: e.target.value}));
  read('bo-loc').then(list => {
    const pages = list.filter(x => x.loai === 'page'), periods = list.filter(x => x.loai === 'ky'), option = p => make('option', {value: p.ma}, p.ten);
    if (!pages.some(p => p.ma === state.page)) state.page = pages[0].ma;
    if (!periods.some(p => p.ma === state.ky)) state.ky = periods[0].ma;
    $('page').append(...pages.slice(0, 3).map(option), make('optgroup', {label: 'Đại lý chi quảng cáo nhiều nhất'}, ...pages.slice(3).map(option)));
    $('period').append(...periods.map(p => make('button', {type: 'button', value: p.ma, onclick: () => choose({ky: p.ma})}, p.ten)));
    show();
  }).catch(() => { $('finding').textContent = 'Không tải được số liệu. Bạn tải lại trang giúp nhé.'; });
}
