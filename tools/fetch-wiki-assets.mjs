#!/usr/bin/env node
/* ดาวน์โหลดรูปจริงจาก Stardew Valley Wiki (MediaWiki API) มาเก็บไว้ในเครื่อง → assets/wiki/
 *
 *   node tools/fetch-wiki-assets.mjs            # ดาวน์โหลดเฉพาะที่ยังไม่มี + สร้าง manifest/data/wiki.js
 *   node tools/fetch-wiki-assets.mjs --probe    # ตรวจอย่างเดียวว่าชื่อไฟล์ไหนมี/ไม่มีบน Wiki (ไม่ดาวน์โหลด)
 *   node tools/fetch-wiki-assets.mjs --force    # ดาวน์โหลดใหม่ทั้งหมด
 *
 * ต้องมี: Node 18+, Google Chrome, แพ็กเกจ playwright-core (ตั้ง env PLAYWRIGHT_CORE หรือติดตั้งในโปรเจกต์)
 * หมายเหตุ: stardewvalleywiki.com อยู่หลัง Cloudflare จึงต้องใช้ Chrome จริงยิง request (fetch ธรรมดาจะโดน 403)
 * แนวปฏิบัติ: ส่ง User-Agent ระบุโปรเจกต์, ดาวน์โหลดทีละไฟล์แบบเว้นจังหวะ และเก็บไฟล์ไว้ในเครื่องแทนการ hotlink
 */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WIKI_DIR = path.join(ROOT, 'assets', 'wiki');
const IMG_DIR = path.join(WIKI_DIR, 'i');
const DATA_OUT = path.join(ROOT, 'data', 'wiki.js');
const MANIFEST = path.join(WIKI_DIR, 'manifest.json');
const API = '/mediawiki/api.php';
const SITE = 'https://stardewvalleywiki.com';
const UA_PROJECT = 'StardewCompanionPersonalProject/1.0 (personal offline PWA)';

const args = new Set(process.argv.slice(2));
const PROBE = args.has('--probe');
const FORCE = args.has('--force');

// ชื่อไฟล์บน Wiki ที่ไม่ตรงกับชื่อในฐานข้อมูล (ตรวจด้วย --probe แล้ว)
const OVERRIDES = {
  building: {
    stable: 'Horse Stable',
    'pet-bowl': 'Pet Bowl empty',
    'shipping-bin': 'Shipping Bin Anim.gif',
    'house-1': 'House (tier 1)',
    'house-2': 'House (tier 2)',
    'house-3': 'House (tier 3)',
  },
  item: {
    'Large Egg (Brown)': 'Large Brown Egg',
  },
};

// ---------------------------------------------------------------------------
// 1) โหลดข้อมูลเกมจาก data/*.js
// ---------------------------------------------------------------------------
function loadData() {
  const win = {};
  for (const n of ['meta', 'npcs', 'crops', 'fish', 'bundles', 'museum', 'buildings', 'perfection', 'calendar']) {
    const code = fs.readFileSync(path.join(ROOT, 'data', n + '.js'), 'utf8');
    new Function('window', code)(win);
  }
  return win.SDV;
}

function buildGroups(S) {
  const bundleItems = new Set();
  for (const b of S.bundles.list) for (const it of b.items || []) if (it && it.name) bundleItems.add(it.name);
  return {
    npc: S.npcs.map((n) => ({ key: n.id, name: n.name })),
    crop: S.crops.map((c) => ({ key: c.name, name: c.name })),
    fish: S.fish.map((f) => ({ key: f.name, name: f.name })),
    building: S.buildings.map((b) => ({ key: b.id, name: b.name })),
    museum: S.museum.artifacts.concat(S.museum.minerals).map((n) => ({ key: n, name: n })),
    item: [...bundleItems].filter((n) => !/^[\d,]+g$/.test(n)).map((n) => ({ key: n, name: n })),
  };
}

