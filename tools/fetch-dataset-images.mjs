#!/usr/bin/env node
/**
 * ดาวน์โหลดรูปไอเทม/สัตว์ที่ยังไม่มีใน data/wiki.js จากชุดข้อมูล stardew-valley-data (MIT)
 * → assets/items/*.png + data/item-images.js
 *
 * วิธีใช้:  node tools/fetch-dataset-images.mjs <source-dir>
 *          เติม --dry เพื่อดูรายการที่จะโหลดโดยไม่โหลดจริง
 * (source-dir = โฟลเดอร์ JSON ชุดเดียวกับที่ใช้กับ build-data.mjs · ไฟล์ที่มีอยู่แล้วจะไม่โหลดซ้ำ)
 */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { resolveShipped } from './shipped-items.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const RAW = 'https://raw.githubusercontent.com/chiefpansancolt/stardew-valley-data/main/';
const srcDir = process.argv[2];
if (!srcDir) {
  console.error('Usage: node tools/fetch-dataset-images.mjs <source-dir>');
  process.exit(1);
}
const load = (n) => JSON.parse(fs.readFileSync(path.join(srcDir, n + '.json'), 'utf8'));
const sandbox = {};
sandbox.window = sandbox;
vm.createContext(sandbox);
for (const f of ['wiki', 'perfection', 'animals', 'shops']) vm.runInContext(fs.readFileSync(path.join(ROOT, 'data', f + '.js'), 'utf8'), sandbox);
const WIKI = sandbox.SDV_WIKI;
const { perfection, animals, shops } = sandbox.SDV;

const src = { item: new Map(), animal: new Map() };
const put = (group, name, image) => { if (image && !src[group].has(name)) src[group].set(name, image); };
resolveShipped(srcDir).forEach((x) => put('item', x.name, x.image));
load('cooking').concat(load('crafting'), load('artisan-goods')).forEach((x) => put('item', x.name, x.image));
// ของจากสัตว์ฝังอยู่ใน animals.json เป็น produce (ไม่มีชื่อระดับบนสุด)
for (const n of ['Egg', 'Large Egg', 'Golden Egg', 'Duck Egg', 'Void Egg', 'Dinosaur Egg', 'Ostrich Egg']) put('item', n, 'images/animals/produce/' + n + '.png');
load('animals').forEach((x) => put('animal', x.name, x.image));

// ของในร้าน: ไล่หา { name, image } จากไฟล์ร้านก่อน แล้วค่อยไฟล์ไอเทมอื่น
const putAll = (x) => {
  if (Array.isArray(x)) x.forEach(putAll);
  else if (x && typeof x === 'object') {
    if (typeof x.name === 'string' && typeof x.image === 'string') put('item', x.name.replace(/ \(?Recipe\)?$/, ''), x.image);
    Object.values(x).forEach(putAll);
  }
};
const shopFiles = fs.readdirSync(srcDir).filter((f) => f.endsWith('-shop.json')).map((f) => f.slice(0, -5));
[...shopFiles, 'tools', 'trees', 'tackle', 'bait', 'rings', 'footwear', 'weapons', 'hats', 'rarecrows', 'special-items', 'artifacts', 'minerals'].forEach((f) => putAll(load(f)));

for (const m of ['Copper', 'Steel', 'Gold', 'Iridium']) {
  put('item', m + ' Pickaxe', 'images/tools/pickaxe/' + m + ' Pickaxe.png');
  put('item', m + ' Trash Can', 'images/tools/trash-can/' + m + ' Trash Can.png');
}

const hasWiki = (n) => ['item', 'crop', 'fish', 'museum'].some((g) => WIKI[g] && WIKI[g][n]);
const want = { item: new Set(), animal: new Set(animals.map((a) => a.img)) };
for (const n of [...perfection.shipped, ...perfection.cooking, ...perfection.crafting, ...animals.flatMap((a) => [a.raw, a.rawLarge, a.good, a.goodLarge].filter(Boolean).map((p) => p.name))]) {
  if (!hasWiki(n)) want.item.add(n);
}

// ของในร้านที่ชุดข้อมูลไม่มีรูป (เช่น บริการอัปเกรด) ข้ามไป หน้าเว็บจะใช้อีโมจิแทน
const noImage = [];
for (const [name, , o = {}] of shops.flatMap((s) => s.groups.flatMap((g) => g.i)).filter(Array.isArray)) {
  for (const n of [o.img || name, o.c]) {
    if (!n || n === 'coin' || n === 'gem' || hasWiki(n) || want.item.has(n)) continue;
    if (src.item.has(n)) want.item.add(n);
    else if (!noImage.includes(n)) noImage.push(n);
  }
}
if (shops.length) for (const n of ['Qi Gem']) if (!hasWiki(n) && src.item.has(n)) want.item.add(n);

const slug = (s) => s.toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const outDir = path.join(ROOT, 'assets', 'items');
fs.mkdirSync(outDir, { recursive: true });
const map = { item: {}, animal: {} };
const jobs = [];
for (const group of ['item', 'animal']) {
  for (const name of [...want[group]].sort()) {
    const image = src[group].get(name);
    if (!image) throw new Error('ไม่มีรูปในชุดข้อมูล: ' + group + '/' + name);
    const file = (group === 'animal' ? 'animal-' : '') + slug(name) + '.png';
    if (jobs.some((j) => j.file === file)) throw new Error('ชื่อไฟล์ซ้ำ: ' + file);
    map[group][name] = 'assets/items/' + file;
    jobs.push({ file, image });
  }
}
if (noImage.length) console.log('ไม่มีรูปในชุดข้อมูล (ใช้อีโมจิ): ' + noImage.join(', '));
if (process.argv.includes('--dry')) {
  console.log(jobs.filter((j) => !fs.existsSync(path.join(outDir, j.file))).map((j) => j.file + ' <- ' + j.image).join('\n'));
  process.exit(0);
}
async function run(job) {
  const dest = path.join(outDir, job.file);
  if (fs.existsSync(dest)) return;
  const res = await fetch(RAW + job.image.split('/').map(encodeURIComponent).join('/'));
  if (!res.ok) throw new Error(res.status + ' ' + job.image);
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.readUInt32BE(0) !== 0x89504e47) throw new Error('ไม่ใช่ PNG: ' + job.image);
  fs.writeFileSync(dest, buf);
}
for (let i = 0; i < jobs.length; i += 8) await Promise.all(jobs.slice(i, i + 8).map(run));

fs.writeFileSync(path.join(ROOT, 'data', 'item-images.js'),
  '/* สร้างอัตโนมัติโดย tools/fetch-dataset-images.mjs — รูปจาก stardew-valley-data (MIT) · ภาพในเกมเป็นของ ConcernedApe */\n' +
  'window.SDV_IMG = ' + JSON.stringify(map) + ';\n', 'utf8');
const bytes = jobs.reduce((s, j) => s + fs.statSync(path.join(outDir, j.file)).size, 0);
console.log(`item ${want.item.size} + animal ${want.animal.size} = ${jobs.length} images (${(bytes / 1024).toFixed(0)} KB)`);
