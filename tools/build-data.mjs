#!/usr/bin/env node
/**
 * สร้างไฟล์ข้อมูลใน data/*.js จากชุดข้อมูล JSON ต้นทาง (stardew-valley-data)
 *
 * วิธีใช้:
 *   node tools/build-data.mjs <source-dir> [out-dir=data]
 *
 * source-dir ต้องมีไฟล์: crops.json fish.json villagers.json bundles.json seasons.json
 * buildings.json artifacts.json minerals.json perfection.json cooking.json crafting.json
 * collections.json และไฟล์ JSON อื่นของชุดข้อมูล (ใช้แปลง id ของ 154 ชิ้นที่ต้องส่งขาย)
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { resolveShipped } from './shipped-items.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const srcDir = process.argv[2];
const outDir = path.resolve(process.argv[3] || path.join(here, '..', 'data'));
if (!srcDir) {
  console.error('Usage: node tools/build-data.mjs <source-dir> [out-dir]');
  process.exit(1);
}

const load = (name) => JSON.parse(fs.readFileSync(path.join(srcDir, name + '.json'), 'utf8'));
const SEASONS = ['spring', 'summer', 'fall', 'winter'];

function write(file, varName, value) {
  const body =
    '/* สร้างอัตโนมัติโดย tools/build-data.mjs — ข้อมูลเกม Stardew Valley (ConcernedApe) */\n' +
    'window.SDV = window.SDV || {};\n' +
    `window.SDV.${varName} = ${JSON.stringify(value)};\n`;
  fs.writeFileSync(path.join(outDir, file), body, 'utf8');
  const size = fs.statSync(path.join(outDir, file)).size;
  console.log(`  ${file.padEnd(16)} ${Array.isArray(value) ? value.length + ' items' : Object.keys(value).map((k) => k + ':' + (Array.isArray(value[k]) ? value[k].length : '')).join(' ')}  (${(size / 1024).toFixed(1)} KB)`);
}

// ---------- NPC ----------
const NPC_TH = {
  abigail: 'แอบิเกล', alex: 'อเล็กซ์', caroline: 'แคโรไลน์', clint: 'คลินต์', demetrius: 'เดเมตริอุส',
  dwarf: 'คนแคระ', elliott: 'เอลเลียต', emily: 'เอมิลี่', evelyn: 'เอเวลิน', george: 'จอร์จ',
  gus: 'กัส', haley: 'เฮลีย์', harvey: 'ฮาร์วีย์', jas: 'แจ็ส', jodi: 'โจดี้', kent: 'เคนท์',
  krobus: 'โครบัส', leah: 'ลีอา', leo: 'ลีโอ', lewis: 'ลูอิส', linus: 'ไลนัส', marnie: 'มาร์นี่',
  maru: 'มารุ', pam: 'แพม', penny: 'เพนนี่', pierre: 'ปิแอร์', robin: 'โรบิน', sam: 'แซม',
  sandy: 'แซนดี้', sebastian: 'เซบาสเตียน', shane: 'เชน', vincent: 'วินเซนต์', willy: 'วิลลี่', wizard: 'วิซาร์ด',
};

const npcs = load('villagers').map((v) => ({
  id: v.id,
  name: v.name,
  nameTh: NPC_TH[v.id] || v.name,
  birthday: { season: v.birthday.season, day: v.birthday.day },
  occupation: v.occupation || '',
  address: v.address || '',
  marriageable: !!v.marriageable,
  loves: v.loves || [],
  likes: v.likes || [],
}));

