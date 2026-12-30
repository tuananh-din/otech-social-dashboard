/* Trang Dữ liệu gốc, kiểu Lark Base: cột trái là các bảng, bên phải là dòng số hoặc danh sách trường. Mỗi bảng là 1 file, chỉ tải khi mở tới.
   Địa chỉ: #<bảng> hoặc #<bảng>/truong. Không ghi bảng nào thì mở bảng FIRST, để vào là thấy ngay dòng số như Lark. Link gửi từ hồi trang còn mật khẩu
   có #mo=<khóa> hoặc &mo=<khóa>: vẫn mở được như thường. */
'use strict';
{
  const $ = id => document.getElementById(id), files = new Map(), FAIL = 'Không tải được dữ liệu. Bạn tải lại trang giúp nhé.', TABS = 24, FIRST = 'bai-dang', shut = new Set();
  const link = (t, f, list) => `#${t.ma}${list ? '/truong' : f ? `/cot-${t.truong.indexOf(f)}` : ''}`;
  const sorter = new Intl.Collator('vi', {numeric: true}).compare;
  let groups = [], tables = new Map(), now = null, turn = 0;

  const grid = dataGrid($('sheet'), {
    open: i => record($('record'), now.t, now.fields, now.columns, i),
    mark: f => star(now.t, f),
    sort(j) {      // số: lớn trước; chữ: A trước. Bấm lần nữa thì đảo, lần thứ 3 thì về thứ tự ban đầu
      const first = ['so', 'ngay', 'gio'].includes(now.fields[j].k), s = now.sorted;
      now.sorted = s?.j !== j ? {j, down: first} : s.down === first ? {j, down: !first} : null;
      refresh(true);
    },
  });

  /** Lọc và xếp lại các dòng theo tab, Page, ô tìm và cột đang xếp. */
  function refresh(keep) {
    const {t, all, sorted, tab, page, words, hide} = now, at = name => all.fields.findIndex(f => f.t === name), tabbed = all.columns[at(t.the)], pages = all.columns[at('Page')];
    if (words.length && !now.hay) now.hay = Array.from({length: t.dong}, (_, i) => fold(all.columns.filter((_, j) => ['chu', 'chon'].includes(all.fields[j].k)).map(c => c[i] ?? '').join(' ')));
    const order = [];
    for (let i = 0; i < t.dong; i++) if ((tab == null || tabbed[i] === tab) && (!page || pages[i] === page) && words.every(w => now.hay[i].includes(w))) order.push(i);
    if (sorted) {
      let c = now.columns[sorted.j];
      const way = sorted.down ? -1 : 1;
      if (!['so', 'co'].includes(now.fields[sorted.j].k)) {      // chữ: xếp các giá trị khác nhau 1 lần rồi so bằng thứ tự, vì bảng có thể tới 180 nghìn dòng
        const rank = new Map([...new Set(c)].filter(v => v != null).sort(sorter).map((v, i) => [v, i]));
        c = c.map(v => rank.get(v));
      }
      order.sort((a, b) => c[a] == null ? c[b] == null ? 0 : 1 : c[b] == null ? -1 : way * (c[a] - c[b]));
    }
    const kept = all.fields.map((f, j) => j).filter(j => !hide || !j || order.some(i => all.columns[j][i] != null && all.columns[j][i] !== 0));
    const sortedField = sorted && now.fields[sorted.j];
    now.fields = kept.map(j => all.fields[j]);
    now.columns = kept.map(j => all.columns[j]);
    if (sorted) now.sorted = now.fields.includes(sortedField) ? {...sorted, j: now.fields.indexOf(sortedField)} : null;
    grid.show({fields: now.fields, columns: now.columns, order, sorted: now.sorted, none: !t.chi_truong ? 'Không có dòng nào khớp.' : t.kho_dong ? 'Dòng số của bảng này chưa đưa lên trang.' : 'Bảng này chưa có dòng nào.'}, keep);
    if ($('count')) $('count').textContent = `${number(order.length)} dòng`;
    for (const b of $('tabs').children) b.setAttribute('aria-pressed', (b.dataset.tab ?? null) === tab);
    const parts = new Map();
    for (const f of now.fields) parts.set(f.g, (parts.get(f.g) ?? 0) + 1);
    $('groups').innerHTML = parts.size > 1 ? [...parts].map(([g, n]) => `<button type="button" data-group="${safe(g)}">${safe(g)} <small>${n}</small></button>`).join('') : '';
  }

  function tools(t, all) {
    if (t.chi_truong) return;
    const at = name => all.fields.findIndex(f => f.t === name), tally = new Map();
    for (const v of all.columns[at(t.the)] ?? []) if (v != null) tally.set(v, (tally.get(v) ?? 0) + 1);
    const views = [...tally].sort((a, b) => /^\d/.test(a[0]) ? sorter(a[0], b[0]) : b[1] - a[1]).slice(0, TABS), pages = t.the === 'Page' ? [] : [...new Set(all.columns[at('Page')] ?? [])].filter(Boolean).sort(sorter);
    $('tabs').innerHTML = views.length > 1 ? `<button type="button">Tất cả</button>${views.map(([v, n]) => `<button type="button" data-tab="${safe(v)}">${safe(v)} <small>${number(n)}</small></button>`).join('')}` : '';
    $('tools').innerHTML = `${pages.length > 1 && at('Page') ? '<label><span class="off">Page</span><select id="pick-page"></select></label>' : ''}
      <label><span class="off">Tìm trong bảng</span><input id="find-row" type="search" placeholder="Tìm trong bảng"></label><label class="tick"><input id="hide" type="checkbox"> Ẩn cột trống</label><span id="count" role="status"></span>`;
    $('pick-page')?.append(new Option('Tất cả Page', ''), ...pages.map(p => new Option(p, p)));
    $('pick-page')?.addEventListener('change', e => { now.page = e.target.value; refresh(true); });
    $('hide').addEventListener('change', e => { now.hide = e.target.checked; refresh(true); });
    const mine = now;
    let timer;
    $('find-row').addEventListener('input', e => { clearTimeout(timer); timer = setTimeout(() => { if (now !== mine) return; now.words = fold(e.target.value).split(/\s+/).filter(Boolean); refresh(true); }, 200); });
  }
  $('tabs').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { now.tab = b.dataset.tab ?? null; refresh(true); } });

  $('groups').addEventListener('click', e => { const b = e.target.closest('button'); if (b) grid.jump(now.fields.findIndex(f => f.g === b.dataset.group)); });

  /** Cột trái: các nhóm và bảng, gập nhóm lại được. Gõ vào ô tìm thì chỉ còn bảng có tên khớp. */
  function side(current) {
    const words = fold($('find-table').value).split(/\s+/).filter(Boolean), item = (href, name, sign, on, n) => `<a href="${href}"${on ? ' aria-current="page"' : ''}>${icon(sign)}<span>${safe(name)}</span>${n ? `<small>${n}</small>` : ''}</a>`;
    const lists = groups.map((g, i) => [`${i + 1}. ${g.ten}`, g.bang.filter(t => words.every(w => fold(`${g.ten} ${t.ten}`).includes(w)))]).filter(([, list]) => list.length);
    $('tables').innerHTML = `${words.length ? '' : item('#tong-quan', 'Tổng quan kho', 'bang', current === 'tong-quan') + item('#truong', 'Tất cả trường', 'chu', current === 'truong') + item('#can', 'Trường tôi cần', 'sao', current === 'can', marks.count())}${lists.map(([name, list]) => `<details${words.length || !shut.has(name) || list.some(t => t.ma === current) ? ' open' : ''}><summary>${safe(name)}</summary>${list.map(t => item(link(t), t.ten, 'bang', t.ma === current, t.kho_dong ? '' : 'trống')).join('')}</details>`).join('')}`;
  }

  $('tables').addEventListener('toggle', e => shut[e.target.open ? 'delete' : 'add'](e.target.firstChild.textContent), true);

  /** Phần không phải lưới. about, html: HTML đã thoát ký tự. */
  function page(title, about, html) {
    now = null;      // lưới bị che rồi, mở lại đúng bảng cũ thì cũng phải vẽ lại
    $('finding').textContent = title;
    $('about').innerHTML = about;
    $('page').innerHTML = html;
    for (const id of ['tabs', 'tools', 'groups', 'modes']) $(id).replaceChildren();
    $('page').hidden = false;
    $('sheet').hidden = true;
  }

  async function show() {
    const mine = ++turn, [, asked, part] = /^#([\w-]+)(?:\/([\w-]+))?/.exec(location.hash) ?? [], code = asked && asked !== 'mo' ? asked : FIRST, t = tables.get(code);
    document.body.classList.remove('open');
    if ($('record').open) $('record').close();
    $('menu').setAttribute('aria-expanded', false);
    side(t || ['can', 'truong'].includes(code) ? code : 'tong-quan');
    if (code === 'can') {
      const {text, html} = wanted(groups, link);
      page('Trường tôi cần', '', html);
      $('copy')?.addEventListener('click', async () => { $('copied').textContent = await copyText(text) ? 'Đã chép.' : 'Trình duyệt chặn chép, bạn bôi đen bảng dưới rồi chép nhé.'; });
      return;
    }
    if (!t) {
      const list = [...tables.values()], fields = list.reduce((n, x) => n + x.truong.length, 0), latest = list.map(x => x.toi).filter(Boolean).sort().at(-1), every = code === 'truong';
      page(every ? `Tất cả ${number(fields)} trường trong kho` : `Kho đang có ${list.length} bảng, ${number(fields)} trường`, every ? 'Bấm ngôi sao ở trường bạn cần. Bấm tên trường để xem số thật của nó.' : `Số mới nhất tới ngày ${day(latest)}. Bấm vào tên bảng để xem dòng số thật, hoặc tìm thẳng tên chỉ số.`,
        '<label class="ask"><span class="off">Tìm chỉ số</span><input id="ask" type="search" placeholder="Tìm chỉ số, ví dụ: lượt lưu, giữ chân, tỉnh"></label><div id="found"></div>');
      const find = () => { $('found').innerHTML = overview(groups, $('ask').value, link, every); };
      $('ask').addEventListener('input', find);
      find();
      return;
    }
    const fields = part === 'truong';
    if (fields || now?.t !== t) page(t.ten, `<details><summary>${safe(`${t.mo_ta}. ${facts(t)}`)}</summary>${safe(`${t.ghi_chu ? `${t.ghi_chu} ` : ''}Lấy từ ${t.nguon}.`)}</details>`, fields ? fieldsView(t, link) : '<p class="hint">Đang tải bảng…</p>');
    $('modes').innerHTML = `<a href="${link(t)}"${fields ? '' : ' aria-current="page"'}>Bảng</a><a href="${link(t, null, true)}"${fields ? ' aria-current="page"' : ''}>Danh sách trường <small>${t.truong.length}</small></a>`;
    if (fields) return;
    try {
      if (now?.t !== t) {
        if (!t.chi_truong && !files.has(code)) files.set(code, loadNumbers(`goc/${code}`).catch(e => { files.delete(code); throw e; }));
        const list = t.truong.filter(f => !f.a), columns = t.chi_truong ? list.map(() => []) : await files.get(code);
        if (mine !== turn) return;      // người xem đã mở bảng khác trong lúc tải
        if (columns.length !== list.length || columns[0].length !== (t.dong ?? 0)) return page(t.ten, 'Số vừa được cập nhật. Bạn tải lại trang để xem bản mới nhé.', '');
        const order = list.map((_, j) => j).sort((a, b) => parseInt(list[a].g) - parseInt(list[b].g)), all = {fields: order.map(j => list[j]), columns: order.map(j => columns[j])};      // cùng nhóm thì đứng liền nhau
        now = {t, all, ...all, sorted: null, tab: null, page: '', words: [], hide: false};
        $('page').hidden = true;
        $('sheet').hidden = false;
        $('sheet').setAttribute('aria-label', t.ten);
        tools(t, all);
        refresh();
      }
      if (part?.startsWith('cot-')) grid.jump(now.fields.indexOf(t.truong[+part.slice(4)]));
    } catch {
      if (mine === turn) page(t.ten, FAIL, '');
    }
  }

  document.addEventListener('click', e => {
    const b = e.target.closest('[data-mark]');
    if (!b) return;
    marks.flip(b.dataset.mark);
    b.setAttribute('aria-pressed', marks.has(b.dataset.mark));
    side(/^#([\w-]+)/.exec(location.hash)?.[1]);
  });
  $('menu').addEventListener('click', () => $('menu').setAttribute('aria-expanded', document.body.classList.toggle('open')));
  $('record').addEventListener('click', e => { if (e.target === $('record')) $('record').close(); });
  $('find-table').addEventListener('input', () => side(/^#([\w-]+)/.exec(location.hash)?.[1]));
  loadNumbers('goc/muc-luc').then(list => {
    groups = list;
    tables = new Map(groups.flatMap(g => g.bang).map(t => [t.ma, t]));
    for (const t of tables.values()) {      // đánh số nhóm cột như Lark: "1. Bài", "2. Lượt xem"
      const names = [...new Set(t.truong.filter(f => !f.a).map(f => f.g))];
      for (const f of t.truong) if (!f.a) f.g = `${names.indexOf(f.g) + 1}. ${f.g || 'Các trường'}`;
    }
    addEventListener('hashchange', show);
    show();
  }).catch(() => { $('finding').textContent = FAIL; });
}
