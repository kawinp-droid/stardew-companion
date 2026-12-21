/* ตรรกะเกมทั้งหมด (วันที่, พืช, ปลา, Perfection, ความคืบหน้า) — ไม่ผูกกับ DOM */
(function () {
  'use strict';
  const SDV = (window.SDV = window.SDV || {});

  const SEASONS = [
    { id: 'spring', name: 'ใบไม้ผลิ', en: 'Spring', emoji: '🌱' },
    { id: 'summer', name: 'ฤดูร้อน', en: 'Summer', emoji: '🌻' },
    { id: 'fall', name: 'ฤดูใบไม้ร่วง', en: 'Fall', emoji: '🍂' },
    { id: 'winter', name: 'ฤดูหนาว', en: 'Winter', emoji: '❄️' },
  ];
  const WEEKDAYS = ['จันทร์', 'อังคาร', 'พุธ', 'พฤหัสบดี', 'ศุกร์', 'เสาร์', 'อาทิตย์'];

  const PERIODS = [
    { id: 'any', name: 'ทั้งวัน', range: null },
    { id: 'morning', name: 'เช้า', hint: '06–12', range: [360, 720] },
    { id: 'afternoon', name: 'บ่าย', hint: '12–18', range: [720, 1080] },
    { id: 'evening', name: 'เย็น', hint: '18–24', range: [1080, 1440] },
    { id: 'night', name: 'ดึก', hint: '00–02', range: [1440, 1560] },
  ];

  const FERTILIZERS = [
    { id: 'none', name: 'ไม่ใส่ปุ๋ย', short: 'ไม่มีปุ๋ย', fertLevel: 0, speed: 0 },
    { id: 'basic', name: 'ปุ๋ยพื้นฐาน (Basic Fertilizer)', short: 'Basic', fertLevel: 1, speed: 0 },
    { id: 'quality', name: 'ปุ๋ยคุณภาพ (Quality Fertilizer)', short: 'Quality', fertLevel: 2, speed: 0 },
    { id: 'deluxe', name: 'ปุ๋ยดีเลิศ (Deluxe Fertilizer)', short: 'Deluxe', fertLevel: 3, speed: 0 },
    { id: 'speedgro', name: 'Speed-Gro (โตเร็ว +10%)', short: 'Speed-Gro', fertLevel: 0, speed: 0.1 },
    { id: 'deluxespeedgro', name: 'Deluxe Speed-Gro (โตเร็ว +25%)', short: 'Deluxe SG', fertLevel: 0, speed: 0.25 },
    { id: 'hyperspeedgro', name: 'Hyper Speed-Gro (โตเร็ว +33%)', short: 'Hyper SG', fertLevel: 0, speed: 0.33 },
  ];

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // ---------- formatting ----------
  function fmt(n) {
    const r = Math.round(Number(n) || 0);
    return r.toLocaleString('en-US');
  }
  function fmtDec(n, digits = 1) {
    const v = Number(n) || 0;
    return v.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits });
  }
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // ---------- date ----------
  function seasonIndex(id) {
    const i = SEASONS.findIndex((s) => s.id === id);
    return i < 0 ? 0 : i;
  }
  function seasonInfo(id) {
    return SEASONS[seasonIndex(id)];
  }
  /** 0 = วันจันทร์ ... 6 = วันอาทิตย์ (วันที่ 1 ของฤดูคือวันจันทร์) */
  function weekdayIndex(day) {
    return (day - 1) % 7;
  }
  function weekdayName(date) {
    const i = weekdayIndex(date.day);
    return i === 6 ? 'วันอาทิตย์' : 'วัน' + WEEKDAYS[i];
  }
  /** 0-based global day since Spring 1 Year 1 */
  function globalDay(date) {
    return (date.year - 1) * 112 + seasonIndex(date.season) * 28 + (date.day - 1);
  }
  /** สัปดาห์ของขวัญ: สัปดาห์ใหม่เริ่มทุกวันอาทิตย์ (วันที่ 7, 14, 21, 28) */
  function weekKey(date) {
    return Math.floor(((date.year - 1) * 112 + seasonIndex(date.season) * 28 + date.day) / 7);
  }
  /** จำนวนคืนที่ยังปลูกพืชได้ (ปลูกวันนี้ โต g คืน แล้วเก็บเกี่ยวภายในวันที่ 28) */
  function plantDaysLeft(date) {
    return 28 - date.day;
  }
  function daysLeftIncl(date) {
    return 28 - date.day + 1;
  }
  function dateLabel(date) {
    return 'วันที่ ' + date.day + ' ' + seasonInfo(date.season).name + ' ปี ' + date.year;
  }
  /** จำนวนวันจนถึงวันเกิด (0 = วันนี้) */
  function daysUntilBirthday(date, birthday) {
    const cur = seasonIndex(date.season) * 28 + date.day;
    const b = seasonIndex(birthday.season) * 28 + birthday.day;
    return (b - cur + 112) % 112;
  }
  function upcomingBirthdays(date, limit = 3) {
    return (SDV.npcs || [])
      .map((n) => ({ npc: n, days: daysUntilBirthday(date, n.birthday) }))
      .filter((x) => x.days > 0)
      .sort((a, b) => a.days - b.days)
      .slice(0, limit);
  }
  function birthdayText(birthday) {
    return birthday.day + ' ' + seasonInfo(birthday.season).name;
  }
  function countdownText(days) {
    if (days === 0) return 'วันนี้!';
    return 'อีก ' + days + ' วัน';
  }

  // ---------- events ----------
  function eventsFor(date) {
    const out = [];
    const cal = SDV.calendar || { seasons: [], events: [] };
    const s = cal.seasons.find((x) => x.id === date.season);
    const wd = weekdayIndex(date.day);
    if (s) {
      (s.festivals || []).forEach((f) => {
        if (date.day >= f.startDay && date.day <= f.endDay) {
          out.push({
            emoji: '🎪',
            title: f.name,
            desc: f.startDay === f.endDay ? 'เทศกาลประจำฤดู — อย่าลืมไปร่วมงาน กิจกรรมมีของรางวัล/ของขายพิเศษ' : 'กิจกรรมหลายวัน (' + f.startDay + '–' + f.endDay + ' ' + seasonInfo(date.season).name + ')',
            kind: 'festival',
          });
        }
      });
    }
    (cal.events || []).forEach((e) => {
      if (e.season === date.season && date.day >= e.startDay && date.day <= e.endDay) {
        out.push({ emoji: e.emoji, title: e.title, desc: e.desc, kind: 'event' });
      }
    });
    // Traveling Cart: ทุกวันศุกร์ (day 5,12,19,26) และวันอาทิตย์ (7,14,21,28)
    if (wd === 4 || wd === 6) {
      out.push({ emoji: '🛒', title: 'Traveling Cart มาแล้ววันนี้', desc: 'รถเข็นพ่อค้าเร่ที่ Cindersap Forest (ซ้ายของฟาร์ม ผ่านสะพานไม้) เปิด 06:00–20:00 — ของแรร์/เมล็ดพิเศษ', kind: 'recurring' });
    }
    if (s && (s.bookseller || []).includes(date.day)) {
      out.push({ emoji: '📚', title: 'Bookseller มาวันนี้', desc: 'แผงหนังสือที่จัตุรัส Pelican Town เปิด 08:00–20:00 — ขายหนังสือเพิ่มทักษะ/สูตรคราฟต์', kind: 'recurring' });
    }
    if (wd === 6) {
      out.push({ emoji: '🗓️', title: 'วันอาทิตย์ — รีเซ็ตของขวัญรายสัปดาห์', desc: 'สัปดาห์ใหม่เริ่มวันนี้: ให้ของขวัญ NPC ได้อีก 2 ชิ้นต่อคน ( friendship +)', kind: 'note' });
    }
    if (date.day === 1) {
      out.push({ emoji: '🌱', title: 'วันแรกของฤดู', desc: 'พืชคนละฤดูจะเหี่ยวเฉา — เตรียมเมล็ดพันธุ์ของฤดูใหม่ได้เลย', kind: 'note' });
    }
    return out;
  }

  // ---------- fish ----------
  function parseClock(str) {
    const m = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec(String(str).trim());
    if (!m) return null;
    let h = parseInt(m[1], 10) % 12;
    if (/pm/i.test(m[3])) h += 12;
    return h * 60 + parseInt(m[2], 10);
  }
  /** คืนค่าเป็น array ของช่วงเวลา [start,end] (นาที; เลยเที่ยงคืนได้) หรือ null = ได้ทั้งวัน */
  function parseTimeWindows(str) {
    if (!str) return null;
    const windows = [];
    String(str)
      .split(',')
      .forEach((part) => {
        const bits = part.split('–');
        if (bits.length !== 2) return;
        const s = parseClock(bits[0]);
        const e0 = parseClock(bits[1]);
        if (s == null || e0 == null) return;
        let e = e0;
        if (e <= s) e += 1440;
        windows.push([s, e]);
      });
    return windows.length ? windows : null;
  }
  function overlapsPeriod(timeStr, periodId) {
    if (periodId === 'any') return true;
    const period = PERIODS.find((p) => p.id === periodId);
    if (!period || !period.range) return true;
    const windows = parseTimeWindows(timeStr);
    if (!windows) return true; // ปลาจับได้ตลอดวัน (เช่น crab pot)
    return windows.some((w) => Math.min(w[1], period.range[1]) - Math.max(w[0], period.range[0]) > 0);
  }
  function fishWeatherLabel(f) {
    if (f.weather === 'sunny') return 'ต้องแดดออก';
    if (f.weather === 'rainy') return 'ต้องฝนตก';
    return 'แดด/ฝนก็ได้';
  }
  /** ปลาที่จับได้ในวัน/สภาพอากาศ/ช่วงเวลาที่กำหนด */
  function fishForDate(date, opts = {}) {
    const period = opts.period || 'any';
    const weather = opts.weather || date.weather;
    return (SDV.fish || []).filter((f) => {
      if (!f.seasons.includes(date.season)) return false;
      if (f.weather === 'sunny' && weather === 'rainy') return false;
      if (f.weather === 'rainy' && weather !== 'rainy') return false;
      if (!overlapsPeriod(f.time, period)) return false;
      return true;
    });
  }

  // ---------- crops ----------
  function fertilizerById(id) {
    return FERTILIZERS.find((f) => f.id === id) || FERTILIZERS[0];
  }
  /** ความน่าจะเป็นคุณภาพจากสูตรจริงในเกม (farming level L, ระดับปุ๋ยคุณภาพ F = 0..3) */
  function qualityBreakdown(level, fertLevel) {
    const L = clamp(Number(level) || 0, 0, 14);
    const F = clamp(Number(fertLevel) || 0, 0, 3);
    const goldRoll = 0.2 * (L / 10) + 0.2 * F * ((L + 2) / 12) + 0.01;
    const silverRoll = Math.min(0.75, 2 * goldRoll);
    let iridium = 0, gold = 0, silver = 0, base = 0;
    if (F >= 3) {
      iridium = goldRoll / 2;
      gold = (1 - iridium) * goldRoll;
      silver = 1 - iridium - gold; // ปุ๋ยดีเลิศการันตีอย่างน้อย Silver
    } else {
      gold = goldRoll;
      silver = (1 - gold) * silverRoll;
      base = 1 - gold - silver;
    }
    return { base, silver, gold, iridium, goldRoll };
  }
  function qualityMultiplier(level, fertLevel) {
    const q = qualityBreakdown(level, fertLevel);
    return q.base * 1 + q.silver * 1.25 + q.gold * 1.5 + q.iridium * 2;
  }
  /** วันโตจริงเมื่อใช้สารเร่งโต (ลดแบบปัดขึ้น — ค่าประมาณมาตรฐาน) */
  function effectiveGrowDays(crop, speed) {
    if (!speed) return crop.growDays;
    return Math.max(1, crop.growDays - Math.ceil(crop.growDays * speed));
  }
  /**
   * วางแผน planting วันนี้:
   * opts = { fert: id, level: 0..10, tiller: boolean }
   */
  function planCrop(crop, date, opts = {}) {
    const fert = fertilizerById(opts.fert || 'none');
    const level = Number(opts.level) || 0;
    const tiller = !!opts.tiller;
    const g = effectiveGrowDays(crop, fert.speed);
    const avail = plantDaysLeft(date); // คืนที่เหลือถึงวันที่ 28
    const base = { growDays: g, fits: false, harvests: 0, profit: 0, perDay: 0, revenue: 0, qualityMult: 1 };
    if (!crop.seasons.includes(date.season) || g > avail) return base;

    const harvests = crop.regrowDays ? 1 + Math.floor((avail - g) / crop.regrowDays) : 1;
    const mult = qualityMultiplier(level, fert.fertLevel);
    const y = crop.expectedYield || 1;
    const extra = Math.max(0, y - 1); // ผลผลิตเสริมเป็นคุณภาพปกติ (เศษส่วนได้ เช่น มันฝรั่ง 0.2)
    const perHarvest = (crop.sellPrice * mult + extra * crop.sellPrice) * (tiller ? 1.1 : 1);
    const revenue = perHarvest * harvests;
    const hasSeedCost = crop.seedCost != null;
    const seedCost = hasSeedCost ? crop.seedCost : 0;
    const profit = revenue - seedCost;
    const daysUsed = crop.regrowDays ? daysLeftIncl(date) : g;
    const perDay = daysUsed > 0 ? profit / daysUsed : 0;
    const firstDay = date.day + g;
    return {
      fits: true,
      growDays: g,
      harvests,
      qualityMult: mult,
      revenue,
      seedCost,
      hasSeedCost,
      profit,
      perDay,
      daysUsed,
      firstDay,
      lastDay: crop.regrowDays ? firstDay + (harvests - 1) * crop.regrowDays : firstDay,
    };
  }
  /** รายการพืชที่ปลูกทันในฤดู/วันที่กำหนด พร้อมผลตอบแทน (เรียงตามกำไร/วัน) */
  function cropsForDate(date, opts = {}) {
    const rows = (SDV.crops || [])
      .filter((c) => c.seasons.includes(date.season))
      .map((c) => ({ crop: c, plan: planCrop(c, date, opts) }));
    return rows;
  }

  // ---------- checklist keys ----------
  const keyBundle = (bundleId, itemName) => 'b:' + bundleId + ':' + itemName;
  const keyMuseum = (name) => 'm:' + name;
  const keyPerf = (source, name) => 'p:' + source + ':' + name;

  function bundleCheckedCount(b) {
    return b.items.filter((it) => Store.isChecked(keyBundle(b.id, it.name))).length;
  }
  function isBundleDone(b) {
    return bundleCheckedCount(b) >= b.itemsRequired;
  }
  function bundleProgress() {
    const list = (SDV.bundles && SDV.bundles.list) || [];
    let done = 0;
    const rooms = {};
    list.forEach((b) => {
      const d = isBundleDone(b);
      if (d) done++;
      rooms[b.room] = rooms[b.room] || { done: 0, total: 0 };
      rooms[b.room].total++;
      if (d) rooms[b.room].done++;
    });
    return { done, total: list.length, rooms };
  }
  function museumProgress() {
    const m = SDV.museum || { artifacts: [], minerals: [] };
    const isDone = (name) => Store.isChecked(keyMuseum(name));
    const aDone = m.artifacts.filter(isDone).length;
    const mDone = m.minerals.filter(isDone).length;
    return { done: aDone + mDone, total: m.artifacts.length + m.minerals.length, aDone, aTotal: m.artifacts.length, mDone, mTotal: m.minerals.length };
  }
  function perfNameList(source) {
    if (source === 'fish') return (SDV.fish || []).map((f) => f.name).sort((a, b) => a.localeCompare(b));
    if (source === 'cooking') return SDV.perfection.cooking;
    if (source === 'crafting') return SDV.perfection.crafting;
    return [];
  }
  function perfCategoryDone(cat) {
    if (cat.kind === 'counter') {
      const v = Number(Store.getCounter(cat.id)) || 0;
      return clamp(v, 0, cat.count);
    }
    const list = perfNameList(cat.source);
    let n = 0;
    for (const name of list) if (Store.isChecked(keyPerf(cat.source, name))) n++;
    return Math.min(n, cat.count);
  }
  function perfectionSummary() {
    const cats = (SDV.perfection && SDV.perfection.categories) || [];
    let weighted = 0, total = 0;
    const per = {};
    cats.forEach((c) => {
      const done = perfCategoryDone(c);
      const frac = c.count ? done / c.count : 0;
      per[c.id] = { done, count: c.count, frac, weight: c.weight };
      weighted += frac * c.weight;
      total += c.weight;
    });
    return { percent: total ? (weighted / total) * 100 : 0, weighted, total, per };
  }
  function giftCountThisWeek(npcId) {
    return Store.giftsFor(npcId).length;
  }

  window.Logic = {
    SEASONS, WEEKDAYS, PERIODS, FERTILIZERS,
    fmt, fmtDec, esc, clamp,
    seasonIndex, seasonInfo, weekdayIndex, weekdayName, globalDay, weekKey,
    plantDaysLeft, daysLeftIncl, dateLabel,
    daysUntilBirthday, upcomingBirthdays, birthdayText, countdownText,
    eventsFor,
    parseClock, parseTimeWindows, overlapsPeriod, fishWeatherLabel, fishForDate,
    fertilizerById, qualityBreakdown, qualityMultiplier, effectiveGrowDays, planCrop, cropsForDate,
    keyBundle, keyMuseum, keyPerf,
    bundleCheckedCount, isBundleDone, bundleProgress, museumProgress,
    perfNameList, perfCategoryDone, perfectionSummary, giftCountThisWeek,
  };
})();
