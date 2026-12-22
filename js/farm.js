/* ฟาร์มของเซฟนี้: เลือกแบบครั้งเดียว (อยู่ใน prefs จึงไปกับเซฟ) แล้วดูแผนที่ จุดตกปลา และจุดเด่น */
(function () {
  'use strict';
  const L = window.Logic;
  const E = L.esc;

  const current = () => SDV.farms.find((f) => f.id === Store.getPref('farm')) || null;
  /** ปลาชนิดนี้ตกในฟาร์มของเซฟนี้ได้ไหม */
  const hasFish = (name) => { const f = current(); return !!f && f.fish.includes(name); };
  const thumb = (f, cls) => '<img class="' + cls + ' farm-thumb" src="assets/farm/' + f.id + '.webp" alt="" width="64" height="64" loading="lazy">';
  function mapImg(f, pins) {
    return '<div class="zoom farm-map"><img src="assets/farm/' + f.id + '.webp" alt="แผนที่' + E(f.th) + '" width="480" height="' + f.h + '">' +
      (pins ? f.pins.map((p) => '<i class="farm-pin" style="left:' + p[0] + '%;top:' + p[1] + '%"></i>').join('') : '') + '</div>';
  }
  const fishText = (f) => E(f.how) + (f.pct && f.pct < 100 ? ' โอกาสได้ปลาราว ' + f.pct + '% ที่เหลือเป็นขยะ' : '');

  // ---------- หน้าฟาร์ม ----------
  function farmHtml(f, back) {
    const S = window.Search;
    const today = f.fish.filter((n) => ['now', 'always'].includes(L.availability(n, Store.date).state));
    const chip = (n) => '<button type="button" class="chip" data-dlg-item="' + E(n) + '">' + S.itemImg(n, 'wiki-chip', 20) + E(n) + (Store.isChecked(L.keyPerf('fish', n)) ? ' ✓' : '') + '</button>';
    return '<div class="use-dlg-in">' + S.head(thumb(f, 'use-dlg-img'), f.th, f.en) + S.backBtn(back) + mapImg(f, true) +
      '<h3 class="sch-h">ตกปลา</h3><p class="farm-p">' + fishText(f) + '</p>' +
      (today.length ? '<h3 class="sch-h">วันนี้ตกในฟาร์มได้</h3><div class="chips">' + today.map(chip).join('') + '</div>' : '') +
      '<h3 class="sch-h">จุดเด่นของฟาร์มนี้</h3><ul class="farm-p">' + f.perks.map((p) => '<li>' + E(p) + '</li>').join('') + '</ul>' +
      '<div class="btn-row"><button type="button" class="btn primary" data-farm-plan>ควรสร้างอะไรตรงไหน</button><button type="button" class="btn" data-farm-pick>เปลี่ยนแบบฟาร์ม</button></div></div>';
  }
  function open(back) {
    const f = current();
    if (!f) return pick(back);
    const dlg = window.Guide.openDialog(farmHtml(f, back));
    const self = { label: f.th, go: () => open(back) };
    dlg.querySelectorAll('[data-dlg-item]').forEach((b) => b.addEventListener('click', () => window.Search.openItem(b.dataset.dlgItem, self)));
    dlg.querySelector('[data-farm-plan]').addEventListener('click', () => plan(self));
    dlg.querySelector('[data-farm-pick]').addEventListener('click', () => pick(back));
    if (back) dlg.querySelector('[data-dlg-back]').addEventListener('click', () => back.go());
  }

  // ---------- ควรสร้างอาคารตรงไหน ----------
  const WHY = {
    silo: 'สร้างก่อนเลี้ยงสัตว์ ตัดหญ้าแล้วเก็บเป็น Hay ไว้ใช้หน้าหนาว',
    coop: 'สัตว์ตัวแรกที่คุ้ม ไข่เอาไปทำ Mayonnaise ได้',
    barn: 'เลี้ยงวัว เว้นหญ้าหน้าประตูให้สัตว์เดินกิน',
    stable: 'ได้ม้า วางไว้ใกล้บ้านกับทางออก เดินทางเร็วขึ้นทั้งเกม',
    shed: 'รวมถังหมักและเครื่องจักรไว้ข้างใน ไม่กินที่ปลูก',
    'fish-pond': 'เลี้ยงปลาเอา Roe และของพิเศษ ทำทีหลังได้',
    mill: 'โม่แป้งกับน้ำตาล ไม่รีบก็ข้ามได้',
  };
  function planHtml(f, back) {
    const S = window.Search;
    const p = f.plan;
    const box = (r, cls, txt) => '<i class="plan-box ' + cls + '" style="left:' + r[0] + '%;top:' + r[1] + '%;width:' + r[2] + '%;height:' + r[3] + '%"><b>' + txt + '</b></i>';
    const map = (part, h, boxes) => '<div class="zoom farm-map"><img src="assets/farm/' + f.id + part + '.webp" alt="แผนที่' + E(f.th) + '" width="480" height="' + h + '">' + boxes + '</div>';
    return '<div class="use-dlg-in">' + S.head(thumb(f, 'use-dlg-img'), 'ควรสร้างอะไรตรงไหน', f.th) + S.backBtn(back) +
      '<p class="farm-p">' + E(p.tip) + '</p>' +
      map('-plan', p.h, box(p.house, 'home', 'บ้าน') + p.at.map((a, i) => box(a.slice(1), '', i + 1)).join('')) +
      '<h3 class="sch-h">เรียงตามที่ควรสร้างก่อน</h3><div class="plan-list">' + p.at.map((a, i) => {
        const b = SDV.buildings.find((x) => x.id === a[0]);
        return '<button type="button" class="plan-row" data-plan-b="' + a[0] + '"><b class="plan-n">' + (i + 1) + '</b>' + window.UI.wimg('building', a[0], 'plan-img', 40) +
          '<span><b>' + E(b.nameTh || b.name) + '</b><span class="muted small">' + E(WHY[a[0]]) + '</span></span></button>';
      }).join('') + '</div>' +
      '<p class="farm-p muted small">กรอบบนแผนที่เท่าขนาดอาคารจริง และเป็นช่องที่เกมให้สร้างได้ แต่ต้องเก็บหิน ตอไม้ และต้นไม้ออกก่อน</p>' +
      '<h3 class="sch-h">เก็บตรงนี้ไว้ปลูกพืช</h3>' + map('', f.h, box(p.home, 'home', '') + box(p.field, 'field', p.tiles.join('×'))) +
      '<p class="farm-p muted small">ผืนใหญ่สุดที่เหลือหลังวางอาคารครบ ' + p.tiles.join(' × ') + ' ช่อง กรอบสีฟ้าคือบ้าน</p></div>';
  }
  function plan(back) {
    const f = current();
    const self = { label: 'ควรสร้างอะไรตรงไหน', go: () => plan(back) };
    if (!f) return pick(back, self.go);
    const dlg = window.Guide.openDialog(planHtml(f, back));
    dlg.querySelectorAll('[data-plan-b]').forEach((b) => b.addEventListener('click', () => window.Search.openBuilding(b.dataset.planB, self)));
    if (back) dlg.querySelector('[data-dlg-back]').addEventListener('click', () => back.go());
  }
  /** การ์ดในหน้าก่อสร้าง */
  function planCard() {
    const f = current();
    return '<section class="card summary-card farm-card">' + (f ? thumb(f, '') : '') + '<div class="use-title"><b>ควรสร้างอะไรตรงไหน</b><span class="muted small">' +
      (f ? E(f.th) : 'เลือกแบบฟาร์ม แล้วจะแนะนำจุดสร้างให้') + '</span></div><button type="button" class="btn" data-farm-plan>' + (f ? 'ดูจุด' : 'เลือกแบบ') + '</button></section>';
  }
  const bindPlan = (root) => root.querySelectorAll('[data-farm-plan]').forEach((b) => b.addEventListener('click', () => plan()));

  // ---------- เลือกแบบฟาร์ม ----------
  /** done = ทำอะไรต่อหลังเลือก (ไม่ใส่ = เปิดหน้าฟาร์ม) */
  function pick(back, done) {
    const S = window.Search;
    const cur = current();
    const dlg = window.Guide.openDialog('<div class="use-dlg-in">' + S.head(thumb(cur || SDV.farms[0], 'use-dlg-img'), 'ฟาร์มของคุณเป็นแบบไหน', 'เลือกครั้งเดียว จำไว้ในเซฟ') + S.backBtn(back) +
      '<div class="farm-grid">' + SDV.farms.map((f) => '<button type="button" class="farm-opt' + (f === cur ? ' on' : '') + '" data-farm="' + f.id + '" aria-pressed="' + (f === cur) + '">' + thumb(f, '') + '<b>' + E(f.th) + '</b><span class="muted small">' + E(f.en) + '</span></button>').join('') + '</div></div>');
    dlg.querySelectorAll('[data-farm]').forEach((b) => b.addEventListener('click', () => {
      Store.setPref('farm', b.dataset.farm);
      if (done) done(); else open(back);
    }));
    if (back) dlg.querySelector('[data-dlg-back]').addEventListener('click', () => back.go());
  }

  /** การ์ดในหน้าเซฟ */
  function cardHtml() {
    const f = current();
    return '<section class="card summary-card farm-card">' + (f ? thumb(f, '') : '') + '<div class="use-title"><b>' + (f ? E(f.th) : 'ฟาร์มของเซฟนี้') + '</b><span class="muted small">' +
      (f ? E(f.en) : 'เลือกแบบฟาร์ม แล้วจะบอกจุดตกปลาในฟาร์มให้') + '</span></div>' +
      '<button type="button" class="btn' + (f ? '' : ' primary') + '" data-farm-open>' + (f ? 'ดูฟาร์ม' : 'เลือกแบบ') + '</button></section>';
  }
  const bindCard = (root) => root.querySelectorAll('[data-farm-open]').forEach((b) => b.addEventListener('click', () => open()));

  window.Farm = { plan, planCard, bindPlan, current, hasFish, mapImg, fishText, open, pick, cardHtml, bindCard };
})();
