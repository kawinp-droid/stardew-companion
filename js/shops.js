/* "ร้านค้า" — ราคาสินค้าแต่ละร้าน แบบกางหุบได้ (หน้า #/db/shops) ข้อมูลจาก data/shops.js */
(function () {
  'use strict';
  const L = window.Logic;
  const E = L.esc;

  let query = '';
  let todayOnly = false;
  const open = new Set(); // id ร้านที่กางไว้ — จำไว้ข้ามการวาดหน้าใหม่

  // ชื่อไทยจาก "ใช้ทำอะไร" ให้ค้นด้วยภาษาไทยได้ด้วย
  const thai = {};
  SDV.uses.forEach((g) => g.items.forEach((x) => { if (x.th && typeof x.n === 'string') thai[x.n] = x.th; }));

  // เมล็ดใช้รูปของพืชที่ปลูกได้
  const cropOf = {};
  SDV.crops.forEach((c) => { if (c.seedName) cropOf[c.seedName] = c.name; });
  const EMOJI = { 'Omni Geode': '🪨', 'Artifact Trove': '🏺', 'Mixed Seeds': '🌱', 'Spring Seeds': '🌱', 'Summer Seeds': '🌻', 'Fall Seeds': '🍂', 'Winter Seeds': '❄️', 'Pineapple Seeds': '🍍', 'Taro Tuber': '🌱',
    'Mahogany Seed': '🌳', 'Banana Sapling': '🌳', 'Mango Sapling': '🌳', 'Golden Coconut': '🥥', 'Mushroom Tree Seed': '🍄', 'Key To The Town': '🗝️', 'Horse Flute': '🎶', 'Qi Gem': '💎', Stardrop: '⭐',
    'Fireworks (Red)': '🎆', 'Fireworks (Purple)': '🎆', 'Fireworks (Green)': '🎆', 'Dwarvish Safety Manual': '📘', 'Joja Cola': '🥤', 'J. Cola Light': '🥤', Sugar: '🧂', 'Wheat Flour': '🌾', Rice: '🍚' };
  const ON = {
    odd: ['เฉพาะวันที่เลขคี่', (d) => d.day % 2 === 1], even: ['เฉพาะวันที่เลขคู่', (d) => d.day % 2 === 0], last: ['เฉพาะวันสุดท้ายของฤดู', (d) => d.day === 28],
    sp15: ['หลังวันที่ 15 ใบไม้ผลิ ปี 1', (d) => d.year > 1 || d.season !== 'spring' || d.day > 15],
  };

  /** แปลงแถวจาก data/shops.js ให้เป็นรูปแบบเดียวกัน */
  function norm(row, ge) {
    if (row.b) {
      const b = SDV.buildings.find((x) => x.id === row.b);
      return { name: b.nameTh || b.name, sub: b.name, price: b.cost, img: ['building', b.id], e: '🏠', o: { n: (b.materials || []).map((m) => m.item + ' ' + L.fmt(m.quantity)).join(', ') } };
    }
    if (row.a) {
      const a = SDV.animals.find((x) => x.id === row.a);
      return { name: a.nameTh, sub: a.name, price: a.price, img: ['animal', a.img], e: '🐾', o: { n: 'ต้องมี ' + a.building } };
    }
    const o = row[2] || {};
    return { name: row[0], sub: thai[row[0]] || '', price: row[1], img: ['item', o.img || (SDV_IMG.item[row[0]] ? row[0] : cropOf[row[0]]) || row[0]], e: o.e || ge || EMOJI[row[0]] || '📦', o };
  }

  const SHOPS = SDV.shops.map((s) => Object.assign({}, s, { groups: s.groups.map((g) => ({ t: g.t, i: g.i.map((r) => norm(r, g.e)) })) }));

  function sellsToday(it, date) {
    const o = it.o;
    return (!o.s || o.s.split(' ').includes(date.season)) && (o.d == null || o.d === L.weekdayIndex(date.day)) && (!o.y || date.year >= o.y) && (!o.on || ON[o.on][1](date));
  }
  function closedToday(s, date) {
    if (s.id === 'bookseller') { const b = L.booksellerInfo(date); return !b.marked.concat(b.possible).includes(date.day); }
    const c = s.closedDates;
    if (c && c.s === date.season && date.day >= c.from && date.day <= c.to) return true;
    return !!s.closed && s.closed.includes(L.weekdayIndex(date.day)) && !(s.rainOpen && date.weather === 'rainy');
  }

  function money(p, c) {
    if (typeof p === 'string') return E(p);
    const n = L.fmt(p);
    if (!c) return n + 'g';
    if (c === 'coin') return n + ' เหรียญ Qi';
    if (c === 'gem') return UI.wimg('item', 'Qi Gem', 'wiki-chip', 20) + n + ' Qi Gem';
    return UI.wimg('item', c, 'wiki-chip', 20) + E(c) + ' ×' + n;
  }
  /** [ปี 1, ปี 2+] แสดงราคาของปีที่เล่นอยู่ แล้วบอกอีกราคาไว้ในหมายเหตุ */
  function priceOf(it, date) {
    return Array.isArray(it.price) ? it.price[date.year >= 2 ? 1 : 0] : it.price;
  }
  function notesOf(it) {
    const o = it.o;
    const out = [];
    if (o.s) out.push(o.s.split(' ').map((s) => { const x = L.SEASONS.find((y) => y.id === s); return x.emoji + ' ' + x.name; }).join(' / '));
    if (o.d != null) out.push('📅 เฉพาะวัน' + L.WEEKDAYS[o.d]);
    if (o.y) out.push('ปี ' + o.y + ' ขึ้นไป');
    if (Array.isArray(it.price)) out.push('ปี 1 ' + L.fmt(it.price[0]) + 'g · ปี 2 ขึ้นไป ' + L.fmt(it.price[1]) + 'g');
    if (o.on) out.push('📅 ' + ON[o.on][0]);
    if (o.n) out.push(o.n);
    return out;
  }

  function rowHtml(it, date) {
    const o = it.o;
    const n = notesOf(it);
    const img = UI.wimg(it.img[0], it.img[1], 'use-img', 32);
    return '<li class="shop-row">' + (img || '<span class="use-img use-emoji" aria-hidden="true">' + it.e + '</span>') +
      '<div class="shop-name"><b>' + (o.r ? '<span class="shop-recipe">สูตร</span> ' : '') + E(it.name) + (o.q ? ' ×' + o.q : '') + '</b>' +
      (it.sub && it.sub !== it.name ? '<span class="muted small">' + E(it.sub) + '</span>' : '') +
      (n.length ? '<span class="muted small">' + E(n.join(' · ')) + '</span>' : '') + '</div>' +
      '<div class="shop-price">' + money(priceOf(it, date), o.c) + (o.m ? '<span class="muted small">(' + L.fmt(o.m) + 'g)</span>' : '') + '</div></li>';
  }

  const has = (parts, q) => parts.join(' ').toLowerCase().includes(q);

  function listHtml(date) {
    const q = query.trim().toLowerCase();
    const html = SHOPS.map((s) => {
      const shopHit = q && has([s.name, s.en], q);
      let count = 0;
      const groups = s.groups.map((g) => {
        const items = g.i.filter((it) => (!todayOnly || sellsToday(it, date)) &&
          (!q || shopHit || has([it.name, it.sub, g.t, it.o.r ? 'สูตร recipe' : ''], q)));
        count += items.length;
        return items.length ? '<h3 class="shop-group">' + E(g.t) + '</h3><ul class="shop-list">' + items.map((it) => rowHtml(it, date)).join('') + '</ul>' : '';
      }).join('');
      if (!count) return '';
      const shut = closedToday(s, date);
      if (todayOnly && shut) return '';
      const info = [s.hours ? '🕘 ' + s.hours : '', s.closedNote, s.note].filter(Boolean);
      return '<details class="card use-group shop" data-shop="' + s.id + '"' + (q || open.has(s.id) ? ' open' : '') + '><summary>' +
        '<span class="use-group-ic" aria-hidden="true">' + s.emoji + '</span><span class="use-title"><b>' + E(s.name) + '</b><span class="muted small">' + E(s.en) + '</span></span>' +
        (shut ? '<span class="shop-shut">' + (s.away || 'วันนี้ปิด') + '</span>' : '') + '<span class="use-count">' + count + '</span></summary>' +
        (info.length ? '<p class="fine tight shop-info">' + info.map(E).join('<br>') + '</p>' : '') + '<button type="button" class="link-btn shop-map" data-map-shop="' + s.id + '">🗺️ ร้านอยู่ตรงไหน</button>' + groups + '</details>';
    }).join('');
    return html || '<p class="muted">ไม่พบ' + (query.trim() ? ' “' + E(query) + '” ลองพิมพ์ชื่ออังกฤษ เช่น Hay หรือ Bomb' : 'ของที่ขายวันนี้') + '</p>';
  }

  const now = () => Store.date;

  function html() {
    const d = now();
    return '<div class="search-wrap"><input type="search" id="shop-search" class="search-input" placeholder="ค้นหาของ เช่น Bomb, Hay, Seeds…" value="' + E(query) + '" data-focus-id="shop-search" autocomplete="off"></div>' +
      '<label class="shop-today"><input type="checkbox" id="shop-today"' + (todayOnly ? ' checked' : '') + '> เฉพาะที่ขายวันนี้ (' + E(L.weekdayName(d)) + ' ' + E(L.SEASONS.find((s) => s.id === d.season).name) + ' ปี ' + d.year + ')</label>' +
      '<div class="stack" id="shop-list">' + listHtml(d) + '</div>' +
      '<p class="fine">ยังไม่รวมร้านในเทศกาล ร้านหมวก และร้านแรคคูน · วันเทศกาลร้านส่วนใหญ่ปิด · ราคาในเกมเวอร์ชันอื่นอาจต่างไป</p>';
  }

  function bind(root) {
    const list = root.querySelector('#shop-list');
    const input = root.querySelector('#shop-search');
    const today = root.querySelector('#shop-today');
    const redraw = () => { list.innerHTML = listHtml(now()); };
    list.addEventListener('toggle', (ev) => { // toggle ไม่ bubble จึงฟังแบบ capture
      const id = ev.target.dataset && ev.target.dataset.shop;
      if (!id || query.trim()) return; // ระหว่างค้นหาระบบกางให้เอง ไม่ต้องจำ
      if (ev.target.open) open.add(id); else open.delete(id);
    }, true);
    input.addEventListener('input', () => { query = input.value; redraw(); });
    today.addEventListener('change', () => { todayOnly = today.checked; redraw(); });
  }

  /** เปิดหน้าร้านค้าโดยกางร้านที่ระบุ */
  function show(id) {
    query = ''; todayOnly = false; open.clear(); open.add(id);
    App.go('db', 'shops');
    const el = document.querySelector('[data-shop="' + id + '"]');
    if (el) el.scrollIntoView({ block: 'center' });
  }
  /** ทุกร้านที่ขายของชื่อนี้ (รวมเมล็ดของพืช) → [{ shop, it }] */
  function sellersOf(name) {
    const seed = (SDV.crops.find((c) => c.name === name) || {}).seedName;
    const out = [];
    SHOPS.forEach((shop) => shop.groups.forEach((g) => g.i.forEach((it) => { if (it.name === name || it.name === seed) out.push({ shop, it }); })));
    return out;
  }

  window.Shops = { money, priceOf, notesOf, show, sellersOf, html, bind, sellsToday, closedToday, list: SHOPS };
})();
