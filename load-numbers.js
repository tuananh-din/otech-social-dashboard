/* Lấy số liệu cho trang. Xem trên máy hay trên claude.ai: số nằm trong du-lieu/*.json. Trên web công khai (metabase/host_dashboard_on_github.py đánh dấu
   <html data-web>): cùng số đó, nén gzip thành du-lieu/*.bin, vì bản thường của trang Dữ liệu gốc nặng gần 170 MB. */
'use strict';
const loadNumbers = (() => {
  const web = 'web' in document.documentElement.dataset;
  // trên claude.ai chỉ có dashboard, nên link sang trang kia để ẩn sẵn, chỉ hiện trên web công khai
  if (web) for (const a of document.querySelectorAll('a[hidden]')) a.hidden = false;
  return async name => {
    // no-cache: trình duyệt luôn hỏi web xem file có bản mới không, để không trộn số cũ với số mới sau khi trang được cập nhật
    const r = await fetch(`du-lieu/${name}.${web ? 'bin' : 'json'}`, {cache: 'no-cache'});
    if (!r.ok) throw new Error(`${name}: ${r.status}`);
    return web ? new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json() : r.json();
  };
})();