function normTitle(t) {
  let s = t.replace(/_/g, ' ').replace(/\s+/g, ' ').trim();
  if (!/^File:/i.test(s)) s = 'File:' + s;
  const rest = s.slice(5);
  return 'File:' + rest.charAt(0).toUpperCase() + rest.slice(1);
}
function overrideFor(group, key, name) {
  const g = OVERRIDES[group];
  return g ? (g[key] || g[name]) : undefined;
}
function fileTitleFor(group, key, name) {
  const o = overrideFor(group, key, name);
  const base = o || name;
  return /\.[a-z0-9]+$/i.test(base) ? 'File:' + base : 'File:' + base + '.png';
}
function slugify(title) {
  return title.replace(/^File:/i, '').replace(/\.[a-z0-9]+$/i, '')
    .toLowerCase().replace(/['’]/g, '').replace(/[()]/g, ' ')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

// ---------------------------------------------------------------------------
// 2) Chrome + API helpers (ผ่าน Cloudflare managed challenge)
// ---------------------------------------------------------------------------
async function openBrowser() {
  const require = createRequire(import.meta.url);
  let pw;
  try {
    pw = require(process.env.PLAYWRIGHT_CORE || 'playwright-core');
  } catch (e) {
    console.error('ไม่พบ playwright-core — ติดตั้งด้วย `npm i playwright-core` หรือตั้ง env PLAYWRIGHT_CORE ชี้ไปที่โมดูล playwright-core');
    throw e;
  }
  const browser = await pw.chromium.launch({ channel: 'chrome', headless: true, args: ['--disable-blink-features=AutomationControlled'] });
  const ctx = await browser.newContext({
    locale: 'en-US',
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  });
  const page = await ctx.newPage();
  let ready = false;
  for (let attempt = 0; attempt < 5 && !ready; attempt++) {
    await page.goto(SITE + API + '?action=query&meta=siteinfo&format=json', { waitUntil: 'domcontentloaded', timeout: 60000 }).catch(() => {});
    ready = await page.evaluate(() => fetch('/mediawiki/api.php?action=query&meta=siteinfo&format=json', { headers: { Accept: 'application/json' } }).then((r) => r.ok).catch(() => false));
    if (!ready) await page.waitForTimeout(2500);
  }
  if (!ready) throw new Error('เข้า stardewvalleywiki.com ไม่ได้ (Cloudflare challenge ไม่ผ่าน)');

  async function api(params) {
    const qs = new URLSearchParams({ ...params, format: 'json', formatversion: '1' }).toString();
    const out = await page.evaluate(async ([p, ua]) => {
      const r = await fetch(p, { headers: { Accept: 'application/json', 'Api-User-Agent': ua }, credentials: 'same-origin' });
      return { status: r.status, text: await r.text() };
    }, [API + '?' + qs, UA_PROJECT]);
    if (out.status !== 200) throw new Error('API HTTP ' + out.status + ' → ' + qs.slice(0, 140));
    return JSON.parse(out.text);
  }

  async function fetchBinary(url) {
    for (let attempt = 0; attempt < 4; attempt++) {
      const out = await page.evaluate(async (u) => {
        const r = await fetch(u, { credentials: 'include' });
        if (!r.ok) return { ok: false, status: r.status };
        const buf = new Uint8Array(await r.arrayBuffer());
        let bin = '';
        const chunk = 0x8000;
        for (let i = 0; i < buf.length; i += chunk) bin += String.fromCharCode.apply(null, buf.subarray(i, i + chunk));
        return { ok: true, status: r.status, type: r.headers.get('content-type') || '', b64: btoa(bin) };
      }, url);
      if (out.ok) return { buffer: Buffer.from(out.b64, 'base64'), type: out.type };
      await page.waitForTimeout(1500 * (attempt + 1));
    }
    throw new Error('ดาวน์โหลดไม่สำเร็จ: ' + url);
  }
  return { api, fetchBinary, close: () => browser.close() };
}

async function queryTitles(wiki, titles) {
  // returns Map normTitle -> page
  const map = new Map();
  for (let i = 0; i < titles.length; i += 50) {
    const batch = titles.slice(i, i + 50);
    const r = await wiki.api({ action: 'query', titles: batch.join('|'), prop: 'imageinfo', iiprop: 'url|size|mime', iilimit: '1' });
    const raw = (r.query && r.query.pages) || {};
    const pages = Array.isArray(raw) ? raw : Object.values(raw);
    for (const p of pages) map.set(normTitle(p.title), p);
    await new Promise((res) => setTimeout(res, 250));
  }
  return map;
}

// ค้นหาไฟล์บน wiki เมื่อชื่อตรง ๆ ไม่มี
async function searchFile(wiki, name) {
  const r = await wiki.api({ action: 'query', list: 'search', srnamespace: '6', srsearch: name, srlimit: '12' });
  const hits = ((r.query && r.query.search) || []).map((x) => x.title).filter((t) => /\.(png|jpe?g|gif|webp)$/i.test(t));
  const base = (t) => t.replace(/^File:/i, '').replace(/\.[a-z0-9]+$/i, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const nb = base('File:' + name + '.png');
  const scored = hits.map((t) => {
    const rb = base(t);
    let score = 0;
    if (rb === nb) score = 100;
    else if (rb.startsWith(nb + ' ')) score = 80 - (rb.length - nb.length);
    else if (rb.includes(nb)) score = 60 - Math.abs(rb.length - nb.length);
    else if (nb.includes(rb)) score = 50 - (nb.length - rb.length);
    return { title: t, score };
  }).filter((x) => x.score > 30).sort((a, b) => b.score - a.score);
  return scored.slice(0, 3).map((x) => x.title);
}

// ---------------------------------------------------------------------------
// 3) main
// ---------------------------------------------------------------------------
const S = loadData();
const groups = buildGroups(S);
const wiki = await openBrowser();
const manifest = fs.existsSync(MANIFEST) ? JSON.parse(fs.readFileSync(MANIFEST, 'utf8')) : { groups: {}, files: {} };

try {
  // 3.1 รวม title ที่ต้องใช้ทั้งหมด
  const wanted = []; // {group, key, title(candidate), name}
  for (const [group, list] of Object.entries(groups)) {
    for (const it of list) wanted.push({ group, key: it.key, name: it.name, title: fileTitleFor(group, it.key, it.name) });
  }
  const uniqTitles = [...new Set(wanted.map((w) => normTitle(w.title)))];
  console.log(`ต้องใช้ทั้งหมด ${wanted.length} รายการ (${uniqTitles.length} ไฟล์ไม่ซ้ำ)`);

  // 3.2 ตรวจว่ามีอยู่จริงไหม
  const info = await queryTitles(wiki, uniqTitles);
  const exists = new Map(); // normInputTitle -> {title, url, width, height, mime, bytes}
  for (const [t, p] of info) {
    if (p.missing !== undefined) continue;
    const ii = p.imageinfo && p.imageinfo[0];
    if (!ii || !/^image\//.test(ii.mime || '')) continue;
    exists.set(normTitle(t), { title: p.title, url: ii.url, width: ii.width, height: ii.height, mime: ii.mime, bytes: ii.size });
  }

  // 3.3 หา title สำรองสำหรับที่ขาด
  const overridden = new Set(wanted.filter((w) => overrideFor(w.group, w.key, w.name)).map((w) => normTitle(w.title)));
  const missingTitles = uniqTitles.filter((t) => !exists.has(t) && !overridden.has(t));
  const fallback = new Map(); // normInputTitle -> resolved title
  if (missingTitles.length) {
    console.log(`ไม่พบตรงตัว ${missingTitles.length} รายการ — กำลังค้นหาชื่อไฟล์ใกล้เคียง...`);
    for (const t of missingTitles) {
      const name = t.replace(/^File:/i, '').replace(/\.png$/i, '');
      const hits = await searchFile(wiki, name);
      await new Promise((res) => setTimeout(res, 300));
      if (hits.length) {
        fallback.set(t, hits[0]);
        console.log(`  ~ "${name}" → ${hits[0]}${hits.length > 1 ? '   (ตัวเลือกอื่น: ' + hits.slice(1).join(', ') + ')' : ''}`);
      } else {
        console.log(`  ✗ "${name}" — ไม่พบไฟล์ใกล้เคียง`);
      }
    }
    // ดึง imageinfo ของ title สำรอง
    const fbTitles = [...new Set(fallback.values())];
    if (fbTitles.length) {
      const fbInfo = await queryTitles(wiki, fbTitles);
      for (const t of missingTitles) {
        const hit = fallback.get(t);
        if (!hit) continue;
        const p = fbInfo.get(normTitle(hit));
        const ii = p && p.imageinfo && p.imageinfo[0];
        if (ii) exists.set(t, { title: p.title, url: ii.url, width: ii.width, height: ii.height, mime: ii.mime, bytes: ii.size, viaSearch: true });
      }
    }
  }

  // 3.4 สรุปผลรายกลุ่ม
  const resolved = new Map(); // finalTitle -> file slug name
  const usedSlugs = new Map();
  for (const w of wanted) w.final = exists.get(normTitle(w.title)) || null;
  if (PROBE) {
    for (const [group, list] of Object.entries(groups)) {
      const ws = wanted.filter((w) => w.group === group);
      const miss = ws.filter((w) => !w.final);
      console.log(`${group}: ${ws.length - miss.length}/${ws.length} มีไฟล์` + (miss.length ? ' | ขาด: ' + miss.map((m) => m.name).join(', ') : ''));
    }
    console.log(`รวมมีไฟล์ ${wanted.filter((w) => w.final).length}/${wanted.length}`);
  } else {
    if (PROBE) process.exit(0);
    fs.mkdirSync(IMG_DIR, { recursive: true });
    const filesOut = {};
    let downloaded = 0, skipped = 0, failed = 0;
    for (const w of wanted) {
      if (!w.final) continue;
      const title = w.final.title;
      if (!resolved.has(title)) {
        const ext = w.final.mime === 'image/png' ? 'png' : w.final.mime === 'image/gif' ? 'gif' : w.final.mime === 'image/webp' ? 'webp' : 'jpg';
        let slug = slugify(title);
        if (usedSlugs.has(slug) && usedSlugs.get(slug) !== title) slug = slug + '-' + (usedSlugs.size % 97);
        usedSlugs.set(slug, title);
        const fname = slug + '.' + ext;
        const dest = path.join(IMG_DIR, fname);
        let ok = false;
        if (!FORCE && fs.existsSync(dest) && fs.statSync(dest).size > 100) {
          ok = true; skipped++;
        } else {
          try {
            const bin = await wiki.fetchBinary(w.final.url);
            if (bin.buffer.length < 100 || !/^image\//.test(bin.type)) throw new Error('ข้อมูลไม่ใช่รูปภาพ');
            fs.writeFileSync(dest, bin.buffer);
            ok = true; downloaded++;
            await new Promise((res) => setTimeout(res, 110)); // เว้นจังหวะ ไม่รบกวนเซิร์ฟเวอร์ Wiki
          } catch (e) {
            failed++;
            console.log(`  ✗ ดาวน์โหลดไม่สำเร็จ ${title}: ${e.message}`);
          }
        }
        if (ok) {
          resolved.set(title, 'assets/wiki/i/' + fname);
          filesOut[fname] = { title, url: w.final.url, width: w.final.width, height: w.final.height, bytes: fs.statSync(dest).size };
          if ((downloaded + skipped) % 25 === 0) console.log(`  ...แล้ว ${downloaded + skipped} ไฟล์ (โหลดใหม่ ${downloaded})`);
        }
      }
    }
    // 3.5 เขียน manifest + data/wiki.js
    const out = { source: SITE, api: SITE + API, fetchedAt: new Date().toISOString().slice(0, 10), userAgent: UA_PROJECT, files: filesOut, groups: {} };
    let total = 0;
    for (const [group, list] of Object.entries(groups)) {
      out.groups[group] = {};
      for (const w of wanted.filter((x) => x.group === group)) {
        if (w.final && resolved.has(w.final.title)) {
          out.groups[group][w.key] = resolved.get(w.final.title);
          total++;
        }
      }
    }
    fs.writeFileSync(MANIFEST, JSON.stringify(out, null, 1) + '\n', 'utf8');
    const js = '/* รูปจริงจาก Stardew Valley Wiki — สร้างโดย tools/fetch-wiki-assets.mjs (อย่าแก้มือ)\n' +
      ' * ที่มา: ' + out.source + ' · ดาวน์โหลดเมื่อ ' + out.fetchedAt + ' · เก็บไว้ในเครื่องที่ assets/wiki/i/ */\n' +
      'window.SDV_WIKI = ' + JSON.stringify(out.groups, null, 1) + ';\n';
    fs.writeFileSync(DATA_OUT, js, 'utf8');
    const counts = Object.entries(out.groups).map(([g, m]) => `${g} ${Object.keys(m).length}`).join(', ');
    console.log(`เสร็จ: ${total}/${wanted.length} รายการ | ไฟล์ใหม่ ${downloaded}, มีอยู่แล้ว ${skipped}, ล้มเหลว ${failed}`);
    console.log('กลุ่ม: ' + counts);
    console.log('ถัดไป: node tools/update-sw.mjs vN เพื่อเพิ่มไฟล์เข้า cache ของ Service Worker');
  }
} finally {
  await wiki.close();
}
