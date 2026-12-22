/* หน้า "ก่อสร้าง" — Material & Upgrade Calculator */
(function () {
  'use strict';
  const L = window.Logic;
  const E = L.esc;
  let root = null;

  const MATERIAL_EMOJI = {
    Wood: '🪵', Stone: '🪨', Hardwood: '🌳', Clay: '🧱', 'Copper Bar': '🟠', 'Iron Bar': '⚙️', 'Gold Bar': '🟡', 'Iridium Bar': '🟣',
    Cloth: '🧵', Seaweed: '🌿', 'Green Algae': '🟢', Quartz: '💎', 'Refined Quartz': '🔮', 'Earth Crystal': '💠',
    'Fire Quartz': '❤️‍🔥', 'Frozen Tear': '🧊', 'Solar Essence': '☀️', 'Void Essence': '🌑', 'Battery Pack': '🔋', 'Slime': '🟢',
    'Bat Wing': '🦇', 'Bone Fragment': '🦴', 'Amethyst': '🟣', 'Aquamarine': '🔷', 'Diamond': '💎', 'Emerald': '🟢', 'Ruby': '🔴', 'Topaz': '🟠',
    Starfruit: '⭐', Fiber: '🌾', Clam: '🐚', Coral: '🪸', 'Coconut': '🥥', 'Cactus Fruit': '🌵', 'Dragon Tooth': '🦷', Banana: '🍌',
    'Sea Urchin': '🍥', 'Crystal Fruit': '❄️', 'Frozen Geode': '🪨',
  };
  const CATS = [
    { id: 'farm', title: '🏡 อาคารในฟาร์ม', sub: 'สร้างที่ร้าน Robin — ซื้อวัสดุเพิ่มได้จากร้าน Carpenter', emojiFallback: '🏠' },
    { id: 'house', title: '🏠 อัปเกรดบ้าน', sub: 'อัปเกรดต่อเนื่องตามลำดับ', emojiFallback: '🏡' },
    { id: 'special', title: '✨ สิ่งก่อสร้างพิเศษ', sub: 'เสาเวทมนตร์ / นาฬิกาทองคำ / ของแต่งฟาร์ม', emojiFallback: '✨' },
  ];

  function getSel() {
    const s = Store.getPref('builder', {});
    return s && typeof s === 'object' ? s : {};
  }

  function totals(sel) {
    let gold = 0, days = 0, count = 0;
    const mats = {};
    SDV.buildings.forEach((b) => {
      const q = Number(sel[b.id]) || 0;
      if (q <= 0) return;
      count += q;
      gold += (b.cost || 0) * q;
      days += (b.buildDays || 0) * q;
      (b.materials || []).forEach((m) => { mats[m.item] = (mats[m.item] || 0) + m.quantity * q; });
    });
    const matList = Object.keys(mats).map((k) => ({ item: k, quantity: mats[k] })).sort((a, b) => b.quantity - a.quantity);
    return { gold, days, count, mats: matList };
  }

  function paint() {
    if (!root) return;
    const sel = getSel();
    const t = totals(sel);

    const summary = '<section class="card summary-card build-summary">' +
      '<div class="summary-top"><div><b>🧰 สรุปวัสดุที่ต้องเตรียม</b><div class="muted small">' +
        (t.count ? 'เลือกไว้ ' + t.count + ' รายการ · รวมเวลาก่อสร้าง ' + L.fmt(t.days) + ' วัน (ช่างทำทีละอย่าง)' : 'กดปุ่ม + ที่สิ่งก่อสร้างด้านล่างเพื่อเลือก') +
      '</div></div>' +
      (t.count ? '<button type="button" class="link-btn" id="build-clear">ล้างทั้งหมด</button>' : '') +
      '</div>' +
      (t.count
        ? '<div class="build-totals">' +
            '<div class="build-total gold"><span>💰 เงินรวม</span><b>' + L.fmt(t.gold) + 'g</b></div>' +
            '<div class="build-total"><span>🪵 วัสดุรวม</span><b>' + t.mats.length + ' ชนิด</b></div>' +
          '</div>' +
          '<div class="mat-grid">' +
            (t.mats.length
              ? t.mats.map((m) => '<div class="mat-tile">' + (UI.wimg('item', m.item, 'wiki-mat', 24) || '<span class="mat-emoji" aria-hidden="true">' + (MATERIAL_EMOJI[m.item] || '📦') + '</span>') + '<span class="mat-name">' + E(m.item) + '</span><b class="mat-qty">×' + L.fmt(m.quantity) + '</b></div>').join('')
              : '<div class="muted small">รายการนี้ใช้แค่เงิน ไม่ต้องใช้วัสดุ</div>') +
          '</div>'
        : '') +
    '</section>';

    let body = '';
    CATS.forEach((cat) => {
      const list = SDV.buildings.filter((b) => b.category === cat.id);
      if (!list.length) return;
      body += '<section class="section">' +
        '<div class="section-head"><h2>' + cat.title + '</h2></div>' +
        '<p class="fine tight">' + E(cat.sub) + '</p>' +
        '<div class="stack">' + list.map((b) => buildingCard(b, Number(sel[b.id]) || 0)).join('') + '</div>' +
      '</section>';
    });

    root.innerHTML = summary + window.Farm.planCard() + body +
      '<p class="fine">ตัวเลขราคา/วัสดุอิงจากข้อมูลเกม 1.6 · บ้านอัปเกรดต้องทำตามลำดับ (1 → 2 → 3) · ถ้าอัปเกรดอาคารเดิม (เช่น Coop → Big Coop) ไม่ต้องนับวัสดุของหลังเดิมซ้ำ — ให้เลือกเฉพาะหลังที่ยังไม่มี</p>';
    bind();
  }

  function buildingCard(b, qty) {
    const mats = (b.materials || []).length
      ? (b.materials || []).map((m) => '<span class="chip mat-chip">' + (UI.wimg('item', m.item, 'wiki-chip', 20) || (MATERIAL_EMOJI[m.item] || '📦')) + ' ' + E(m.item) + ' ×' + L.fmt(m.quantity) + '</span>').join('')
      : '<span class="muted small">ไม่ใช้วัสดุ</span>';
    return '<div class="card build-card' + (qty > 0 ? ' picked' : '') + '">' +
      UI.wimg('building', b.id, 'wiki-bldg', 64) +
      '<div class="build-info">' +
        '<div class="build-title"><b>' + E(b.nameTh || b.name) + '</b>' + (b.nameTh && b.nameTh !== b.name ? ' <span class="muted small">' + E(b.name) + '</span>' : '') + '</div>' +
        (b.note ? '<div class="muted small">' + E(b.note) + '</div>' : '') +
        '<div class="build-costs"><span class="chip gold-chip">💰 ' + L.fmt(b.cost) + 'g</span>' + (b.buildDays ? '<span class="chip">🔨 ' + b.buildDays + ' วัน</span>' : '') + mats + '</div>' +
      '</div>' +
      '<div class="stepper qty-stepper" role="group" aria-label="จำนวน ' + E(b.name) + '">' +
        '<button type="button" class="step-btn ico-down" data-b-id="' + E(b.id) + '" data-b-delta="-1"' + (qty <= 0 ? ' disabled' : '') + ' aria-label="ลดจำนวน">−</button>' +
        '<span class="qty-val' + (qty > 0 ? ' on' : '') + '">' + qty + '</span>' +
        '<button type="button" class="step-btn ico-up" data-b-id="' + E(b.id) + '" data-b-delta="1" aria-label="เพิ่มจำนวน">+</button>' +
      '</div>' +
      Guide.buildingHtml(b.id) +
    '</div>';
  }

  function bind() {
    Guide.bindCards(root);
    window.Farm.bindPlan(root);
    root.querySelectorAll('[data-b-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const sel = Object.assign({}, getSel());
        const id = btn.dataset.bId;
        const next = Math.max(0, Math.min(20, (Number(sel[id]) || 0) + parseInt(btn.dataset.bDelta, 10)));
        if (next > 0) sel[id] = next; else delete sel[id];
        Store.setPref('builder', sel);
      });
    });
    const clear = root.querySelector('#build-clear');
    if (clear) clear.addEventListener('click', () => Store.setPref('builder', {}));
  }

  window.Views = window.Views || {};
  window.Views.builder = {
    render(el) { root = el; paint(); },
  };
})();
