/* หน้า "ปลูกพืช" — Crop Profit Planner */
(function () {
  'use strict';
  const L = window.Logic;
  const E = L.esc;
  let root = null;

  function settings() {
    return {
      fert: Store.getPref('cropFert', 'none'),
      level: L.clamp(Number(Store.getPref('cropLevel', 5)) || 0, 0, 10),
      tiller: !!Store.getPref('cropTiller', false),
    };
  }

  function cropCard(row, dateAvail) {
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
      '<div class="crop-foot">ขาย ' + L.fmt(c.sellPrice) + 'g × ' + (c.expectedYield === 1 ? '1' : '~' + L.fmtDec(c.expectedYield, c.expectedYield % 1 ? 1 : 0)) + ' ชิ้น · ≈' + L.fmt(perHarvest) + 'g/รอบ × ' + p.harvests + ' รอบ = ' + L.fmt(p.revenue) + 'g' + (p.hasSeedCost ? ' − เมล็ด ' + L.fmt(p.seedCost) + 'g' : '') +
        ' · เมล็ด: ' + E(c.seedSource) + '</div>' +
      (c.note ? '<div class="crop-note">💡 ' + E(c.note) + '</div>' : '') +
    '</div>';
  }

  function paint() {
    if (!root) return;
    const date = Store.date;
    const opts = settings();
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
          '<label class="field"><span>อาชีพ</span><span class="seg w-full" role="group">' +
            '<button type="button" class="seg-btn' + (!opts.tiller ? ' active' : '') + '" data-tiller="0" aria-pressed="' + (!opts.tiller) + '">ไม่มี (+0%)</button>' +
            '<button type="button" class="seg-btn' + (opts.tiller ? ' active' : '') + '" data-tiller="1" aria-pressed="' + (opts.tiller) + '">Tiller (+10%)</button>' +
          '</span></label>' +
          '<label class="field"><span>ระดับ Farming (สำหรับปุ๋ยคุณภาพ)</span><select id="crop-level" data-focus-id="crop-level">' + levelOpts + '</select></label>' +
          '<label class="field checkbox-field"><input type="checkbox" id="crop-show-notfit"' + (showNotFit ? ' checked' : '') + '><span>แสดงพืชที่ปลูกไม่ทันฤดูนี้ (' + notFits.length + ' ชนิด)</span></label>' +
        '</div>' +
        '<div class="quality-line">คุณภาพคาดเฉลี่ย (Lv ' + opts.level + '): ปกติ ' + Math.round(q.base * 100) + '% · เงิน ' + Math.round(q.silver * 100) + '% · ทอง ' + Math.round(q.gold * 100) + '% · อิริเดียม ' + Math.round(q.iridium * 100) + '% → <b>มูลค่าเฉลี่ย ×' + L.fmtDec(mult, 2) + '</b>' + (opts.tiller ? ' · <b>Tiller ×1.10</b> เฉพาะรายได้' : '') + '</div>' +
      '</section>';

    let listHtml = '';
    if (fits.length) {
      listHtml += '<div class="crop-summary-line"><b>ปลูกทัน ' + fits.length + ' ชนิด</b> <span class="muted">· เรียงตามกำไรสุทธิต่อวัน (ขายผลสด)</span></div>';
      listHtml += '<div class="stack">' + fits.map((r) => cropCard(r, avail)).join('') + '</div>';
    } else {
      listHtml += UI.empty('🌨️', avail > 0 ? 'ไม่มีพืชในฤดูนี้ที่โตทันก่อนสิ้นฤดู — ลองใส่สารเร่งโต หรือเปลี่ยนวัน/ฤดูด้านบน' : 'วันสุดท้ายของฤดูแล้ว — ปลูกไม่ทันดอก สลับไปฤดูถัดไปได้เลย');
    }
    if (showNotFit && notFits.length) {
      listHtml += '<div class="crop-summary-line muted"><b>ปลูกไม่ทันฤดูนี้ ' + notFits.length + ' ชนิด</b></div>' +
        '<div class="stack">' + notFits.map((r) => cropCard(r, avail)).join('') + '</div>';
    }
    if (!showNotFit && notFits.length) {
      listHtml += '<p class="fine">มีอีก ' + notFits.length + ' ชนิดที่ปลูกไม่ทันในฤดูนี้ (ติ๊ก "แสดงพืชที่ปลูกไม่ทัน" เพื่อดู)</p>';
    }

    root.innerHTML = controls + listHtml +
      '<p class="fine">วิธีคิด: กำไร/หลุม = ผลผลิตที่ขายได้ทั้งหมด − ค่าเมล็ด 1 ซอง · พืชเก็บซ้ำคิดถึงวันที่ 28 · กำไร/วัน = กำไร ÷ จำนวนคืนที่ดินถูกใช้ (พืชเก็บครั้งเดียวใช้จำนวนวันโต) · ผลผลิตหลายชิ้นมีคุณภาพเฉพาะชิ้นแรก (มันฝรั่งคิดเฉลี่ย 1.2 หัว/รอบ) · สารเร่งโตลดวันโตแบบปัดขึ้นโดยประมาณ · ยังไม่รวมค่าปุ๋ยและของแปรรูป (ไวน์/ผักดอง ฯลฯ)</p>';
    bind();
  }

  function bind() {
    const fert = root.querySelector('#crop-fert');
    if (fert) fert.addEventListener('change', () => Store.setPref('cropFert', fert.value));
    const level = root.querySelector('#crop-level');
    if (level) level.addEventListener('change', () => Store.setPref('cropLevel', parseInt(level.value, 10) || 0));
    const showNotFit = root.querySelector('#crop-show-notfit');
    if (showNotFit) showNotFit.addEventListener('change', () => Store.setPref('cropHideNotFit', !showNotFit.checked));
    root.querySelectorAll('[data-tiller]').forEach((b) => b.addEventListener('click', () => Store.setPref('cropTiller', b.dataset.tiller === '1')));
  }

  window.Views = window.Views || {};
  window.Views.crops = {
    render(el) { root = el; paint(); },
  };
})();
