/* Các phần không phải lưới của trang Dữ liệu gốc: tổng quan kho, danh sách trường của 1 bảng, trường đã đánh dấu, và chi tiết 1 dòng. */
'use strict';
const number = n => say('so', n), day = d => say('ngay', d);
const span = t => t.tu ? t.tu === t.toi ? day(t.tu) : `${day(t.tu)} – ${day(t.toi)}` : '';

/** Các trường người xem đánh dấu là cần, nhớ trong trình duyệt. Khóa = <mã bảng>|<tên trường>|<trường gốc>. */
const marks = (() => {
  const KEY = 'social-du-lieu-goc-can';
  let set = new Set();
  try { set = new Set(JSON.parse(localStorage.getItem(KEY) || '[]')); } catch { /* không nhớ được thì bắt đầu trống */ }
  return {
    key: (t, f) => `${t.ma}|${f.t}|${f.m}`, has: k => set.has(k), count: () => set.size,
    flip(k) { if (!set.delete(k)) set.add(k); try { localStorage.setItem(KEY, JSON.stringify([...set])); } catch { /* bỏ qua */ } },
  };
})();
const star = (t, f) => { const k = marks.key(t, f), on = marks.has(k); return `<button type="button" class="star" data-mark="${safe(k)}" aria-pressed="${on}" aria-label="Tôi cần trường ${safe(f.t)}">${icon('sao')}</button>`; };

/** 1 câu nói bảng này có bao nhiêu dòng trên trang và trong kho. Chỉ nói "đủ" khi số dòng đúng bằng bảng gốc. */
function facts(t) {
  const rows = `${number(t.kho_dong)} dòng`, when = t.tu ? `, từ ${day(t.tu)} tới ${day(t.toi)}` : '';
  if (t.chi_truong) return t.kho_dong ? `Trang này chỉ liệt kê trường, chưa đưa dòng số lên. Lý do: ${t.chi_truong[0].toLowerCase()}${t.chi_truong.slice(1)}. Kho có ${rows}${when}.` : `${t.chi_truong}.`;
  if (t.cua_so) return `Trên trang là ${number(t.dong)} dòng: ${t.cua_so}. Kho có ${rows}${when}.`;
  return t.kho_dong === t.kho[0][1] ? `Đủ ${rows} trong kho${when}.` : `Có ${rows}${when}.`;
}

function fieldRows(t, fields, link) {
  return fields.map(f => `<tr><td>${star(t, f)}</td><th scope="row">${icon(f.k)}${link && !f.a ? `<a href="${link(t, f)}">${safe(f.t)}</a>` : safe(f.t)}</th><td class="code">${safe(f.m)}</td><td>${safe(f.n || (f.a ? `Không đưa lên trang: ${f.a}` : ''))}</td>
    <td class="num"${f.d ? ' data-l="dòng có số"' : ''}>${f.d == null ? '' : f.d ? `${say('so', f.d)}%` : 'Đang trống'}</td><td class="sample">${f.k === 'link' || !f.v ? '' : safe(f.k === 'so' ? say('so', +f.v) : say(f.k, f.v))}</td></tr>`).join('');
}
const fieldHead = '<thead><tr><th><span class="off">Tôi cần</span></th><th>Trường</th><th>Trường gốc</th><th>Là gì</th><th class="num">Dòng có số</th><th>Ví dụ</th></tr></thead>';

/** Danh sách trường của 1 bảng, chia theo nhóm cột. Cuối cùng là tên các bảng gốc trong kho. */
function fieldsView(t, link) {
  const groups = new Map();
  for (const f of t.truong) { const g = f.a ? 'Có trong kho, không đưa lên trang' : f.g; groups.set(g, [...groups.get(g) ?? [], f]); }
  return `<p class="hint">Bấm ngôi sao ở trường nào bạn cần, trang sẽ gom lại ở mục “Trường tôi cần”.</p><div class="scroll"><table class="fields">${fieldHead}${[...groups].map(([g, list]) => `<tbody><tr class="part"><th colspan="6" scope="rowgroup">${safe(g)} <small>${list.length}</small></th></tr>${fieldRows(t, list, link)}</tbody>`).join('')}</table></div>
    <p class="hint">Bảng gốc trong kho: ${t.kho.map(([name, n]) => `${safe(name)} (${number(n)} dòng)`).join(', ')}.</p>`;
}

/** Các nhóm cột của 1 bảng và số cột mỗi nhóm. Bấm vào nhóm nào thì bảng mở ra ngay ở nhóm đó. */
function parts(t, link) {
  const found = new Map();
  for (const f of t.truong) if (!f.a) found.set(f.g, [...found.get(f.g) ?? [], f]);
  return found.size > 1 ? `<div class="parts">${[...found].map(([g, list]) => `<a href="${link(t, list[0])}">${safe(g)} <small>${list.length}</small></a>`).join('')}</div>` : '';
}

