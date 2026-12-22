/* หน้า "เซฟ" (#/db/cloud), ปุ่มสถานะบนหัวแอป และแถบแจ้งเมื่อเซฟชนกัน */
(function () {
  'use strict';
  const L = window.Logic;
  const E = L.esc;
  const C = window.Cloud;
  const ui = { name: '', code: '', busy: false, asked: false };

  function dateText(d) {
    if (!d) return '';
    const s = L.SEASONS.find((x) => x.id === d.season);
    return 'ปี ' + (Number(d.year) || 1) + ' · ' + (s ? s.name : '') + ' วันที่ ' + (Number(d.day) || 1);
  }
  function timeText(iso) {
    const t = new Date(iso);
    return isNaN(t) ? '' : t.toLocaleString('th-TH', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  }
  function stateText() {
    const a = C.active;
    if (!a) return 'ยังไม่ได้เลือกเซฟ';
    if (C.conflict) return 'ต้องเลือกว่าจะใช้ข้อมูลของเครื่องไหน';
    if (C.status === 'error') return C.message;
    if (C.status === 'saving' || a.dirty) return 'กำลังบันทึก…';
    return 'บันทึกแล้ว ' + timeText(a.syncedAt);
  }
  function conflictHtml() {
    const c = C.conflict;
    if (!c) return '';
    return '<section class="card summary-card cloud-conflict" role="alert">' +
      '<b>⚠️ เซฟ “' + E(c.name) + '” ถูกบันทึกจากอีกเครื่อง</b>' +
      '<p class="muted small">เครื่องนี้ก็มีข้อมูลที่ยังไม่ได้ส่งขึ้น เลือกได้อันเดียว อีกอันจะถูกแทนที่</p>' +
      '<div class="btn-row">' +
        '<button type="button" class="btn" data-cloud-resolve="cloud">ใช้ของบนคลาวด์<br><small>' + E(dateText(c.data && c.data.date)) + '<br>บันทึก ' + E(timeText(c.updated_at)) + '</small></button>' +
        '<button type="button" class="btn" data-cloud-resolve="local">ใช้ของเครื่องนี้<br><small>' + E(dateText(Store.date)) + '</small></button>' +
      '</div></section>';
  }

  function saveHtml(s, dis) {
    const on = C.active && C.active.id === s.id;
    return '<section class="card summary-card cloud-row">' +
      '<b class="cloud-row-name">' + E(s.name) + (on ? ' <span class="chip">ใช้อยู่</span>' : '') + '</b>' +
      '<div class="small">' + E(dateText(on ? Store.date : s.date)) + '</div>' +
      '<div class="muted small">' + E(on ? stateText() : 'บันทึกล่าสุด ' + timeText(s.updated_at)) + '</div>' +
      '<div class="cloud-code">รหัสเซฟ <b>' + E(s.id) + '</b></div>' +
      '<div class="btn-row">' +
        (on ? '' : '<button type="button" class="btn primary" data-cloud-open="' + E(s.id) + '"' + dis + '>เปิดเซฟนี้</button>') +
        '<button type="button" class="btn" data-cloud-link="' + E(s.id) + '">คัดลอกลิงก์</button>' +
        '<button type="button" class="btn" data-cloud-rename="' + E(s.id) + '"' + dis + '>เปลี่ยนชื่อ</button>' +
        '<button type="button" class="btn danger" data-cloud-remove="' + E(s.id) + '"' + dis + '>ลบ</button>' +
      '</div></section>';
  }

  function html() {
    if (!C.enabled) return '<div class="stack">' + window.Farm.cardHtml() + UI.empty('☁️', 'เซฟบนคลาวด์ใช้ได้เมื่อเปิดผ่านเว็บเท่านั้น') + '</div>';
    const dis = ui.busy ? ' disabled' : '';
    const err = C.status === 'error'
      ? '<p class="cloud-err">' + E(C.message) + ' <button type="button" class="btn" id="cloud-retry"' + dis + '>ลองใหม่</button></p>' : '';
    const list = C.saves.map((s) => saveHtml(s, dis)).join('');
    return '<div class="stack">' + err + window.Farm.cardHtml() +
      (C.active ? '' : '<p class="muted small">ยังไม่ได้เลือกเซฟ สร้างหรือเปิดเซฟก่อน แล้วแอปจะจำวันที่ในเกม เช็กลิสต์ ของขวัญ และการตั้งค่าให้อัตโนมัติ</p>') + list +
      '<section class="card summary-card"><b>เพิ่มเซฟ</b>' +
        '<input type="text" id="cloud-name" class="search-input cloud-name" maxlength="40" placeholder="ชื่อเซฟ เช่น ชื่อฟาร์ม" aria-label="ชื่อเซฟใหม่" value="' + E(ui.name) + '" data-focus-id="cloud-name" autocomplete="off">' +
        '<div class="btn-row"><button type="button" class="btn primary" data-cloud-create="copy"' + dis + '>จากข้อมูลในเครื่องตอนนี้</button>' +
        '<button type="button" class="btn" data-cloud-create="blank"' + dis + '>เริ่มใหม่ (ว่าง)</button></div></section>' +
      '<section class="card summary-card"><b>เปิดเซฟจากเครื่องอื่น</b>' +
        '<input type="text" id="cloud-code" class="search-input cloud-name" placeholder="รหัส 4 ตัว หรือวางลิงก์" aria-label="รหัสเซฟ" value="' + E(ui.code) + '" data-focus-id="cloud-code" autocomplete="off" autocapitalize="characters" spellcheck="false">' +
        '<div class="btn-row"><button type="button" class="btn primary" id="cloud-open-code"' + dis + '>เปิดเซฟ</button></div>' +
        '<p class="fine">ใส่ครั้งเดียว ครั้งต่อไปกดเปิดจากรายการได้เลย ใครมีรหัสก็เปิดและแก้เซฟนี้ได้ ควรจดรหัสไว้เผื่อล้างเบราว์เซอร์</p></section></div>';
  }

  /** fn คืน false = ผู้ใช้ยกเลิก */
  async function act(fn, done) {
    if (ui.busy) return;
    ui.busy = true;
    refreshUi();
    try {
      if (await fn() !== false && done) UI.toast(done);
    } catch (e) {
      UI.toast(C.message || 'ทำรายการไม่สำเร็จ');
    }
    ui.busy = false;
    refreshUi();
  }
  /** ส่งของค้างก่อน ถ้ายังมีข้อมูลที่จะหายให้ถาม */
  async function safeToReplace() {
    await C.flush();
    return !C.unsaved || window.confirm('ข้อมูลในเครื่องนี้ยังไม่ได้บันทึกอยู่ในเซฟไหน ถ้าทำต่อจะหายไป ทำต่อไหม?\n\n(ถ้าอยากเก็บไว้ กดยกเลิก แล้วสร้างเซฟ “จากข้อมูลในเครื่องตอนนี้” ก่อน)');
  }
  function load() {
    ui.asked = true;
    C.refresh().catch(() => {});
  }

  function openSave(id) {
    return act(async () => {
      if (!await safeToReplace()) return false;
      await C.open(id);
      ui.code = '';
    }, 'เปิดเซฟแล้ว จากนี้บันทึกให้อัตโนมัติ');
  }
  function copyLink(id) {
    const url = C.linkOf(id);
    const manual = () => window.prompt('คัดลอกลิงก์นี้ไปเปิดที่เครื่องอื่น', url);
    if (navigator.clipboard) navigator.clipboard.writeText(url).then(() => UI.toast('คัดลอกลิงก์แล้ว เปิดที่เครื่องอื่นได้เลย'), manual);
    else manual();
  }

  function bind(root) {
    window.Farm.bindCard(root);
    if (C.enabled && C.saves.length && !ui.asked) load();
    const on = (sel, fn) => root.querySelectorAll(sel).forEach((b) => b.addEventListener('click', () => fn(b)));
    const nameOf = (id) => (C.saves.find((s) => s.id === id) || {}).name || '';
    on('#cloud-retry', () => act(async () => { await C.refresh(); await C.sync(); }));
    on('[data-cloud-open]', (b) => openSave(b.dataset.cloudOpen));
    on('[data-cloud-link]', (b) => copyLink(b.dataset.cloudLink));
    on('#cloud-open-code', () => {
      const id = C.parseCode(ui.code);
      if (id) openSave(id);
      else UI.toast('รหัสเซฟต้องมี 4 ตัว');
    });
    on('[data-cloud-create]', (b) => act(async () => {
      const blank = b.dataset.cloudCreate === 'blank';
      if (blank) { if (!await safeToReplace()) return false; } else await C.flush();
      await C.create(ui.name, blank);
      ui.name = '';
      if (!window.Farm.current()) window.Farm.pick();
    }, 'สร้างเซฟแล้ว จากนี้บันทึกให้อัตโนมัติ'));
    on('[data-cloud-rename]', (b) => {
      const id = b.dataset.cloudRename;
      const n = window.prompt('ชื่อเซฟ', nameOf(id));
      if (n && n.trim()) act(() => C.rename(id, n), 'เปลี่ยนชื่อแล้ว');
    });
    on('[data-cloud-remove]', (b) => {
      const id = b.dataset.cloudRemove;
      if (window.confirm('ลบเซฟ “' + nameOf(id) + '” ออกจากคลาวด์? ย้อนกลับไม่ได้')) act(() => C.remove(id), 'ลบเซฟแล้ว');
    });
    const name = root.querySelector('#cloud-name');
    if (name) name.addEventListener('input', () => { ui.name = name.value; });
    const code = root.querySelector('#cloud-code');
    if (code) code.addEventListener('input', () => { ui.code = code.value; });
  }

  // ---------- หัวแอป ----------
  const chip = document.getElementById('cloud-chip');
  const banner = document.getElementById('cloud-banner');
  let shown = '';
  function refreshUi() {
    const a = C.active;
    const bad = !!a && !!(C.conflict || C.status === 'error');
    const mark = !a || bad ? '' : a.dirty || C.status === 'saving' ? '…' : '✓';
    chip.hidden = !C.enabled;
    chip.classList.toggle('bad', bad);
    chip.innerHTML = '<span aria-hidden="true">' + (bad ? '⚠️' : '☁️') + '</span><span class="cloud-chip-name">' + E(a ? a.name : 'เซฟ') + '</span><span aria-hidden="true">' + mark + '</span>';
    chip.setAttribute('aria-label', 'เซฟ ' + (a ? a.name + ': ' : '') + stateText());
    chip.title = stateText();
    const h = conflictHtml();
    if (h !== shown) { banner.innerHTML = h; shown = h; }
    if (window.App && location.hash === '#/db/cloud') App.rerender();
  }
  chip.addEventListener('click', () => {
    ui.asked = false; // รายการอาจเปลี่ยนจากอีกเครื่อง
    App.go('db', 'cloud');
  });
  banner.addEventListener('click', (e) => {
    const b = e.target.closest('[data-cloud-resolve]');
    if (b) act(() => C.resolve(b.dataset.cloudResolve), 'เรียบร้อย');
  });
  C.on(refreshUi);
  refreshUi();

  // ลิงก์เซฟ #/db/cloud/<รหัส>
  function openFromLink() {
    const m = /^#\/db\/cloud\/(.+)$/.exec(location.hash);
    if (!m || !C.enabled) return;
    history.replaceState(null, '', '#/db/cloud');
    const id = C.parseCode(m[1]);
    if (!id) UI.toast('ลิงก์เซฟไม่ถูกต้อง');
    else if (!C.active || C.active.id !== id) openSave(id);
  }
  window.addEventListener('hashchange', openFromLink);

  window.CloudUI = { html, bind, openFromLink };
})();
