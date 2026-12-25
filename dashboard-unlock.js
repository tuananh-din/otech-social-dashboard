/* Lấy số liệu cho trang. Xem trên máy: số để thường trong du-lieu/*.json. Bản trên web công khai (metabase/host_dashboard_on_github.py): số bị khóa
   bằng AES-256, khóa suy ra từ mật khẩu. Người xem nhập 1 lần, trình duyệt của họ nhớ khóa cho lần sau; đổi mật khẩu thì trang hỏi lại. */
'use strict';
const loadNumbers = (() => {
  // no-cache: trình duyệt luôn hỏi web xem file có bản mới không, để không trộn số cũ với số mới sau khi trang được cập nhật
  const {khoa: salt, vong: rounds} = document.documentElement.dataset, KEY = 'social-dashboard-khoa', $ = id => document.getElementById(id);
  const toBytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)), toText = b => btoa(String.fromCharCode(...new Uint8Array(b))), encode = s => new TextEncoder().encode(s);
  const file = async path => { const r = await fetch(path, {cache: 'no-cache'}); if (!r.ok) throw new Error(`${path}: ${r.status}`); return r; };
  if (!salt) return async name => (await file(`du-lieu/${name}.json`)).json();

  /** File khóa = 12 byte đầu dùng 1 lần + nội dung đã nén và khóa. Sai khóa thì trình duyệt báo OperationError. */
  async function open(key, name) {
    const b = new Uint8Array(await (await file(`du-lieu/${name}.bin`)).arrayBuffer());
    const zipped = await crypto.subtle.decrypt({name: 'AES-GCM', iv: b.subarray(0, 12), additionalData: encode(name)}, key, b.subarray(12));
    return new Response(new Blob([zipped]).stream().pipeThrough(new DecompressionStream('gzip'))).json();
  }
  async function tryKey(raw) {
    const key = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['decrypt']);
    await open(key, 'bo-loc');
    return key;
  }
  async function fromPassword(password) {
    const base = await crypto.subtle.importKey('raw', encode(password), 'PBKDF2', false, ['deriveBits']);
    return crypto.subtle.deriveBits({name: 'PBKDF2', hash: 'SHA-256', salt: toBytes(salt), iterations: +rounds}, base, 256);
  }

  async function unlock() {
    let saved = null;
    try { saved = localStorage.getItem(KEY); } catch { /* trình duyệt chặn lưu: hỏi lại mỗi lần mở */ }
    if (saved) try { return await tryKey(toBytes(saved)); } catch (e) { if (e.name !== 'OperationError') throw e; }
    $('finding').textContent = 'Nhập mật khẩu để xem số liệu';
    $('lock').hidden = false;
    $('password').focus();
    return new Promise(done => $('lock').addEventListener('submit', async e => {
      e.preventDefault();
      $('lock-note').textContent = 'Đang mở…';
      try {
        const raw = await fromPassword($('password').value.trim()), key = await tryKey(raw);
        try { localStorage.setItem(KEY, toText(raw)); } catch { /* bỏ qua */ }
        $('lock').hidden = true;
        $('finding').textContent = 'Đang tải số liệu…';
        done(key);
      } catch (err) {
        $('lock-note').textContent = err.name === 'OperationError' ? 'Mật khẩu chưa đúng, bạn thử lại nhé.' : 'Không tải được số liệu. Bạn kiểm tra mạng rồi thử lại nhé.';
        $('password').select();
      }
    }));
  }
  let ready;
  return async name => open(await (ready ??= unlock()), name);
})();
