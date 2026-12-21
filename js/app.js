/* App shell: hash routing, date bar ด้านบน, tab bar ล่าง, และประสานงานกับ Store */
(function () {
  'use strict';
  const L = window.Logic;
  const TABS = [
    { id: 'today', label: 'วันนี้', icon: '🏡' },
    { id: 'checklists', label: 'เช็กลิสต์', icon: '✅' },
    { id: 'crops', label: 'ปลูกพืช', icon: '🌱' },
    { id: 'builder', label: 'ก่อสร้าง', icon: '🔨' },
    { id: 'db', label: 'ข้อมูล', icon: '📖' },
  ];

  const viewEl = document.getElementById('view');
  const datebarEl = document.getElementById('datebar');
  const tabbarEl = document.getElementById('tabbar');

  let route = { tab: 'today', sub: '' };
  let lastKey = '';

  function parseHash() {
    const raw = (location.hash || '').replace(/^#\/?/, '');
    const parts = raw.split('/').filter(Boolean).map((p) => {
      try { return decodeURIComponent(p); } catch (e) { return p; }
    });
    let tab = parts[0] || 'today';
    if (!TABS.some((t) => t.id === tab)) tab = 'today';
    return { tab, sub: parts[1] || '' };
  }

  function renderTabbar() {
    tabbarEl.innerHTML = TABS.map(
      (t) => '<a class="tab" data-tab="' + t.id + '" href="#/' + t.id + '"><span class="tab-ic" aria-hidden="true">' + t.icon + '</span><span class="tab-lb">' + t.label + '</span></a>'
    ).join('');
  }
  function updateActiveTab() {
    tabbarEl.querySelectorAll('.tab').forEach((a) => {
      const on = a.dataset.tab === route.tab;
      a.classList.toggle('active', on);
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
  }

  // ---------- Date Bar ----------
  function renderDateBar() {
    const d = Store.date;
    const seasonBtn = L.SEASONS.map(
      (s) => '<button type="button" class="season-btn' + (s.id === d.season ? ' active' : '') + '" data-season="' + s.id + '" aria-pressed="' + (s.id === d.season) + '"><span class="emoji">' + s.emoji + '</span><span class="lbl">' + s.name + '</span></button>'
    ).join('');
    const sub = d.day === 28 ? L.weekdayName(d) + ' · วันสุดท้ายของฤดู' : L.weekdayName(d) + ' · ปลูกได้อีก ' + L.plantDaysLeft(d) + ' วัน';
    datebarEl.innerHTML =
      '<div class="datebar-inner">' +
        '<div class="season-seg" role="group" aria-label="ฤดู">' + seasonBtn + '</div>' +
        '<div class="date-row">' +
          '<div class="stepper" role="group" aria-label="วันที่">' +
            '<button type="button" class="step-btn" data-act="day-dec" aria-label="วันก่อนหน้า">−</button>' +
            '<div class="stepper-val"><b>วันที่ ' + d.day + '</b><span>' + sub + '</span></div>' +
            '<button type="button" class="step-btn" data-act="day-inc" aria-label="วันถัดไป">+</button>' +
          '</div>' +
          '<div class="year-step" role="group" aria-label="ปี">' +
            '<button type="button" class="step-btn sm" data-act="year-dec" aria-label="ปีก่อนหน้า">‹</button>' +
            '<span class="year-lbl">ปี ' + d.year + '</span>' +
            '<button type="button" class="step-btn sm" data-act="year-inc" aria-label="ปีถัดไป">›</button>' +
          '</div>' +
          '<div class="weather-seg" role="group" aria-label="สภาพอากาศ">' +
            '<button type="button" class="' + (d.weather === 'sunny' ? 'active' : '') + '" data-weather="sunny" aria-pressed="' + (d.weather === 'sunny') + '">☀️ แดดออก</button>' +
            '<button type="button" class="' + (d.weather === 'rainy' ? 'active' : '') + '" data-weather="rainy" aria-pressed="' + (d.weather === 'rainy') + '">🌧️ ฝนตก</button>' +
          '</div>' +
        '</div>' +
      '</div>';
  }

  function shiftDay(delta) {
    const d = Store.date;
    const si = L.seasonIndex(d.season);
    let day = d.day + delta;
    let season = d.season;
    let year = d.year;
    if (day > 28) {
      day = 1;
      if (si === 3) { season = 'spring'; year = Math.min(99, year + 1); }
      else season = L.SEASONS[si + 1].id;
    } else if (day < 1) {
      day = 28;
      if (si === 0) {
        if (year > 1) { season = 'winter'; year = year - 1; }
        else day = 1;
      } else season = L.SEASONS[si - 1].id;
    }
    Store.setDate({ day, season, year });
  }

  datebarEl.addEventListener('click', (e) => {
    const seasonBtn = e.target.closest('[data-season]');
    if (seasonBtn) { Store.setDate({ season: seasonBtn.dataset.season }); return; }
    const weatherBtn = e.target.closest('[data-weather]');
    if (weatherBtn) { Store.setDate({ weather: weatherBtn.dataset.weather }); return; }
    const actBtn = e.target.closest('[data-act]');
    if (!actBtn) return;
    const act = actBtn.dataset.act;
    if (act === 'day-dec') shiftDay(-1);
    else if (act === 'day-inc') shiftDay(1);
    else if (act === 'year-dec') Store.setDate({ year: Math.max(1, Store.date.year - 1) });
    else if (act === 'year-inc') Store.setDate({ year: Math.min(99, Store.date.year + 1) });
  });

  // ---------- view rendering ----------
  function renderView(isNewRoute) {
    const mod = window.Views && window.Views[route.tab];
    if (!mod) {
      viewEl.innerHTML = UI.empty('🧭', 'ไม่พบหน้านี้');
      return;
    }
    if (isNewRoute) window.scrollTo(0, 0);
    try {
      mod.render(viewEl, route.sub);
    } catch (err) {
      console.error(err);
      viewEl.innerHTML = UI.empty('⚠️', 'เกิดข้อผิดพลาดในการแสดงผล: ' + L.esc(err && err.message ? err.message : err));
    }
    updateActiveTab();
  }

  /** วาดหน้าปัจจุบันใหม่โดยคงตำแหน่งเลื่อนหน้าจอและกล่องเลื่อนภายในไว้ */
  function rerender() {
    const y = window.scrollY;
    const boxScroll = {};
    document.querySelectorAll('#view [data-scroll-id]').forEach((el) => {
      boxScroll[el.dataset.scrollId] = el.scrollTop;
    });
    const active = document.activeElement;
    const focusId = active && active.dataset ? active.dataset.focusId : null;
    let selStart = null, selEnd = null;
    if (focusId && typeof active.selectionStart === 'number') {
      selStart = active.selectionStart; selEnd = active.selectionEnd;
    }
    renderView(false);
    Object.keys(boxScroll).forEach((id) => {
      const el = viewEl.querySelector('[data-scroll-id="' + id + '"]');
      if (el) el.scrollTop = boxScroll[id];
    });
    if (focusId) {
      const el = viewEl.querySelector('[data-focus-id="' + focusId + '"]');
      if (el) {
        el.focus({ preventScroll: true });
        if (selStart != null && typeof el.setSelectionRange === 'function') {
          try { el.setSelectionRange(selStart, selEnd); } catch (e) { /* noop */ }
        }
      }
    }
    window.scrollTo(0, y);
  }

  function onRoute() {
    route = parseHash();
    const key = route.tab + '/' + route.sub;
    const changed = key !== lastKey;
    lastKey = key;
    renderView(changed);
  }

  // ---------- store subscriptions ----------
  Store.on('date', () => { renderDateBar(); rerender(); });
  Store.on('import', () => { renderDateBar(); rerender(); });
  Store.on('checks', rerender);
  Store.on('counters', rerender);
  Store.on('gifts', rerender);
  Store.on('prefs', rerender);

  // ---------- public ----------
  window.App = {
    go(tab, sub) {
      const target = '#/' + tab + (sub ? '/' + sub : '');
      if (location.hash === target) onRoute();
      else location.hash = target;
    },
    rerender,
    get route() { return route; },
    TABS,
  };

  // ---------- boot ----------
  renderTabbar();
  renderDateBar();
  window.addEventListener('hashchange', onRoute);
  onRoute();

  // service worker (ต้องเปิดผ่าน http/https — ถ้าเปิดไฟล์ตรง ๆ จะข้ามไปเงียบ ๆ)
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch((err) => console.warn('[sw] register failed', err));
    });
  }
})();