// ---------- Crops ----------
const CROP_NOTES = {
  Garlic: "ปี 2+ ค่อยมีขายที่ Pierre's",
  Artichoke: "ปี 2+ ค่อยมีขายที่ Pierre's",
  Strawberry: 'ซื้อเมล็ดได้ที่เทศกาล Egg Festival (วันที่ 13)',
  Rhubarb: 'เมล็ดขายที่ Oasis (ทะเลทราย)',
  Starfruit: 'เมล็ดขายที่ Oasis (ทะเลทราย)',
  Beet: 'เมล็ดขายที่ Oasis (ทะเลทราย)',
  'Sweet Gem Berry': 'Rare Seed จากรถเข็น Traveling Cart — ใช้ทำ Sweet Gem Berry ขายถูกมาก',
  'Ancient Fruit': 'ได้จาก Ancient Seed (artifact/พิพิธภัณฑ์) — อยู่ได้ทุกฤดู ยกเว้นฤดูหนาว',
  'Cactus Fruit': 'เมล็ดขายที่ Oasis — เหมาะกับเกาะจินเจอร์/โรงเรือน',
  'Qi Fruit': 'ได้จากเควสต์ Qi Bean — ปลูกได้ทุกฤดู',
  'Tea Leaves': 'ได้จาก Tea Sapling — เก็บใบได้ทุกวันในฤดูใบไม้ผลิ/ร้อน/ใบไม้ร่วง',
  Fiber: 'เมล็ดได้จากสูตรคราฟต์ — ปลูกได้ทุกฤดู',
  'Coffee Bean': 'ได้จากเมล็ดกาแฟ (ดรอปจาก Dust Sprite ฯลฯ) — อยู่ได้ทั้งฤดูใบไม้ผลิและร้อน',
  'Taro Root': 'ต้องปลูกบนเกาะจินเจอร์หรือใกล้น้ำ',
  Pineapple: 'ต้องปลูกบนเกาะจินเจอร์',
  'Unmilled Rice': 'ต้องปลูกใกล้น้ำ (แปลงนาข้าว) จึงโตเร็วและไม่ต้องรดน้ำทุกวัน',
  'Summer Squash': 'เมล็ดขายที่ Pierre\'s (ปี 1+)',
  Broccoli: 'เมล็ดขายที่ Pierre\'s (ปี 2+)',
  Powdermelon: 'เมล็ดขายที่ Pierre\'s (ปี 2+)',
  Carrot: 'เมล็ดได้จาก Raccoon shop (ถ้ำบนภูเขา)',
};

const crops = load('crops').map((c) => {
  const seasons = (c.seasons || []).filter((s) => SEASONS.includes(s));
  const prices = (c.seedBuyPrices || []).filter((p) => typeof p.price === 'number');
  const cheapest = prices.length ? prices.reduce((a, b) => (b.price < a.price ? b : a)) : null;
  let expectedYield = c.harvestQuantity.max;
  if (c.name === 'Potato') expectedYield = 1.2; // 20% chance ของมันฝรั่งเพิ่ม 1 หัว
  return {
    id: c.id,
    name: c.name,
    category: c.category,
    seasons,
    growDays: c.growDays,
    regrowDays: c.regrowDays ?? null,
    seedName: c.seedName,
    seedCost: cheapest ? cheapest.price : null,
    seedSource: prices.length ? [...new Set(prices.map((p) => p.place))].join(' / ') : 'ไม่มีขายเป็นเมล็ดทั่วไป',
    sellPrice: c.cropSellPrice,
    harvestMin: c.harvestQuantity.min,
    harvestMax: c.harvestQuantity.max,
    expectedYield,
    trellis: !!c.trellis,
    giant: !!c.giant,
    note: CROP_NOTES[c.name] || '',
    description: c.description || '',
    artisan: c.artisanUses ? { wine: !!c.artisanUses.wine, juice: !!c.artisanUses.juice, pickles: !!c.artisanUses.pickles, jelly: !!c.artisanUses.jelly } : null,
  };
});

// ---------- Fish ----------
const fish = load('fish')
  .filter((f) => f.category !== 'legendary-2')
  .map((f) => ({
    id: f.id,
    name: f.name,
    catchType: f.catchType,
    category: f.category,
    seasons: (f.seasons || []).filter((s) => SEASONS.includes(s)),
    location: f.location || '',
    weather: f.weather || null,
    time: f.time || null,
    difficulty: f.difficulty ?? null,
    sellPrice: f.sellPrice ?? 0,
    description: f.description || '',
  }));

// ---------- Bundles ----------
const bundleRooms = [
  { id: 'crafts-room', name: 'Crafts Room', nameTh: 'ห้องงานฝีมือ', emoji: '🍃', order: 1 },
  { id: 'pantry', name: 'Pantry', nameTh: 'ห้องเก็บอาหาร', emoji: '🥕', order: 2 },
  { id: 'fish-tank', name: 'Fish Tank', nameTh: 'ตู้ปลา', emoji: '🐟', order: 3 },
  { id: 'boiler-room', name: 'Boiler Room', nameTh: 'ห้องหม้อไอน้ำ', emoji: '🔥', order: 4 },
  { id: 'bulletin-board', name: 'Bulletin Board', nameTh: 'กระดานข่าว', emoji: '📌', order: 5 },
  { id: 'vault', name: 'Vault', nameTh: 'ห้องนิรภัย', emoji: '💰', order: 6 },
  { id: 'abandoned-joja-mart', name: 'Abandoned Joja Mart', nameTh: 'โจจามาร์ทเก่า', emoji: '🏚️', order: 7 },
];

