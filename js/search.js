/* ค้นหาช่องเดียวทั้งแอป (ปุ่มแว่นขยายบนหัว) + หน้าต่างรายละเอียดของไอเทม 1 ชิ้น + รายการของที่ยังขาด */
(function () {
  'use strict';
  const L = window.Logic;
  const E = L.esc;
  const TH = SDV.namesTh;
  const LIMIT = 30;
  let query = '';
  let index = null;

  const useItems = [];
  SDV.uses.forEach((g) => g.items.forEach((it) => useItems.push(it)));
  const useOf = (name) => useItems.find((it) => !it.b && window.Guide.names(it).includes(name));
  function thaiOf(name) {
    if (TH[name]) return TH[name].split('|')[0];
    const u = useItems.find((it) => it.n === name && it.th);
    if (u) return u.th;
    const c = SDV.crops.find((x) => x.seedName === name);
    return c && TH[c.name] ? 'เมล็ด' + TH[c.name].split('|')[0] : '';
  }
  const emoji = (e, cls) => '<span class="' + cls + ' use-emoji" aria-hidden="true">' + e + '</span>';
  function itemImg(name, cls, size) {
    const crop = SDV.crops.find((x) => x.seedName === name);
    return UI.wimg('item', name, cls, size) || UI.wimg('fish', name, cls, size) || UI.wimg('crop', name, cls, size) || (crop && UI.wimg('crop', crop.name, cls, size)) || emoji('📦', cls);
  }

  /** ทุกอย่างที่ค้นได้ [{ type, id, name, th, kind, text }] */
  function build() {
    const out = [];
    const seen = new Set();
    const add = (type, id, name, th, kind, more) => out.push({ type, id, name, th, kind, text: (name + ' ' + (th || '') + ' ' + (more || '')).toLowerCase() });
    const item = (name, kind) => {
      if (!name || seen.has(name) || /^[\d,]+g$/.test(name)) return;
      seen.add(name);
      add('item', name, name, thaiOf(name), kind, TH[name]);
    };
    SDV.npcs.forEach((n) => add('npc', n.id, n.name, n.nameTh, 'ชาวเมือง'));
    SDV.monsters.forEach((m) => add('monster', m.id, m.id, m.th, 'มอนสเตอร์'));
    SDV.buildings.forEach((b) => add('building', b.id, b.name, b.nameTh, 'สิ่งก่อสร้าง'));
    window.Shops.list.forEach((s) => add('shop', s.id, s.en || s.name, s.name, 'ร้านค้า'));
    SDV.crops.forEach((c) => item(c.name, 'พืช'));
    SDV.fish.forEach((f) => item(f.name, 'ปลา'));
    Object.keys(SDV.sources.forage).forEach((n) => item(n, 'ของป่า'));
    Object.keys(SDV.sources.trees).forEach((n) => item(n, 'ผลไม้'));
    SDV.museum.artifacts.forEach((n) => item(n, 'โบราณวัตถุ'));
    SDV.museum.minerals.forEach((n) => item(n, 'แร่และอัญมณี'));
    L.perfNameList('cooking').forEach((n) => item(n, 'อาหาร'));
    useItems.forEach((it) => { if (!it.b) window.Guide.names(it).forEach((n) => item(n, 'อุปกรณ์')); });
    L.perfNameList('crafting').forEach((n) => item(n, 'ของคราฟต์'));
    SDV.bundles.list.forEach((b) => b.items.forEach((i) => item(i.name, 'วัตถุดิบ')));
    L.perfNameList('shipped').forEach((n) => item(n, 'วัตถุดิบ'));
    window.Shops.list.forEach((s) => s.groups.forEach((g) => g.i.forEach((it) => item(it.name, 'ของในร้าน'))));
    SDV.npcs.forEach((n) => (n.loves || []).concat(n.likes || []).forEach((g) => item(g, 'ของขวัญ')));
    Object.keys(TH).forEach((n) => item(n, 'วัตถุดิบ'));
    return out;
  }
  function find(q) {
    q = q.trim().toLowerCase();
    if (!q) return [];
    if (!index) index = build();
    const words = q.split(/\s+/);
    const score = (x) => {
      const names = [x.name.toLowerCase(), (x.th || '').toLowerCase()];
      if (names.includes(q)) return 0;
      if (names.some((n) => n.startsWith(q))) return 1;
      return names.some((n) => n.split(/[\s(]+/).some((w) => w.startsWith(q))) ? 2 : 3;
    };
    return index.filter((x) => words.every((w) => x.text.includes(w))).map((x) => ({ x, s: score(x) }))
      .sort((a, b) => a.s - b.s || a.x.name.length - b.x.name.length || a.x.name.localeCompare(b.x.name)).map((r) => r.x);
  }

  // ---------- รายละเอียดไอเทม ----------
  const section = (title, html) => (html ? '<h3 class="sch-h">' + title + '</h3>' + html : '');
  const seasons = (list) => (list.length === 4 ? 'ทุกฤดู' : list.map((s) => L.seasonInfo(s).emoji + ' ' + L.seasonInfo(s).name).join(', '));
  const li = (list) => (list.length ? '<ul class="find-facts">' + list.map((x) => '<li>' + x + '</li>').join('') + '</ul>' : '');

  function sourceLines(name) {
    const out = [];
    const S = SDV.sources;
    const f = SDV.fish.find((x) => x.name === name);
    if (f) {
      out.push((f.catchType === 'crab-pot' ? 'ลอบดักปู' : 'ตกปลา') + ': ' + E(L.fishPlace(f)));
      out.push(E(seasons(f.seasons)) + ' · ' + E(L.fishWeatherLabel(f)) + ' · ' + E(f.time || 'ทั้งวัน'));
      out.push('ขายได้ ' + L.fmt(f.sellPrice) + 'g' + (f.difficulty ? ' · ความยาก ' + f.difficulty : ''));
    }
    const c = SDV.crops.find((x) => x.name === name);
    if (c) {
      out.push('ปลูกได้ ' + E(seasons(c.seasons)) + ' · โต ' + c.growDays + ' วัน' + (c.regrowDays ? ' แล้วเก็บซ้ำทุก ' + c.regrowDays + ' วัน' : ''));
      out.push('ใช้ ' + E(c.seedName || 'เมล็ด') + (c.seedCost ? ' ' + L.fmt(c.seedCost) + 'g' : '') + ' · ขายได้ ' + L.fmt(c.sellPrice) + 'g');
      if (c.note) out.push(E(c.note));
    }
    const seedOf = SDV.crops.find((x) => x.seedName === name && x.name !== name);
    if (seedOf) out.push('ปลูกเป็น ' + E(seedOf.name) + ' · ' + E(seasons(seedOf.seasons)) + ' · โต ' + seedOf.growDays + ' วัน');
    const fo = S.forage[name];
    if (fo) {
      const groups = {};
      Object.keys(fo).forEach((s) => { const k = fo[s].join(', '); (groups[k] = groups[k] || []).push(s); });
      Object.keys(groups).forEach((k) => out.push('เก็บจากพื้น ' + E(seasons(groups[k])) + ': ' + E(k)));
    }
    if (S.trees[name]) out.push('ผลของต้นไม้ ' + E(seasons(S.trees[name])) + ' (ในโรงเรือนออกผลทุกฤดู)');
    const m = S.museum[name] ? L.museumSource(name) : '';
    if (m) out.push(E(m));
    if (S.get[name] && !m.includes(S.get[name])) out.push(E(S.get[name]));
    const u = useOf(name);
    if (u && u.get) out.push(E(u.get));
    return out;
  }

  /** ช่องติ๊กทั้งหมดของไอเทมนี้: บันเดิล พิพิธภัณฑ์ และ Perfection */
  function tickRows(name) {
    const rows = [];
    SDV.bundles.list.forEach((b) => b.items.forEach((it) => {
      if (it.name !== name) return;
      const notes = [b.items.length > b.itemsRequired ? 'เลือกส่ง ' + b.itemsRequired + ' จาก ' + b.items.length + ' อย่าง' : '', L.isBundleDone(b) ? 'บันเดิลนี้ครบแล้ว' : ''];
      rows.push([L.keyBundle(b.id, name), 'ส่ง ' + b.name + (it.quantity > 1 ? ' ×' + it.quantity : ''), notes.filter(Boolean).join(' · ')]);
    }));
    if (SDV.museum.artifacts.concat(SDV.museum.minerals).includes(name)) rows.push([L.keyMuseum(name), 'บริจาคพิพิธภัณฑ์', '']);
    [['fish', 'จับได้แล้ว'], ['cooking', 'ทำอาหารนี้แล้ว'], ['crafting', 'คราฟต์แล้ว'], ['shipped', 'ส่งขายแล้ว']].forEach((p) => {
      if (L.perfNameList(p[0]).includes(name)) rows.push([L.keyPerf(p[0], name), p[1], 'Perfection']);
    });
    return rows.map((r) => {
      const on = Store.isChecked(r[0]);
      return '<button type="button" class="find-tick' + (on ? ' on' : '') + '" data-tick="' + E(r[0]) + '" aria-pressed="' + on + '"><i class="find-box" aria-hidden="true"></i>' +
        '<span>' + E(r[1]) + (r[2] ? ' <span class="muted small">' + E(r[2]) + '</span>' : '') + '</span></button>';
    }).join('');
  }

  const chips = (names) => (names.length ? '<div class="chips">' + names.map((n) => '<button type="button" class="chip" data-dlg-item="' + E(n) + '">' + UI.wimg('item', n, 'wiki-chip', 20) + E(n) + (Store.isChecked(L.keyMuseum(n)) ? ' ✓' : '') + '</button>').join('') + '</div>' : '');
  function itemHtml(name, back) {
    const date = Store.date;
    const Shops = window.Shops;
    const shops = Shops.sellersOf(name).map((x) => {
      const o = x.it.o || {};
      const today = !Shops.closedToday(x.shop, date) && Shops.sellsToday(x.it, date);
      const notes = [(o.r ? 'สูตร ' : '') + (o.r || x.it.name !== name ? x.it.name : '')].concat(Shops.notesOf(x.it)).filter(Boolean);
      return '<li><span class="find-shop"><b>' + E(x.shop.name) + '</b> <b class="find-price">' + Shops.money(Shops.priceOf(x.it, date), o.c) + '</b></span>' +
        '<span class="muted small">' + [today ? 'วันนี้มีขาย' : 'วันนี้ไม่ขาย'].concat(notes).map(E).join(' · ') + '</span></li>';
    }).join('');
    const u = useOf(name);
    const made = useItems.filter((it) => it !== u && (it.io || []).some((r) => r[0] === name)).map((it) => {
      const r = it.io.find((x) => x[0] === name);
      return 'ใส่ ' + E(window.Guide.titleOf(it).main) + ' → ' + E(r[1]) + (r[2] ? ' (' + E(r[2]) + ')' : '');
    });
    const who = (key) => SDV.npcs.filter((n) => (n[key] || []).includes(name)).map((n) =>
      '<button type="button" class="chip' + (key === 'loves' ? ' love-chip' : '') + '" data-dlg-npc="' + E(n.id) + '">' + UI.wimg('npc', n.id, 'wiki-chip', 24) + E(n.name) + '</button>').join('');
    const loves = who('loves');
    const likes = who('likes');
    const ticks = tickRows(name);
    const M = window.GameMap;
    const onMap = M.spotsOf(name, date.season).length;
    const body = M.statusHtml(name, date) + section('ติ๊กเมื่อทำแล้ว', ticks) +
      section('หาได้จาก', li(sourceLines(name)) + (onMap ? M.mapBtn('data-dlg-map') : '')) +
      section('มอนสเตอร์ที่ดรอป', M.dropRows(name)) +
      section('ซื้อที่ไหน', shops && '<ul class="find-facts">' + shops + '</ul>' + M.mapBtn('data-dlg-shopmap', 'ร้านอยู่ตรงไหน')) +
      section('ทุบแล้วมีโอกาสได้ (ของพิพิธภัณฑ์)', chips(Object.keys(SDV.sources.museum).filter((n) => SDV.sources.museum[n][1].includes(name)))) +
      section('ใช้ทำอะไร', (u ? window.Guide.bodyHtml(Object.assign({}, u, { get: '' })) : '') + li(made)) +
      section('❤️ คนที่ชอบที่สุด', loves && '<div class="chips">' + loves + '</div>') +
      section('💚 คนที่ชอบ', likes && '<div class="chips">' + likes + '</div>');
    return '<div class="use-dlg-in">' + head(itemImg(name, 'use-dlg-img', 64), name, thaiOf(name)) + backBtn(back) +
      (body || '<p class="muted">แอปยังไม่มีรายละเอียดของชิ้นนี้</p>') + '</div>';
  }
  function head(img, title, sub) {
    return '<div class="use-dlg-head">' + img + '<div class="use-title"><h2 id="use-dlg-title">' + E(title) + '</h2>' + (sub ? '<span class="muted small">' + E(sub) + '</span>' : '') + '</div>' +
      '<button type="button" class="use-dlg-x" data-dlg-close aria-label="ปิด">✕</button></div>';
  }
  const backBtn = (back) => (back ? '<button type="button" class="link-btn dlg-back" data-dlg-back>← ' + E(back.label) + '</button>' : '');

  // ---------- หน้าต่าง ----------
  function wire(dlg, back, self) {
    const on = (sel, fn) => dlg.querySelectorAll(sel).forEach((b) => b.addEventListener('click', () => fn(b)));
    on('[data-dlg-back]', () => back.go());
    on('[data-tick]', (b) => {
      Store.toggle(b.dataset.tick);
      const yes = Store.isChecked(b.dataset.tick);
      b.classList.toggle('on', yes);
      b.setAttribute('aria-pressed', yes);
    });
    on('[data-dlg-npc]', (b) => openNpc(b.dataset.dlgNpc, self));
    on('[data-dlg-item]', (b) => openItem(b.dataset.dlgItem, self));
    on('[data-dlg-mon]', (b) => window.GameMap.openMonster(b.dataset.dlgMon, self));
    on('[data-dlg-goals]', () => window.GameMap.openGoals(self));
  }
  function openItem(name, back) {
    const dlg = window.Guide.openDialog(itemHtml(name, back));
    const self = { label: name, go: () => openItem(name, back) };
    wire(dlg, back, self);
    const map = dlg.querySelector('[data-dlg-map]');
    if (map) map.addEventListener('click', () => window.GameMap.openFor(name, self));
    const shop = dlg.querySelector('[data-dlg-shopmap]');
    if (shop) shop.addEventListener('click', () => window.GameMap.openShops(window.Shops.sellersOf(name).map((x) => x.shop.id), name, self));
  }
  /** หน้าต่างของหน้าอื่น (ชาวเมือง/อาคาร) + ปุ่มย้อนกลับ */
  function openOther(html, back, more) {
    const dlg = window.Guide.openDialog(html);
    const h = dlg.querySelector('.use-dlg-head');
    if (h && back) h.insertAdjacentHTML('afterend', backBtn(back));
    if (h && more) h.parentNode.insertAdjacentHTML('beforeend', more);
    wire(dlg, back);
  }
  function openNpc(id, back) { openOther(window.Schedule.dialogHtml(id), back); }
  function openBuilding(id, back) {
    const b = SDV.buildings.find((x) => x.id === id);
    const html = window.Guide.buildingHtml(id) ? window.Guide.dialogHtml(id)
      : '<div class="use-dlg-in">' + head(UI.wimg('building', id, 'use-dlg-img', 64) || emoji('🏠', 'use-dlg-img'), b.nameTh || b.name, b.name) + '</div>';
    const mats = (b.materials || []).map((m) => (m.item || m.name) + ' ×' + L.fmt(m.quantity || m.qty));
    openOther(html, back, section('ราคาและวัสดุ', li([E([typeof b.cost === 'number' ? L.fmt(b.cost) + 'g' : b.cost].concat(mats).filter(Boolean).join(' · '))])));
  }

  function resultsHtml() {
    if (!query.trim()) return '<p class="fine">พิมพ์ชื่อไทยหรืออังกฤษก็ได้ เช่น ฟักทอง, Hay, Abigail</p>';
    const list = find(query);
    if (!list.length) return '<p class="muted">ไม่พบ “' + E(query) + '” ลองพิมพ์ชื่ออังกฤษตามในเกม</p>';
    return list.slice(0, LIMIT).map((x, i) => '<button type="button" class="find-row" data-find="' + i + '">' +
      (x.type === 'item' ? itemImg(x.id, 'use-img', 32) : x.type === 'monster' ? window.GameMap.monsterImg(x.id, 'use-img', 32) : (x.type !== 'shop' && UI.wimg(x.type, x.id, 'use-img', 32)) || emoji(x.type === 'shop' ? window.Shops.list.find((s) => s.id === x.id).emoji : '🏠', 'use-img')) +
      '<span class="use-title"><b>' + E(x.name) + '</b>' + (x.th && x.th !== x.name ? '<span class="muted small">' + E(x.th) + '</span>' : '') + '</span><span class="find-kind">' + x.kind + '</span></button>').join('') +
      (list.length > LIMIT ? '<p class="fine">แสดง ' + LIMIT + ' จาก ' + list.length + ' รายการ พิมพ์เพิ่มเพื่อให้แคบลง</p>' : '');
  }
  function open() {
    const dlg = window.Guide.openDialog('<div class="use-dlg-in"><h2 id="use-dlg-title" class="find-label">ค้นหาทั้งแอป</h2><div class="use-dlg-head"><input type="search" id="find-input" class="search-input" placeholder="ค้นหาของ คน ร้าน มอนสเตอร์…" aria-label="ค้นหาทั้งแอป" autocomplete="off" value="' + E(query) + '">' +
      '<button type="button" class="use-dlg-x" data-dlg-close aria-label="ปิด">✕</button></div><div id="find-list"></div></div>');
    const input = dlg.querySelector('#find-input');
    const list = dlg.querySelector('#find-list');
    const back = { label: 'ผลการค้นหา', go: open };
    const pick = (x) => {
      if (x.type === 'item') openItem(x.id, back);
      else if (x.type === 'npc') openNpc(x.id, back);
      else if (x.type === 'monster') window.GameMap.openMonster(x.id, back);
      else if (x.type === 'building') openBuilding(x.id, back);
      else { dlg.close(); window.Shops.show(x.id); }
    };
    const draw = () => { list.innerHTML = resultsHtml(); };
    draw();
    list.addEventListener('click', (ev) => { const b = ev.target.closest('[data-find]'); if (b) pick(find(query)[+b.dataset.find]); });
    input.addEventListener('input', () => { query = input.value; draw(); });
    input.addEventListener('keydown', (ev) => { const r = ev.key === 'Enter' && find(query); if (r && r.length) pick(r[0]); });
    input.focus();
    input.select();
  }

  // ---------- รายการยาวที่เปิดจากหน้าอื่น ----------
  function openRows(icon, title, rows, self) {
    const dlg = window.Guide.openDialog('<div class="use-dlg-in">' + head(icon, title, rows.length + ' อย่าง') +
      rows.map((r) => '<button type="button" class="find-row" data-dlg-item="' + E(r[0]) + '">' + itemImg(r[0], 'use-img', 32) +
        '<span class="use-title"><b>' + E(r[0]) + '</b><span class="muted small">' + E(r[1]) + '</span></span></button>').join('') + '</div>');
    wire(dlg, null, { label: title, go: self });
  }
  /** ของที่ยังขาดแบบไม่ขึ้นกับฤดู ('always') หรือของพิพิธภัณฑ์ ('museum') */
  function openList(kind) {
    const m = L.missingToday(Store.date);
    const museum = kind === 'museum';
    openRows(UI.ico(museum ? 'crystal' : 'backpack'), museum ? 'ของพิพิธภัณฑ์ที่ยังขาด' : 'ของบันเดิลที่หาได้ทุกฤดู',
      museum ? m.museum.map((n) => [n, L.museumSource(n)]) : m.always.map((x) => [x.name, x.how]), () => openList(kind));
  }
  function openLoves(id) {
    const n = SDV.npcs.find((x) => x.id === id);
    openRows(UI.wimg('npc', id, 'use-dlg-img', 64), n.name + ' ชอบที่สุด', n.loves.map((g) => [g, thaiOf(g)]), () => openLoves(id));
  }

  /** ปุ่มที่มี data-item → เปิดรายละเอียดไอเทม */
  function bindItems(root) { root.querySelectorAll('[data-item]').forEach((b) => b.addEventListener('click', () => openItem(b.dataset.item))); }

  window.Search = { open, find, openItem, openBuilding, openList, openLoves, bindItems, itemHtml, itemImg, thaiOf, head, backBtn, section, li, wire };
})();
