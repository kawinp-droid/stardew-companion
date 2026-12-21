/* App shell: hash routing, date bar ด้านบน, tab bar ล่าง, และประสานงานกับ Store */
(function () {
  'use strict';
  const L = window.Logic;
  const TABS = [
    { id: 'today', label: 'วันนี้', icon: 'assets/ic/tab-today.png', photo: true },
    { id: 'checklists', label: 'เช็กลิสต์', icon: 'assets/ic/box-on.png' },
    { id: 'gifts', label: 'ของขวัญ', icon: 'assets/ic/gift.png' },
    { id: 'crops', label: 'ปลูกพืช', icon: 'assets/ic/parsnip.png' },
    { id: 'builder', label: 'ก่อสร้าง', icon: 'assets/ic/hammer.png' },
    { id: 'db', label: 'ข้อมูล', icon: 'assets/ic/book.png' },
  ];

  // สีแถบเบราว์เซอร์ (theme-color) ของมือถือ ให้กลืนกับแถบไม้
  const THEME_COLOR = '#6b3f12'; // สีแผ่นไม้ของแถบบน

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
    if (tab === 'checklists' && parts[1] === 'npc') tab = 'gifts'; // ลิงก์เก่าก่อน v12
    if (!TABS.some((t) => t.id === tab)) tab = 'today';
    return { tab, sub: parts[1] || '' };
  }

  function renderTabbar() {
    tabbarEl.innerHTML = TABS.map(
      (t) => '<a class="tab" data-tab="' + t.id + '" href="#/' + t.id + '"><img class="tab-ic' + (t.photo ? ' tab-ic-photo' : '') + '" src="' + t.icon + '" alt="" width="30" height="30" aria-hidden="true"><span class="tab-lb">' + t.label + '</span></a>'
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
      (s) => '<button type="button" class="season-btn' + (s.id === d.season ? ' active' : '') + '" data-season="' + s.id + '" aria-pressed="' + (s.id === d.season) + '"><img class="season-ic" src="assets/ic/s-' + s.id + '.png" alt="" width="24" height="16" aria-hidden="true"><span class="lbl">' + s.name + '</span></button>'
    ).join('');
    const sub = d.day === 28 ? L.weekdayName(d) + ' · วันสุดท้ายของฤดู' : L.weekdayName(d) + ' · ปลูกได้อีก ' + L.plantDaysLeft(d) + ' วัน';
    datebarEl.innerHTML =
      '<div class="datebar-inner">' +
        '<div class="season-seg" role="group" aria-label="ฤดู">' + seasonBtn + '</div>' +
        '<div class="date-row">' +
          '<div class="stepper" role="group" aria-label="วันที่">' +
            '<button type="button" class="step-btn ico-left" data-act="day-dec" aria-label="วันก่อนหน้า">−</button>' +
            '<div class="stepper-val"><b>วันที่ ' + d.day + '</b><span>' + sub + '</span></div>' +
            '<button type="button" class="step-btn ico-right" data-act="day-inc" aria-label="วันถัดไป">+</button>' +
          '</div>' +
          '<div class="year-step" role="group" aria-label="ปี">' +
            '<button type="button" class="step-btn sm ico-left" data-act="year-dec" aria-label="ปีก่อนหน้า">‹</button>' +
            '<span class="year-lbl">ปี ' + d.year + '</span>' +
            '<button type="button" class="step-btn sm ico-right" data-act="year-inc" aria-label="ปีถัดไป">›</button>' +
          '</div>' +
          '<div class="weather-seg" role="group" aria-label="สภาพอากาศ">' +
            '<button type="button" class="' + (d.weather === 'sunny' ? 'active' : '') + '" data-weather="sunny" aria-pressed="' + (d.weather === 'sunny') + '"><img class="weather-ic" src="assets/ic/w-sunny.png" alt="" width="24" height="16" aria-hidden="true">แดดออก</button>' +
            '<button type="button" class="' + (d.weather === 'rainy' ? 'active' : '') + '" data-weather="rainy" aria-pressed="' + (d.weather === 'rainy') + '"><img class="weather-ic" src="assets/ic/w-rainy.png" alt="" width="24" height="16" aria-hidden="true">ฝนตก</button>' +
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

  // ---------- theme: ฤดู / อากาศ / ช่วงเวลาในฉาก ----------
  const themeMeta = document.getElementById('theme-color');
  function applyTheme() {
    const d = Store.date;
    const tod = Store.getPref('tod', 'day');
    const body = document.body;
    // ใช้ชื่อ data-theme-* (ไม่ใช่ data-season/data-weather/data-tod) เพื่อไม่ให้ชนกับปุ่มใน date bar ที่ใช้ selector เดียวกัน
    body.dataset.themeSeason = d.season;
    body.dataset.themeWeather = d.weather;
    body.dataset.themeTod = tod;
    if (themeMeta) themeMeta.setAttribute('content', THEME_COLOR);
    if (window.Fx) window.Fx.apply(d.season, d.weather, tod);
  }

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
  Store.on('date', () => { applyTheme(); renderDateBar(); rerender(); });
  Store.on('import', () => { applyTheme(); renderDateBar(); rerender(); });
  Store.on('checks', rerender);
  Store.on('counters', rerender);
  Store.on('gifts', rerender);
  Store.on('prefs', () => { applyTheme(); rerender(); });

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
  applyTheme();
  renderTabbar();
  renderDateBar();
  window.addEventListener('hashchange', onRoute);
  onRoute();
  if (window.Cloud.boot) window.Cloud.boot();
  window.CloudUI.openFromLink();
  document.getElementById('search-btn').addEventListener('click', () => window.Search.open());

  // service worker (ต้องเปิดผ่าน http/https — ถ้าเปิดไฟล์ตรง ๆ จะข้ามไปเงียบ ๆ)
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    const sw = navigator.serviceWorker;
    const updating = !!sw.controller; // false = เปิดครั้งแรก ยังไม่มีเวอร์ชันเก่า
    window.addEventListener('load', () => {
      sw.register('./sw.js').then((reg) => {
        // แอปที่ติดตั้งไว้มักถูกสลับกลับมาโดยไม่โหลดหน้าใหม่ จึงต้องเช็กเอง
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'visible') reg.update().catch(() => {});
        });
      }).catch((err) => console.warn('[sw] register failed', err));
    });
    sw.addEventListener('controllerchange', () => {
      if (!updating || document.getElementById('update-btn')) return;
      const b = document.createElement('button');
      b.type = 'button';
      b.id = 'update-btn';
      b.className = 'btn primary update-btn';
      b.textContent = '✨ มีเวอร์ชันใหม่ แตะเพื่ออัปเดต';
      b.addEventListener('click', () => location.reload());
      document.body.appendChild(b);
    });
  }
})();