const bundles = load('bundles')
  .filter((b) => b.remixBundle === false && b.room && b.type !== 'joja mart' && bundleRooms.some((r) => r.id === b.room))
  .map((b) => {
    const isGold = b.type === 'gold';
    const gold = isGold ? parseInt(String(b.name).replace(/[^0-9]/g, ''), 10) : null;
    const items = isGold
      ? [{ name: b.name.replace(/\s*Bundle$/i, ''), quantity: 1 }]
      : (b.items || []).map((i) => ({ name: i.name, quantity: i.quantity }));
    return {
      id: b.id,
      name: b.name,
      room: b.room,
      type: b.type,
      gold,
      items,
      itemsRequired: isGold ? 1 : b.itemsRequired || items.length,
      reward: b.reward ? { name: b.reward.name, quantity: b.reward.quantity } : null,
    };
  });

// ---------- Museum ----------
const artifacts = load('artifacts').map((a) => a.name);
const minerals = load('minerals').filter((m) => m.kind === 'mineral').map((m) => m.name);
const museum = { artifacts, minerals };

// ---------- Buildings ----------
const BUILDING_TH = {
  coop: 'เล้าไก่', 'big-coop': 'เล้าไก่ใหญ่', 'deluxe-coop': 'เล้าไก่ระดับหรู', barn: 'ยุ้งสัตว์ปีก/วัว',
  'big-barn': 'ยุ้งสัตว์ใหญ่', 'deluxe-barn': 'ยุ้งสัตว์หรู', well: 'บ่อน้ำ', silo: 'ไซโลเก็บหญ้า', mill: 'โรงสี',
  shed: 'เพิงเก็บของ', 'big-shed': 'เพิงเก็บของใหญ่', 'fish-pond': 'บ่อปลา', stable: 'คอกม้า', 'slime-hutch': 'กรงสไลม์',
  'pet-bowl': 'ชามอาหารสัตว์เลี้ยง', 'shipping-bin': 'กล่องส่งสินค้า', 'junimo-hut': 'กระท่อมจูนิโม่',
  'earth-obelisk': 'เสาเวทมนตร์ดิน (Earth Obelisk)', 'water-obelisk': 'เสาเวทมนตร์น้ำ (Water Obelisk)',
  'desert-obelisk': 'เสาเวทมนตร์ทะเลทราย (Desert Obelisk)', 'island-obelisk': 'เสาเวทมนตร์เกาะ (Island Obelisk)',
  'gold-clock': 'นาฬิกาทองคำ (Gold Clock)',
  'house-1': 'อัปเกรดบ้าน 1 — ห้องครัว + ห้องนอน', 'house-2': 'อัปเกรดบ้าน 2 — ห้องเด็ก', 'house-3': 'อัปเกรดบ้าน 3 — ห้องใต้ดิน (Cellar)',
};
const FARM_IDS = new Set(['coop', 'big-coop', 'deluxe-coop', 'barn', 'big-barn', 'deluxe-barn', 'silo', 'mill', 'shed', 'big-shed', 'fish-pond', 'stable', 'slime-hutch']);

const buildings = load('buildings')
  .filter((b) => !['cabin', 'greenhouse'].includes(b.id))
  .map((b) => ({
    id: b.id,
    name: b.name,
    nameTh: BUILDING_TH[b.id] || b.name,
    category: FARM_IDS.has(b.id) ? 'farm' : 'special',
    cost: b.buildCost || 0,
    buildDays: b.buildDays || 0,
    materials: (b.materials || []).map((m) => ({ item: m.item, quantity: m.quantity })),
    upgradeFrom: b.upgradeFrom || null,
    note: b.upgradeFrom ? 'อัปเกรดต่อจาก ' + (BUILDING_TH[b.upgradeFrom] || b.upgradeFrom) : '',
  }));

// บ้าน (ข้อมูลจาก Robin — ไม่มีในไฟล์ buildings ของต้นทาง จึงระบุเอง)
buildings.push(
  { id: 'house-1', name: 'House Upgrade 1', nameTh: BUILDING_TH['house-1'], category: 'house', cost: 10000, buildDays: 3, materials: [{ item: 'Wood', quantity: 450 }], upgradeFrom: null, note: 'เปิดห้องครัวและห้องนอนใหญ่' },
  { id: 'house-2', name: 'House Upgrade 2', nameTh: BUILDING_TH['house-2'], category: 'house', cost: 65000, buildDays: 3, materials: [{ item: 'Hardwood', quantity: 100 }], upgradeFrom: 'house-1', note: 'ต้องอัปเกรดบ้าน 1 ก่อก่อน' },
  { id: 'house-3', name: 'House Upgrade 3', nameTh: BUILDING_TH['house-3'], category: 'house', cost: 100000, buildDays: 3, materials: [], upgradeFrom: 'house-2', note: 'ต้องอัปเกรดบ้าน 2 ก่อน — ใช้บ่มไวน์/ชีส' },
);

