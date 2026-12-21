/* "ใช้ทำอะไร" — รายการอุปกรณ์/เครื่องมือ/สิ่งปลูกสร้าง แบบกางหุบได้ (หน้า #/db/guide + ปุ่มเปิด modal ในการ์ดก่อสร้าง) */
(function () {
  'use strict';
  const E = window.Logic.esc;
  const names = (it) => (it.b ? [] : Array.isArray(it.n) ? it.n : [it.n]);
  const building = (it) => SDV.buildings.find((b) => b.id === it.b);
  const keyOf = (it) => (it.b ? 'b:' + it.b : 'n:' + names(it)[0]);

  let query = '';
  const open = new Set(); // กางไว้: 'g:<กลุ่ม>' และ keyOf(รายการ) — จำไว้ข้ามการวาดหน้าใหม่

  function titleOf(it) {
    if (it.b) { const b = building(it); return { main: b.nameTh || b.name, sub: b.name }; }
    if (it.label) return { main: it.label, sub: names(it).length > 3 ? names(it).length + ' แบบ' : names(it).join(', ') };
    return { main: it.th || it.n, sub: it.n };
  }

  function matches(it, q) {
    const t = titleOf(it);
    return [t.main, t.sub, it.get || ''].concat(names(it), it.d, (it.io || []).flat()).join(' ').toLowerCase().includes(q);
  }

  const chip = (name) => UI.wimg('item', name, 'wiki-chip', 20) + '<span>' + E(name) + '</span>';

  /** เนื้อหาที่กางออก */
  function bodyHtml(it) {
    const n = names(it);
    return '<div class="use-body">' +
      '<ul class="use-list">' + it.d.map((x) => '<li>' + E(x) + '</li>').join('') + '</ul>' +
      (it.io ? '<div class="use-io">' + it.io.map((r) =>
        '<div class="use-io-row"><span class="use-io-item">' + chip(r[0]) + '</span><span class="use-arrow" aria-label="ได้">→</span><span class="use-io-item">' + chip(r[1]) + '</span>' +
        (r[2] ? '<span class="use-io-note">' + E(r[2]) + '</span>' : '') + '</div>').join('') + '</div>' : '') +
      (n.length > 1 ? '<div class="use-names">' + n.map((x) => '<span class="chip">' + chip(x) + '</span>').join('') + '</div>' : '') +
      (it.b ? '<p class="fine tight">ดูราคาและวัสดุได้ที่แท็บก่อสร้าง</p>' : '') +
      (it.get ? '<p class="fine tight"><b>หาได้จาก:</b> ' + E(it.get) + '</p>' : '') +
    '</div>';
  }

  function itemHtml(it, forceOpen) {
    const t = titleOf(it);
    const img = it.b ? UI.wimg('building', it.b, 'use-img', 32) : UI.wimg('item', names(it)[0], 'use-img', 32);
    const key = keyOf(it);
    return '<details class="use-item" data-use="' + E(key) + '"' + (forceOpen || open.has(key) ? ' open' : '') + '><summary>' +
      (img || '<span class="use-img use-emoji" aria-hidden="true">' + (it.e || '📦') + '</span>') +
      '<span class="use-title"><b>' + E(t.main) + '</b>' + (t.sub !== t.main ? '<span class="muted small">' + E(t.sub) + '</span>' : '') + '</span>' +
      '</summary>' + bodyHtml(it) + '</details>';
  }

  function listHtml() {
    const q = query.trim().toLowerCase();
    const html = SDV.uses.map((g) => {
      const items = q ? g.items.filter((it) => matches(it, q)) : g.items;
      if (!items.length) return '';
      const key = 'g:' + g.id;
      return '<details class="card use-group" data-use="' + key + '"' + (q || open.has(key) ? ' open' : '') + '><summary>' +
        '<span class="use-group-ic" aria-hidden="true">' + g.emoji + '</span><b>' + E(g.title) + '</b><span class="use-count">' + items.length + '</span></summary>' +
        items.map((it) => itemHtml(it, q && items.length === 1)).join('') + '</details>';
    }).join('');
    return html || '<p class="muted">ไม่พบ “' + E(query) + '” ลองพิมพ์ชื่ออังกฤษ เช่น Mill หรือ Keg</p>';
  }

  function html() {
    return '<div class="search-wrap"><input type="search" id="use-search" class="search-input" placeholder="ค้นหา เช่น Mill, ถังหมัก, Wheat…" value="' + E(query) + '" data-focus-id="use-search" autocomplete="off"></div>' +
      '<p class="fine tight">แตะหมวด แล้วแตะชื่อเพื่อดูว่าทำอะไรได้บ้าง</p>' +
      '<div class="stack" id="use-list">' + listHtml() + '</div>';
  }

  /** จำว่าอันไหนกางอยู่ (toggle ไม่ bubble จึงฟังแบบ capture) */
  function track(el) {
    el.addEventListener('toggle', (ev) => {
      const key = ev.target.dataset && ev.target.dataset.use;
      if (!key || query.trim()) return; // ระหว่างค้นหาระบบกางให้เอง ไม่ต้องจำ
      if (ev.target.open) open.add(key); else open.delete(key);
    }, true);
  }

  function bind(root) {
    const list = root.querySelector('#use-list');
    const input = root.querySelector('#use-search');
    track(list);
    input.addEventListener('input', () => { query = input.value; list.innerHTML = listHtml(); });
  }

  /** การ์ดก่อสร้าง: ปุ่ม "ทำอะไรได้บ้าง" เปิดรายละเอียดเป็น modal */
  function useOf(id) {
    let it = null;
    SDV.uses.forEach((g) => g.items.forEach((x) => { if (x.b === id) it = x; }));
    return it;
  }
  function buildingHtml(id) {
    return useOf(id) ? '<button type="button" class="btn ghost use-more" data-use-card="' + E(id) + '" aria-haspopup="dialog">🧰 ทำอะไรได้บ้าง</button>' : '';
  }
  function dialogHtml(id) {
    const it = useOf(id);
    const t = titleOf(it);
    return '<div class="use-dlg-in"><div class="use-dlg-head">' + UI.wimg('building', id, 'use-dlg-img', 64) +
      '<div class="use-title"><h2 id="use-dlg-title">' + E(t.main) + '</h2>' + (t.sub !== t.main ? '<span class="muted small">' + E(t.sub) + '</span>' : '') + '</div>' +
      '<button type="button" class="use-dlg-x" data-dlg-close aria-label="ปิด">✕</button></div>' +
      bodyHtml({ d: it.d, io: it.io, get: it.get, n: [] }) + '</div>';
  }

  let dlg = null; // อยู่นอก #view จึงไม่หายตอนวาดหน้าใหม่
  function openDialog(html) {
    if (!dlg) {
      dlg = document.createElement('dialog');
      dlg.className = 'use-dlg';
      dlg.setAttribute('aria-labelledby', 'use-dlg-title');
      dlg.addEventListener('click', (ev) => { if (ev.target === dlg || ev.target.closest('[data-dlg-close]')) dlg.close(); });
      window.addEventListener('hashchange', () => { if (dlg.open) dlg.close(); });
      document.body.appendChild(dlg);
    }
    dlg.innerHTML = html;
    if (!dlg.open) dlg.showModal();
    dlg.scrollTop = 0;
    return dlg;
  }
  /** ปุ่มที่มี attr → เปิดหน้าต่างรายละเอียดจาก build(ค่าของ attr) */
  function bindDialog(root, attr, build) {
    root.querySelectorAll('[' + attr + ']').forEach((b) => b.addEventListener('click', () => openDialog(build(b.getAttribute(attr)))));
  }
  const bindCards = (root) => bindDialog(root, 'data-use-card', dialogHtml);

  window.Guide = { html, bind, buildingHtml, dialogHtml, bindCards, bindDialog, openDialog, bodyHtml, titleOf, names };
})();
