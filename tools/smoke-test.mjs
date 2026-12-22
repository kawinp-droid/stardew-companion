#!/usr/bin/env node
/**
 * ทดสอบตรรกะหลัก (data + logic + store) แบบไม่ต้องใช้เบราว์เซอร์
 * วิธีใช้:  node tools/smoke-test.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DATA = ['meta', 'npcs', 'schedules', 'crops', 'fish', 'bundles', 'museum', 'buildings', 'animals', 'uses', 'shops', 'sources', 'places', 'zoom', 'farms', 'monsters', 'names-th', 'perfection', 'calendar'];

// ---------- minimal browser-ish environment ----------
const storage = new Map();
const localStorage = {
  getItem: (k) => (storage.has(k) ? storage.get(k) : null),
  setItem: (k, v) => storage.set(k, String(v)),
  removeItem: (k) => storage.delete(k),
};
const sandbox = { console, localStorage, setTimeout, clearTimeout };
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
vm.createContext(sandbox);

function load(rel) {
  const code = fs.readFileSync(path.join(ROOT, rel), 'utf8');
  vm.runInContext(code, sandbox, { filename: rel });
}

DATA.forEach((n) => load('data/' + n + '.js'));
// store.js อ้าง window.Logic.weekKey ตอนเรียกใช้จริง — โหลด logic ก่อน
load('js/logic.js');
load('js/store.js');
load('js/ui.js');
load('js/guide.js');
load('data/item-images.js');
load('data/game-images.js');
load('js/shops.js');
load('js/schedule.js');
load('js/search.js');
load('js/farm.js');
load('js/map.js');

const { Logic: L, Store, SDV } = sandbox;
const results = [];
function check(name, cond, detail) {
  results.push({ name, ok: !!cond, detail });
  if (!cond) console.error('  ✗ ' + name + (detail !== undefined ? '  → ' + JSON.stringify(detail) : ''));
}
function near(a, b, eps = 1e-6) { return Math.abs(a - b) <= eps; }

// ---------- ตารางเดินของชาวเมือง ----------
{
  const S = SDV.schedules.npc;
  const go = (id, season, day, weather, year) => sandbox.Schedule.forDate(S[id], { season, day, weather: weather || 'sunny', year: year || 1 });
  const where = (r) => r.steps.map((x) => x[0] + ' ' + (x[1] < 0 ? 'bed' : SDV.schedules.places[x[1]].join('/'))).join('|');
  const ids = Object.keys(S);
  let bad = '';
  for (const id of ids) for (const season of ['spring', 'summer', 'fall', 'winter']) for (let day = 1; day <= 28; day++) for (const w of ['sunny', 'rainy']) {
    const r = go(id, season, day, w);
    if (!r.length || r.some((v) => v.steps.some((x) => !Array.isArray(x) || !(x[1] < SDV.schedules.places.length) || x[0] > 2600))) bad = bad || [id, season, day, w].join(' ');
    if (r.some((v, i) => v.steps.some((x, j) => j && x[0] < v.steps[j - 1][0]))) bad = bad || 'order ' + [id, season, day, w].join(' ');
  }
  check('schedule: every villager resolves on every day', !bad, bad);
  check('schedule: npc without schedule = wizard, dwarf, krobus', SDV.npcs.filter((n) => !S[n.id]).map((n) => n.id).sort().join() === 'dwarf,krobus,wizard');
  check('schedule: Wed follows Tue for Penny', where(go('penny', 'spring', 2)[0]) === where(go('penny', 'spring', 3)[0]) && /พิพิธภัณฑ์/.test(where(go('penny', 'spring', 2)[0])));
  check('schedule: fixed date beats rain', /คลินิก/.test(where(go('pam', 'spring', 25, 'rainy')[0])));
  check('schedule: rain has two versions for Penny', go('penny', 'spring', 4, 'rainy').length === 2);
  check('schedule: Pam changes after the bus', go('pam', 'spring', 1).length === 2 && /ป้ายรถบัส/.test(where(go('pam', 'spring', 1)[0])));
  check('schedule: hearts branch on day 9 for Penny', go('penny', 'spring', 9).length > 1);
  check('schedule: Desert Festival', /ทะเลทราย/.test(where(go('penny', 'spring', 16)[0])));
  Store.setPref && SDV.npcs.forEach((n) => { const h = sandbox.Schedule.dialogHtml(n.id); if (/undefined|NaN|\[object/.test(h)) bad = n.id; });
  check('schedule: dialogs render', !bad, bad);
}

// ---------- data integrity ----------
check('npcs = 34', SDV.npcs.length === 34, SDV.npcs.length);
check('crops = 47', SDV.crops.length === 47, SDV.crops.length);
check('fish = 72', SDV.fish.length === 72, SDV.fish.length);
check('bundles = 31', SDV.bundles.list.length === 31, SDV.bundles.list.length);
check('museum = 95', SDV.museum.artifacts.length + SDV.museum.minerals.length === 95);
check('buildings = 25', SDV.buildings.length === 25, SDV.buildings.length);
check('perfection weight sums to 100', SDV.perfection.categories.reduce((s, c) => s + c.weight, 0) === 100);
check('all npc birthdays valid', SDV.npcs.every((n) => ['spring', 'summer', 'fall', 'winter'].includes(n.birthday.season) && n.birthday.day >= 1 && n.birthday.day <= 28));
const bundleIds = new Set(SDV.bundles.list.map((b) => b.id));
check('bundle ids unique', bundleIds.size === SDV.bundles.list.length);
check('all bundles reference known rooms', SDV.bundles.list.every((b) => SDV.bundles.rooms.some((r) => r.id === b.room)));
check('every room has at least 1 bundle', SDV.bundles.rooms.every((r) => SDV.bundles.list.some((b) => b.room === r.id)));
check('bundle items <= itemsRequired? (required <= items)', SDV.bundles.list.every((b) => b.itemsRequired <= b.items.length && b.itemsRequired >= 1));
const dupCheck = [];
for (const b of SDV.bundles.list) { const s = new Set(b.items.map((i) => i.name)); if (s.size !== b.items.length) dupCheck.push(b.name); }
check('no duplicate items inside a bundle', dupCheck.length === 0, dupCheck);
check('fish seasons non-empty & valid', SDV.fish.every((f) => f.seasons.length > 0 && f.seasons.every((s) => ['spring', 'summer', 'fall', 'winter'].includes(s))));
check('perf fish list matches fish count', L.perfNameList('fish').length === 72);
check('perf cooking list = 81', L.perfNameList('cooking').length === 81);
check('perf crafting list = 149', L.perfNameList('crafting').length === 149);

// ---------- date logic ----------
check('weekdayIndex day1 = Monday', L.weekdayIndex(1) === 0);
check('weekdayIndex day7 = Sunday', L.weekdayIndex(7) === 6);
check('weekdayName(day 7) = วันอาทิตย์', L.weekdayName({ day: 7 }) === 'วันอาทิตย์');
check('plantDaysLeft(day 1) = 27', L.plantDaysLeft({ day: 1 }) === 27);
check('plantDaysLeft(day 28) = 0', L.plantDaysLeft({ day: 28 }) === 0);
// สัปดาห์ของขวัญเริ่มวันอาทิตย์ (day 7, 14, 21, 28) — วันจันทร์–เสาร์อยู่ในสัปดาห์เดียวกัน
check('weekKey spring 1 (Mon) y1 = 0', L.weekKey({ year: 1, season: 'spring', day: 1 }) === 0);
check('weekKey spring 6 (Sat) y1 = 0', L.weekKey({ year: 1, season: 'spring', day: 6 }) === 0);
check('weekKey spring 7 (Sun) y1 = 1', L.weekKey({ year: 1, season: 'spring', day: 7 }) === 1);
check('weekKey spring 7 and 8 same week', L.weekKey({ year: 1, season: 'spring', day: 7 }) === L.weekKey({ year: 1, season: 'spring', day: 8 }));
check('weekKey spring 6→7 changes (Sunday reset)', L.weekKey({ year: 1, season: 'spring', day: 6 }) !== L.weekKey({ year: 1, season: 'spring', day: 7 }));
check('weekKey spring 13→14 changes (Sunday reset)', L.weekKey({ year: 1, season: 'spring', day: 13 }) !== L.weekKey({ year: 1, season: 'spring', day: 14 }));
check('weekKey summer 1 y1 = 4', L.weekKey({ year: 1, season: 'summer', day: 1 }) === 4);
check('weekKey spring 28 (Sun) and summer 1 (Mon) same week', L.weekKey({ year: 1, season: 'spring', day: 28 }) === L.weekKey({ year: 1, season: 'summer', day: 1 }));
check('weekKey summer 6→7 changes (Sunday reset)', L.weekKey({ year: 1, season: 'summer', day: 6 }) !== L.weekKey({ year: 1, season: 'summer', day: 7 }));
check('weekKey spring 1 y2 = 16', L.weekKey({ year: 2, season: 'spring', day: 1 }) === 16);

// ---------- birthdays ----------
const abigail = SDV.npcs.find((n) => n.name === 'Abigail');
check('Abigail birthday fall 13', abigail.birthday.season === 'fall' && abigail.birthday.day === 13);
check('daysUntilBirthday same day = 0', L.daysUntilBirthday(abigail.birthday, abigail.birthday) === 0);
check('daysUntilBirthday fall 12 = 1', L.daysUntilBirthday({ year: 1, season: 'fall', day: 12 }, abigail.birthday) === 1);
check('daysUntilBirthday wrap: fall 14 → 111', L.daysUntilBirthday({ year: 1, season: 'fall', day: 14 }, abigail.birthday) === 111);
const up = L.upcomingBirthdays({ year: 1, season: 'spring', day: 1 }, 3);
check('upcomingBirthdays returns sorted 3', up.length === 3 && up.every((x, i) => i === 0 || up[i - 1].days <= x.days));

// ---------- events ----------
const evSun = L.eventsFor({ year: 1, season: 'spring', day: 7 });
check('Sunday includes gift reset note', evSun.some((e) => /รีเซ็ตของขวัญ/.test(e.title)));
check('Egg Festival on spring 13', L.eventsFor({ year: 1, season: 'spring', day: 13 }).some((e) => e.kind === 'festival' && /Egg Festival/.test(e.title)));
check('Traveling Cart on Friday (spring 5)', L.eventsFor({ year: 1, season: 'spring', day: 5 }).some((e) => /Traveling Cart/.test(e.title)));
check('no Traveling Cart on Monday (spring 1)', !L.eventsFor({ year: 1, season: 'spring', day: 1 }).some((e) => /Traveling Cart/.test(e.title)));
check('Salmonberry season active spring 16', L.eventsFor({ year: 1, season: 'spring', day: 16 }).some((e) => /Salmonberry/.test(e.title)));
{
  const S = sandbox.Store, sp = (day) => ({ year: 1, season: 'spring', day });
  const book = (day) => (L.eventsFor(sp(day)).find((e) => /Bookseller/.test(e.title)) || {}).title;
  check('Bookseller: unmarked day is only "maybe"', book(11) === 'Bookseller อาจมาวันนี้' && !book(13));
  L.toggleBookseller(sp(1), 12); L.toggleBookseller(sp(1), 22);
  check('Bookseller: only marked days show', book(12) === 'Bookseller มาวันนี้' && !book(11) && !book(25));
  check('Bookseller: third day refused', L.toggleBookseller(sp(1), 25) === false);
  check('Bookseller: other year not affected', L.booksellerInfo({ year: 2, season: 'spring', day: 1 }).marked.length === 0);
  const up = L.upcomingEvents(sp(1));
  check('upcoming: marked days, festivals, sorted', up.filter((e) => e.title === 'Bookseller').map((e) => e.days).join() === '11,21' && up.some((e) => e.title === 'Egg Festival' && e.days === 12) && up.every((e, i) => !i || up[i - 1].days <= e.days));
  const ny = L.upcomingEvents({ year: 1, season: 'winter', day: 28 });
  check('upcoming: crosses into next year', ny[0].days === 1 && ny[0].date.year === 2 && ny[0].date.season === 'spring');
  S.setPref('bookseller', {});
}

// ---------- fish ----------
const puffer = SDV.fish.find((f) => f.name === 'Pufferfish');
const pTimes = L.parseTimeWindows(puffer.time);
check('Pufferfish time parses to 12:00–16:00', pTimes && pTimes.length === 1 && pTimes[0][0] === 720 && pTimes[0][1] === 960, pTimes);
check('Pufferfish not in afternoon(12-18)? overlaps → yes', L.overlapsPeriod(puffer.time, 'afternoon'));
check('Pufferfish not in evening(18-24)', !L.overlapsPeriod(puffer.time, 'evening'));
const fishSummerRain = L.fishForDate({ year: 1, season: 'summer', day: 2, weather: 'rainy' });
check('rainy summer excludes sunny-only fish (Pufferfish)', !fishSummerRain.some((f) => f.name === 'Pufferfish'));
const fishSummerSunny = L.fishForDate({ year: 1, season: 'summer', day: 2, weather: 'sunny' });
check('sunny summer includes Pufferfish', fishSummerSunny.some((f) => f.name === 'Pufferfish'));
check('fishForDate all fish valid for date', fishSummerSunny.every((f) => f.seasons.includes('summer')));
const fishWinter = L.fishForDate({ year: 1, season: 'winter', day: 1, weather: 'sunny' }, { period: 'morning' });
check('winter morning has fish', fishWinter.length > 0, fishWinter.length);

// ---------- crop math ----------
const crops = Object.fromEntries(SDV.crops.map((c) => [c.name, c]));
const parsnip = crops['Parsnip'];
const d1 = { year: 1, season: 'spring', day: 1, weather: 'sunny' };
let plan = L.planCrop(parsnip, d1, { fert: 'none', level: 0, tiller: false });
check('Parsnip day1 Lv0: grow 4d, 1 harvest', plan.fits && plan.growDays === 4 && plan.harvests === 1, plan);
// Lv0 ไม่ใส่ปุ๋ย: goldRoll = 0.01 → gold 1%, silver (0.99×0.02), base ที่เหลือ → mult = 1.00995
const M00 = 0.01 * 1.5 + 0.99 * 0.02 * 1.25 + (0.99 - 0.99 * 0.02) * 1;
check('Parsnip day1 Lv0: revenue 35×1.00995, seed 20', near(plan.revenue, 35 * M00) && plan.seedCost === 20 && near(plan.profit, 35 * M00 - 20), plan);
check('Parsnip day1 Lv0: mult = 1.00995, perDay = profit/4', near(plan.qualityMult, M00, 1e-12) && near(plan.perDay, (35 * M00 - 20) / 4), { q: plan.qualityMult, pd: plan.perDay });
check('Parsnip firstDay = 5, lastDay = 5', plan.firstDay === 5 && plan.lastDay === 5);

const potato = crops['Potato'];
plan = L.planCrop(potato, d1, { fert: 'none', level: 0, tiller: false });
check('Potato expectedYield 1.2 & grow 6', potato.expectedYield === 1.2 && plan.growDays === 6 && plan.fits, { ey: potato.expectedYield, g: potato.growDays });
// ขาย 80: ชิ้นแรกคิดคุณภาพ (80×M00) + ชิ้นเสริมเฉลี่ย 0.2 ชิ้นเป็นคุณภาพปกติ (0.2×80)
check('Potato day1 Lv0: revenue = 80×(M00+0.2), profit −50', near(plan.revenue, 80 * (M00 + 0.2)) && near(plan.profit, 80 * (M00 + 0.2) - 50), plan);

const strawberry = crops['Strawberry'];
// Strawberry: grow 8, regrow 4, day 1 spring → harvests = 1 + floor((27-8)/4)= 1+4 = 5
plan = L.planCrop(strawberry, d1, { fert: 'none', level: 0, tiller: false });
check('Strawberry day1 regrow harvests = 5', plan.fits && plan.growDays === 8 && plan.harvests === 5 && plan.firstDay === 9 && plan.lastDay === 25, plan);

// fitting boundary
plan = L.planCrop(parsnip, { year: 1, season: 'spring', day: 24 }, {});
check('Parsnip day24 (4 nights left) fits exactly', plan.fits && plan.growDays === 4, plan);
plan = L.planCrop(parsnip, { year: 1, season: 'spring', day: 25 }, {});
check('Parsnip day25 (3 nights left) does not fit', plan.fits === false);
plan = L.planCrop(parsnip, d1, { fert: 'speedgro' });
check('Parsnip day1 with Speed-Gro: grow = 4 - ceil(0.4) = 3', plan.growDays === 3, plan);
plan = L.planCrop(strawberry, d1, { fert: 'speedgro' });
check('Strawberry Speed-Gro: grow 8-1=7 → harvests 1+floor((27-7)/4)=6', plan.growDays === 7 && plan.harvests === 6, plan);
plan = L.planCrop(strawberry, d1, { fert: 'deluxespeedgro' });
check('Strawberry Deluxe SG: grow 8-2=6 → harvests 1+floor((27-6)/4)=6', plan.growDays === 6 && plan.harvests === 6, plan);

// quality — เทียบค่าตาราง wiki (Farming 10 ไม่ใส่ปุ๋ย: base 45.8%, silver 33.2%, gold 21%, avg 1.18795)
const q10 = L.qualityBreakdown(10, 0);
check('Lv10 no fert: base .4582 silver .3318 gold .21', near(q10.base, 0.4582) && near(q10.silver, 0.3318) && near(q10.gold, 0.21) && q10.iridium === 0, q10);
check('qualityMultiplier(10, 0) = 1.18795', near(L.qualityMultiplier(10, 0), 1.18795, 1e-9), L.qualityMultiplier(10, 0));
check('qualityMultiplier(0, 0) = 1.00995', near(L.qualityMultiplier(0, 0), 1.00995, 1e-9), L.qualityMultiplier(0, 0));
// Deluxe Lv0: ตาราง wiki 84.1% / 10.4% / 5.5% (avg 1.32), ไม่มี base
const q0d = L.qualityBreakdown(0, 3);
check('Deluxe at Lv0: iridium .055, gold .10395, silver rest, base 0', near(q0d.iridium, 0.055) && near(q0d.gold, 0.10395) && near(q0d.silver, 0.84105) && near(q0d.base, 0) && near(q0d.iridium + q0d.gold + q0d.silver + q0d.base, 1), q0d);
check('qualityMultiplier(0, 3) ≈ 1.3172', near(L.qualityMultiplier(0, 3), 1.3172375, 1e-9), L.qualityMultiplier(0, 3));
// Deluxe Lv10: ตาราง wiki 11.3% / 48.2% / 40.5% (avg 1.67)
const qMax = L.qualityBreakdown(10, 3);
check('Deluxe at Lv10: silver .11305, gold .48195, iridium .405, base 0', near(qMax.silver, 0.11305) && near(qMax.gold, 0.48195) && near(qMax.iridium, 0.405) && qMax.base === 0, qMax);
check('qualityMultiplier(10, 3) = 1.6742375', near(L.qualityMultiplier(10, 3), 1.6742375, 1e-9), L.qualityMultiplier(10, 3));
check('quality probabilities in [0,1]', [qMax.base, qMax.silver, qMax.gold, qMax.iridium].every((x) => x >= 0 && x <= 1));
const q5 = L.qualityBreakdown(5, 2);
check('quality(5, quality fert) sums to 1', near(q5.base + q5.silver + q5.gold + q5.iridium, 1));

// tiller
const pA = L.planCrop(parsnip, d1, { level: 5, tiller: false });
const pB = L.planCrop(parsnip, d1, { level: 5, tiller: true });
check('Tiller multiplies gross revenue by 1.1', near(pB.revenue, pA.revenue * 1.1) && near(pA.revenue, 35 * L.qualityMultiplier(5, 0)));
check('cropsForDate only current season', L.cropsForDate(d1, {}).every((r) => r.crop.seasons.includes('spring')));
check('cropsForDate spring day 1 has fitting crops', L.cropsForDate(d1, {}).filter((r) => r.plan.fits).length >= 5);
// seed cost null behavior
const noSeed = SDV.crops.filter((c) => c.seedCost == null);
check('some crops have no seed cost (null)', noSeed.length > 0, noSeed.map((c) => c.name));
for (const c of noSeed) {
  const p = L.planCrop(c, { year: 1, season: c.seasons[0], day: 1 }, {});
  check('no-seed crop ' + c.name + ' flagged hasSeedCost=false', p.hasSeedCost === false || !p.fits);
}

// ---------- store + progress ----------
Store.setDate({ year: 1, season: 'spring', day: 1, weather: 'sunny' });
const b0 = L.bundleProgress();
check('bundleProgress 0/31 initially', b0.done === 0 && b0.total === 31, b0);
const springForage = SDV.bundles.list.find((b) => b.name === 'Spring Foraging Bundle');
for (const it of springForage.items) Store.toggle(L.keyBundle(springForage.id, it.name));
check('bundle done after all items checked', L.isBundleDone(springForage));
check('bundleProgress 1/31', L.bundleProgress().done === 1);
Store.toggle(L.keyBundle(springForage.id, springForage.items[0].name));
check('bundle undone after untick (4 required)', !L.isBundleDone(springForage));
// choose-N bundle
const crabPot = SDV.bundles.list.find((b) => b.name === 'Crab Pot Bundle');
crabPot.items.slice(0, 5).forEach((it) => Store.toggle(L.keyBundle(crabPot.id, it.name)));
check('Crab Pot bundle: 5 of 10 items → done', L.isBundleDone(crabPot), L.bundleCheckedCount(crabPot));
crabPot.items.slice(0, 5).forEach((it) => Store.toggle(L.keyBundle(crabPot.id, it.name)));

const mp0 = L.museumProgress();
check('museumProgress 0/95 initially', mp0.done === 0 && mp0.total === 95);
Store.toggle(L.keyMuseum(SDV.museum.artifacts[0]));
Store.toggle(L.keyMuseum(SDV.museum.minerals[0]));
check('museumProgress 2/95 after 2 donations', L.museumProgress().done === 2);

// perfection
let sum = L.perfectionSummary();
check('perfection starts 0%', near(sum.percent, 0) && sum.total === 100, sum.percent);
Store.setCounter('farmer-level', 50, 50);
sum = L.perfectionSummary();
check('farmer-level full → 5%', near(sum.percent, 5, 1e-9), sum.percent);
Store.setCounter('farmer-level', 999, 50);
check('counter clamps at max', Store.getCounter('farmer-level') === 50);
Store.setCounter('farmer-level', 25, 50);
sum = L.perfectionSummary();
check('farmer-level half → 2.5%', near(sum.percent, 2.5, 1e-9), sum.percent);
// fish list
const firstFish = SDV.fish[0];
Store.toggle(L.keyPerf('fish', firstFish.name));
sum = L.perfectionSummary();
check('1 fish caught → +10/72 %', near(sum.percent, 2.5 + (1 / 72) * 10, 1e-9), sum.percent);
check('fish category counting', sum.per['fish-caught'].done === 1);
// all 72 fish → 100% for that category
for (const f of SDV.fish) Store.setChecked(L.keyPerf('fish', f.name), true);
sum = L.perfectionSummary();
check('all fish → fish category 100%', near(sum.per['fish-caught'].frac, 1));
check('perfection percent = 2.5 + 10 = 12.5', near(sum.percent, 12.5, 1e-9), sum.percent);

// gifts / week reset
Store.setDate({ year: 1, season: 'spring', day: 1 });
check('addGift 1 ok', Store.addGift('abigail', 'love') === true);
check('addGift 2 ok', Store.addGift('abigail', 'like') === true);
check('addGift 3 blocked', Store.addGift('abigail', 'love') === false);
check('giftsFor = 2', Store.giftsFor('abigail').length === 2);
Store.removeGift('abigail', 0);
check('removeGift leaves 1', Store.giftsFor('abigail').length === 1 && Store.giftsFor('abigail')[0].reaction === 'like');
// สัปดาห์ของขวัญเริ่มวันอาทิตย์: ของที่ให้วันจันทร์ (day 1) ยังอยู่ถึงเสาร์ (day 6) แล้วรีเซ็ตเช้าวันอาทิตย์ (day 7)
Store.setDate({ day: 6 });
check('gifts persist through Saturday (day 6)', Store.giftsFor('abigail').length === 1);
Store.setDate({ day: 7 });
check('gifts reset on Sunday morning (day 7)', Store.giftsFor('abigail').length === 0);
check('addGift allowed again on Sunday', Store.addGift('abigail', 'neutral') === true);
// ขอบสัปดาห์ถัดไป: เสาร์ day 13 → อาทิตย์ day 14
Store.setDate({ day: 13 });
const satCount = Store.giftsFor('abigail').length;
Store.setDate({ day: 14 });
check('week resets on Sunday day 14', satCount === 1 && Store.giftsFor('abigail').length === 0);
// ข้ามฤดู: อาทิตย์ day 28 → จันทร์ day 1 ฤดูถัดไป ยังอยู่สัปดาห์เดียวกัน แล้วรีเซ็ตอาทิตย์ day 7 ของฤดูใหม่
Store.setDate({ year: 1, season: 'spring', day: 28 });
Store.addGift('abigail', 'love');
Store.setDate({ season: 'summer', day: 1 });
check('gift persists across season boundary within same week (spring 28 → summer 1)', Store.giftsFor('abigail').length === 1);
Store.setDate({ season: 'summer', day: 6 });
check('gift persists to summer 6 (Saturday)', Store.giftsFor('abigail').length === 1);
Store.setDate({ season: 'summer', day: 7 });
check('gift resets on summer 7 (Sunday)', Store.giftsFor('abigail').length === 0);
Store.setDate({ year: 1, season: 'spring', day: 1 });
Store.resetAll();

// persistence round-trip
Store.setPref('cropFert', 'quality');
Store.setPref('builder', { coop: 2 });
const exported = Store.exportJSON();
Store.resetAll();
check('resetAll clears state', Store.getPref('cropFert', 'none') === 'none' && L.perfectionSummary().percent === 0);
Store.importJSON(exported);
check('import restores prefs', Store.getPref('cropFert') === 'quality' && Store.getPref('builder').coop === 2);
let threw = false;
try { Store.importJSON('{bad json'); } catch (e) { threw = true; }
check('importJSON rejects bad JSON', threw);
threw = false;
try { Store.importJSON('{"foo":1}'); } catch (e) { threw = true; }
check('importJSON rejects wrong shape', threw);
Store.resetAll();
Store.setDate({ year: 1, season: 'spring', day: 1, weather: 'sunny' });

// exportJSON string must not contain "</script"
check('export JSON has no </script sequence', !/<\/script/i.test(Store.exportJSON()));

// ---------- รูปจริงจาก Wiki (data/wiki.js + assets/wiki/i/) ----------
load('data/wiki.js');
const WIKI = sandbox.SDV_WIKI || {};
const wikiExpected = { npc: 34, crop: 47, fish: 72, building: 25, museum: 95, item: 119 };
check('SDV_WIKI has all 6 groups with expected counts',
  Object.keys(wikiExpected).every((g) => WIKI[g] && Object.keys(WIKI[g]).length === wikiExpected[g]));
check('SDV_WIKI covers every npc/crop/fish/building/museum entry',
  SDV.npcs.every((n) => WIKI.npc && WIKI.npc[n.id]) &&
  SDV.crops.every((c) => WIKI.crop && WIKI.crop[c.name]) &&
  SDV.fish.every((f) => WIKI.fish && WIKI.fish[f.name]) &&
  SDV.buildings.every((b) => WIKI.building && WIKI.building[b.id]) &&
  SDV.museum.artifacts.concat(SDV.museum.minerals).every((n) => WIKI.museum && WIKI.museum[n]));
const wikiPaths = Object.values(WIKI).flatMap((g) => Object.values(g));
const wikiBad = wikiPaths.filter((p) => !/^assets\/wiki\/i\/[a-z0-9.-]+$/.test(p) || !fs.existsSync(path.join(ROOT, p)) || fs.statSync(path.join(ROOT, p)).size < 100);
check('every SDV_WIKI image exists in assets/wiki/i/ (' + wikiPaths.length + ' mappings)', wikiPaths.length > 0 && wikiBad.length === 0);
const swText = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
const notCached = [...new Set(wikiPaths)].filter((p) => !swText.includes("'./" + p + "'"));
check('sw.js ASSETS caches data/wiki.js and every wiki image', swText.includes("'./data/wiki.js'") && notCached.length === 0);
check('no stray files in assets/wiki/i/ missing from ASSETS',
  fs.readdirSync(path.join(ROOT, 'assets/wiki/i')).every((f) => swText.includes("'./assets/wiki/i/" + f + "'")));

// ---------- ส่งของครบ 154 ชิ้น ----------
const shipCat = SDV.perfection.categories.find((c) => c.id === 'produce-forage-shipped');
const shipped = L.perfNameList('shipped');
check('shipped list has 154 unique names matching the category count', shipCat.kind === 'list' && shipped.length === 154 && new Set(shipped).size === 154 && shipCat.count === 154);
check('shipped ids resolved to items, not achievements/recipes', ['Wild Horseradish', 'Leek', 'Parsnip', 'Truffle Oil', 'Large Brown Egg'].every((n) => shipped.includes(n)));
Store.resetAll();
Store.setCounter(shipCat.id, 40, 154);
Store.setChecked(L.keyPerf('shipped', 'Leek'), true);
check('old hand-typed shipped count is kept until ticks pass it', L.perfCategoryDone(shipCat) === 40);
Store.setCounter(shipCat.id, 0);
check('after clearing the old count only ticks are counted', L.perfCategoryDone(shipCat) === 1);

// ---------- รูปของในหน้า Perfection ----------
const noImg = ['shipped', 'cooking', 'crafting', 'fish'].flatMap((s) => L.perfNameList(s)).filter((n) => !sandbox.UI.wimg('item', n));
check('every shipped/cooking/crafting/fish entry has an image', noImg.length === 0, noImg.join(', '));
check('every animal and its products have an image', SDV.animals.every((a) => sandbox.UI.wimg('animal', a.img) && [a.raw, a.rawLarge, a.good, a.goodLarge].filter(Boolean).every((p) => sandbox.UI.wimg('item', p.name))));
const imgPaths = Object.values(sandbox.SDV_IMG).flatMap((g) => Object.values(g));
check('item images exist and are all cached by sw.js', swText.includes("'./data/item-images.js'") && swText.includes("'./data/animals.js'") &&
  imgPaths.every((p) => fs.existsSync(path.join(ROOT, p)) && swText.includes("'./" + p + "'")));
check('no stray files in assets/game/', fs.readdirSync(path.join(ROOT, 'assets/game')).every((f) => imgPaths.includes('assets/game/' + f)));
check('no stray files in assets/items/', fs.readdirSync(path.join(ROOT, 'assets/items')).every((f) => imgPaths.includes('assets/items/' + f)));

// ---------- รูปในหน้าอื่น ----------
const hasImg = (n) => !!sandbox.UI.wimg('item', n);
const giftNoImg = [...new Set(SDV.npcs.flatMap((n) => (n.loves || []).concat(n.likes || [])))].filter((n) => !hasImg(n));
check('every named gift has an image', giftNoImg.length === 0, giftNoImg.join(', '));
const guideNoImg = [...new Set(SDV.uses.flatMap((g) => g.items.flatMap((x) => [].concat(x.n || []).concat((x.io || []).flatMap((r) => r.slice(0, 2))))))].filter((n) => !hasImg(n));
check('every item in the guide has an image', guideNoImg.length === 0, guideNoImg.join(', '));
const shopNoImg = SDV.shops.flatMap((s) => s.groups.flatMap((g) => g.i)).filter(Array.isArray).map((r) => (r[2] && r[2].img) || r[0]).filter((n) => !hasImg(n) && !SDV.crops.some((c) => c.seedName === n));
check('every shop row has an image', shopNoImg.length === 0, shopNoImg.join(', '));
check('wednesday/friday 6-heart days are listed', ['alex', 'haley', 'elliott'].every((id) => sandbox.Schedule.dialogHtml(id).includes('6 หัวใจ')));

// ---------- ของแปรรูป ----------
const cropBy = (n) => SDV.crops.find((c) => c.name === n);
const optBy = (n, id, art) => L.processOptions(cropBy(n), art).find((o) => o.id === id);
check('Starfruit wine 2250 / Artisan 3150', optBy('Starfruit', 'keg').price === 2250 && optBy('Starfruit', 'keg', true).price === 3150);
check('Starfruit jelly 1550, dried 5650 per 5', optBy('Starfruit', 'jar').price === 1550 && optBy('Starfruit', 'dehydrator').price === 5650 && optBy('Starfruit', 'dehydrator').perItem === 1130);
check('Pumpkin juice 720, pickles 690, no dehydrator', optBy('Pumpkin', 'keg').price === 720 && optBy('Pumpkin', 'jar').price === 690 && !optBy('Pumpkin', 'dehydrator'));
check('Keg specials: Pale Ale 300, Beer 200, Green Tea 100, Coffee 30/bean', optBy('Hops', 'keg').price === 300 && optBy('Wheat', 'keg').price === 200 && optBy('Tea Leaves', 'keg').price === 100 && optBy('Coffee Bean', 'keg', true).perItem === 30);
check('Raisins 600 per 5 grapes', optBy('Grape', 'dehydrator').price === 600);
check('flowers cannot be processed', L.processOptions(cropBy('Tulip'), true).length === 0);
const sp1 = { year: 1, season: 'spring', day: 1 };
const caul = (o) => L.planCrop(cropBy('Cauliflower'), sp1, Object.assign({ level: 0 }, o));
check('planCrop sells raw by default', caul({}).profit === caul({ sell: 'raw' }).profit && caul({}).process === null);
check('planCrop jar uses 2x+50 minus seed', Math.abs(caul({ sell: 'jar' }).profit - (400 - 80)) < 0.001);
check('planCrop best >= every single mode', ['raw', 'keg', 'jar', 'dehydrator'].every((s) => SDV.crops.filter((c) => c.seasons.length).every((c) => {
  const d = { year: 1, season: c.seasons[0], day: 1 };
  return L.planCrop(c, d, { level: 10, sell: 'best' }).profit >= L.planCrop(c, d, { level: 10, sell: s }).profit - 1e-6;
})));
check('unprocessable crop falls back to raw price', (() => { const t = cropBy('Tulip'); const p = L.planCrop(t, sp1, { sell: 'keg' }); return p.process === null && p.profit === L.planCrop(t, sp1, {}).profit; })());

// ---------- ปศุสัตว์ ----------
const an = (id, o) => L.planAnimal(SDV.animals.find((a) => a.id === id), Object.assign({ season: 'spring', sell: 'best' }, o));
check('chicken: mayo 190/day, pays back in 8 days', an('chicken').perDay === 190 && an('chicken').payback === 8);
check('chicken raw with Rancher 60, large + Artisan 399', an('chicken', { sell: 'raw', prof: 'rancher' }).perDay === 60 && an('chicken', { large: true, prof: 'artisan' }).perDay === 399);
check('goat produces every other day', an('goat').perDay === 200);
check('truffle gets no Rancher bonus', an('pig', { sell: 'raw', prof: 'rancher' }).perDay === 625);
check('pig earns nothing in winter, hay still costs', an('pig', { season: 'winter' }).perDay === 0 && an('pig', { season: 'winter', hay: true }).perDay === -50 && an('pig', { season: 'winter' }).payback === null);
check('ostrich egg -> 10 mayo, golden egg -> 3 gold mayo', an('ostrich').revenue === 1900 && an('golden-chicken').revenue === 855);
check('hay lowers income and lengthens payback', an('cow', { hay: true }).perDay === 180 && an('cow', { hay: true }).payback > an('cow').payback);
check('hatch-only animals have no payback', an('dinosaur').payback === null);

// ---------- อาชีพ ----------
Store.resetAll();
Store.setPref('cropTiller', true);
check('old Tiller setting carries over', L.farmProf() === 'tiller' && L.cropPrefs().tiller === true);
Store.setPref('farmProf', 'artisan');
check('Artisan implies Tiller', L.cropPrefs().tiller && L.cropPrefs().artisan);
Store.setPref('farmProf', 'rancher');
check('Rancher excludes Tiller', !L.cropPrefs().tiller && !L.cropPrefs().artisan);
Store.resetAll();

// ---------- เซฟบนคลาวด์ (เซิร์ฟเวอร์จำลอง) ----------
{
  load('js/cloud.js');
  const { Cloud } = sandbox;
  const db = new Map();
  let n = 0, down = false, loseReply = false;
  const clone = (x) => JSON.parse(JSON.stringify(x));
  const net = () => { if (down) throw new Error('offline'); };
  const strip = ({ data, ...r }) => clone(r);
  Cloud._useApi({
    get: async (id) => { net(); return db.has(id) ? clone(db.get(id)) : null; },
    insert: async (name, data) => { net(); const r = { id: 's' + ++n, name, rev: 1, updated_at: 't', data: clone(data) }; db.set(r.id, r); return strip(r); },
    update: async (id, rev, data) => {
      net();
      const r = db.get(id);
      if (!r || r.rev !== rev) return null;
      r.data = clone(data); r.rev++;
      if (loseReply) { loseReply = false; throw new Error('lost'); }
      return strip(r);
    },
    rename: async (id, name) => { net(); db.get(id).name = name; },
    remove: async (id) => { net(); db.delete(id); },
  });
  const day = (id) => db.get(id).data.date.day;
  const otherDevice = (id, d) => { const r = db.get(id); r.data.date.day = d; r.rev++; };
  const warn = console.warn;
  console.warn = () => {};

  Store.resetAll();
  check('cloud: untouched device has nothing unsaved', !Cloud.unsaved);
  Store.setDate({ year: 2, season: 'fall', day: 9 });
  Store.toggle('m:Amethyst');
  check('cloud: progress without a save counts as unsaved', Cloud.unsaved);
  await Cloud.create('A');
  check('cloud: new save holds the date and ticks', day('s1') === 9 && db.get('s1').data.checks['m:Amethyst'] && !Cloud.unsaved);

  Store.setDate({ day: 10 });
  check('cloud: a change marks the save dirty', Cloud.active.dirty);
  await new Promise((r) => setTimeout(r, 1800));
  check('cloud: autosaves by itself', day('s1') === 10 && !Cloud.active.dirty);
  otherDevice('s1', 15); await Cloud.sync();
  check('cloud: newer save from another device is loaded', Store.date.day === 15 && !Cloud.active.dirty);

  down = true; Store.setDate({ day: 16 });
  check('cloud: offline change stays pending', !(await Cloud.flush()) && Cloud.status === 'error' && Store.date.day === 16);
  down = false;
  check('cloud: pending change goes up when back online', await Cloud.flush() && day('s1') === 16);
  loseReply = true; Store.setDate({ day: 17 }); await Cloud.flush(); await Cloud.sync();
  check('cloud: a lost reply is not a conflict', !Cloud.conflict && !Cloud.active.dirty && day('s1') === 17);
  const p = Cloud.sync(); Store.setDate({ day: 14 }); await p; await Cloud.flush();
  check('cloud: change made during a sync is kept', Store.date.day === 14 && day('s1') === 14);

  Store.setDate({ day: 18 }); otherDevice('s1', 25); await Cloud.flush();
  check('cloud: both changed -> conflict, nothing overwritten', Cloud.conflict && Store.date.day === 18 && day('s1') === 25);
  await Cloud.resolve('local');
  check('cloud: conflict, keep this device', day('s1') === 18 && !Cloud.conflict && !Cloud.active.dirty);
  Store.setDate({ day: 19 }); otherDevice('s1', 26); await Cloud.flush(); await Cloud.resolve('cloud');
  check('cloud: conflict, keep the cloud copy', Store.date.day === 26 && !Cloud.conflict && !Cloud.active.dirty);

  await Cloud.create('B', true);
  check('cloud: blank save starts empty, first save untouched', Store.date.day === 1 && !Store.isChecked('m:Amethyst') && day('s1') === 26);
  await Cloud.open('s1');
  check('cloud: opening a save restores it', Store.date.day === 26 && Store.date.season === 'fall' && Store.isChecked('m:Amethyst') && Cloud.active.id === 's1');
  await Cloud.rename('s1', 'Farm');
  check('cloud: device remembers both saves', Cloud.saves.map((s) => s.id).join() === 's1,s2' && Cloud.saves[0].date.day === 26);
  check('cloud: rename', Cloud.active.name === 'Farm' && db.get('s1').name === 'Farm');
  await Cloud.close(); Store.resetAll(); await Cloud.sync();
  check('cloud: reset on this device leaves the cloud save', day('s1') === 26);
  await Cloud.open('s1'); db.delete('s1'); await Cloud.sync();
  check('cloud: save code from typing or a link', Cloud.parseCode(' ab2c ') === 'AB2C' && Cloud.parseCode('https://x.io/a/#/db/cloud/AB2C') === 'AB2C' && !Cloud.parseCode('ABC'));
  check('cloud: save deleted elsewhere keeps local data', !Cloud.active && Cloud.saves.length === 1 && Store.date.day === 26);
  console.warn = warn;
  Store.resetAll();
}

// ---------- "ใช้ทำอะไร" ----------
{
  const items = SDV.uses.flatMap((g) => g.items);
  const named = items.flatMap((i) => (i.b ? [] : [].concat(i.n)));
  const covered = items.filter((i) => i.b).map((i) => i.b);
  check('uses: every building once', covered.length === SDV.buildings.length && SDV.buildings.every((b) => covered.includes(b.id)), covered.length);
  const missing = SDV.perfection.crafting.filter((n) => !named.includes(n));
  check('uses: every craftable covered', missing.length === 0, missing.join());
  check('uses: no name listed twice', new Set(named).size === named.length);
  check('uses: every row says what it does', items.every((i) => i.d && i.d.length));
  check('uses: Mill turns wheat into flour', /Wheat Flour/.test(sandbox.Guide.dialogHtml('mill')) && /data-use-card="mill"/.test(sandbox.Guide.buildingHtml('mill')) && /mill/.test(sandbox.Guide.html()));
}

// ---------- shops ----------
{
  const S = sandbox.Shops;
  const all = S.list.flatMap((s) => s.groups.flatMap((g) => g.i.map((it) => ({ shop: s.id, it }))));
  const find = (shop, name, recipe) => all.find((x) => x.shop === shop && x.it.name === name && !!x.it.o.r === !!recipe).it;
  check('shops: every row has a price', all.every(({ it }) => (Array.isArray(it.price) ? it.price : [it.price]).every((p) => typeof p === 'string' || p > 0)));
  check('shops: no repeated row in a shop', new Set(all.map(({ shop, it }) => shop + it.name + !!it.o.r)).size === all.length);
  const diff = all.filter(({ shop, it }) => ['pierre', 'oasis'].includes(shop) && it.o.d == null).filter(({ it }) => { const c = SDV.crops.find((x) => x.seedName === it.name); return c && c.seedCost !== it.price; });
  check('shops: seed prices match the crop planner', diff.length === 0, diff.map((x) => x.it.name + ' ' + x.it.price).join());
  const wrongSeason = all.filter(({ it }) => it.o.s).filter(({ it }) => { const c = SDV.crops.find((x) => x.seedName === it.name); return !c || c.seasons.slice().sort().join() !== it.o.s.split(' ').sort().join(); });
  check('shops: seed seasons match the crop planner', wrongSeason.length === 0, wrongSeason.map((x) => x.it.name).join());
  const sold = SDV.shops.flatMap((s) => s.groups.flatMap((g) => g.i)).filter((x) => x.b).map((x) => x.b);
  check('shops: every building sold once', sold.length === SDV.buildings.length && new Set(sold).size === sold.length, sold.length);
  const mon = { year: 1, season: 'spring', day: 1, weather: 'sunny' };
  check('shops: season / year / weekday filter', S.sellsToday(find('pierre', 'Parsnip Seeds'), mon) && !S.sellsToday(find('pierre', 'Melon Seeds'), mon) && !S.sellsToday(find('pierre', 'Garlic Seeds'), mon) && S.sellsToday(find('krobus', 'Slime'), mon) && !S.sellsToday(find('krobus', 'Bat Wing'), mon));
  const shop = (id) => S.list.find((s) => s.id === id);
  check('shops: odd / even / last-day goods', S.sellsToday(find('desert-trader', 'Magic Cowboy Hat'), mon) && !S.sellsToday(find('desert-trader', 'Magic Turban'), mon) && !S.sellsToday(find('island-trader', 'Galaxy Soul'), mon) && !S.sellsToday(find('pierre', 'Speed-Gro'), mon));
  check('shops: Bookseller hidden outside his days', S.closedToday(S.list.find((s) => s.id === 'bookseller'), mon) && !S.closedToday(S.list.find((s) => s.id === 'bookseller'), { ...mon, day: L.booksellerInfo(mon).candidates[0] }));
  check('shops: page renders', (S.html().match(/data-shop=/g) || []).length === SDV.shops.length);
  check('shops: closed days', S.closedToday(shop('marnie'), mon) && !S.closedToday(shop('pierre'), mon) && S.closedToday(shop('robin'), { ...mon, day: 2 }) && !S.closedToday(shop('robin'), { ...mon, day: 2, weather: 'rainy' }));
}

// ---------- v12: ค้นหา / ของที่ยังขาด / ของขวัญ ----------
{
  Store.reset && Store.reset();
  const F = sandbox.Search;
  const d = (season, day, weather = 'sunny', year = 1) => ({ season, day, weather, year });
  const A = (n, x) => L.availability(n, x).state;
  check('search: Thai and English names', F.find('ฟักทอง')[0].name === 'Pumpkin' && F.find('hay')[0].name === 'Hay' && F.find('abigail')[0].type === 'npc' && F.find('pierre').some((x) => x.type === 'shop'));
  const known = new Set(F.find('e').concat(F.find('a'), F.find('i'), F.find('o'), F.find('u')).map((x) => x.name));
  const orphan = Object.keys(SDV.namesTh).filter((n) => !known.has(n));
  check('search: every Thai name belongs to a known item', !orphan.length, orphan);
  const noThai = SDV.crops.map((c) => c.name).concat(SDV.bundles.list.flatMap((b) => b.items.map((i) => i.name))).filter((n) => !/^[\d,]+g$/.test(n) && !SDV.namesTh[n]);
  check('search: crops and bundle items have a Thai name', !noThai.length, noThai);
  let broken = '';
  F.find('e').concat(F.find('a')).forEach((x) => { if (x.type === 'item') { const h = F.itemHtml(x.id); if (/undefined|NaN|\[object/.test(h)) broken = broken || x.id; } });
  check('search: item dialogs render cleanly', !broken, broken);
  check('missing: fish follows season and weather', A('Catfish', d('spring', 5, 'rainy')) === 'now' && A('Catfish', d('spring', 5)) === 'wait' && A('Catfish', d('winter', 5)) === 'later');
  check('missing: crop must still have time to grow', A('Parsnip', d('spring', 5)) === 'now' && A('Parsnip', d('spring', 27)) === 'later' && A('Parsnip', d('summer', 1)) === 'later');
  check('missing: forage, trees and year-round items', A('Leek', d('spring', 5)) === 'now' && A('Leek', d('fall', 5)) === 'later' && A('Apple', d('fall', 2)) === 'now' && A('Wood', d('fall', 2)) === 'always' && A('Honey', d('winter', 2)) === 'later');
  const nowhere = SDV.bundles.list.flatMap((b) => b.items.map((i) => i.name)).filter((n) => !/^[\d,]+g$/.test(n) && !['spring', 'summer', 'fall', 'winter'].some((s) => ['rainy', 'sunny'].some((w) => ['now', 'always'].includes(A(n, d(s, 1, w))) || A(n, d(s, 16, w)) === 'now')));
  check('missing: every bundle item can be had some day', !nowhere.length, nowhere);
  const noHow = L.neededItems().filter((x) => !['spring', 'summer', 'fall', 'winter'].some((s) => L.availability(x.name, d(s, 1)).how)).map((x) => x.name);
  check('missing: every bundle item says how to get it', !noHow.length, noHow);
  check('missing: every museum item says where', SDV.museum.artifacts.concat(SDV.museum.minerals).every((n) => L.museumSource(n)));
  const ab = SDV.npcs.find((n) => n.id === 'abigail');
  Store.setDate({ season: 'fall', day: 9, year: 1 });
  Store.addGift('abigail', 'loved');
  check('gift: one per day', L.giftStatus(ab, Store.date) === 'today');
  Store.setDate({ day: 10 }); Store.addGift('abigail', 'loved'); Store.setDate({ day: 11 });
  check('gift: full after two', L.giftStatus(ab, Store.date) === 'full' && !Store.addGift('abigail', 'loved'));
  Store.setDate({ day: 13 });
  check('gift: birthday allows one more', L.giftStatus(ab, Store.date) === 'open' && Store.addGift('abigail', 'loved') && !Store.addGift('abigail', 'loved'));
  check('gift: Kent is away in year 1', L.giftStatus(SDV.npcs.find((n) => n.id === 'kent'), Store.date) === 'away');
  check('gift: whereabouts text for everyone', SDV.npcs.every((n) => sandbox.Schedule.brief(n.id, Store.date).text));
  const sw = fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8').match(/CACHE_VERSION = '(v\d+)'/)[1];
  check('about: latest change matches the app version', fs.readFileSync(new URL('../js/database.js', import.meta.url), 'utf8').includes("CHANGES = [\n    ['" + sw + "'") || fs.readFileSync(new URL('../js/database.js', import.meta.url), 'utf8').includes("CHANGES = [\r\n    ['" + sw + "'"));
}

// ---------- v13: แผนที่ / มอนสเตอร์ ----------
{
  const M = sandbox.GameMap;
  const F = sandbox.Search;
  const P = SDV.places;
  const uniq = (a) => Array.from(new Set(a));
  const d = (season, day, weather = 'sunny', year = 1) => ({ season, day, weather, year });
  const noPin = SDV.fish.filter((f) => !(SDV.fishAt[f.name] || []).length || !SDV.fishAt[f.name].every((id) => P[id])).map((f) => f.name);
  check('map: every fish has a pin', !noPin.length, noPin);
  const badPlace = Object.values(P).filter((p) => !(p.x > 0 && p.x < 300 && p.y > 0 && p.y < 180 && p.name && p.how && ['valley', 'island'].includes(p.map))).map((p) => p.id);
  check('map: every place is on the map and says how to get there', !badPlace.length, badPlace);
  const noZoom = Object.keys(P).filter((id) => id !== 'farm' && !(SDV.zoom[id] && fs.existsSync(new URL('../assets/zoom/' + id + '.webp', import.meta.url))));
  check('map: every place has a close-up', !noZoom.length, noZoom);
  const fishNames = new Set(SDV.fish.map((f) => f.name));
  const badFarm = SDV.farms.filter((f) => !fs.existsSync(new URL('../assets/farm/' + f.id + '.webp', import.meta.url)) || !fs.existsSync(new URL('../assets/farm/' + f.id + '-plan.webp', import.meta.url)) || f.fish.some((n) => !fishNames.has(n)) || !f.fish.length !== !f.pins.length);
  check('farm: 8 types with picture, pins and known fish', SDV.farms.length === 8 && !badFarm.length, badFarm.map((f) => f.id));
  const farmBefore = Store.getPref('farm');
  const atFarm = (n) => M.spotsOf(n, 'spring').some((s) => s.id === 'farm');
  const none = atFarm('Woodskip');
  Store.setPref('farm', 'forest');
  check('farm: chosen type adds the farm to its fish only', !none && atFarm('Woodskip') && !atFarm('Tuna'));
  const hit = (a, b) => a[1] < b[1] + b[3] - .15 && b[1] < a[1] + a[3] - .15 && a[2] < b[2] + b[4] - .15 && b[2] < a[2] + a[4] - .15;
  const badPlan = SDV.farms.filter((f) => { const r = f.plan.at.concat([['house'].concat(f.plan.house)]); return f.plan.at.length < 6 || r.some((a, i) => a[1] < 0 || a[2] < 0 || a[1] + a[3] > 100 || a[2] + a[4] > 100 || r.some((b, j) => j > i && hit(a, b))) || f.plan.at.some((a) => !SDV.buildings.some((b) => b.id === a[0])); });
  check('farm: building plan is inside the map and nothing overlaps', !badPlan.length, badPlan.map((f) => f.id));
  check('farm: choice is part of the save', JSON.parse(Store.exportJSON()).prefs.farm === 'forest');
  Store.setPref('farm', farmBefore);
  const areas = uniq(Object.values(SDV.sources.forage).flatMap((x) => Object.values(x).flat()).concat(Object.values(SDV.sources.museum).flatMap((x) => x[0]))).filter((a) => !P[SDV.areaAt[a]]);
  check('map: every forage and dig area has a pin', !areas.length, areas);
  const badItem = Object.entries(SDV.itemAt).filter(([, r]) => !r.every((x) => P[x[0]])).map((x) => x[0]);
  check('map: item places exist', !badItem.length, badItem);
  const badShop = sandbox.Shops.list.filter((x) => M.shopSpots([x.id]).length !== 1).map((x) => x.id);
  check('map: every shop has a pin', !badShop.length, badShop);
  const noMus = SDV.museum.artifacts.concat(SDV.museum.minerals).filter((n) => n !== 'Skeletal Tail' && !M.spotsOf(n, 'spring').length); // Skeletal Tail มาจากหีบตกปลา ได้ทุกที่
  check('map: every museum item has a pin', !noMus.length, noMus);
  const badMon = SDV.monsters.filter((m) => !m.th || !m.at.length || !m.at.every((a) => P[a[0]]) || (!m.drops.length && m.id !== 'Skeleton Mage') || !fs.existsSync(new URL('../assets/monster/' + m.id.toLowerCase().replace(/ /g, '-') + '.png', import.meta.url))).map((m) => m.id);
  check('monster: name, place, drops and picture', !badMon.length, badMon);
  check('monster: slayer goals point at known monsters', SDV.slayer.length === 12 && SDV.slayer.every((g) => g.n > 0 && g.of.every((x) => SDV.monsters.some((m) => m.id === x))));
  check('monster: searchable in Thai and English', SDV.monsters.every((m) => F.find(m.id).some((x) => x.type === 'monster' && x.id === m.id) && F.find(m.th).some((x) => x.type === 'monster' && x.id === m.id)));
  const bad = [];
  const clean = (n, h) => { if (/undefined|NaN|Infinity|\[object/.test(h)) bad.push(n); };
  Store.setDate({ season: 'spring', day: 5, weather: 'sunny' });
  SDV.monsters.forEach((m) => { clean(m.id, M.monsterHtml(m.id)); clean(m.id + ' map', M.mapHtml(M.monsterSpots(m), m.th, '', '')); });
  SDV.fish.map((f) => f.name).concat(Object.keys(SDV.itemAt), Object.keys(SDV.sources.forage), Object.keys(SDV.sources.museum)).forEach((n) => { clean(n + ' item', F.itemHtml(n)); clean(n + ' map', M.mapHtml(M.spotsOf(n, 'spring'), n, '', '')); });
  clean('goals', M.goalsHtml());
  check('map: dialogs render cleanly', !bad.length, bad);
  const st = (n, x) => (M.todayStatus(n, x) || {}).text || '';
  check('today: fish status', /^✅.*6:00–/.test(st('Catfish', d('spring', 5, 'rainy'))) && /^⏳.*ฝน/.test(st('Catfish', d('spring', 5))) && /^⏳ รอ.*ฤดูใบไม้ผลิ/.test(st('Catfish', d('winter', 5))), [st('Catfish', d('spring', 5, 'rainy')), st('Catfish', d('spring', 5)), st('Catfish', d('winter', 5))]);
  const noStatus = SDV.fish.filter((f) => ['spring', 'summer', 'fall', 'winter'].some((x) => !st(f.name, d(x, 5)))).map((f) => f.name);
  check('today: every fish has a status in every season', !noStatus.length, noStatus);
  const wrong = []; const today = d('spring', 5, 'sunny');
  Object.keys(P).forEach((id) => M.lackingAt(id, today).forEach((n) => { const f = SDV.fish.find((x) => x.name === n); if (f && !['now', 'always'].includes(L.availability(n, today).state)) wrong.push(n); }));
  check('map: "still missing here" lists only what can be had today', !wrong.length && M.lackingAt('beach', today).length > 0, wrong);
}

// ---------- summary ----------
const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
if (failed.length) {
  console.error('FAILED:');
  failed.forEach((f) => console.error('  - ' + f.name));
  process.exit(1);
}
