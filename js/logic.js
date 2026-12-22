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
  const FEST_INFO = {
    'Egg Festival': 'Pelican Town · เข้างาน 09:00–14:00',
    'Desert Festival': 'Calico Desert · 10:00 เป็นต้นไป (ต้องซ่อมรถบัสแล้ว)',
    'Flower Dance': 'Cindersap Forest · เข้างาน 09:00–14:00',
    'Luau': 'ชายหาด · เข้างาน 09:00–14:00',
    'Trout Derby': 'Cindersap Forest · ตกปลาแลกรางวัลได้ทั้งวัน',
    'Dance of the Moonlight Jellies': 'ชายหาด · เข้างาน 22:00–24:00',
    'Stardew Valley Fair': 'Pelican Town · เข้างาน 09:00–15:00',
    "Spirit's Eve": 'Pelican Town · เข้างาน 22:00–23:50',
    'Festival of Ice': 'Cindersap Forest · เข้างาน 09:00–14:00',
    'SquidFest': 'ชายหาด · ตกหมึกแลกรางวัลได้ทั้งวัน',
    'Night Market': 'ชายหาด · 17:00–02:00',
    'Feast of the Winter Star': 'Pelican Town · เข้างาน 09:00–14:00',
  };

  /**
   * Bookseller มาฤดูละ 2 วัน เกมสุ่มจากชุดวันที่เป็นไปได้ และต่างกันในแต่ละเซฟ
   * ผู้เล่นจึงต้องบอกวันจริงเอง — เก็บใน prefs.bookseller['<ปี>-<ฤดู>']
   */
  const bookKey = (date) => date.year + '-' + date.season;
  function booksellerInfo(date) {
    const s = ((SDV.calendar || {}).seasons || []).find((x) => x.id === date.season);
    const candidates = (s && s.bookseller) || [];
    const marked = ((Store.getPref('bookseller', {}) || {})[bookKey(date)] || []).filter((d) => candidates.includes(d)).sort((a, b) => a - b);
    return { candidates, marked, possible: marked.length >= 2 ? [] : candidates.filter((d) => !marked.includes(d)) };
  }
  function toggleBookseller(date, day) {
    const { marked } = booksellerInfo(date);
    const next = marked.includes(day) ? marked.filter((d) => d !== day) : marked.concat(day);
    if (next.length > 2) return false;
    const all = Object.assign({}, Store.getPref('bookseller', {}));
    if (next.length) all[bookKey(date)] = next; else delete all[bookKey(date)];
    Store.setPref('bookseller', all);
    return true;
  }

  function dateAfter(date, days) {
    const g = globalDay(date) + days;
    return { year: Math.floor(g / 112) + 1, season: SEASONS[Math.floor((g % 112) / 28)].id, day: (g % 28) + 1 };
  }
  /** อีเวนต์ที่จะเริ่มหลังวันนี้ ภายใน span วัน เรียงตามวัน */
  function upcomingEvents(date, span = 28) {
    const out = [];
    const cal = SDV.calendar || { seasons: [], events: [] };
    let cart = false;
    const maybe = {};
    for (let i = 1; i <= span; i++) {
      const d = dateAfter(date, i);
      const s = cal.seasons.find((x) => x.id === d.season) || {};
      const push = (emoji, title, desc, endDay) => out.push({ emoji, title, desc, days: i, date: d, endDay: endDay || d.day });
      if (d.day === 1) push('🌱', 'เริ่มฤดู ' + seasonInfo(d.season).name, 'พืชที่ปลูกกลางแจ้งและโตในฤดูใหม่ไม่ได้จะเหี่ยว');
      (s.festivals || []).forEach((f) => { if (f.startDay === d.day) push('🎪', f.name, FEST_INFO[f.name] || '', f.endDay); });
      (cal.events || []).forEach((e) => { if (e.season === d.season && e.startDay === d.day) push(e.emoji, e.title, e.desc, e.endDay); });
      const wd = weekdayIndex(d.day);
      if (!cart && (wd === 4 || wd === 6)) { cart = true; push('🛒', 'Traveling Cart', 'Cindersap Forest · 06:00–20:00 (มาทุกวันศุกร์และอาทิตย์)'); }
      const book = booksellerInfo(d);
      if (book.marked.includes(d.day)) push('📚', 'Bookseller', 'Pelican Town · เปิดทั้งวัน');
      else if (book.possible.includes(d.day) && !maybe[bookKey(d)]) {
        maybe[bookKey(d)] = true; // ยังไม่รู้วันจริง: รวมเป็นแถวเดียวต่อฤดู
        const left = book.possible.filter((x) => x >= d.day);
        out.push({ emoji: '📚', title: 'Bookseller อาจมา', desc: 'วันที่เป็นไปได้: ' + left.join(', ') + ' (ยังไม่ได้ระบุวันจริง)', days: i, date: d, endDay: d.day, maybe: true });
      }
    }
    return out;
  }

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
            desc: (FEST_INFO[f.name] || 'เทศกาลประจำฤดู') + (f.startDay === f.endDay ? '' : ' · จัดวันที่ ' + f.startDay + '–' + f.endDay),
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
    const book = booksellerInfo(date);
    if (book.marked.includes(date.day)) {
      out.push({ emoji: '📚', title: 'Bookseller มาวันนี้', desc: 'แผงหนังสือใน Pelican Town เปิดทั้งวัน — ขายหนังสือเพิ่มทักษะและความสามารถพิเศษ', kind: 'recurring' });
    } else if (book.possible.includes(date.day)) {
      out.push({ emoji: '📚', title: 'Bookseller อาจมาวันนี้', desc: 'มาฤดูละ 2 วัน สุ่มต่างกันแต่ละเซฟ — ดูปฏิทินหน้าร้าน Pierre แล้วระบุวันจริงได้ที่ด้านล่าง', kind: 'maybe' });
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

  /** ที่ตกปลาเป็นชื่อไทยสั้น ๆ จากจุดในแผนที่ */
  function fishPlace(f) {
    const ids = (SDV.fishAt && SDV.fishAt[f.name]) || [];
    const text = ids.map((id) => SDV.places[id].name + (id === 'mines' && SDV.fishFloors[f.name] ? ' ชั้น ' + SDV.fishFloors[f.name].join('/') : '')).join(', ');
    const farm = typeof window !== 'undefined' && window.Farm && window.Farm.hasFish(f.name);
    return (text || f.location) + (farm ? ', ฟาร์มของเรา' : '');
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
  // ---------- อาชีพสาย Farming (Lv5 เลือก Rancher/Tiller · Artisan อยู่ใต้ Tiller จึงมี Tiller ด้วยเสมอ) ----------
  const FARM_PROFS = [
    { id: 'none', name: 'ไม่มี' },
    { id: 'tiller', name: 'Tiller (พืชผลสด +10%)' },
    { id: 'artisan', name: 'Tiller + Artisan (ของแปรรูป +40%)' },
    { id: 'rancher', name: 'Rancher (ของจากสัตว์ +20%)' },
  ];
  const SELL_MODES = [
    { id: 'raw', name: 'ขายผลสด' },
    { id: 'best', name: 'แบบที่กำไรสูงสุด' },
    { id: 'keg', name: 'หมักใน Keg (ไวน์/น้ำผัก/เบียร์)' },
    { id: 'jar', name: 'Preserves Jar (แยม/ผักดอง)' },
    { id: 'dehydrator', name: 'Dehydrator (ผลไม้แห้ง)' },
  ];
  function farmProf() {
    const v = Store.getPref('farmProf', null);
    if (FARM_PROFS.some((p) => p.id === v)) return v;
    return Store.getPref('cropTiller', false) ? 'tiller' : 'none'; // ค่าจากเวอร์ชันก่อน
  }
  /** ตั้งค่าหน้าปลูกพืชที่บันทึกไว้ (ใช้ร่วมกันระหว่างหน้า "วันนี้" กับ "ปลูกพืช") */
  function cropPrefs() {
    const prof = farmProf();
    const sell = Store.getPref('cropSell', 'raw');
    return {
      fert: Store.getPref('cropFert', 'none'),
      level: clamp(Number(Store.getPref('cropLevel', 5)) || 0, 0, 10),
      prof,
      tiller: prof === 'tiller' || prof === 'artisan',
      artisan: prof === 'artisan',
      sell: SELL_MODES.some((m) => m.id === sell) ? sell : 'raw',
    };
  }

  // ---------- แปรรูปพืช ----------
  // พืชที่ Keg ให้ของเฉพาะตัว: per = จำนวนพืชต่อของ 1 ชิ้น · noArtisan = อาชีพ Artisan ไม่เพิ่มราคา
  const KEG_SPECIAL = {
    'Hops': { product: 'Pale Ale', price: 300, days: 1.41 },
    'Wheat': { product: 'Beer', price: 200, days: 1.09 },
    'Tea Leaves': { product: 'Green Tea', price: 100, days: 0.11 },
    'Coffee Bean': { product: 'Coffee', price: 150, days: 0.08, per: 5, noArtisan: true },
  };
  /** วิธีแปรรูปที่พืชนี้ทำได้ — ราคาคิดจากราคาฐาน (คุณภาพพืชไม่มีผลกับของแปรรูป) */
  function processOptions(crop, artisan) {
    const a = crop.artisan || {};
    const p = crop.sellPrice;
    const out = [];
    const add = (id, product, price, days, per, noArtisan) => {
      const sale = Math.floor(price * (artisan && !noArtisan ? 1.4 : 1) + 1e-9);
      out.push({ id, product, price: sale, days, per: per || 1, perItem: sale / (per || 1) });
    };
    const s = KEG_SPECIAL[crop.name];
    if (s) add('keg', s.product, s.price, s.days, s.per, s.noArtisan);
    else if (a.wine) add('keg', crop.name + ' Wine', Math.floor(p * 3), 6.25);
    else if (a.juice) add('keg', crop.name + ' Juice', Math.floor(p * 2.25), 3.75);
    if (a.jelly) add('jar', crop.name + ' Jelly', p * 2 + 50, 2.5);
    else if (a.pickles) add('jar', 'Pickled ' + crop.name, p * 2 + 50, 2.5);
    if (a.wine) {
      if (crop.name === 'Grape') add('dehydrator', 'Raisins', 600, 1, 5);
      else add('dehydrator', 'Dried ' + crop.name, Math.floor(p * 7.5 + 25), 1, 5);
    }
    return out;
  }

  // ---------- ปศุสัตว์ ----------
  const HAY_COST = 50;
  /**
   * รายได้ต่อวันของสัตว์ 1 ตัวเมื่อโตแล้ว
   * opts: { season, prof, sell: 'raw'|'processed'|'best', large, hay }
   */
  function planAnimal(a, opts = {}) {
    const large = !!opts.large && !!a.rawLarge;
    const raw = large ? a.rawLarge : a.raw;
    const good = large ? a.goodLarge : a.good;
    const rawUnit = Math.floor(raw.price * (opts.prof === 'rancher' && !a.noRancher ? 1.2 : 1) + 1e-9);
    const goodUnit = Math.floor(good.price * (opts.prof === 'artisan' ? 1.4 : 1) + 1e-9);
    const goodQty = good.qty || 1;
    const processed = opts.sell === 'processed' || (opts.sell === 'best' && goodUnit * goodQty > rawUnit);
    const unit = processed ? goodUnit : rawUnit;
    const qty = processed ? goodQty : 1;
    const resting = !!a.noWinter && opts.season === 'winter';
    const hay = opts.hay ? HAY_COST : 0;
    const normalNet = (unit * qty) / a.every - hay;
    const perDay = resting ? 0 - hay : normalNet;
    // คืนทุน = วันโต + (ค่าตัว + ค่าหญ้าช่วงโต) ÷ กำไรต่อวัน
    const payback = a.price != null && !resting && normalNet > 0 ? Math.ceil(a.mature + (a.price + a.mature * hay) / normalNet) : null;
    return {
      processed, resting, large, unit, qty, hay, perDay, payback,
      product: processed ? good.name : raw.name,
      quality: processed ? ((large ? a.goodLargeQuality : a.goodQuality) || '') : '',
      input: raw.name,
      revenue: unit * qty,
    };
  }

  function planCrop(crop, date, opts = {}) {
    const fert = fertilizerById(opts.fert || 'none');
    const level = Number(opts.level) || 0;
    const tiller = !!opts.tiller || !!opts.artisan;
    const sell = opts.sell || 'raw';
    const g = effectiveGrowDays(crop, fert.speed);
    const avail = plantDaysLeft(date); // คืนที่เหลือถึงวันที่ 28
    const base = { growDays: g, fits: false, harvests: 0, profit: 0, perDay: 0, revenue: 0, qualityMult: 1 };
    if (!crop.seasons.includes(date.season) || g > avail) return base;

    const harvests = crop.regrowDays ? 1 + Math.floor((avail - g) / crop.regrowDays) : 1;
    const mult = qualityMultiplier(level, fert.fertLevel);
    const y = crop.expectedYield || 1;
    const extra = Math.max(0, y - 1); // ผลผลิตเสริมเป็นคุณภาพปกติ (เศษส่วนได้ เช่น มันฝรั่ง 0.2)
    const rawPerHarvest = (crop.sellPrice * mult + extra * crop.sellPrice) * (tiller ? 1.1 : 1);
    // แปรรูป: ทุกชิ้นได้ราคาเท่ากัน · ทำแบบที่เลือกไม่ได้ → ใช้ราคาขายสด (process = null)
    let process = null;
    if (sell !== 'raw') {
      process = processOptions(crop, !!opts.artisan)
        .filter((o) => sell === 'best' || o.id === sell)
        .sort((a, b) => b.perItem - a.perItem)[0] || null;
      if (sell === 'best' && process && process.perItem * y <= rawPerHarvest) process = null;
    }
    const perHarvest = process ? process.perItem * y : rawPerHarvest;
    const revenue = perHarvest * harvests;
    const hasSeedCost = crop.seedCost != null;
    const seedCost = hasSeedCost ? crop.seedCost : 0;
    const profit = revenue - seedCost;
    const daysUsed = crop.regrowDays ? daysLeftIncl(date) : g;
    const perDay = daysUsed > 0 ? profit / daysUsed : 0;
    const firstDay = date.day + g;
    return {
      fits: true,
      process,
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
    if (source === 'shipped') return SDV.perfection.shipped;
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
    return Math.min(Math.max(n, perfLegacyCount(cat)), cat.count);
  }
  /** จำนวนที่เคยกรอกเองก่อนหมวดนี้จะมีเช็กลิสต์ — ใช้ค่าที่มากกว่าจนกว่าจะติ๊กเกินหรือผู้ใช้ล้าง */
  function perfLegacyCount(cat) {
    return cat.source === 'shipped' ? clamp(Number(Store.getCounter(cat.id)) || 0, 0, cat.count) : 0;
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

  // ---------- ของที่ยังขาด (บันเดิล + ปลา) เทียบกับฤดู/อากาศ/วันที่ ----------
  const SOON_DAYS = 7;
  /** ไอเทมที่ยังต้องส่งบันเดิล [{ name, bundles: [{ b, qty }] }] — ข้ามบันเดิลที่ครบแล้วและช่องที่จ่ายเป็นเงิน */
  function neededItems() {
    const map = new Map();
    SDV.bundles.list.forEach((b) => {
      if (isBundleDone(b)) return;
      b.items.forEach((it) => {
        if (/^[\d,]+g$/.test(it.name) || Store.isChecked(keyBundle(b.id, it.name))) return;
        if (!map.has(it.name)) map.set(it.name, { name: it.name, bundles: [] });
        map.get(it.name).bundles.push({ b, qty: it.quantity });
      });
    });
    return Array.from(map.values());
  }
  function nextSeasonId(id) { return SEASONS[(seasonIndex(id) + 1) % 4].id; }
  /**
   * ของชิ้นนี้หาได้วันนี้ไหม → { kind, state, how, last?, wait? }
   * state: 'now' หาได้วันนี้ · 'wait' ฤดูนี้มีแต่วันนี้ยังไม่ได้ (เช่น ต้องรอฝน) · 'always' ไม่ขึ้นกับฤดู · 'later' ฤดูนี้ไม่มีแล้ว
   * last = วันสุดท้ายของฤดูนี้ที่ยังหาทัน (มีเฉพาะของที่ฤดูหน้าไม่มี)
   */
  function availability(name, date) {
    const S = SDV.sources;
    const get = S.get[name];
    const inSeason = (seasons, kind, how, last) => {
      if (!seasons.includes(date.season)) return { kind, state: 'later', how };
      if (seasons.length === 4) return { kind, state: 'always', how };
      const r = { kind, state: 'now', how };
      if (!seasons.includes(nextSeasonId(date.season))) r.last = last || 28;
      return r;
    };
    const f = SDV.fish.find((x) => x.name === name);
    if (f) {
      if (f.category === 'night-market') {
        const on = date.season === 'winter' && date.day <= 17;
        return on ? { kind: 'fish', state: date.day >= 15 ? 'now' : 'wait', how: fishPlace(f), last: 17, wait: date.day < 15 ? 'Night Market วันที่ 15–17' : '' } : { kind: 'fish', state: 'later', how: fishPlace(f) };
      }
      // ฤดูหนาวฝนไม่ตก ปลาที่ต้องรอฝนจึงถือว่าหาไม่ได้
      const r = inSeason(f.weather === 'rainy' ? f.seasons.filter((s) => s !== 'winter') : f.seasons, 'fish', fishPlace(f) + (f.time ? ' · ' + f.time : ''));
      if ((r.state === 'now' || r.state === 'always') && f.weather === 'rainy' && date.weather !== 'rainy') { r.state = 'wait'; r.wait = 'ต้องรอวันฝนตก'; }
      if ((r.state === 'now' || r.state === 'always') && f.weather === 'sunny' && date.weather === 'rainy') { r.state = 'wait'; r.wait = 'ต้องรอวันแดดออก'; }
      return r;
    }
    if (name === 'Winter Root' || name === 'Snow Yam') return inSeason(['winter'], 'forage', get);
    const forage = S.forage[name];
    if (forage) {
      const here = forage[date.season];
      const how = here ? here.slice(0, 3).join(', ') : '';
      if (name !== 'Blackberry' && get) return { kind: 'forage', state: 'always', how: get };
      return inSeason(Object.keys(forage), 'forage', name === 'Blackberry' && here ? how + ' · ' + get : how);
    }
    if (S.trees[name]) return inSeason(S.trees[name], 'tree', 'ต้องมีต้นที่โตแล้ว');
    if (get) {
      if (date.season === 'winter' && (name === 'Honey' || name === 'Truffle')) return { kind: 'other', state: 'later', how: get };
      return { kind: 'other', state: 'always', how: get };
    }
    const c = SDV.crops.find((x) => x.name === name);
    if (c) {
      const grow = effectiveGrowDays(c, fertilizerById(cropPrefs().fert).speed);
      const r = inSeason(c.seasons, 'crop', 'ปลูกวันนี้ โต ' + grow + ' วัน', 28 - grow);
      if (r.last != null && date.day > r.last) return { kind: 'crop', state: 'later', how: 'ปลูกไม่ทันแล้วในฤดูนี้' };
      if (r.last != null) r.how = 'โต ' + grow + ' วัน ปลูกช้าสุดวันที่ ' + r.last;
      return r;
    }
    return { kind: 'other', state: 'always', how: '' };
  }
  /** สรุปของที่ยังขาดสำหรับหน้า "วันนี้" */
  function missingToday(date) {
    const out = { soon: [], now: [], always: [], later: 0, museum: [] };
    const items = neededItems();
    const inBundle = new Set(items.map((x) => x.name));
    SDV.fish.forEach((f) => {
      if (!inBundle.has(f.name) && !Store.isChecked(keyPerf('fish', f.name))) items.push({ name: f.name, bundles: [], fishOnly: true });
    });
    items.forEach((x) => {
      const a = availability(x.name, date);
      const row = Object.assign({}, x, a);
      if (a.state !== 'later' && a.last != null && a.last - date.day < SOON_DAYS) { row.left = a.last - date.day; out.soon.push(row); return; }
      if (x.fishOnly) return; // ปลาที่ไม่อยู่ในบันเดิลมีหัวข้อของตัวเองแล้ว
      if (a.state === 'now') out.now.push(row);
      else if (a.state === 'always') out.always.push(row);
      else out.later++;
    });
    out.soon.sort((a, b) => (b.bundles.length > 0) - (a.bundles.length > 0) || a.left - b.left || a.name.localeCompare(b.name));
    const m = SDV.museum;
    out.museum = m.artifacts.concat(m.minerals).filter((n) => !Store.isChecked(keyMuseum(n)));
    return out;
  }
  /** จุดหาของพิพิธภัณฑ์ เป็นข้อความ */
  function museumSource(name) {
    const s = SDV.sources.museum[name];
    const out = [];
    if (s && s[0].length) out.push('ขุดจุดหนอนที่ ' + s[0].join(', '));
    if (s && s[1].length) out.push('ทุบ ' + s[1].join(', '));
    if (SDV.sources.get[name] && !(s && s[1].length)) out.push(SDV.sources.get[name]);
    return out.join(' · ');
  }

  // ---------- ของขวัญ ----------
  /** วันนี้ให้ของขวัญคนนี้ได้ไหม: วันละชิ้น สัปดาห์ละ 2 ชิ้น (วันเกิดให้ได้แม้ครบ 2) */
  function giftStatus(npc, date) {
    const gifts = Store.giftsFor(npc.id);
    const birthday = daysUntilBirthday(date, npc.birthday) === 0;
    if (npc.id === 'kent' && date.year < 2) return 'away';
    if (gifts.some((g) => g.day === date.day && g.season === date.season)) return 'today';
    return gifts.length >= 2 && !birthday ? 'full' : 'open';
  }

  window.Logic = {
    SEASONS, WEEKDAYS, PERIODS, FERTILIZERS,
    fmt, fmtDec, esc, clamp,
    seasonIndex, seasonInfo, weekdayIndex, weekdayName, globalDay, weekKey,
    plantDaysLeft, daysLeftIncl, dateLabel,
    booksellerInfo, toggleBookseller, upcomingEvents, dateAfter,
    daysUntilBirthday, upcomingBirthdays, birthdayText, countdownText,
    eventsFor,
    parseClock, parseTimeWindows, overlapsPeriod, fishWeatherLabel, fishForDate, fishPlace,
    fertilizerById, qualityBreakdown, qualityMultiplier, effectiveGrowDays, planCrop, cropsForDate,
    FARM_PROFS, SELL_MODES, farmProf, cropPrefs, processOptions, planAnimal, HAY_COST,
    keyBundle, keyMuseum, keyPerf,
    bundleCheckedCount, isBundleDone, bundleProgress, museumProgress,
    perfNameList, perfCategoryDone, perfLegacyCount, perfectionSummary, giftCountThisWeek,
    neededItems, availability, missingToday, museumSource, giftStatus,
  };
})();
