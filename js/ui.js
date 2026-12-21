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

  /**
   * รูปจริงจาก Stardew Valley Wiki (data/wiki.js → assets/wiki/i/) — เป็นภาพประดับ ใส่ alt="" + aria-hidden
   * คืน '' ถ้าไม่มีรูปในกลุ่มนั้น เพื่อให้ผู้เรียกใส่ fallback ได้
   * @param {'npc'|'crop'|'fish'|'building'|'museum'|'item'} group
   * @param {string} key  id ของ NPC/อาคาร หรือชื่ออังกฤษของไอเทม
   * @param {string} [cls] คลาสเสริม เช่น wiki-fish, wiki-crop
   * @param {number} [size] ขนาด attribute width/height (CSS เป็นตัวกำหนดขนาดจริง)
   */
  /** รูปที่ไม่มีใน wiki group 'item' → ชุดรูปจากชุดข้อมูล แล้วค่อยยืมรูปพืช/ปลา/พิพิธภัณฑ์ */
  function itemImage(group, key) {
    const w = window.SDV_WIKI;
    const alias = group === 'item' && window.SDV_IMG_ALIAS && window.SDV_IMG_ALIAS[key];
    if (alias) return (w && w.item && w.item[alias]) || itemImage(group, alias);
    const own = window.SDV_IMG && window.SDV_IMG[group];
    if (own && own[key]) return own[key];
    if (group !== 'item' || !w) return '';
    const g = ['crop', 'fish', 'museum'].find((n) => w[n] && w[n][key]);
    return g ? w[g][key] : '';
  }
  function wimg(group, key, cls, size) {
    const g = window.SDV_WIKI && window.SDV_WIKI[group];
    let src = g && g[key];
    if (!src && (group === 'item' || group === 'animal')) src = itemImage(group, key);
    if (!src) return '';
    const s = size || 40;
    return '<img class="wiki-ic' + (cls ? ' ' + cls : '') + '" src="' + src + '" alt="" width="' + s + '" height="' + s + '" loading="lazy" decoding="async" aria-hidden="true">';
  }

  window.UI = { toast, bar, empty, ico, wimg };
})();