/** Bản đồ kho: mọi nhóm, mọi bảng. Gõ vào ô tìm (hoặc all) thì hiện từng trường của mọi bảng. */
function overview(groups, asked, link, all) {
  if (all || asked.trim()) {
    const words = fold(asked).split(/\s+/).filter(Boolean), found = groups.flatMap(g => g.bang).map(t => [t, t.truong.filter(f => { const hay = fold(`${f.t} ${f.m} ${f.n} ${f.g}`); return words.every(w => hay.includes(w)); })]).filter(([, list]) => list.length);
    const total = found.reduce((n, [, list]) => n + list.length, 0);
    return `<p class="hint" role="status">${total ? `Có ${number(total)} trường khớp, nằm ở ${found.length} bảng.` : 'Chưa thấy trường nào khớp. Bạn thử từ khác, ví dụ “lượt xem”, “tỉnh”, “chi tiêu”.'}</p>${total ? `<div class="scroll"><table class="fields">${fieldHead}${found.map(([t, list]) => `<tbody><tr class="part"><th colspan="6" scope="rowgroup"><a href="${link(t)}">${safe(t.ten)}</a> <small>${list.length}</small></th></tr>${fieldRows(t, list, link)}</tbody>`).join('')}</table></div>` : ''}`;
  }
  return `<div class="scroll"><table class="map"><thead><tr><th>Bảng</th><th>Trong đó có gì</th><th class="num">Trường</th><th class="num">Dòng trong kho</th><th>Có số của</th><th>Lấy từ</th></tr></thead>${groups.map((g, i) => `
    <tbody><tr class="part"><th colspan="6" scope="rowgroup">${i + 1}. ${safe(g.ten)} <span>${safe(g.mo_ta)}</span></th></tr>${g.bang.map(t => `
    <tr><th scope="row">${icon('bang')}<a href="${link(t)}">${safe(t.ten)}</a></th><td>${safe(t.mo_ta)}${t.chi_truong ? ` <span class="pill">${t.kho_dong ? 'Chỉ liệt kê trường' : 'Đang trống'}</span>` : ''}${parts(t, link)}</td><td class="num" data-l="trường"><a href="${link(t, null, true)}">${t.truong.length}</a></td><td class="num" data-l="dòng">${number(t.kho_dong)}</td><td class="when">${span(t)}</td><td>${safe(t.nguon)}</td></tr>`).join('')}</tbody>`).join('')}</table></div>`;
}

/** Các trường đã đánh dấu, kèm bản chữ để chép gửi đi. */
function wanted(groups, link) {
  const found = groups.flatMap(g => g.bang).map(t => [t, t.truong.filter(f => marks.has(marks.key(t, f)))]).filter(([, list]) => list.length);
  const text = found.map(([t, list]) => `${t.ten}: ${list.map(f => f.t).join(', ')}`).join('\n');
  const html = found.length ? `<p class="hint"><button type="button" class="main" id="copy">Chép danh sách</button> <span id="copied" role="status">Chép rồi dán vào tin nhắn, để nhờ dựng đúng những số này.</span></p><div class="scroll"><table class="fields">${fieldHead}${found.map(([t, list]) => `<tbody><tr class="part"><th colspan="6" scope="rowgroup"><a href="${link(t)}">${safe(t.ten)}</a> <small>${list.length}</small></th></tr>${fieldRows(t, list, link)}</tbody>`).join('')}</table></div>`
    : '<p class="hint">Bạn chưa đánh dấu trường nào. Mở 1 bảng rồi bấm ngôi sao ở tên cột bạn cần.</p>';
  return {text, html};
}

/** Chép chữ để dán chỗ khác. Trình duyệt trong Zalo, Messenger hay chặn cách mới, khi đó dùng cách cũ: bôi đen chữ trong 1 ô rồi chép. */
async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch {
    const box = document.createElement('textarea');
    box.value = text;
    document.body.append(box);
    box.select();
    try { return document.execCommand('copy'); } catch { return false; } finally { box.remove(); }
  }
}

/** Mọi trường của 1 dòng, trong khung bên phải. Trường trống gom lại 1 câu ở cuối. */
function record(dialog, t, fields, columns, i) {
  const full = fields.map((f, j) => [f, columns[j][i]]), blank = full.filter(([, v]) => v == null).length, groups = new Map();
  for (const [f, v] of full) if (v != null) groups.set(f.g, [...groups.get(f.g) ?? [], [f, v]]);
  dialog.innerHTML = `<form method="dialog"><h2 id="record-name">${safe(say(fields[0].k, columns[0][i]) || t.ten)}</h2><button class="main">Đóng</button></form>${[...groups].map(([g, list]) => `<h3>${safe(g)}</h3><dl>${list.map(([f, v]) => `<div><dt>${icon(f.k)}${safe(f.t)}<small>${safe(f.m)}</small></dt><dd>${cell(f.k, v)}</dd></div>`).join('')}</dl>`).join('')}${blank ? `<p class="hint">${blank} trường khác không có số ở dòng này.</p>` : ''}`;
  dialog.showModal();
  dialog.scrollTop = 0;
}
