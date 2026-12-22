/* หน้า "วันนี้" — Daily Dashboard */
(function () {
  'use strict';
  const L = window.Logic;
  const E = L.esc;
  let root = null;
  const ui = { period: 'any', showAllFish: false, allEvents: false, bookOpen: false, moreSoon: false, moreNow: false };

  function weatherIcon(w) {
    if (w === 'sunny') return '☀️';
    if (w === 'rainy') return '🌧️';
    return '🌤️';
  }

  function giftChips(loves) {
    return (loves || []).slice(0, 8).map((g) => '<span class="chip love-chip">❤️ ' + E(g) + '</span>').join('');
  }

  function paint() {
    if (!root) return;
    const date = Store.date;
    const season = L.seasonInfo(date.season);
    const events = L.eventsFor(date);

    // ---------- hero ----------
    const bp = L.bundleProgress();
    const mp = L.museumProgress();
    const pp = L.perfectionSummary();
    const seasonPct = (date.day / 28) * 100;
    const tod = Store.getPref('tod', 'day');
    const todBtns = [
      { id: 'day', label: 'กลางวัน', icon: '☀️' },
      { id: 'sunset', label: 'อาทิตย์ตก', icon: '🌇' },
      { id: 'night', label: 'กลางคืน', icon: '🌙' },
    ].map((t) =>
      '<button type="button" class="' + (tod === t.id ? 'active' : '') + '" data-tod="' + t.id + '" aria-pressed="' + (tod === t.id) + '" aria-label="บรรยากาศ: ' + t.label + '" title="' + t.label + '">' + t.icon + '</button>'
    ).join('');
    const hero =
      '<section class="card hero">' +
        '<div class="hero-scene">' +
          '<div class="hero-bg" aria-hidden="true"></div>' +
          '<div class="hero-tint" aria-hidden="true"></div>' +
          '<div class="hero-tod" role="group" aria-label="บรรยากาศในฉาก">' + todBtns + '</div>' +
          '<div class="hero-plaque">' +
            '<div class="hero-date">' + E(season.emoji + ' ' + L.dateLabel(date)) + '</div>' +
            '<div class="hero-sub">' + E(L.weekdayName(date)) + ' · ' + (date.weather === 'rainy' ? '🌧️ ฝนตก' : '☀️ แดดออก') + ' · ' +
              (date.day === 28 ? 'วันสุดท้ายของฤดู' : 'เหลือเวลาปลูกอีก ' + L.plantDaysLeft(date) + ' วัน') + '</div>' +
          '</div>' +
        '</div>' +
        '<div class="hero-body">' +
          '<div class="hero-bar">' + UI.bar(seasonPct) + '<span class="hero-bar-lbl">วันที่ ' + date.day + ' / 28</span></div>' +
          '<div class="hero-stats">' +
            '<button type="button" class="stat" data-go="checklists/bundles"><b>' + bp.done + '/' + bp.total + '</b><span>Community Center</span></button>' +
            '<button type="button" class="stat" data-go="checklists/museum"><b>' + mp.done + '/' + mp.total + '</b><span>พิพิธภัณฑ์</span></button>' +
            '<button type="button" class="stat" data-go="checklists/perfection"><b>' + L.fmtDec(pp.percent, 1) + '%</b><span>Perfection</span></button>' +
          '</div>' +
        '</div>' +
      '</section>';

    // ---------- birthdays ----------
    const todayBday = SDV.npcs.filter((n) => L.daysUntilBirthday(date, n.birthday) === 0);
    const upcoming = L.upcomingBirthdays(date, 3);
    let bdayHtml = '';
    if (todayBday.length) {
      bdayHtml = todayBday.map((n) =>
        '<div class="card npc-bday-card">' +
          '<div class="npc-bday-head">' +
            '<div class="npc-who">' + UI.wimg('npc', n.id, 'wiki-npc', 64) +
              '<div><b>' + E(n.name) + '</b> <span class="muted">(' + E(n.nameTh) + ')</span>' +
              '<div class="muted small">' + E(n.occupation || '') + (n.address ? ' · ' + E(n.address) : '') + '</div></div>' +
            '</div>' +
            '<span class="badge gold">🎉 วันนี้!</span>' +
          '</div>' +
          '<div class="label-sm">ของขวัญที่ชอบที่สุด (Loved)</div>' +
          '<div class="chips">' + giftChips(n.loves) + '</div>' +
        '</div>'
      ).join('');
    } else {
      bdayHtml = '<div class="card muted-card">วันนี้ไม่มีใครวันเกิด' +
        (upcoming.length ? ' · วันเกิดถัดไป: ' + upcoming.map((u) => '<b>' + E(u.npc.name) + '</b> (' + E(L.birthdayText(u.npc.birthday)) + ' · ' + E(L.countdownText(u.days)) + ')').join(', ') : '') +
        '</div>';
    }

    // ---------- ของที่ยังขาด ----------
    const miss = L.missingToday(date);
    const missRow = (x) => {
      const left = x.left == null ? '' : x.left === 0 ? 'วันสุดท้าย!' : 'อีก ' + x.left + ' วัน';
      return '<button type="button" class="miss-row" data-item="' + E(x.name) + '" aria-haspopup="dialog">' + window.Search.itemImg(x.name, 'use-img', 32) +
        '<span class="miss-main"><b>' + E(x.name) + '</b><span>' + E(x.wait ? x.wait + ' · ' + x.how : x.how) + '</span>' +
        '<span class="muted">' + (x.bundles.length ? E(x.bundles.map((y) => y.b.name + (y.qty > 1 ? ' ×' + y.qty : '')).join(', ')) : 'ยังไม่เคยจับ') + '</span></span>' +
        (left ? '<b class="miss-left">' + left + '</b>' : '') + '</button>';
    };
    const missBlock = (title, list, key, note) => {
      if (!list.length) return '';
      const n = 4;
      return '<div class="card up-list"><h3 class="miss-h">' + title + ' <span class="count-pill">' + list.length + '</span></h3>' + (note ? '<p class="fine tight">' + note + '</p>' : '') +
        (ui[key] ? list : list.slice(0, n)).map(missRow).join('') +
        (list.length > n ? '<button type="button" class="link-btn up-more" data-more="' + key + '" aria-expanded="' + ui[key] + '">' + (ui[key] ? 'ย่อรายการ' : 'ดูอีก ' + (list.length - n) + ' อย่าง') + '</button>' : '') + '</div>';
    };
    const missLinks = (miss.always.length ? '<button type="button" class="btn ghost" data-miss="always">' + UI.ico('backpack') + ' หาได้ทุกฤดู ' + miss.always.length + '</button>' : '') +
      (miss.museum.length ? '<button type="button" class="btn ghost" data-miss="museum">' + UI.ico('crystal') + ' พิพิธภัณฑ์ ' + miss.museum.length + '</button>' : '');
    const missSection = !(miss.soon.length || miss.now.length || missLinks) ? '' :
      '<section class="section" id="missing-today"><div class="section-head"><h2>' + UI.ico('backpack') + ' ของที่ยังขาด</h2></div><div class="stack">' +
        missBlock('⚠️ ใกล้หมดเวลา', miss.soon, 'moreSoon', 'พ้นฤดูนี้แล้วต้องรอปีหน้า') +
        missBlock('หาได้วันนี้ สำหรับบันเดิล', miss.now, 'moreNow') +
        (missLinks ? '<div class="miss-links">' + missLinks + '</div>' : '') +
      '</div></section>';

    // ---------- fish ----------
    const allFish = L.fishForDate(date, { period: ui.period });
    const missingFish = allFish.filter((f) => !Store.isChecked(L.keyPerf('fish', f.name)));
    const shownFish = ui.showAllFish ? allFish : missingFish;
    const fishRows = shownFish.map((f) => {
      const key = L.keyPerf('fish', f.name);
      const caught = Store.isChecked(key);
      const tags = [];
      if (f.category === 'legendary') tags.push('<span class="tag legendary">⭐ Legendary</span>');
      if (f.catchType === 'crab-pot') tags.push('<span class="tag">🦀 Crab Pot</span>');
      if (f.category === 'night-market') tags.push('<span class="tag">🌙 Night Market</span>');
      if (f.category === 'other') tags.push('<span class="tag">🌿 อื่นๆ</span>');
      return (
        '<div class="row-card fish-row' + (caught ? ' caught' : '') + '">' +
          '<button type="button" class="check-btn' + (caught ? ' on' : '') + '" data-check="' + E(key) + '" aria-pressed="' + caught + '" aria-label="ทำเครื่องหมายว่าจับ ' + E(f.name) + ' แล้ว">' + (caught ? '✓' : '') + '</button>' +
          UI.wimg('fish', f.name, 'wiki-fish', 44) +
          '<div class="row-main">' +
            '<div class="row-title"><b>' + E(f.name) + '</b> ' + tags.join('') + '</div>' +
            '<div class="row-meta">' + weatherIcon(f.weather) + ' ' + E(L.fishWeatherLabel(f)) + ' · ⏱ ' + E(f.time || 'ทั้งวัน') + ' · 💰 ' + L.fmt(f.sellPrice) + 'g' + (f.difficulty != null ? ' · 🎯 ' + f.difficulty : '') + '</div>' +
            '<button type="button" class="row-meta map-link" data-map="' + E(f.name) + '" aria-haspopup="dialog">📍 ' + E(L.fishPlace(f)) + '</button>' +
          '</div>' +
        '</div>'
      );
    }).join('');
    const periodBtns = L.PERIODS.map((p) =>
      '<button type="button" class="seg-btn' + (ui.period === p.id ? ' active' : '') + '" data-period="' + p.id + '" aria-pressed="' + (ui.period === p.id) + '">' + p.name + (p.hint ? ' <small>' + p.hint + '</small>' : '') + '</button>'
    ).join('');
    const fishSection =
      '<section class="section">' +
        '<div class="section-head">' +
          '<h2>' + UI.ico('fish') + ' ปลาเป้าหมายวันนี้ <span class="count-pill">ยังไม่จับ ' + missingFish.length + ' ชนิด</span></h2>' +
          '<label class="toggle-mini"><input type="checkbox" id="fish-show-all"' + (ui.showAllFish ? ' checked' : '') + '> แสดงที่จับแล้ว</label>' +
        '</div>' +
        '<div class="seg scroll-x" role="group" aria-label="ช่วงเวลาที่จะเล่น">' + periodBtns + '</div>' +
        (allFish.length === 0
          ? UI.empty('🐟', 'ไม่มีปลาที่ตรงกับฤดู/อากาศ/ช่วงเวลานี้')
          : shownFish.length === 0
            ? UI.empty('🎉', 'จับปลาที่มีในวันนี้ครบแล้ว! เก่งมาก')
            : '<div class="stack">' + fishRows + '</div>') +
        (allFish.length > 0 ? '<p class="fine">ติ๊ก ✓ เมื่อจับได้ เพื่อซ่อนจากรายการและนับเข้า Perfection (จับแล้ว ' + (allFish.length - missingFish.length) + '/' + allFish.length + ' ของวันนี้)</p>' : '') +
      '</section>';

    // ---------- crops that still fit ----------
    const cropOpts = L.cropPrefs();
    const cropRows = L.cropsForDate(date, cropOpts)
      .filter((r) => r.plan.fits)
      .sort((a, b) => b.plan.perDay - a.plan.perDay);
    const cropsHtml = cropRows.length
      ? '<div class="crop-grid">' + cropRows.map((r) => {
          const c = r.crop, p = r.plan;
          const lastCall = p.growDays === L.plantDaysLeft(date);
          return '<button type="button" class="crop-mini" data-go="crops">' +
            '<div class="crop-mini-top"><b class="crop-mini-name">' + UI.wimg('crop', c.name, 'wiki-mini', 24) + '<span>' + E(c.name) + '</span></b>' + (lastCall ? '<span class="tag warn">วันสุดท้าย!</span>' : '') + '</div>' +
            '<div class="crop-mini-meta">โต ' + p.growDays + ' วัน · เก็บ ' + p.harvests + ' รอบ' + (c.regrowDays ? ' ♻️' : '') + (p.process ? ' · ' + E(p.process.product) : '') + '</div>' +
            '<div class="crop-mini-profit">+' + L.fmt(p.perDay) + 'g<span>/วัน</span></div>' +
          '</button>';
        }).join('') + '</div>'
      : UI.empty('🌨️', 'ไม่มีพืชที่ปลูกทันก่อนสิ้นฤดูนี้แล้ว — ลองเปลี่ยนฤดูด้านบน หรือปลูกในโรงเรือน');
    const cropSection =
      '<section class="section">' +
        '<div class="section-head">' +
          '<h2>' + UI.ico('watering') + ' พืชที่ยังปลูกทันวันนี้ <span class="count-pill">' + cropRows.length + ' ชนิด</span></h2>' +
          '<button type="button" class="link-btn" data-go="crops">เครื่องคิดกำไร →</button>' +
        '</div>' +
        cropsHtml +
        '<p class="fine">พืชต้องโตไม่เกินคืนวันที่ 28 · กำไร/วันเป็นค่าประมาณจากค่าปัจจุบันในหน้า "ปลูกพืช" (ขายผลสด ไม่รวมแปรรูป)</p>' +
      '</section>';

    // ---------- upcoming events ----------
    const nextEvents = L.upcomingEvents(date, 28);
    const shownEvents = ui.allEvents ? nextEvents : nextEvents.slice(0, 5);
    const eventWhen = (e) => (e.endDay > e.date.day ? e.date.day + '–' + e.endDay : e.date.day) + ' ' + L.seasonInfo(e.date.season).name;
    const book = L.booksellerInfo(date);
    const upcomingSection =
      '<section class="section" id="upcoming-events">' +
        '<div class="section-head"><h2>📅 อีเวนต์ที่กำลังจะมา</h2></div>' +
        '<div class="card up-list">' + shownEvents.map((e) =>
          '<div class="up-row' + (e.maybe ? ' maybe' : '') + '"><span class="event-emoji" aria-hidden="true">' + e.emoji + '</span>' +
            '<div class="up-main"><b>' + E(e.title) + '</b><p>' + E(e.desc) + '</p></div>' +
            '<div class="up-when"><b>' + (e.days === 1 ? 'พรุ่งนี้' : E(L.countdownText(e.days))) + '</b><span>' + E(eventWhen(e)) + '</span></div></div>').join('') +
          (nextEvents.length > 5 ? '<button type="button" class="link-btn up-more" id="up-more" aria-expanded="' + ui.allEvents + '">' + (ui.allEvents ? 'ย่อรายการ' : 'ดูทั้งหมดใน 28 วัน (' + nextEvents.length + ')') + '</button>' : '') +
        '</div>' +
        '<details class="card details book-days" id="book-days"' + (ui.bookOpen ? ' open' : '') + '><summary>📚 วัน Bookseller ฤดูนี้: ' + (book.marked.length ? 'วันที่ ' + book.marked.join(' และ ') + (book.marked.length < 2 ? ' (อีก 1 วันยังไม่ระบุ)' : '') : 'ยังไม่ระบุ') + '</summary>' +
          '<p class="fine tight">เกมสุ่มให้มา 2 วันต่อฤดู และแต่ละเซฟไม่เหมือนกัน ดูวันที่มีรูปบอลลูนในปฏิทินหน้าร้าน Pierre แล้วแตะเลือก แอปจะจำไว้กับเซฟนี้</p>' +
          '<div class="chips">' + book.candidates.map((d) => {
            const on = book.marked.includes(d);
            return '<button type="button" class="book-day' + (on ? ' on' : '') + '" data-book-day="' + d + '" aria-pressed="' + on + '" aria-label="Bookseller มาวันที่ ' + d + '"' + (!on && book.marked.length >= 2 ? ' disabled' : '') + '>' + d + '</button>';
          }).join('') + '</div>' +
          (book.marked.length >= 2 ? '<p class="fine tight">ครบ 2 วันแล้ว แตะวันเดิมเพื่อเอาออก</p>' : '') +
        '</details>' +
      '</section>';

    // ---------- assemble ----------
    root.innerHTML =
      hero +
      '<section class="section">' +
        '<div class="section-head"><h2>' + UI.ico('gift') + ' วันเกิดวันนี้</h2><button type="button" class="link-btn" data-go="gifts">ของขวัญ →</button></div>' +
        bdayHtml +
      '</section>' +
      '<section class="section">' +
        '<div class="section-head"><h2>' + UI.ico('fall') + ' กิจกรรมวันนี้</h2></div>' +
        (events.length
          ? '<div class="stack">' + events.map((e) =>
              '<div class="card event-card"><span class="event-emoji" aria-hidden="true">' + e.emoji + '</span><div><b>' + E(e.title) + '</b><p>' + E(e.desc) + '</p></div></div>'
            ).join('') + '</div>'
          : '<div class="card muted-card">ไม่มีเทศกาล/อีเวนต์พิเศษวันนี้ — ใช้เวลาเก็บเกี่ยวหรือทำภารกิจได้เต็มที่</div>') +
      '</section>' +
      missSection +
      upcomingSection +
      fishSection +
      cropSection +
      '<div class="junimo-note"><img src="assets/ic/junimo.png" alt="" width="44" height="44" aria-hidden="true"><span><b>Junimo</b> ขอให้เป็นวันที่ดีในฟาร์มนะ!</span></div>';

    bind();
  }

  function bind() {
    root.querySelectorAll('[data-go]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const parts = btn.dataset.go.split('/');
        App.go(parts[0], parts[1] || '');
      });
    });
    root.querySelectorAll('[data-period]').forEach((btn) => {
      btn.addEventListener('click', () => { ui.period = btn.dataset.period; paint(); });
    });
    root.querySelectorAll('[data-tod]').forEach((btn) => {
      btn.addEventListener('click', () => Store.setPref('tod', btn.dataset.tod));
    });
    root.querySelectorAll('[data-more]').forEach((btn) => btn.addEventListener('click', () => { ui[btn.dataset.more] = !ui[btn.dataset.more]; paint(); }));
    root.querySelectorAll('[data-miss]').forEach((btn) => btn.addEventListener('click', () => window.Search.openList(btn.dataset.miss)));
    window.Search.bindItems(root);
    const more = root.querySelector('#up-more');
    if (more) more.addEventListener('click', () => { ui.allEvents = !ui.allEvents; paint(); });
    const bookBox = root.querySelector('#book-days');
    bookBox.addEventListener('toggle', () => { ui.bookOpen = bookBox.open; });
    root.querySelectorAll('[data-book-day]').forEach((btn) => {
      btn.addEventListener('click', () => L.toggleBookseller(Store.date, Number(btn.dataset.bookDay)));
    });
    const showAll = root.querySelector('#fish-show-all');
    if (showAll) showAll.addEventListener('change', () => { ui.showAllFish = showAll.checked; paint(); });
    root.querySelectorAll('[data-check]').forEach((btn) => {
      btn.addEventListener('click', () => Store.toggle(btn.dataset.check));
    });
  }

  window.Views = window.Views || {};
  window.Views.today = {
    render(el) { root = el; paint(); },
  };
})();
