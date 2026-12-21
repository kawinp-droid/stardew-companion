/* หน้า "ปลูกพืช" — Crop Profit Planner + กำไรปศุสัตว์ (#/crops/animals) */
(function () {
  'use strict';
  const L = window.Logic;
  const E = L.esc;
  let root = null;
  let sub = 'plants';
  const SUBS = [
    { id: 'plants', label: 'พืช', emoji: '🌱' },
    { id: 'animals', label: 'ปศุสัตว์', emoji: '🐄' },
  ];

  const optionsHtml = (list, val) => list.map((o) =>
    '<option value="' + o.id + '"' + (o.id === val ? ' selected' : '') + '>' + E(o.name) + '</option>').join('');
  const profField = (val) =>
    '<label class="field"><span>อาชีพสาย Farming</span><select id="farm-prof" data-focus-id="farm-prof">' + optionsHtml(L.FARM_PROFS, val) + '</select></label>';

  /** 6.25 วัน / ~2.6 ชม. */
  function machineTime(days) {
    return days < 1 ? '~' + L.fmtDec(days * 24, 1) + ' ชม.' : days + ' วัน';
  }

  function cropCard(row, dateAvail, sell) {
    const c = row.crop, p = row.plan;
    if (!p.fits) {
      return '<div class="card crop-card notfit">' +
        '<div class="crop-head"><div class="crop-name">' + UI.wimg('crop', c.name, 'wiki-crop', 44) +
          '<div><b>' + E(c.name) + '</b> <span class="tag">❌ ปลูกไม่ทัน</span></div></div></div>' +
        '<div class="crop-foot">ใช้เวลาโต ' + p.growDays + ' วัน แต่ฤดูนี้เหลือให้ปลูกแค่ ' + dateAvail + ' คืน (ต้องเก็บเกี่ยวภายในวันที่ 28)</div>' +
      '</div>';
    }
    const tags = [];
    if (p.growDays === dateAvail) tags.push('<span class="tag warn">วันสุดท้ายที่ปลูกได้!</span>');
    if (c.regrowDays) tags.push('<span class="tag">♻️ เก็บซ้ำทุก ' + c.regrowDays + ' วัน</span>');
    if (c.trellis) tags.push('<span class="tag">🪜 ต้องมีค้าง</span>');
    if (c.giant) tags.push('<span class="tag">🎃 ปลูกยักษ์ได้</span>');
    if (c.expectedYield > 1 && c.name !== 'Potato') tags.push('<span class="tag">🧺 เก็บได้ครั้งละ ' + (c.harvestMax === c.harvestMin ? c.harvestMax : '~' + L.fmtDec(c.expectedYield, 1)) + ' ชิ้น</span>');
    if (c.name === 'Potato') tags.push('<span class="tag">🧺 เฉลี่ย ~1.2 หัว/รอบ</span>');
    if (!p.hasSeedCost) tags.push('<span class="tag">💡 ไม่รวมค่าเมล็ด</span>');
    const pr = p.process;
    if (pr) tags.push('<span class="tag">🫙 ' + E(pr.product) + '</span>');
    else if (sell !== 'raw') tags.push('<span class="tag">' + (sell === 'best' ? '🧺 ขายสดคุ้มสุด' : 'ทำแบบนี้ไม่ได้ · คิดขายสด') + '</span>');
    const seedTxt = c.seedCost != null ? L.fmt(c.seedCost) + 'g' : '—';
    const perHarvest = p.revenue / p.harvests;
    return '<div class="card crop-card">' +
      '<div class="crop-head">' +
        '<div class="crop-title"><div class="crop-name">' + UI.wimg('crop', c.name, 'wiki-crop', 48) + '<b>' + E(c.name) + '</b></div><div class="crop-tags">' + tags.join('') + '</div></div>' +
        '<div class="crop-profit"><b>+' + L.fmt(p.perDay) + 'g</b><span>/วัน</span></div>' +
      '</div>' +
      '<div class="crop-stats">' +
        '<div><span>โต (วัน)</span><b>' + p.growDays + '</b></div>' +
        '<div><span>เก็บเกี่ยว</span><b>' + p.firstDay + (p.lastDay !== p.firstDay ? '–' + p.lastDay : '') + ' (' + p.harvests + ' รอบ)</b></div>' +
        '<div><span>กำไร/หลุม</span><b>' + L.fmt(p.profit) + 'g</b></div>' +
        '<div><span>เมล็ด</span><b>' + seedTxt + '</b></div>' +
      '</div>' +
      '<div class="crop-foot">' + (pr
          ? E(pr.product) + ' ' + L.fmt(pr.price) + 'g' + (pr.per > 1 ? ' ต่อ ' + pr.per + ' ชิ้น = ชิ้นละ ' + L.fmt(pr.perItem) + 'g' : '') + ' (เครื่องละ ' + machineTime(pr.days) + ')'
          : 'ขาย ' + L.fmt(c.sellPrice) + 'g') + ' × ' + (c.expectedYield === 1 ? '1' : '~' + L.fmtDec(c.expectedYield, c.expectedYield % 1 ? 1 : 0)) + ' ชิ้น · ≈' + L.fmt(perHarvest) + 'g/รอบ × ' + p.harvests + ' รอบ = ' + L.fmt(p.revenue) + 'g' + (p.hasSeedCost ? ' − เมล็ด ' + L.fmt(p.seedCost) + 'g' : '') +
        ' · เมล็ด: ' + E(c.seedSource) + '</div>' +
      (c.note ? '<div class="crop-note">💡 ' + E(c.note) + '</div>' : '') +
    '</div>';
  }

  function plantsHtml() {
    const date = Store.date;
    const opts = L.cropPrefs();
    const fert = L.fertilizerById(opts.fert);
    const showNotFit = !Store.getPref('cropHideNotFit', true);
    const avail = L.plantDaysLeft(date);
    const rows = L.cropsForDate(date, opts).sort((a, b) => {
      if (a.plan.fits !== b.plan.fits) return a.plan.fits ? -1 : 1;
      return b.plan.perDay - a.plan.perDay;
    });
    const fits = rows.filter((r) => r.plan.fits);
    const notFits = rows.filter((r) => !r.plan.fits);
    const q = L.qualityBreakdown(opts.level, fert.fertLevel);
    const mult = L.qualityMultiplier(opts.level, fert.fertLevel);

    const fertOpts = L.FERTILIZERS.map((f) =>
      '<option value="' + f.id + '"' + (f.id === opts.fert ? ' selected' : '') + '>' + E(f.name) + '</option>'
    ).join('');
    const levelOpts = Array.from({ length: 11 }, (_, i) => '<option value="' + i + '"' + (i === opts.level ? ' selected' : '') + '>' + i + '</option>').join('');

    const controls =
      '<section class="card summary-card planner-controls">' +
        '<div class="planner-context"><b>' + L.seasonInfo(date.season).emoji + ' ' + E(L.seasonInfo(date.season).name) + ' · วันที่ ' + date.day + '</b>' +
          '<span class="muted small">' + (avail > 0 ? 'เหลือเวลาปลูก ' + avail + ' คืน (ต้องเก็บเกี่ยวภายในวันที่ 28)' : 'วันสุดท้ายของฤดู — ปลูกพืชใหม่ไม่ทันแล้ว') + '</span></div>' +
        '<div class="form-grid">' +
          '<label class="field"><span>ปุ๋ย / สารเร่งโต (ใส่ได้อย่างเดียว)</span><select id="crop-fert" data-focus-id="crop-fert">' + fertOpts + '</select></label>' +
          '<label class="field"><span>ขายแบบ</span><select id="crop-sell" data-focus-id="crop-sell">' + optionsHtml(L.SELL_MODES, opts.sell) + '</select></label>' +
          profField(opts.prof) +
          '<label class="field"><span>ระดับ Farming (สำหรับปุ๋ยคุณภาพ)</span><select id="crop-level" data-focus-id="crop-level">' + levelOpts + '</select></label>' +
          '<label class="field checkbox-field"><input type="checkbox" id="crop-show-notfit"' + (showNotFit ? ' checked' : '') + '><span>แสดงพืชที่ปลูกไม่ทันฤดูนี้ (' + notFits.length + ' ชนิด)</span></label>' +
        '</div>' +
        '<div class="quality-line">คุณภาพคาดเฉลี่ย (Lv ' + opts.level + '): ปกติ ' + Math.round(q.base * 100) + '% · เงิน ' + Math.round(q.silver * 100) + '% · ทอง ' + Math.round(q.gold * 100) + '% · อิริเดียม ' + Math.round(q.iridium * 100) + '% → <b>มูลค่าเฉลี่ย ×' + L.fmtDec(mult, 2) + '</b>' + (opts.tiller ? ' · <b>Tiller ×1.10</b> เฉพาะผลสด' : '') + (opts.artisan ? ' · <b>Artisan ×1.40</b> เฉพาะของแปรรูป' : '') + '</div>' +
      '</section>';

    let listHtml = '';
    if (fits.length) {
      listHtml += '<div class="crop-summary-line"><b>ปลูกทัน ' + fits.length + ' ชนิด</b> <span class="muted">· เรียงตามกำไรสุทธิต่อวัน (' + E(L.SELL_MODES.find((m) => m.id === opts.sell).name) + ')</span></div>';
      listHtml += '<div class="stack">' + fits.map((r) => cropCard(r, avail, opts.sell)).join('') + '</div>';
    } else {
      listHtml += UI.empty('🌨️', avail > 0 ? 'ไม่มีพืชในฤดูนี้ที่โตทันก่อนสิ้นฤดู — ลองใส่สารเร่งโต หรือเปลี่ยนวัน/ฤดูด้านบน' : 'วันสุดท้ายของฤดูแล้ว — ปลูกไม่ทันดอก สลับไปฤดูถัดไปได้เลย');
    }
    if (showNotFit && notFits.length) {
      listHtml += '<div class="crop-summary-line muted"><b>ปลูกไม่ทันฤดูนี้ ' + notFits.length + ' ชนิด</b></div>' +
        '<div class="stack">' + notFits.map((r) => cropCard(r, avail, opts.sell)).join('') + '</div>';
    }
    if (!showNotFit && notFits.length) {
      listHtml += '<p class="fine">มีอีก ' + notFits.length + ' ชนิดที่ปลูกไม่ทันในฤดูนี้ (ติ๊ก "แสดงพืชที่ปลูกไม่ทัน" เพื่อดู)</p>';
    }

    return controls + listHtml +
      '<p class="fine">วิธีคิด: กำไร/หลุม = ผลผลิตที่ขายได้ทั้งหมด − ค่าเมล็ด 1 ซอง · พืชเก็บซ้ำคิดถึงวันที่ 28 · กำไร/วัน = กำไร ÷ จำนวนคืนที่ดินถูกใช้ (พืชเก็บครั้งเดียวใช้จำนวนวันโต) · ผลผลิตหลายชิ้นมีคุณภาพเฉพาะชิ้นแรก (มันฝรั่งคิดเฉลี่ย 1.2 หัว/รอบ) · สารเร่งโตลดวันโตแบบปัดขึ้นโดยประมาณ · ยังไม่รวมค่าปุ๋ย</p>' +
      '<p class="fine">ของแปรรูป: คิดจากราคาฐาน คุณภาพพืชไม่มีผล · กำไร/วันยังหารด้วยวันที่ใช้ที่ดิน ไม่รวมเวลาเครื่องและค่าเครื่อง (ต้องมีเครื่องพอกับผลผลิต) · Dehydrator ใช้ผลไม้ 5 ชิ้นต่อครั้ง · ไม่รวมการบ่มใน Cask, Oil Maker และโรงสี · กาแฟคิดแบบไม่ได้โบนัส Artisan</p>';
  }

  // ============================================================
  // ปศุสัตว์
  // ============================================================
  const ANIMAL_SELL = [
    { id: 'best', name: 'แบบที่กำไรสูงสุด' },
    { id: 'raw', name: 'ขายของดิบ' },
    { id: 'processed', name: 'แปรรูปก่อนขาย' },
  ];
  function animalPrefs() {
    const sell = Store.getPref('animalSell', 'best');
    return {
      season: Store.date.season,
      prof: L.farmProf(),
      sell: ANIMAL_SELL.some((m) => m.id === sell) ? sell : 'best',
      large: !!Store.getPref('animalLarge', false),
      hay: !!Store.getPref('animalHay', false),
    };
  }

  function animalCard(a, p) {
    const tags = ['<span class="tag">🏠 ' + E(a.building) + '</span>'];
    if (p.processed) tags.push('<span class="tag">🫙 ' + E(a.machine) + '</span>');
    if (a.price == null) tags.push('<span class="tag">🥚 ฟักจากไข่ ซื้อไม่ได้</span>');
    if (p.resting) tags.push('<span class="tag warn">❄️ ฤดูหนาวไม่ออกของ</span>');
    const sign = p.perDay >= 0 ? '+' : '−';
    const made = p.processed ? E(p.input) + ' → ' : '';
    return '<div class="card crop-card">' +
      '<div class="crop-head">' +
        '<div class="crop-title"><div class="crop-name">' + UI.wimg('animal', a.img, 'wiki-crop', 48) + '<b>' + E(a.nameTh) + ' <span class="muted small">' + E(a.name) + '</span></b></div><div class="crop-tags">' + tags.join('') + '</div></div>' +
        '<div class="crop-profit"><b>' + sign + L.fmt(Math.abs(p.perDay)) + 'g</b><span>/วัน</span></div>' +
      '</div>' +
      '<div class="crop-stats">' +
        '<div><span>ราคาซื้อ</span><b>' + (a.price != null ? L.fmt(a.price) + 'g' : '—') + '</b></div>' +
        '<div><span>โต (วัน)</span><b>' + (a.mature || 'ทันที') + '</b></div>' +
        '<div><span>ออกของ</span><b>' + (a.every === 1 ? 'ทุกวัน' : 'ทุก ' + a.every + ' วัน') + '</b></div>' +
        '<div><span>คืนทุนใน</span><b>' + (p.payback != null ? p.payback + ' วัน' : '—') + '</b></div>' +
      '</div>' +
      '<div class="crop-foot animal-foot">' + UI.wimg('item', p.product, 'wiki-item sm', 26) + '<span>' + made + E(p.product) + (p.quality ? ' (คุณภาพ' + E(p.quality) + ')' : '') + ' ' + L.fmt(p.unit) + 'g' + (p.qty > 1 ? ' × ' + p.qty + ' ชิ้น' : '') +
        (p.hay ? ' · หญ้าแห้ง −' + p.hay + 'g/วัน' : '') + (a.bonus ? ' · มีโอกาสได้ ' + E(a.bonus) + ' (ไม่ได้คิดรวม)' : '') + '</span></div>' +
    '</div>';
  }

  function animalsHtml() {
    const opts = animalPrefs();
    const rows = SDV.animals.map((a) => ({ a, p: L.planAnimal(a, opts) })).sort((x, y) => y.p.perDay - x.p.perDay);
    return '<section class="card summary-card planner-controls">' +
        '<div class="planner-context"><b>กำไรต่อสัตว์ 1 ตัว เมื่อโตเต็มวัยแล้ว</b></div>' +
        '<div class="form-grid">' +
          '<label class="field"><span>ขายแบบ</span><select id="animal-sell" data-focus-id="animal-sell">' + optionsHtml(ANIMAL_SELL, opts.sell) + '</select></label>' +
          profField(opts.prof) +
          '<label class="field checkbox-field"><input type="checkbox" id="animal-large"' + (opts.large ? ' checked' : '') + '><span>สนิทแล้ว ได้ไข่/นมชิ้นใหญ่ทุกครั้ง</span></label>' +
          '<label class="field checkbox-field"><input type="checkbox" id="animal-hay"' + (opts.hay ? ' checked' : '') + '><span>หักค่าหญ้าแห้ง ' + L.HAY_COST + 'g/วัน (ไม่ได้กินหญ้าสด)</span></label>' +
        '</div>' +
      '</section>' +
      '<div class="crop-summary-line"><b>สัตว์ ' + rows.length + ' ชนิด</b> <span class="muted">· เรียงตามกำไรต่อวัน</span></div>' +
      '<div class="stack">' + rows.map((r) => animalCard(r.a, r.p)).join('') + '</div>' +
      '<p class="fine">วิธีคิด: กำไร/วัน = ราคาขาย ÷ จำนวนวันที่ออกของ · คืนทุน = วันโต + ค่าตัวสัตว์ ÷ กำไร/วัน ไม่รวมค่าโรงเรือนและเครื่องแปรรูป · ของดิบคิดคุณภาพปกติ (เลี้ยงดีจริงได้มากกว่านี้) · หมูคิดทรัฟเฟิลวันละ 1 ลูก วันฝนตกและฤดูหนาวไม่ได้ · ทรัฟเฟิลไม่ได้โบนัส Rancher · ไม่รวมการบ่มชีสใน Cask</p>';
  }

  function paint() {
    if (!root) return;
    const nav = '<div class="subnav scroll-x" role="tablist">' + SUBS.map((s) =>
      '<button type="button" class="subnav-btn' + (sub === s.id ? ' active' : '') + '" data-sub="' + s.id + '" aria-pressed="' + (sub === s.id) + '"><span class="subnav-emoji" aria-hidden="true">' + s.emoji + '</span><span>' + s.label + '</span></button>'
    ).join('') + '</div>';
    root.innerHTML = nav + '<div class="subbody">' + (sub === 'animals' ? animalsHtml() : plantsHtml()) + '</div>';
    bind();
  }

  function bind() {
    const fert = root.querySelector('#crop-fert');
    if (fert) fert.addEventListener('change', () => Store.setPref('cropFert', fert.value));
    const level = root.querySelector('#crop-level');
    if (level) level.addEventListener('change', () => Store.setPref('cropLevel', parseInt(level.value, 10) || 0));
    const showNotFit = root.querySelector('#crop-show-notfit');
    if (showNotFit) showNotFit.addEventListener('change', () => Store.setPref('cropHideNotFit', !showNotFit.checked));
    root.querySelectorAll('[data-sub]').forEach((b) => b.addEventListener('click', () => App.go('crops', b.dataset.sub)));
    const onChange = (sel, pref) => {
      const el = root.querySelector(sel);
      if (el) el.addEventListener('change', () => Store.setPref(pref, el.type === 'checkbox' ? el.checked : el.value));
    };
    onChange('#crop-sell', 'cropSell');
    onChange('#farm-prof', 'farmProf');
    onChange('#animal-sell', 'animalSell');
    onChange('#animal-large', 'animalLarge');
    onChange('#animal-hay', 'animalHay');
  }

  window.Views = window.Views || {};
  window.Views.crops = {
    render(el, subRoute) {
      root = el;
      sub = SUBS.some((s) => s.id === subRoute) ? subRoute : 'plants';
      paint();
    },
  };
})();
