/* หน้า "ข้อมูล" — ฐานข้อมูลปลา / NPC / ตั้งค่า+สำรองข้อมูล */
(function () {
  'use strict';
  const L = window.Logic;
  const E = L.esc;
  let root = null;
  let sub = 'fish';

  const SUBS = [
    { id: 'fish', label: 'ปลาทั้งหมด', ic: 'fish' },
    { id: 'npc', label: 'ชาวเมือง', ic: 'heart' },
    { id: 'guide', label: 'ใช้ทำอะไร', emoji: '🧰' },
    { id: 'shops', label: 'ร้านค้า', emoji: '🏪' },
    { id: 'cloud', label: 'เซฟ', emoji: '☁️' },
    { id: 'settings', label: 'ตั้งค่า', emoji: '⚙️' },
  ];
  const ui = { fishSeason: '', fishWeather: 'any', fishMissing: false, fishQuery: '', npcQuery: '' };

  function weatherIcon(w) {
    if (w === 'sunny') return '☀️';
    if (w === 'rainy') return '🌧️';
    return '🌤️';
  }

  // ============================================================
  // Fish database
  // ============================================================
  function fishHtml() {
    const date = Store.date;
    const season = ui.fishSeason || date.season;
    const q = ui.fishQuery.trim().toLowerCase();
    let list = SDV.fish.filter((f) => {
      if (season !== 'all' && !f.seasons.includes(season)) return false;
      if (ui.fishWeather === 'sunny' && f.weather === 'rainy') return false;
      if (ui.fishWeather === 'rainy' && f.weather === 'sunny') return false;
      if (q && !f.name.toLowerCase().includes(q) && !(f.location + ' ' + L.fishPlace(f)).toLowerCase().includes(q)) return false;
      return true;
    });
    const totalCaught = SDV.fish.filter((f) => Store.isChecked(L.keyPerf('fish', f.name))).length;
    const caughtInList = list.filter((f) => Store.isChecked(L.keyPerf('fish', f.name))).length;
    if (ui.fishMissing) list = list.filter((f) => !Store.isChecked(L.keyPerf('fish', f.name)));

    const seasonBtns = [{ id: 'all', label: 'ทุกฤดู' }].concat(L.SEASONS.map((s) => ({ id: s.id, label: s.emoji + ' ' + s.name }))).map((s) =>
      '<button type="button" class="seg-btn' + (season === s.id ? ' active' : '') + '" data-fish-season="' + s.id + '" aria-pressed="' + (season === s.id) + '">' + s.label + '</button>'
    ).join('');
    const weatherBtns = [
      { id: 'any', label: 'ทุกอากาศ' }, { id: 'sunny', label: '☀️ แดดออก' }, { id: 'rainy', label: '🌧️ ฝนตก' },
    ].map((s) => '<button type="button" class="seg-btn' + (ui.fishWeather === s.id ? ' active' : '') + '" data-fish-weather="' + s.id + '" aria-pressed="' + (ui.fishWeather === s.id) + '">' + s.label + '</button>').join('');

    const rows = list.map((f) => {
      const key = L.keyPerf('fish', f.name);
      const caught = Store.isChecked(key);
      const tags = [];
      if (f.category === 'legendary') tags.push('<span class="tag legendary">⭐ Legendary</span>');
      if (f.catchType === 'crab-pot') tags.push('<span class="tag">🦀 Crab Pot</span>');
      if (f.category === 'night-market') tags.push('<span class="tag">🌙 Night Market</span>');
      if (f.category === 'other') tags.push('<span class="tag">🌿 อื่นๆ</span>');
      return '<div class="row-card fish-row' + (caught ? ' caught' : '') + '">' +
        '<button type="button" class="check-btn' + (caught ? ' on' : '') + '" data-check="' + E(key) + '" aria-pressed="' + caught + '" aria-label="ทำเครื่องหมายว่าจับ ' + E(f.name) + ' แล้ว">' + (caught ? '✓' : '') + '</button>' +
        UI.wimg('fish', f.name, 'wiki-fish', 44) +
        '<div class="row-main">' +
          '<div class="row-title"><b>' + E(f.name) + '</b> ' + tags.join('') + '</div>' +
          '<div class="row-meta">' + weatherIcon(f.weather) + ' ' + E(L.fishWeatherLabel(f)) + ' · ⏱ ' + E(f.time || 'ทั้งวัน') + ' · 💰 ' + L.fmt(f.sellPrice) + 'g' + (f.difficulty != null ? ' · 🎯 ' + f.difficulty : '') + '</div>' +
          '<button type="button" class="row-meta map-link" data-map="' + E(f.name) + '" aria-haspopup="dialog">📍 ' + E(L.fishPlace(f)) + '</button><div class="row-meta">🗓 ' + f.seasons.map((s) => L.seasonInfo(s).emoji).join(' ') + '</div>' +
        '</div>' +
      '</div>';
    }).join('');

    return '<section class="card summary-card">' +
        '<div class="summary-top"><div><b>' + UI.ico('fish') + ' สมุดสะสมปลา</b><div class="muted small">ติ๊ก ✓ เพื่อบันทึกว่าจับแล้ว — ใช้ร่วมกับเป้าหมายรายวันและ Perfection</div></div>' +
        '<span class="big-frac">' + totalCaught + '/' + SDV.fish.length + '</span></div>' +
        UI.bar((totalCaught / SDV.fish.length) * 100, 'blue') +
      '</section>' +
      '<div class="filter-label">ฤดู</div><div class="seg scroll-x">' + seasonBtns + '</div>' +
      '<div class="filter-label">อากาศ</div><div class="seg scroll-x">' + weatherBtns + '</div>' +
      '<div class="search-wrap"><input type="search" id="fish-search" class="search-input" placeholder="ค้นหาชื่อปลา หรือสถานที่…" value="' + E(ui.fishQuery) + '" data-focus-id="fish-search" autocomplete="off"></div>' +
      '<label class="toggle-line standalone"><input type="checkbox" id="fish-missing-only"' + (ui.fishMissing ? ' checked' : '') + '><span>แสดงเฉพาะที่ยังไม่เคยจับ</span></label>' +
      '<div class="crop-summary-line"><b>พบ ' + list.length + ' ชนิด</b> <span class="muted">· จับแล้ว ' + caughtInList + ' ในรายการนี้</span></div>' +
      (list.length ? '<div class="stack">' + rows + '</div>' : UI.empty('🔍', 'ไม่พบปลาที่ตรงกับตัวกรอง'));
  }

  // ============================================================
  // NPC reference
  // ============================================================
  function npcHtml() {
    const date = Store.date;
    const q = ui.npcQuery.trim().toLowerCase();
    const list = SDV.npcs
      .map((n) => ({ npc: n, days: L.daysUntilBirthday(date, n.birthday) }))
      .filter((x) => !q || x.npc.name.toLowerCase().includes(q) || x.npc.nameTh.toLowerCase().includes(q))
      .sort((a, b) => a.npc.name.localeCompare(b.npc.name));
    const cards = list.map((x) => {
      const n = x.npc;
      return '<div class="card npc-ref-card' + (x.days === 0 ? ' today' : '') + '">' +
        '<div class="npc-head"><div class="npc-who">' + UI.wimg('npc', n.id, 'wiki-npc', 64) +
          '<div><b>' + E(n.name) + '</b> <span class="muted">' + E(n.nameTh) + '</span>' +
          '<div class="muted small">' + E(n.occupation || '') + ' · 📍 ' + E(n.address || '-') + (n.marriageable ? ' · 💍' : '') + '</div></div></div>' +
          '<div class="npc-bday' + (x.days === 0 ? ' today' : '') + '">🎂 ' + E(L.birthdayText(n.birthday)) + '<span>' + E(L.countdownText(x.days)) + '</span></div></div>' +
        '<div class="label-sm">❤️ ชอบที่สุด (Loved)</div><div class="chips">' + (n.loves || []).map((g) => '<span class="chip love-chip">' + E(g) + '</span>').join('') + '</div>' +
        '<div class="label-sm">💚 ชอบ (Liked)</div><div class="chips">' + (n.likes || []).map((g) => '<span class="chip">' + E(g) + '</span>').join('') + '</div>' +
        '<button type="button" class="btn ghost use-more" data-npc-card="' + E(n.id) + '" aria-haspopup="dialog">🕒 เวลาไหนอยู่ตรงไหน</button>' +
      '</div>';
    }).join('');
    return '<div class="search-wrap"><input type="search" id="npc-db-search" class="search-input" placeholder="ค้นหาชื่อชาวเมือง…" value="' + E(ui.npcQuery) + '" data-focus-id="npc-db-search" autocomplete="off"></div>' +
      '<div class="crop-summary-line"><b>' + list.length + ' คน</b> <span class="muted">· เรียงตามชื่อ A–Z</span></div>' +
      (list.length ? '<div class="stack">' + cards + '</div>' : UI.empty('🔍', 'ไม่พบชาวเมืองที่ค้นหา'));
  }

  // ============================================================
  // Settings / backup
  // ============================================================
  /** ประวัติเวอร์ชัน (หน้า เกี่ยวกับแอป) — ตัวแรกต้องตรงกับ CACHE_VERSION ใน sw.js (smoke test ตรวจให้) */
  const CHANGES = [
    ['v13', '2026-12-22', ['เลือกแบบฟาร์มไว้ในเซฟได้ แล้วแอปบอกจุดตกปลาในฟาร์ม ปลาที่ตกได้วันนี้ และจุดเด่นของฟาร์ม', 'แนะนำว่าควรสร้างอาคารไหนก่อน และวางตรงไหนของฟาร์มแต่ละแบบ', 'แผนที่ในเกม กด “ดูจุดในแผนที่” ในหน้าของแต่ละอย่าง มีภาพใกล้บอกว่ายืนตรงไหน ไปยังไง และที่นั่นวันนี้ยังมีอะไรที่ขาด', 'หน้ามอนสเตอร์ บอกชั้นที่เจอ ของที่ดรอปพร้อมโอกาส และเป้าล่าของกิลด์', 'เปิดของแต่ละอย่างแล้วเห็นเลยว่าวันนี้หาได้ไหม', 'บอกที่ตกปลาละเอียดขึ้นตามไฟล์เกม']],
    ['v12', '2026-12-22', ['เมนูใหม่ “ของขวัญ” บอกว่าวันนี้ควรให้ใคร อยู่ที่ไหน และชอบอะไร', 'ปุ่มแว่นขยายด้านบน ค้นหาของ คน ร้าน อาคาร ได้ทั้งชื่อไทยและอังกฤษ', 'หน้า “วันนี้” บอกของที่ยังขาดและหาได้วันนี้']],
    ['v11', '2026-12-22', ['หน้าตาใหม่ ใช้กรอบเมนูและพื้นหญ้าจากในเกม เปลี่ยนตามฤดู', 'ฟอนต์พิกเซล Silver']],
    ['v10', '2026-12-21', ['กดชาวเมืองเพื่อดูว่าเวลาไหนอยู่ที่ไหน', 'เติมรูปที่ยังขาด']],
    ['v9', '2026-12-21', ['ราคาของในแต่ละร้านค้า']],
    ['v8', '2026-12-21', ['แก้วันของ Bookseller และเพิ่มอีเวนต์ที่กำลังจะมา']],
    ['v7', '2026-12-21', ['รายการว่าอุปกรณ์ เครื่องมือ และอาคารใช้ทำอะไรได้บ้าง']],
  ];

  function settingsHtml() {
    const counts = 'ชาวเมือง ' + SDV.npcs.length + ' · พืช ' + SDV.crops.length + ' · ปลา ' + SDV.fish.length + ' · บันเดิล ' + SDV.bundles.list.length + ' · อาคาร ' + SDV.buildings.length + ' · ร้านค้า ' + window.Shops.list.length + ' · ของพิพิธภัณฑ์ ' + (SDV.museum.artifacts.length + SDV.museum.minerals.length);
    return '<section class="card summary-card">' +
        '<div class="summary-top"><div><b>💾 สำรองข้อมูล</b><div class="muted small">ข้อมูลความคืบหน้าเก็บในเบราว์เซอร์เครื่องนี้ ถ้าใช้หลายเครื่องให้เปิดหน้า “เซฟ” หรือสำรองเป็นไฟล์ไว้ก็ได้</div></div></div>' +
        '<div class="btn-row">' +
          '<button type="button" class="btn primary" id="export-download">⬇️ ดาวน์โหลดไฟล์สำรอง (.json)</button>' +
          '<button type="button" class="btn" id="export-copy">📋 คัดลอก JSON</button>' +
        '</div>' +
        '<details class="details"><summary>นำเข้าข้อมูลจากไฟล์สำรอง</summary>' +
          '<textarea id="import-text" class="textarea" rows="5" placeholder="วางข้อความ JSON ที่สำรองไว้ตรงนี้…"></textarea>' +
          '<div class="btn-row"><button type="button" class="btn" id="import-btn">นำเข้าข้อมูล</button></div>' +
        '</details>' +
      '</section>' +
      '<section class="card summary-card danger-card">' +
        '<div class="summary-top"><div><b>🧹 ล้างข้อมูลทั้งหมด</b><div class="muted small">ลบเช็กลิสต์ ของขวัญ วันที่ และการตั้งค่าทั้งหมดในเครื่องนี้ — ย้อนกลับไม่ได้ (เซฟบนคลาวด์ยังอยู่)</div></div></div>' +
        '<div class="btn-row"><button type="button" class="btn danger" id="reset-all">ล้างข้อมูลทั้งหมด</button></div>' +
      '</section>' +
      '<section class="card summary-card">' +
        '<div class="summary-top"><div><b>📱 วิธีติดตั้งเป็นแอป (Add to Home Screen)</b></div></div>' +
        '<ul class="help-list">' +
          '<li><b>iPhone / iPad (Safari):</b> เปิดหน้านี้ → ปุ่ม Share (แชร์) → <i>Add to Home Screen</i> → เปิดใช้ได้เหมือนแอปจริง</li>' +
          '<li><b>Android (Chrome):</b> เมนู ⋮ → <i>Add to Home screen / Install app</i></li>' +
          '<li>หลังเปิดครั้งแรก แอปจะแคชข้อมูลไว้ทั้งหมด ใช้งานตอนออฟไลน์ได้ (ต้องเปิดผ่าน https หรือ localhost)</li>' +
          '<li>ข้อมูลผู้เล่นผูกกับเบราว์เซอร์แต่ละเครื่อง — จะใช้หลายเครื่องให้เปิดเซฟเดียวกันที่หน้า “เซฟ” หรือใช้ปุ่มสำรองข้อมูลด้านบน</li>' +
        '</ul>' +
      '</section>' +
      '<section class="card summary-card">' +
        '<div class="summary-top"><div><b>ℹ️ เกี่ยวกับแอป</b></div></div>' +
        '<div class="about-grid">' +
          '<div><span>เวอร์ชันแอป</span><b>' + CHANGES[0][0] + ' · ' + CHANGES[0][1] + '</b></div>' +
          '<div><span>ข้อมูลเกม</span><b>Stardew Valley 1.6.15</b></div>' +
          '<div><span>จำนวนข้อมูล</span><b>' + E(counts) + '</b></div>' +
          '<div><span>แหล่งข้อมูล</span><b>ไฟล์เกม 1.6.15 (ตารางเวลาชาวเมือง จุดหาของ รูปและกรอบเมนู) · stardew-valley-data (MIT) โดย chiefpansancolt (พืช ปลา บันเดิล อาคาร) · Stardew Valley Wiki (ตรวจราคาร้านค้า และรูปบางส่วน)</b></div>' +
        '</div>' +
        '<details class="details"><summary>มีอะไรใหม่ในแต่ละเวอร์ชัน</summary>' + CHANGES.map((c) => '<p class="about-ver"><b>' + c[0] + '</b> <span class="muted small">' + c[1] + '</span></p><ul class="about-new">' + c[2].map((t) => '<li>' + t + '</li>').join('') + '</ul>').join('') + '</details>' +
        '<p class="fine">แอปแฟนเมดสำหรับใช้งานส่วนตัว ไม่ได้เกี่ยวข้องกับ ConcernedApe และไม่ได้ใช้เชิงพาณิชย์ · ชื่อ ภาพ และตัวเลขในเกมเป็นลิขสิทธิ์ของ ConcernedApe</p>' +
        '<p class="fine">ฟอนต์ <b>Silver</b> โดย Poppy Works (poppyworks.itch.io/silver) · สัญญาอนุญาต CC BY 4.0 · ดัดแปลง: ตัดเหลือตัวอักษรที่ใช้ ปรับตำแหน่งวรรณยุกต์ไทย และเพิ่มตัวหนา</p>' +
      '</section>';
  }

  // ============================================================
  function paint() {
    if (!root) return;
    const subnav = '<div class="subnav scroll-x" role="tablist">' + SUBS.map((s) =>
      '<button type="button" class="subnav-btn' + (sub === s.id ? ' active' : '') + '" data-sub="' + s.id + '" aria-pressed="' + (sub === s.id) + '">' + (s.ic ? UI.ico(s.ic, 'subnav-ic') : '<span aria-hidden="true">' + s.emoji + '</span>') + '<span>' + s.label + '</span></button>'
    ).join('') + '</div>';
    let body = '';
    if (sub === 'fish') body = fishHtml();
    else if (sub === 'npc') body = npcHtml();
    else if (sub === 'guide') body = window.Guide.html();
    else if (sub === 'shops') body = window.Shops.html();
    else if (sub === 'cloud') body = window.CloudUI.html();
    else body = settingsHtml();
    root.innerHTML = subnav + '<div class="subbody">' + body + '</div>';
    bind();
  }

  function refocus(selector) {
    const el = root && root.querySelector(selector);
    if (!el) return;
    el.focus({ preventScroll: true });
    const n = el.value.length;
    try { el.setSelectionRange(n, n); } catch (e) { /* noop */ }
  }

  function bind() {
    root.querySelectorAll('[data-sub]').forEach((b) => b.addEventListener('click', () => App.go('db', b.dataset.sub)));
    root.querySelectorAll('[data-check]').forEach((b) => b.addEventListener('click', () => Store.toggle(b.dataset.check)));

    if (sub === 'fish') {
      root.querySelectorAll('[data-fish-season]').forEach((b) => b.addEventListener('click', () => { ui.fishSeason = b.dataset.fishSeason; paint(); }));
      root.querySelectorAll('[data-fish-weather]').forEach((b) => b.addEventListener('click', () => { ui.fishWeather = b.dataset.fishWeather; paint(); }));
      const fs = root.querySelector('#fish-search');
      if (fs) fs.addEventListener('input', () => { ui.fishQuery = fs.value; paint(); refocus('#fish-search'); });
      const fm = root.querySelector('#fish-missing-only');
      if (fm) fm.addEventListener('change', () => { ui.fishMissing = fm.checked; paint(); });
    }
    if (sub === 'npc') {
      const ns = root.querySelector('#npc-db-search');
      if (ns) ns.addEventListener('input', () => { ui.npcQuery = ns.value; paint(); refocus('#npc-db-search'); });
      window.Schedule.bindCards(root);
    }
    if (sub === 'guide') window.Guide.bind(root);
    if (sub === 'shops') window.Shops.bind(root);
    if (sub === 'cloud') window.CloudUI.bind(root);
    if (sub === 'settings') {
      const dl = root.querySelector('#export-download');
      if (dl) dl.addEventListener('click', () => {
        const blob = new Blob([Store.exportJSON()], { type: 'application/json' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'stardew-companion-backup-' + new Date().toISOString().slice(0, 10) + '.json';
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 1500);
        UI.toast('ดาวน์โหลดไฟล์สำรองแล้ว');
      });
      const cp = root.querySelector('#export-copy');
      if (cp) cp.addEventListener('click', () => {
        const text = Store.exportJSON();
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(() => UI.toast('คัดลอก JSON แล้ว'), () => UI.toast('คัดลอกไม่สำเร็จ — ใช้ปุ่มดาวน์โหลดแทน'));
        } else UI.toast('เบราว์เซอร์นี้ไม่รองรับการคัดลอก — ใช้ปุ่มดาวน์โหลดแทน');
      });
      const imp = root.querySelector('#import-btn');
      if (imp) imp.addEventListener('click', () => {
        const ta = root.querySelector('#import-text');
        try {
          Store.importJSON(ta.value);
          UI.toast('นำเข้าข้อมูลสำเร็จ');
        } catch (err) {
          UI.toast(err.message || 'นำเข้าไม่สำเร็จ');
        }
      });
      const rs = root.querySelector('#reset-all');
      if (rs) rs.addEventListener('click', async () => {
        if (window.confirm('ล้างข้อมูลความคืบหน้าทั้งหมด? (เช็กลิสต์ ของขวัญ วันที่ และการตั้งค่า) — ย้อนกลับไม่ได้')) {
          // เลิกผูกกับเซฟก่อน ไม่งั้นข้อมูลว่างจะถูกบันทึกทับบนคลาวด์
          await Cloud.flush();
          await Cloud.close();
          Store.resetAll();
          UI.toast('ล้างข้อมูลทั้งหมดแล้ว');
        }
      });
    }
  }

  window.Views = window.Views || {};
  window.Views.db = {
    render(el, subRoute) {
      root = el;
      sub = SUBS.some((s) => s.id === subRoute) ? subRoute : 'fish';
      paint();
    },
  };
})();