// ---------- Perfection ----------
const cooking = load('cooking').map((c) => c.name).sort((a, b) => a.localeCompare(b));
const crafting = load('crafting').map((c) => c.name).filter((n) => n !== 'Wedding Ring').sort((a, b) => a.localeCompare(b));
const shipped = resolveShipped(srcDir).map((x) => x.name).sort((a, b) => a.localeCompare(b));
const perfMeta = {
  'produce-forage-shipped': { kind: 'list', source: 'shipped', nameTh: 'ส่งของครบ (ผลผลิต & ของป่า)', emoji: '📦' },
  'obelisks-on-farm': { kind: 'counter', nameTh: 'สร้างเสาโอลิเบล็ดส์ครบ 4 ต้น', emoji: '🗿' },
  'golden-clock-on-farm': { kind: 'counter', nameTh: 'สร้างนาฬิกาทองคำ', emoji: '🕰️' },
  'monster-slayer-hero': { kind: 'counter', nameTh: 'ล่ามอนสเตอร์ครบทุกเป้าหมาย', emoji: '⚔️' },
  'great-friends': { kind: 'counter', nameTh: 'เพื่อนสนิท (หัวใจเต็มทุกคน)', emoji: '❤️' },
  'farmer-level': { kind: 'counter', nameTh: 'เลเวลทักษะรวม (10 ทุกสาย)', emoji: '🌟' },
  'found-all-stardrops': { kind: 'counter', nameTh: 'เก็บ Stardrop ครบ 7 ผล', emoji: '🍎' },
  'cooking-recipes-made': { kind: 'list', source: 'cooking', nameTh: 'ทำอาหารครบทุกสูตร', emoji: '🍳' },
  'crafting-recipes-made': { kind: 'list', source: 'crafting', nameTh: 'คราฟต์ของครบทุกอย่าง', emoji: '🔨' },
  'fish-caught': { kind: 'list', source: 'fish', nameTh: 'จับปลาครบทุกชนิด', emoji: '🎣' },
  'golden-walnuts-found': { kind: 'counter', nameTh: 'เก็บ Golden Walnut ครบ', emoji: '🌰' },
};
const perfection = load('perfection').map((p) => {
  const m = perfMeta[p.id] || {};
  return {
    id: p.id,
    name: p.name,
    nameTh: m.nameTh || p.name,
    emoji: m.emoji || '⭐',
    requirement: p.requirement,
    count: p.count,
    weight: p.weight,
    kind: m.kind || 'counter',
    source: m.source || null,
  };
});

