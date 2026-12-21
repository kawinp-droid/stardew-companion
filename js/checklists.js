/* หน้า "เช็กลิสต์" — Community Center / พิพิธภัณฑ์ / Perfection / ของขวัญ NPC */
(function () {
  'use strict';
  const L = window.Logic;
  const E = L.esc;
  let root = null;
  let sub = 'bundles';

  const SUBS = [
    { id: 'bundles', label: 'Community Center', ic: 'backpack' },
    { id: 'museum', label: 'พิพิธภัณฑ์', ic: 'crystal' },
    { id: 'perfection', label: 'Perfection', ic: 'star' },
    { id: 'npc', label: 'ของขวัญ NPC', ic: 'heart' },
  ];

  const ui = {
    museumFilter: 'all',
    museumQuery: '',
    perfOpen: {},
    perfMissingOnly: false,
    perfQuery: '',
    npcQuery: '',
    npcSort: 'soon',
  };

  function refocus(selector) {
    const el = root && root.querySelector(selector);
    if (!el) return;
    el.focus({ preventScroll: true });
    const n = el.value.length;
    try { el.setSelectionRange(n, n); } catch (e) { /* noop */ }
  }

  // ============================================================
  // Community Center
  // ============================================================
  function bundleCard(b) {
    const checked = L.bundleCheckedCount(b);
    const complete = checked >= b.itemsRequired;
    const choose = b.items.length > b.itemsRequired;
    const reward = b.reward ? '🎁 ' + E(b.reward.name) + (b.reward.quantity > 1 ? ' ×' + b.reward.quantity : '') : '';
    const rows = b.items.map((it) => {
      const key = L.keyBundle(b.id, it.name);
      const on = Store.isChecked(key);
      return '<button type="button" class="check-row' + (on ? ' on' : '') + '" data-check="' + E(key) + '" aria-pressed="' + on + '">' +
        '<span class="box" aria-hidden="true">' + (on ? '✓' : '') + '</span>' +
        UI.wimg('item', it.name, 'wiki-item', 30) +
        '<span class="item-name">' + E(it.name) + '</span>' +
        (it.quantity > 1 ? '<span class="qty">×' + it.quantity + '</span>' : '') +
      '</button>';
    }).join('');
    return '<div class="card bundle-card' + (complete ? ' done' : '') + '">' +
      '<div class="bundle-head">' +
        '<div class="bundle-title"><b>' + E(b.name) + '</b>' +
          '<div class="bundle-meta">' + reward + (reward && choose ? ' · ' : '') + (choose ? 'เลือกได้ ' + b.itemsRequired + ' จาก ' + b.items.length + ' อย่าง' : '') + '</div>' +
        '</div>' +
        '<span class="badge' + (complete ? ' green' : '') + '">' + (complete ? '✓ เสร็จแล้ว' : checked + '/' + b.itemsRequired) + '</span>' +
      '</div>' +
      '<div class="check-list">' + rows + '</div>' +
    '</div>';
  }

  function bundlesHtml() {
    const data = SDV.bundles;
    const prog = L.bundleProgress();
    const hideDone = !!Store.getPref('hideDoneBundles', false);
    const pct = prog.total ? (prog.done / prog.total) * 100 : 0;
    let html =
      '<section class="card summary-card">' +
        '<div class="summary-top"><div><b>Community Center</b><div class="muted small">บันเดิลมาตรฐาน (ไม่รวมแบบ Remixed) · ติ๊กของที่ส่งแล้ว</div></div>' +
        '<span class="big-frac">' + prog.done + '/' + prog.total + '</span></div>' +
        UI.bar(pct, 'green') +
        '<label class="toggle-line"><input type="checkbox" id="hide-done-bundles"' + (hideDone ? ' checked' : '') + '><span>ซ่อนบันเดิลที่ทำเสร็จแล้ว</span></label>' +
      '</section>';

    let any = false;
    data.rooms.slice().sort((a, b) => a.order - b.order).forEach((room) => {
      const roomBundles = data.list.filter((b) => b.room === room.id);
      if (!roomBundles.length) return;
      const rp = prog.rooms[room.id] || { done: 0, total: 0 };
      const shown = roomBundles.filter((b) => !(hideDone && L.isBundleDone(b)));
      if (!shown.length) return;
      any = true;
      html += '<section class="room-block">' +
        '<div class="room-head">' +
          '<h3><span aria-hidden="true">' + room.emoji + '</span> ' + E(room.nameTh) + ' <span class="muted small">' + E(room.name) + '</span></h3>' +
          '<span class="count-pill' + (rp.done === rp.total ? ' done' : '') + '">' + rp.done + '/' + rp.total + '</span>' +
        '</div>' +
        '<div class="stack">' + shown.map(bundleCard).join('') + '</div>' +
      '</section>';
    });
    if (!any) html += UI.empty('🎉', 'ทำครบทุกบันเดิลแล้ว! ซ่อนรายการที่เสร็จอยู่ — ยกเลิกติ๊ก "ซ่อนบันเดิลที่ทำเสร็จแล้ว" เพื่อดูทั้งหมด');
    html += '<p class="fine">เคล็ดลับ: บางบันเดิลมีของให้เลือกมากกว่าจำนวนที่ต้องส่ง (เช่น Crab Pot Bundle เลือกได้ 5 จาก 10 อย่าง) — ติ๊กของที่คุณส่งจริง ระบบจะนับว่าเสร็จเมื่อครบจำนวน</p>';
    return html;
  }

  // ============================================================
  // Museum
  // ============================================================
  function museumHtml() {
    const m = SDV.museum;
    const mp = L.museumProgress();
    const f = ui.museumFilter;
    const q = ui.museumQuery.trim().toLowerCase();
    const filters = [
      { id: 'all', label: 'ทั้งหมด', count: mp.total },
      { id: 'artifact', label: '🏺 โบราณ', count: mp.aTotal },
      { id: 'mineral', label: '💎 แร่', count: mp.mTotal },
      { id: 'missing', label: 'ยังขาด', count: mp.total - mp.done },
      { id: 'done', label: 'บริจาคแล้ว', count: mp.done },
    ];
    let items = [];
    if (f === 'artifact') items = m.artifacts.map((n) => ({ n, type: 'artifact' }));
    else if (f === 'mineral') items = m.minerals.map((n) => ({ n, type: 'mineral' }));
    else items = m.artifacts.map((n) => ({ n, type: 'artifact' })).concat(m.minerals.map((n) => ({ n, type: 'mineral' })));
    if (f === 'missing') items = items.filter((x) => !Store.isChecked(L.keyMuseum(x.n)));
    if (f === 'done') items = items.filter((x) => Store.isChecked(L.keyMuseum(x.n)));
    if (q) items = items.filter((x) => x.n.toLowerCase().includes(q));

    const seg = filters.map((x) =>
      '<button type="button" class="seg-btn' + (f === x.id ? ' active' : '') + '" data-museum-filter="' + x.id + '" aria-pressed="' + (f === x.id) + '">' + x.label + ' <small>' + x.count + '</small></button>'
    ).join('');
    const grid = items.length
      ? '<div class="tile-grid">' + items.map((x) => {
          const key = L.keyMuseum(x.n);
          const on = Store.isChecked(key);
          const pic = UI.wimg('museum', x.n, 'wiki-tile', 34);
          return '<button type="button" class="tile' + (on ? ' on' : '') + '" data-check="' + E(key) + '" aria-pressed="' + on + '">' +
            '<span class="box" aria-hidden="true">' + (on ? '✓' : '') + '</span>' +
            (pic || '') +
            '<span class="tile-name">' + E(x.n) + '</span>' +
            (pic ? '' : '<span class="tile-kind">' + (x.type === 'artifact' ? '🏺' : '💎') + '</span>') +
          '</button>';
        }).join('') + '</div>'
      : UI.empty('🔍', 'ไม่พบรายการที่ตรงกับตัวกรอง');

    return '<section class="card summary-card">' +
        '<div class="summary-top"><div><b>พิพิธภัณฑ์ (Museum)</b><div class="muted small">บริจาคของโบราณ ' + mp.aDone + '/' + mp.aTotal + ' · แร่ ' + mp.mDone + '/' + mp.mTotal + '</div></div>' +
        '<span class="big-frac">' + mp.done + '/' + mp.total + '</span></div>' +
        UI.bar((mp.done / mp.total) * 100, 'gold') +
      '</section>' +
      '<div class="seg scroll-x">' + seg + '</div>' +
      '<div class="search-wrap"><input type="search" id="museum-search" class="search-input" placeholder="ค้นหาชื่อ (ภาษาอังกฤษ)…" value="' + E(ui.museumQuery) + '" data-focus-id="museum-search" autocomplete="off"></div>' +
      grid +
      '<p class="fine">ของสะสมทั้งหมด 95 ชิ้น (ของโบราณ 42 + แร่และอัญมณี 53) — ตรงกับช่องบริจาคในพิพิธภัณฑ์</p>';
  }

  // ============================================================
  // Perfection
  // ============================================================
  function perfListHtml(cat) {
    const names = L.perfNameList(cat.source);
    const q = ui.perfMissingOnly ? '' : ui.perfQuery.trim().toLowerCase();
    let list = names;
    if (ui.perfMissingOnly) list = list.filter((n) => !Store.isChecked(L.keyPerf(cat.source, n)));
    if (q) list = list.filter((n) => n.toLowerCase().includes(q));
    const rows = list.length
      ? list.map((n) => {
          const key = L.keyPerf(cat.source, n);
          const on = Store.isChecked(key);
          return '<button type="button" class="check-row' + (on ? ' on' : '') + '" data-check="' + E(key) + '" aria-pressed="' + on + '">' +
            '<span class="box" aria-hidden="true">' + (on ? '✓' : '') + '</span>' + UI.wimg('item', n, 'wiki-item sm', 26) + '<span class="item-name">' + E(n) + '</span></button>';
        }).join('')
      : '<div class="empty small">ไม่พบรายการ</div>';
    const old = L.perfLegacyCount(cat);
    const checked = names.filter((n) => Store.isChecked(L.keyPerf(cat.source, n))).length;
    const legacy = old > checked
      ? '<div class="fine perf-legacy">เคยกรอกไว้ ' + old + ' ชิ้น (ติ๊กแล้ว ' + checked + ') — ยังนับตามเลขเดิมจนกว่าจะติ๊กเกิน ' +
        '<button type="button" class="link-btn" data-perf-legacy="' + E(cat.id) + '">ใช้เฉพาะที่ติ๊ก</button></div>'
      : '';
    return legacy + '<div class="perf-tools">' +
        '<label class="toggle-mini"><input type="checkbox" data-perf-missing' + (ui.perfMissingOnly ? ' checked' : '') + '> ซ่อนที่ทำแล้ว</label>' +
        (ui.perfMissingOnly ? '' : '<input type="search" class="search-input sm" data-perf-query data-focus-id="perf-q" placeholder="ค้นหา…" value="' + E(ui.perfQuery) + '" autocomplete="off">') +
      '</div>' +
      '<div class="scroll-box" data-scroll-id="perf-' + cat.id + '"><div class="check-list dense">' + rows + '</div></div>';
  }

  function perfCard(cat, st) {
    const pct = st ? st.frac * 100 : 0;
    let inner = '';
    if (cat.kind === 'counter') {
      const v = Math.min(cat.count, Store.getCounter(cat.id));
      const unit = cat.id === 'farmer-level' ? 'เลเวล' : cat.id === 'great-friends' ? 'คน' : cat.id === 'monster-slayer-hero' ? 'เป้าหมาย' : cat.id === 'golden-walnuts-found' ? 'ลูก' : cat.id === 'found-all-stardrops' ? 'ผล' : cat.id === 'produce-forage-shipped' ? 'ชนิด' : cat.id === 'obelisks-on-farm' ? 'ต้น' : 'ชิ้น';
      inner = '<div class="counter-row">' +
        '<button type="button" class="step-btn ico-down" data-counter-dec="' + E(cat.id) + '"' + (v <= 0 ? ' disabled' : '') + ' aria-label="ลด">−</button>' +
        '<input type="number" class="counter-input" inputmode="numeric" min="0" max="' + cat.count + '" value="' + v + '" data-counter-input="' + E(cat.id) + '" data-focus-id="ci-' + E(cat.id) + '" aria-label="' + E(cat.name) + '">' +
        '<span class="counter-of">/ ' + cat.count + ' ' + unit + '</span>' +
        '<button type="button" class="step-btn ico-up" data-counter-inc="' + E(cat.id) + '"' + (v >= cat.count ? ' disabled' : '') + ' aria-label="เพิ่ม">+</button>' +
      '</div>';
    } else {
      const open = !!ui.perfOpen[cat.id];
      inner = '<div class="perf-head-row">' +
          '<button type="button" class="link-btn" data-perf-toggle="' + E(cat.id) + '" aria-expanded="' + open + '">' + (open ? 'ซ่อนรายการ ▲' : 'ดูรายการ (' + st.count + ' อย่าง) ▼') + '</button>' +
        '</div>' +
        (open ? perfListHtml(cat) : '');
    }
    return '<div class="card perf-card' + (pct >= 100 ? ' done' : '') + '">' +
      '<div class="perf-top">' +
        '<div class="perf-title"><span class="perf-emoji" aria-hidden="true">' + cat.emoji + '</span><div><b>' + E(cat.nameTh || cat.name) + '</b><div class="muted small">' + E(cat.name) + ' · น้ำหนัก ' + cat.weight + '%</div></div></div>' +
        '<span class="perf-count">' + st.done + '/' + st.count + '</span>' +
      '</div>' +
      UI.bar(pct, pct >= 100 ? 'green' : 'gold') +
      inner +
    '</div>';
  }

  function perfectionHtml() {
    const sum = L.perfectionSummary();
    const cats = SDV.perfection.categories;
    return '<section class="card summary-card">' +
        '<div class="summary-top"><div><b>Perfection ⭐</b><div class="muted small">คิดถ่วงน้ำหนักตามน้ำหนักจริงในเกม (รวม 100%)</div></div>' +
        '<span class="big-frac">' + L.fmtDec(sum.percent, 1) + '%</span></div>' +
        UI.bar(sum.percent, 'gold') +
        '<div class="muted small">น้ำหนักที่ได้ ' + L.fmtDec(sum.weighted, 2) + ' / ' + sum.total + '</div>' +
      '</section>' +
      '<div class="stack">' + cats.map((c) => perfCard(c, sum.per[c.id])).join('') + '</div>' +
      '<p class="fine">รายการแบบนับจำนวน (เช่น Golden Walnut, Stardrop) ให้กรอกตัวเลขเอง · รายการแบบเช็กลิสต์ใช้ติ๊ก ✓ · "ส่งของครบ" คือของ 154 ชิ้นในหน้า Collections ที่ต้องขายผ่านกล่องส่งของอย่างน้อยชิ้นละ 1 ครั้ง</p>';
  }

  // ============================================================
  // NPC gift log
  // ============================================================
  function npcHtml() {
    const date = Store.date;
    const reactions = Store.GIFT_REACTIONS;
    const wd = L.weekdayIndex(date.day);
    const daysToReset = (6 - wd + 7) % 7; // 0 = วันนี้เป็นวันอาทิตย์ (รีเซ็ตแล้ว)
    let totalGifts = 0;
    SDV.npcs.forEach((n) => { totalGifts += Store.giftsFor(n.id).length; });

    const q = ui.npcQuery.trim().toLowerCase();
    let list = SDV.npcs.map((n) => ({ npc: n, days: L.daysUntilBirthday(date, n.birthday), gifts: Store.giftsFor(n.id) }));
    if (q) list = list.filter((x) => x.npc.name.toLowerCase().includes(q) || x.npc.nameTh.toLowerCase().includes(q) || String(x.npc.birthday.day).includes(q));
    if (ui.npcSort === 'soon') list.sort((a, b) => (a.days === 0 ? -1 : b.days === 0 ? 1 : a.days - b.days) || a.npc.name.localeCompare(b.npc.name));
    else if (ui.npcSort === 'name') list.sort((a, b) => a.npc.name.localeCompare(b.npc.name));
    else list.sort((a, b) => a.gifts.length - b.gifts.length || (a.days - b.days));

    const sortBtns = [
      { id: 'soon', label: 'วันเกิดใกล้สุด' },
      { id: 'name', label: 'ชื่อ A–Z' },
      { id: 'gifts', label: 'ยังไม่ให้ของขวัญ' },
    ].map((s) => '<button type="button" class="seg-btn' + (ui.npcSort === s.id ? ' active' : '') + '" data-npc-sort="' + s.id + '" aria-pressed="' + (ui.npcSort === s.id) + '">' + s.label + '</button>').join('');

    const cards = list.map((x) => {
      const n = x.npc;
      const gifts = x.gifts;
      const today = x.days === 0;
      const entries = gifts.map((g, i) => {
        const r = reactions.find((rr) => rr.id === g.reaction) || reactions[2];
        return '<span class="gift-entry ' + r.cls + '">' + r.emoji + ' ' + r.label + ' <small>วันที่ ' + g.day + '</small>' +
          '<button type="button" class="gift-x" data-gift-remove="' + E(n.id) + '" data-gift-index="' + i + '" aria-label="ลบรายการนี้">×</button></span>';
      }).join('');
      const canAdd = gifts.length < 2;
      const reactionBtns = canAdd
        ? reactions.map((r) => '<button type="button" class="gift-btn ' + r.cls + '" data-gift-add="' + E(n.id) + '" data-reaction="' + r.id + '" title="บันทึกของขวัญที่ให้: ' + r.label + '">' + r.emoji + ' ' + r.label + '</button>').join('')
        : '<span class="muted small">ให้ครบ 2 ชิ้นในสัปดาห์นี้แล้ว — รีเซ็ตอัตโนมัติวันอาทิตย์</span>';
      return '<div class="card npc-card' + (today ? ' today' : '') + '">' +
        '<div class="npc-head">' +
          '<div class="npc-who">' + UI.wimg('npc', n.id, 'wiki-npc', 64) +
            '<div><b>' + E(n.name) + '</b> <span class="muted">' + E(n.nameTh) + '</span>' +
            '<div class="muted small">' + E(n.occupation || '') + (n.marriageable ? ' · 💍 สมรสได้' : '') + '</div></div>' +
          '</div>' +
          '<div class="npc-bday' + (today ? ' today' : '') + '">🎂 ' + E(L.birthdayText(n.birthday)) + '<span>' + E(L.countdownText(x.days)) + '</span></div>' +
        '</div>' +
        '<div class="chips">' + (n.loves || []).map((g) => '<span class="chip love-chip">❤️ ' + E(g) + '</span>').join('') + '</div>' +
        '<div class="gift-log">' +
          '<div class="gift-log-head"><span>ของขวัญสัปดาห์นี้</span><span class="muted small">' + gifts.length + '/2 ชิ้น</span></div>' +
          (entries ? '<div class="gift-entries">' + entries + '</div>' : '') +
          '<div class="gift-btns">' + reactionBtns + '</div>' +
        '</div>' +
      '</div>';
    }).join('');

    return '<section class="card summary-card">' +
        '<div class="summary-top"><div><b>เพื่อนและของขวัญ</b><div class="muted small">กดปุ่มระดับปฏิกิริยาของของขวัญที่ให้ไป · ได้คนละ 2 ชิ้น/สัปดาห์ · ' +
          (daysToReset === 0 ? 'วันนี้วันอาทิตย์ สัปดาห์ใหม่เริ่มแล้ว' : 'รีเซ็ตอัตโนมัติในอีก ' + daysToReset + ' วัน (วันอาทิตย์)') + '</div></div>' +
        '<span class="big-frac">' + totalGifts + '</span></div>' +
        '<div class="muted small">ชิ้นที่จดไว้ในสัปดาห์นี้ทั้งหมด (จาก ' + SDV.npcs.length + ' คน)</div>' +
      '</section>' +
      '<div class="search-wrap"><input type="search" id="npc-search" class="search-input" placeholder="ค้นหาชื่อ NPC (ไทย/อังกฤษ)…" value="' + E(ui.npcQuery) + '" data-focus-id="npc-search" autocomplete="off"></div>' +
      '<div class="seg scroll-x">' + sortBtns + '</div>' +
      (list.length ? '<div class="stack">' + cards + '</div>' : UI.empty('🔍', 'ไม่พบ NPC ที่ค้นหา')) +
      '<p class="fine">ของที่ชอบที่สุด (Loved) ให้คะแนนมิตรภาพ +80 ต่อชิ้น (วันเกิด ×3) · การ์ดจะเรียงตามวันเกิดที่จะถึงก่อน</p>';
  }

  // ============================================================
  function paint() {
    if (!root) return;
    const subnav = '<div class="subnav scroll-x" role="tablist">' + SUBS.map((s) =>
      '<button type="button" class="subnav-btn' + (sub === s.id ? ' active' : '') + '" data-sub="' + s.id + '" aria-pressed="' + (sub === s.id) + '">' + UI.ico(s.ic, 'subnav-ic') + '<span>' + s.label + '</span></button>'
    ).join('') + '</div>';
    let body = '';
    if (sub === 'bundles') body = bundlesHtml();
    else if (sub === 'museum') body = museumHtml();
    else if (sub === 'perfection') body = perfectionHtml();
    else body = npcHtml();
    root.innerHTML = subnav + '<div class="subbody">' + body + '</div>';
    bind();
  }

  function bind() {
    root.querySelectorAll('[data-sub]').forEach((b) => b.addEventListener('click', () => App.go('checklists', b.dataset.sub)));
    root.querySelectorAll('[data-check]').forEach((b) => b.addEventListener('click', () => Store.toggle(b.dataset.check)));

    // bundles
    const hideDone = root.querySelector('#hide-done-bundles');
    if (hideDone) hideDone.addEventListener('change', () => Store.setPref('hideDoneBundles', hideDone.checked));

    // museum
    root.querySelectorAll('[data-museum-filter]').forEach((b) => b.addEventListener('click', () => { ui.museumFilter = b.dataset.museumFilter; paint(); }));
    const ms = root.querySelector('#museum-search');
    if (ms) ms.addEventListener('input', () => { ui.museumQuery = ms.value; paint(); refocus('#museum-search'); });

    // perfection
    root.querySelectorAll('[data-perf-toggle]').forEach((b) => b.addEventListener('click', () => {
      const id = b.dataset.perfToggle;
      ui.perfOpen[id] = !ui.perfOpen[id];
      paint();
    }));
    root.querySelectorAll('[data-perf-legacy]').forEach((b) => b.addEventListener('click', () => Store.setCounter(b.dataset.perfLegacy, 0)));
    root.querySelectorAll('[data-perf-missing]').forEach((el) => el.addEventListener('change', () => { ui.perfMissingOnly = el.checked; paint(); }));
    root.querySelectorAll('[data-perf-query]').forEach((el) => el.addEventListener('input', () => { ui.perfQuery = el.value; paint(); refocus('[data-perf-query]'); }));
    root.querySelectorAll('[data-counter-dec],[data-counter-inc]').forEach((b) => b.addEventListener('click', () => {
      const id = b.dataset.counterDec || b.dataset.counterInc;
      const cat = SDV.perfection.categories.find((c) => c.id === id);
      if (!cat) return;
      const delta = b.dataset.counterInc ? 1 : -1;
      Store.setCounter(id, Store.getCounter(id) + delta, cat.count);
    }));
    root.querySelectorAll('[data-counter-input]').forEach((inp) => {
      inp.addEventListener('change', () => {
        const cat = SDV.perfection.categories.find((c) => c.id === inp.dataset.counterInput);
        if (cat) Store.setCounter(cat.id, inp.value, cat.count);
      });
    });

    // npc
    root.querySelectorAll('[data-npc-sort]').forEach((b) => b.addEventListener('click', () => { ui.npcSort = b.dataset.npcSort; paint(); }));
    const ns = root.querySelector('#npc-search');
    if (ns) ns.addEventListener('input', () => { ui.npcQuery = ns.value; paint(); refocus('#npc-search'); });
    root.querySelectorAll('[data-gift-add]').forEach((b) => b.addEventListener('click', () => {
      const ok = Store.addGift(b.dataset.giftAdd, b.dataset.reaction);
      if (!ok) UI.toast('สัปดาห์นี้ให้ของขวัญครบ 2 ชิ้นแล้ว — รีเซ็ตวันอาทิตย์');
    }));
    root.querySelectorAll('[data-gift-remove]').forEach((b) => b.addEventListener('click', () => {
      Store.removeGift(b.dataset.giftRemove, parseInt(b.dataset.giftIndex, 10));
    }));
  }

  window.Views = window.Views || {};
  window.Views.checklists = {
    render(el, subRoute) {
      root = el;
      sub = SUBS.some((s) => s.id === subRoute) ? subRoute : 'bundles';
      paint();
    },
  };
})();
