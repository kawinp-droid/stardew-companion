/* ตัวช่วย UI เล็ก ๆ ที่ใช้ร่วมกันทุกหน้า */
(function () {
  'use strict';

  let toastTimer = null;
  function toast(msg) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
  }

  function bar(pct, cls) {
    const p = Math.max(0, Math.min(100, Number(pct) || 0));
    return '<div class="bar ' + (cls || '') + '"><span style="width:' + p.toFixed(1) + '%"></span></div>';
  }

  function empty(emoji, text) {
    return '<div class="empty"><div class="empty-emoji">' + emoji + '</div><p>' + text + '</p></div>';
  }

  /** ไอคอน pixel art จาก assets/ic/ — เป็นภาพประดับ ใส่ alt="" + aria-hidden */
  function ico(name, cls) {
    return '<img class="px-ic' + (cls ? ' ' + cls : '') + '" src="assets/ic/' + name + '.png" alt="" width="24" height="24" aria-hidden="true">';
  }

  window.UI = { toast, bar, empty, ico };
})();