// ---------- Animals ----------
// เขียนมือ: ราคาซื้อในชุดข้อมูล (purchasePrice) เป็นครึ่งหนึ่งของราคาจริงที่ Marnie จึงไม่ใช้
// price null = ซื้อจาก Marnie ไม่ได้ (ฟักจากไข่) · mature = วันโต · every = ออกของทุกกี่วัน
// good.qty = จำนวนที่ได้ต่อวัตถุดิบ 1 ชิ้น
const P = (name, price, qty) => (qty ? { name, price, qty } : { name, price });
const animals = [
  { id: 'chicken', name: 'Chicken', nameTh: 'ไก่', img: 'White Chicken', building: 'Coop', price: 800, mature: 3, every: 1, raw: P('Egg', 50), rawLarge: P('Large Egg', 95), good: P('Mayonnaise', 190), goodLarge: P('Mayonnaise', 285), goodLargeQuality: 'ทอง', machine: 'Mayonnaise Machine' },
  { id: 'duck', name: 'Duck', nameTh: 'เป็ด', img: 'Duck', building: 'Big Coop', price: 1200, mature: 5, every: 2, raw: P('Duck Egg', 95), good: P('Duck Mayonnaise', 375), machine: 'Mayonnaise Machine', bonus: 'Duck Feather 250g' },
  { id: 'rabbit', name: 'Rabbit', nameTh: 'กระต่าย', img: 'Rabbit', building: 'Deluxe Coop', price: 8000, mature: 6, every: 4, raw: P('Wool', 340), good: P('Cloth', 470), machine: 'Loom', bonus: "Rabbit's Foot 565g" },
  { id: 'void-chicken', name: 'Void Chicken', nameTh: 'ไก่วอยด์', img: 'Void Chicken', building: 'Big Coop', price: null, mature: 3, every: 1, raw: P('Void Egg', 65), good: P('Void Mayonnaise', 275), machine: 'Mayonnaise Machine' },
  { id: 'golden-chicken', name: 'Golden Chicken', nameTh: 'ไก่ทอง', img: 'Golden Chicken', building: 'Big Coop', price: null, mature: 3, every: 1, raw: P('Golden Egg', 500), good: P('Mayonnaise', 285, 3), goodQuality: 'ทอง', machine: 'Mayonnaise Machine' },
  { id: 'dinosaur', name: 'Dinosaur', nameTh: 'ไดโนเสาร์', img: 'Dinosaur', building: 'Big Coop', price: null, mature: 0, every: 7, raw: P('Dinosaur Egg', 350), good: P('Dinosaur Mayonnaise', 800), machine: 'Mayonnaise Machine' },
  { id: 'cow', name: 'Cow', nameTh: 'วัว', img: 'White Cow', building: 'Barn', price: 1500, mature: 5, every: 1, raw: P('Milk', 125), rawLarge: P('Large Milk', 190), good: P('Cheese', 230), goodLarge: P('Cheese', 345), goodLargeQuality: 'ทอง', machine: 'Cheese Press' },
  { id: 'goat', name: 'Goat', nameTh: 'แพะ', img: 'Goat', building: 'Big Barn', price: 4000, mature: 5, every: 2, raw: P('Goat Milk', 225), rawLarge: P('Large Goat Milk', 345), good: P('Goat Cheese', 400), goodLarge: P('Goat Cheese', 600), goodLargeQuality: 'ทอง', machine: 'Cheese Press' },
  { id: 'sheep', name: 'Sheep', nameTh: 'แกะ', img: 'Sheep', building: 'Deluxe Barn', price: 8000, mature: 4, every: 3, raw: P('Wool', 340), good: P('Cloth', 470), machine: 'Loom' },
  { id: 'pig', name: 'Pig', nameTh: 'หมู', img: 'Pig', building: 'Deluxe Barn', price: 16000, mature: 10, every: 1, raw: P('Truffle', 625), good: P('Truffle Oil', 1065), machine: 'Oil Maker', noWinter: true, noRancher: true },
  { id: 'ostrich', name: 'Ostrich', nameTh: 'นกกระจอกเทศ', img: 'Ostrich', building: 'Barn', price: null, mature: 7, every: 7, raw: P('Ostrich Egg', 600), good: P('Mayonnaise', 190, 10), machine: 'Mayonnaise Machine' },
];

// ---------- Calendar ----------
const seasons = load('seasons').map((s) => ({
  id: s.id,
  name: s.name,
  totalDays: s.totalDays,
  festivals: (s.festivals || []).map((f) => ({ name: f.name, startDay: f.startDay, endDay: f.endDay })),
  bookseller: s.bookseller || [],
}));

const calendar = {
  seasons,
  events: [
    { season: 'spring', startDay: 15, endDay: 18, emoji: '🫐', title: 'ฤดู Salmonberry', desc: 'เก็บ Salmonberry ตามพุ่มป่า (Cindersap Forest / Pelican Town / Railroad) — เก็บได้หลายรอบในช่วงนี้' },
    { season: 'fall', startDay: 8, endDay: 11, emoji: '🫐', title: 'ฤดู Blackberry', desc: 'เก็บ Blackberry ตามพุ่มป่า — เอาไปขาย/ทำไวน์/อบพายได้' },
  ],
};

// ---------- Meta ----------
const meta = {
  gameVersion: '1.6.x',
  dataSource: 'stardew-valley-data (MIT) โดย chiefpansancolt — แปลงจากไฟล์เกม Stardew Valley 1.6.15',
  builtAt: new Date().toISOString().slice(0, 10),
  counts: { npcs: npcs.length, crops: crops.length, fish: fish.length, bundles: bundles.length, buildings: buildings.length, museum: artifacts.length + minerals.length, cooking: cooking.length, crafting: crafting.length },
};

write('npcs.js', 'npcs', npcs);
write('crops.js', 'crops', crops);
write('fish.js', 'fish', fish);
write('bundles.js', 'bundles', { rooms: bundleRooms, list: bundles });
write('museum.js', 'museum', museum);
write('buildings.js', 'buildings', buildings);
write('animals.js', 'animals', animals);
write('perfection.js', 'perfection', { categories: perfection, cooking, crafting, shipped });
write('calendar.js', 'calendar', calendar);
write('meta.js', 'meta', meta);

console.log('Done. Counts:', JSON.stringify(meta.counts));
