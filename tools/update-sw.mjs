#!/usr/bin/env node
// อัปเดตรายการ ASSETS ใน sw.js ให้ตรงกับไฟล์จริงในโปรเจกต์ + ตั้ง CACHE_VERSION ใหม่
// วิธีใช้:  node tools/update-sw.mjs v3
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const version = process.argv[2] || 'v3';

const assets = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/style.css',
  ...['logic', 'store', 'ui', 'cloud', 'cloud-ui', 'dashboard', 'checklists', 'crops', 'guide', 'shops', 'schedule', 'gifts', 'search', 'farm', 'map', 'builder', 'database', 'fx', 'app'].map((n) => `./js/${n}.js`),
  ...['meta', 'npcs', 'schedules', 'crops', 'fish', 'bundles', 'museum', 'buildings', 'animals', 'uses', 'shops', 'sources', 'places', 'zoom', 'farms', 'monsters', 'names-th', 'perfection', 'calendar', 'wiki', 'item-images', 'game-images'].map((n) => `./data/${n}.js`),
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/logo.jpg',
  './icons/apple-touch-icon.png',
  './icons/favicon-32.png',
];
for (const sub of ['fonts', 'bg', 'ui', 'ic', 'wiki/i', 'items', 'game', 'map', 'zoom', 'farm', 'monster']) {
  const dir = path.join(ROOT, 'assets', ...sub.split('/'));
  if (!existsSync(dir)) continue;
  for (const f of readdirSync(dir).sort()) assets.push(`./assets/${sub}/${f}`);
}

const missing = assets.filter((a) => a !== './' && !existsSync(path.join(ROOT, a)));
if (missing.length) {
  console.error('Missing files:\n' + missing.join('\n'));
  process.exit(1);
}

const swPath = path.join(ROOT, 'sw.js');
let sw = readFileSync(swPath, 'utf8');
const list = 'const ASSETS = [\n' + assets.map((a) => `  '${a}',`).join('\n') + '\n];';
if (!/const ASSETS = \[[\s\S]*?\];/.test(sw)) {
  console.error('ASSETS block not found in sw.js');
  process.exit(1);
}
sw = sw.replace(/const ASSETS = \[[\s\S]*?\];/, list);
sw = sw.replace(/const CACHE_VERSION = '[^']*';/, `const CACHE_VERSION = '${version}';`);
// รหัสจากเนื้อรูปทั้งหมด: เปลี่ยนเองเมื่อมีรูปเปลี่ยน
const imgHash = createHash('sha1');
for (const a of assets.filter((x) => x.includes('/assets/'))) imgHash.update(a).update(readFileSync(new URL('../' + a.slice(2), import.meta.url)));
sw = sw.replace(/const IMG_VERSION = '[^']*';/, `const IMG_VERSION = '${imgHash.digest('hex').slice(0, 8)}';`);
writeFileSync(swPath, sw, 'utf8');
console.log(`sw.js updated: cache ${version}, ${assets.length} assets`);
