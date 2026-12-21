/* ที่เก็บสถานะผู้เล่นใน localStorage + event ให้หน้าจออัปเดตตาม */
(function () {
  'use strict';

  const KEY = 'sdv-companion:v1';
  const GIFT_REACTIONS = [
    { id: 'love', label: 'รัก', emoji: '❤️', cls: 'love' },
    { id: 'like', label: 'ชอบ', emoji: '💚', cls: 'like' },
    { id: 'neutral', label: 'เฉยๆ', emoji: '😐', cls: 'neutral' },
    { id: 'dislike', label: 'ไม่ชอบ', emoji: '👎', cls: 'dislike' },
    { id: 'hate', label: 'เกลียด', emoji: '💢', cls: 'hate' },
  ];

  function defaults() {
    return {
      version: 1,
      date: { year: 1, season: 'spring', day: 1, weather: 'sunny' },
      checks: {},
      counters: {},
      gifts: {},
      prefs: {
        hideDoneBundles: false,
        cropFert: 'none',
        cropLevel: 5,
        cropTiller: false,
        cropHideNotFit: true,
        builder: {},
      },
    };
  }

  function load() {
    const d = defaults();
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return d;
      const p = JSON.parse(raw);
      if (!p || typeof p !== 'object') return d;
      return {
        version: 1,
        date: Object.assign({}, d.date, p.date || {}),
        checks: p.checks && typeof p.checks === 'object' ? p.checks : {},
        counters: p.counters && typeof p.counters === 'object' ? p.counters : {},
        gifts: p.gifts && typeof p.gifts === 'object' ? p.gifts : {},
        prefs: Object.assign({}, d.prefs, p.prefs || {}),
      };
    } catch (e) {
      console.warn('[store] load failed', e);
      return d;
    }
  }

  let state = load();
  const listeners = {};

  function normalizeDate(date) {
    const seasons = ['spring', 'summer', 'fall', 'winter'];
    const out = Object.assign({}, date);
    out.year = Math.max(1, Math.min(99, parseInt(out.year, 10) || 1));
    if (!seasons.includes(out.season)) out.season = 'spring';
    out.day = Math.max(1, Math.min(28, parseInt(out.day, 10) || 1));
    if (!['sunny', 'rainy'].includes(out.weather)) out.weather = 'sunny';
    return out;
  }

  function persist() {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch (e) {
      console.warn('[store] save failed', e);
    }
  }

  function emit(evt, payload) {
    (listeners[evt] || []).forEach((fn) => {
      try { fn(payload); } catch (e) { console.error(e); }
    });
    if (evt !== '*') (listeners['*'] || []).forEach((fn) => fn(evt, payload));
  }

  function on(evt, fn) {
    (listeners[evt] = listeners[evt] || []).push(fn);
    return () => {
      listeners[evt] = (listeners[evt] || []).filter((f) => f !== fn);
    };
  }

  // ---------- date ----------
  function setDate(patch) {
    state.date = normalizeDate(Object.assign({}, state.date, patch));
    persist();
    emit('date', state.date);
  }

  // ---------- checks ----------
  function isChecked(key) {
    return !!state.checks[key];
  }
  function setChecked(key, value) {
    const val = !!value;
    if (val) state.checks[key] = true;
    else delete state.checks[key];
    persist();
    emit('checks', key);
    return val;
  }
  function toggle(key) {
    return setChecked(key, !state.checks[key]);
  }

  // ---------- counters ----------
  function getCounter(id) {
    const v = Number(state.counters[id]);
    return Number.isFinite(v) ? v : 0;
  }
  function setCounter(id, value, max) {
    let v = Math.round(Number(value) || 0);
    if (typeof max === 'number') v = Math.max(0, Math.min(max, v));
    else v = Math.max(0, v);
    state.counters[id] = v;
    persist();
    emit('counters', id);
    return v;
  }

  // ---------- gifts ----------
  function currentWeek() {
    return window.Logic.weekKey(state.date);
  }
  function giftsFor(npcId) {
    const wk = currentWeek();
    const list = state.gifts[npcId] || [];
    return list.filter((g) => g && g.week === wk);
  }
  function _writeGifts(npcId, list) {
    const wk = currentWeek();
    // เก็บเฉพาะสัปดาห์ปัจจุบัน (ของสัปดาห์เก่าถูกล้างทิ้งอัตโนมัติ)
    const keep = list.filter((g) => g.week === wk);
    if (keep.length) state.gifts[npcId] = keep;
    else delete state.gifts[npcId];
    persist();
    emit('gifts', npcId);
  }
  function addGift(npcId, reaction) {
    const list = giftsFor(npcId).slice();
    const npc = SDV.npcs.find((n) => n.id === npcId);
    const birthday = !!npc && npc.birthday.season === state.date.season && npc.birthday.day === state.date.day;
    if (list.length >= (birthday ? 3 : 2)) return false; // วันเกิดให้เพิ่มได้อีกชิ้นแม้ครบ 2 แล้ว
    list.push({ week: currentWeek(), reaction, day: state.date.day, season: state.date.season, year: state.date.year });
    _writeGifts(npcId, list);
    return true;
  }
  function removeGift(npcId, index) {
    const list = giftsFor(npcId).slice();
    if (index < 0 || index >= list.length) return;
    list.splice(index, 1);
    _writeGifts(npcId, list);
  }

  // ---------- prefs ----------
  function getPref(key, fallback) {
    const v = state.prefs[key];
    return v === undefined ? fallback : v;
  }
  function setPref(key, value) {
    state.prefs[key] = value;
    persist();
    emit('prefs', key);
  }

  // ---------- backup ----------
  function exportJSON() {
    return JSON.stringify(state, null, 2);
  }
  /** ข้อมูลของเซฟเปล่า */
  function blankJSON() {
    return JSON.stringify(defaults());
  }
  function importJSON(text) {
    let p;
    try { p = JSON.parse(text); } catch (e) { throw new Error('JSON ไม่ถูกต้อง: ' + e.message); }
    if (!p || typeof p !== 'object' || !p.date || typeof p.checks !== 'object') {
      throw new Error('ไฟล์สำรองไม่ถูกต้อง (ไม่พบ date/checks)');
    }
    const d = defaults();
    state = {
      version: 1,
      date: normalizeDate(Object.assign({}, d.date, p.date)),
      checks: p.checks || {},
      counters: p.counters || {},
      gifts: p.gifts || {},
      prefs: Object.assign({}, d.prefs, p.prefs || {}),
    };
    persist();
    emit('import');
  }
  function resetAll() {
    state = defaults();
    persist();
    emit('import');
  }

  window.Store = {
    GIFT_REACTIONS,
    get data() { return state; },
    get date() { return state.date; },
    get prefs() { return state.prefs; },
    on,
    setDate,
    isChecked, setChecked, toggle,
    getCounter, setCounter,
    currentWeek, giftsFor, addGift, removeGift,
    getPref, setPref,
    exportJSON, blankJSON, importJSON, resetAll,
  };
})();
