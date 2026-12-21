/* หน้า "ของขวัญ" — วันนี้ควรให้ใคร อยู่ที่ไหน ชอบอะไร และจดของที่ให้แล้ว */
(function () {
  'use strict';
  const L = window.Logic;
  const E = L.esc;
  let root = null;
  const ui = { all: false, query: '', logging: '', limit: 8 };
  const LOCKED = { krobus: 'ต้องมี Rusty Key ก่อน', dwarf: 'ต้องอ่านภาษาคนแคระได้ก่อน', leo: 'ต้องไปเกาะ Ginger ได้ก่อน', sandy: 'ต้องซ่อมรถบัสก่อน' };
  const BLOCKED = { today: 'วันนี้ให้แล้ว ให้ได้วันละ 1 ชิ้น', full: 'ครบ 2 ชิ้นในสัปดาห์นี้แล้ว', away: 'ยังไม่อยู่ในเมือง กลับมาตอนปีที่ 2' };

  function card(x) {
    const n = x.npc;
    const today = x.days === 0;
    const gifts = Store.giftsFor(n.id);
    const place = window.Schedule.brief(n.id, Store.date);
    const loves = n.loves || [];
    const entries = gifts.map((g, i) => {
      const r = Store.GIFT_REACTIONS.find((y) => y.id === g.reaction) || Store.GIFT_REACTIONS[2];
      return '<span class="gift-entry ' + r.cls + '">' + r.emoji + ' ' + r.label + ' <small>วันที่ ' + g.day + '</small>' +
        '<button type="button" class="gift-x" data-gift-remove="' + E(n.id) + '" data-gift-index="' + i + '" aria-label="ลบรายการนี้">×</button></span>';
    }).join('');
    let action;
    if (x.status !== 'open') action = '<p class="fine tight">' + BLOCKED[x.status] + '</p>';
    else if (ui.logging === n.id) {
      action = '<p class="label-sm">เขาตอบว่าอย่างไร</p><div class="gift-btns">' + Store.GIFT_REACTIONS.map((r) =>
        '<button type="button" class="gift-btn ' + r.cls + '" data-gift-add="' + E(n.id) + '" data-reaction="' + r.id + '">' + r.emoji + ' ' + r.label + '</button>').join('') + '</div>';
    } else action = '<button type="button" class="btn ghost gift-log-btn" data-gift-log="' + E(n.id) + '">' + UI.ico('gift') + ' ให้แล้ว</button>';

    return '<div class="card npc-card' + (today ? ' today' : '') + '" data-npc="' + E(n.id) + '">' +
      '<div class="npc-head"><div class="npc-who">' + UI.wimg('npc', n.id, 'wiki-npc', 64) +
        '<div><b>' + E(n.name) + '</b> <span class="muted">' + E(n.nameTh) + '</span>' +
        '<div class="muted small">สัปดาห์นี้ ' + gifts.length + '/2 ชิ้น' + (LOCKED[n.id] ? ' · ' + LOCKED[n.id] : '') + '</div></div></div>' +
        (x.days <= 7 ? '<div class="npc-bday' + (today ? ' today' : '') + '">🎂 ' + (today ? 'วันนี้!' : E(L.countdownText(x.days))) + '<span>' + E(L.birthdayText(n.birthday)) + '</span></div>' : '') +
      '</div>' +
      (x.status !== 'away' && place.text
        ? '<button type="button" class="gift-where" data-npc-card="' + E(n.id) + '" aria-haspopup="dialog"><span aria-hidden="true">📍</span><span>' + E(place.text) +
          (place.vary ? ' <span class="muted">(เปลี่ยนได้ตามเงื่อนไข)</span>' : '') + '</span><span class="gift-more">ดูเวลา</span></button>' : '') +
      '<div class="chips">' + loves.slice(0, 5).map((g) => '<button type="button" class="chip love-chip" data-item="' + E(g) + '" aria-haspopup="dialog">' + (UI.wimg('item', g, 'wiki-chip', 20) || '❤️ ') + E(g) + '</button>').join('') +
        (loves.length > 5 ? '<button type="button" class="chip" data-loves="' + E(n.id) + '">อีก ' + (loves.length - 5) + ' อย่าง</button>' : '') + '</div>' +
      (entries ? '<div class="gift-entries gift-given">' + entries + '</div>' : '') + action +
    '</div>';
  }

  function paint() {
    const date = Store.date;
    const reset = (6 - L.weekdayIndex(date.day) + 7) % 7 || 7;
    const people = SDV.npcs.map((npc) => ({ npc, days: L.daysUntilBirthday(date, npc.birthday), status: L.giftStatus(npc, date), count: Store.giftsFor(npc.id).length }));
    const open = people.filter((x) => x.status === 'open');
    const q = ui.query.trim().toLowerCase();
    const list = (ui.all || q ? people : open).filter((x) => !q || (x.npc.name + ' ' + x.npc.nameTh).toLowerCase().includes(q));
    // วันเกิดวันนี้และใน 7 วันก่อน แล้วค่อยคนที่ยังได้น้อย คนที่ต้องปลดล็อกไว้ท้าย
    const rank = (x) => (x.status === 'away' ? 200 : LOCKED[x.npc.id] ? 150 + x.count : x.days <= 7 ? x.days : 100 + x.count);
    list.sort((a, b) => rank(a) - rank(b) || a.npc.name.localeCompare(b.npc.name));
    const shown = q ? list : list.slice(0, ui.limit);
    const seg = [[false, 'ยังให้ได้วันนี้ ' + open.length], [true, 'ทุกคน ' + people.length]].map((s) =>
      '<button type="button" class="seg-btn' + (ui.all === s[0] ? ' active' : '') + '" data-gift-all="' + (s[0] ? 1 : '') + '" aria-pressed="' + (ui.all === s[0]) + '">' + s[1] + '</button>').join('');
    root.innerHTML =
      '<section class="card summary-card"><div class="summary-top"><div><b>' + UI.ico('gift') + ' วันนี้ให้ใครดี</b>' +
        '<div class="muted small">ครบ 2 ชิ้นในสัปดาห์นี้แล้วกี่คน · เริ่มนับใหม่อีก ' + reset + ' วัน (วันอาทิตย์)</div></div>' +
        '<span class="big-frac">' + people.filter((x) => x.count >= 2).length + '/' + people.length + '</span></div></section>' +
      '<div class="search-wrap"><input type="search" id="gift-search" class="search-input" placeholder="ค้นหาชื่อชาวเมือง…" aria-label="ค้นหาชื่อชาวเมือง" value="' + E(ui.query) + '" data-focus-id="gift-search" autocomplete="off"></div>' +
      '<div class="seg scroll-x">' + seg + '</div>' +
      (shown.length ? '<div class="stack">' + shown.map(card).join('') + '</div>' : UI.empty(q ? '🔍' : '🎉', q ? 'ไม่พบชื่อนี้' : 'วันนี้ให้ครบทุกคนที่ให้ได้แล้ว')) +
      (shown.length < list.length ? '<button type="button" class="btn ghost gift-rest" id="gift-rest">ดูอีก ' + (list.length - shown.length) + ' คน</button>' : '') +
      '<p class="fine">ของที่ชอบที่สุดได้มิตรภาพ +80 ต่อชิ้น วันเกิดคูณ 8 และให้เพิ่มได้แม้ครบ 2 ชิ้นแล้ว · สถานที่คิดจากวันที่และอากาศในแถบด้านบน</p>';
    bind();
  }

  function bind() {
    const on = (sel, fn) => root.querySelectorAll(sel).forEach((b) => b.addEventListener('click', () => fn(b.dataset)));
    on('[data-gift-all]', (d) => { ui.all = !!d.giftAll; ui.limit = 8; paint(); });
    on('[data-gift-log]', (d) => {
      ui.logging = d.giftLog;
      paint();
      const b = root.querySelector('[data-gift-add]');
      if (b) b.focus({ preventScroll: true });
    });
    on('[data-gift-add]', (d) => {
      ui.logging = '';
      const n = SDV.npcs.find((x) => x.id === d.giftAdd);
      UI.toast(Store.addGift(d.giftAdd, d.reaction) ? 'จดของขวัญให้ ' + n.name + ' แล้ว' : 'สัปดาห์นี้ให้ครบแล้ว');
    });
    on('[data-gift-remove]', (d) => Store.removeGift(d.giftRemove, +d.giftIndex));
    on('[data-loves]', (d) => window.Search.openLoves(d.loves));
    const rest = root.querySelector('#gift-rest');
    if (rest) rest.addEventListener('click', () => { ui.limit = 99; paint(); });
    const s = root.querySelector('#gift-search');
    s.addEventListener('input', () => {
      ui.query = s.value;
      paint();
      const el = root.querySelector('#gift-search');
      el.focus({ preventScroll: true });
      el.setSelectionRange(el.value.length, el.value.length);
    });
    window.Schedule.bindCards(root);
    window.Search.bindItems(root);
  }

  window.Views = window.Views || {};
  window.Views.gifts = { render(el) { root = el; paint(); } };
})();
