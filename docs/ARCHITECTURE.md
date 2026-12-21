# สถาปัตยกรรม — Stardew Companion (Switch)

เอกสารนี้อธิบายโครงสร้างแอป รูปแบบข้อมูล สูตรคำนวณ และเหตุผลเบื้องหลังการออกแบบ

## 1. เป้าหมายและข้อจำกัด

| เป้าหมาย | ผลที่ตามมา |
| --- | --- |
| ใช้บนมือถือระหว่างเล่นเกม | Mobile-first, ปุ่มแตะ ≥ ~42–44px, แถบนำทางล่าง 5 แท็บ, Date Bar ติดขอบบน |
| ธีมมืด ถนอมสายตา | ชุดสีเขียวเข้ม/ทอง (`css/style.css`), ค่า contrast สูง, รองรับ `prefers-reduced-motion` |
| ข้อมูลเกมเป็น static | ข้อมูลทุกอย่างอยู่ใน `data/*.js` ไม่มีการเรียก API ภายนอก |
| ออฟไลน์ได้ + ติดตั้งเป็นแอป | PWA: `manifest.webmanifest` + Service Worker cache-first (`sw.js`) |
| Host บน GitHub Pages ที่ subpath `/stardew-companion/` | ทุก path เป็น **relative** (`./`, `icons/...`) ไม่มี absolute `/...` |
| ไม่มี build step / ไม่มี dependency ตอนรัน | Vanilla JS, classic `<script>` เรียงลำดับ, เปิด `file://` ได้ |
| ข้อมูลผู้เล่นไม่หลุดออกจากเครื่อง | เก็บใน `localStorage` คีย์เดียว + ปุ่มสำรอง/นำเข้า JSON |

## 2. แผนผังไฟล์และลำดับการโหลด

```
index.html
 ├─ data/meta.js, npcs.js, crops.js, fish.js, bundles.js, museum.js,
 │       buildings.js, perfection.js, calendar.js     → ผูกกับ window.SDV.*
 ├─ js/logic.js      → window.Logic   (ตรรกะเกมล้วน ไม่แตะ DOM)
 ├─ js/store.js      → window.Store   (สถานะ + localStorage + event emitter)
 ├─ js/ui.js         → window.UI      (toast, progress bar, empty state)
 ├─ js/dashboard.js  → window.Views.today
 ├─ js/checklists.js → window.Views.checklists
 ├─ js/crops.js      → window.Views.crops
 ├─ js/builder.js    → window.Views.builder
 ├─ js/database.js   → window.Views.db
 └─ js/app.js        → window.App     (hash router, Date Bar, Tab Bar, subscribe Store)
```

- **ไม่มีตัวแปร global ลอย ๆ** นอกจาก `window.SDV`, `Logic`, `Store`, `UI`, `Views`, `App`
- แต่ละ view เป็น IIFE เก็บ state เฉพาะหน้า (ตัวกรอง, คำค้น, แท็บย่อย) ไว้ในตัวแปร module-level และมีฟังก์ชัน `paint()` วาด `innerHTML` ใหม่ทั้งหน้า
- `app.js` เรียก `Views[tab].render(viewEl, sub)` ทุกครั้งที่ route เปลี่ยนหรือ Store แจ้ง event

### การไหลของข้อมูล (unidirectional)

```
ผู้ใช้แตะปุ่ม
  → เรียก Store.toggle / setDate / setPref / addGift / setCounter ...
  → Store อัปเดต state + เขียน localStorage + emit(event)
  → app.js ฟัง event: 'date'/'import' → วาด Date Bar ใหม่ + rerender
                         'checks'/'counters'/'gifts'/'prefs' → rerender
  → rerender(): เก็บ scrollY, scrollTop ของ [data-scroll-id], focus/caret ของ [data-focus-id]
                → render view เดิมใหม่ → คืนค่า scroll/focus
```

- ช่องค้นหาใช้ `data-focus-id` เพื่อให้พิมพ์ต่อเนื่องได้แม้ DOM ถูกวาดใหม่ทุกคีย์
- กล่องเลื่อนภายใน (รายการ Perfection) ใช้ `data-scroll-id` เพื่อคงตำแหน่งเลื่อน
- View ห้ามแก้ state เองโดยตรง — ต้องเรียกผ่าน `Store` เท่านั้น

## 3. รูปแบบข้อมูล (`data/*.js`)

### `SDV.meta`
```js
{ gameVersion, dataSource, builtAt, counts: { npcs, crops, fish, bundles, buildings, museum, cooking, crafting } }
```

### `SDV.npcs[]`
```js
{ id, name, nameTh, birthday: { season, day }, occupation, address,
  marriageable, loves: [string], likes: [string] }
```
`season` เป็น `'spring' | 'summer' | 'fall' | 'winter'`, `day` เป็น 1–28

### `SDV.crops[]`
```js
{ id, name, category, seasons: [season], growDays, regrowDays|null,
  seedName, seedCost|null, seedSource, sellPrice,
  harvestMin, harvestMax, expectedYield,   // ค่าเฉลี่ยต่อหลุมต่อรอบ (Potato = 1.2)
  trellis, giant, note, description, artisan: { wine, juice, pickles, jelly } }
```
`seedCost` คือราคาเมล็ดถูกที่สุด (ถ้าไม่มีขายเลยจะเป็น `null` → แอปถือเป็น 0 และติดป้าย "ไม่รวมค่าเมล็ด")

### `SDV.fish[]`
```js
{ id, name, catchType: 'rod'|'crab-pot', category: 'regular'|'other'|'legendary'|'crab-pot'|'night-market',
  seasons: [season], location, weather: 'sunny'|'rainy'|'both'|null,
  time: '6:00 AM – 7:00 PM'|null, difficulty: number|null, sellPrice, description }
```
- `weather` เป็น `null`/`'both'` = แดดออกหรือฝนตกก็ได้
- `time` เป็น `null` = จับได้ทั้งวัน; รองรับหลายช่วงคั่นด้วย `,` และช่วงที่ข้ามเที่ยงคืน (เช่น `6:00 PM – 2:00 AM`)

### `SDV.bundles`
```js
{ rooms: [{ id, name, nameTh, emoji, order }],
  list: [{ id, name, room, type: 'items'|'gold', gold|null,
           items: [{ name, quantity }], itemsRequired, reward: { name, quantity }|null }] }
```
- บันเดิลแบบ "เลือกได้ N จาก M" คือ `itemsRequired < items.length` (เช่น Crab Pot 5/10, Exotic Foraging 5/9)
- บันเดิล Vault เป็น `type: 'gold'` มี `items` แถวเดียว (เช่น `2,500g`)

### `SDV.museum`
```js
{ artifacts: [string], minerals: [string] }   // 42 + 53 = 95 ชิ้น
```

### `SDV.buildings[]`
```js
{ id, name, nameTh, category: 'farm'|'house'|'special', cost, buildDays,
  materials: [{ item, quantity }], upgradeFrom: string|null, note }
```
- ข้อมูลจากชุดข้อมูลไม่ระบุราคา/วัสดุครบสำหรับอัปเกรดบ้าน จึงเพิ่ม `house-1/2/3` เองใน `tools/build-data.mjs`
- วัสดุ/ราคาของ Big Coop, Deluxe Coop, Big Barn, Deluxe Barn ในเกมคือราคา *อัปเกรด* จากหลังก่อนหน้า (ไม่ต้องบวกหลังเดิมซ้ำ)

### `SDV.perfection`
```js
{ categories: [{ id, name, nameTh, kind: 'counter'|'list', source: 'cooking'|'crafting'|'fish'|null,
                 count, weight, emoji }],
  cooking: [string],   // 81 สูตร
  crafting: [string] } // 149 สูตร (ไม่รวม Wedding Ring)
```

### `SDV.calendar`
```js
{ seasons: [{ id, name, totalDays: 28,
              festivals: [{ name, startDay, endDay }],
              bookseller: [day] }],
  events: [{ season, startDay, endDay, emoji, title, desc }] }
```

## 4. สถานะผู้เล่น (`localStorage`)

คีย์: `sdv-companion:v1`

```js
{
  version: 1,
  date: { year: 1..99, season: 'spring'|'summer'|'fall'|'winter', day: 1..28, weather: 'sunny'|'rainy' },
  checks: { [key: string]: true },
  counters: { [categoryId: string]: number },
  gifts: { [npcId: string]: [{ week, reaction, day, season, year }] },
  prefs: {
    hideDoneBundles: false,
    cropFert: 'none',          // 'none'|'basic'|'quality'|'deluxe'|'speedgro'|'deluxespeedgro'|'hyperspeedgro'
    cropLevel: 5,              // 0..10
    cropTiller: false,
    cropHideNotFit: true,
    builder: { [buildingId]: quantity }
  }
}
```

### รูปแบบคีย์ใน `checks`

| ประเภท | รูปแบบ | ตัวอย่าง |
| --- | --- | --- |
| บันเดิล | `b:<bundleId>:<itemName>` | `b:Crafts Room/13:Wild Horseradish` |
| พิพิธภัณฑ์ | `m:<itemName>` | `m:Dwarf Scroll I` |
| Perfection (รายการ) | `p:<source>:<name>` | `p:fish:Pufferfish`, `p:cooking:Salad` |
| Perfection (นับจำนวน) | เก็บใน `counters` แทน | `counters['farmer-level'] = 50` |

- รายการที่ **ไม่ติ๊ก** จะถูกลบออกจาก object (ไม่เก็บ `false`)
- Perfection หมวด `produce-forage-shipped` ไม่มีรายชื่อไอเทมครบในชุดข้อมูล จึงเป็นแบบ `counter` (นับจำนวนชนิดที่ส่งแล้ว)

### API ของ `Store`

| กลุ่ม | ฟังก์ชัน | event ที่ปล่อย |
| --- | --- | --- |
| อ่าน | `Store.date`, `Store.prefs`, `Store.data` | — |
| วันที่ | `setDate(patch)` (normalize ค่าให้เสมอ) | `date` |
| เช็กลิสต์ | `isChecked(key)`, `setChecked(key, bool)`, `toggle(key)` | `checks` |
| ตัวนับ | `getCounter(id)`, `setCounter(id, value, max?)` (clamp 0..max, ปัดเศษ) | `counters` |
| ของขวัญ | `currentWeek()`, `giftsFor(npcId)`, `addGift(npcId, reaction)`, `removeGift(npcId, index)` | `gifts` |
| ตั้งค่า | `getPref(key, fallback)`, `setPref(key, value)` | `prefs` |
| สำรองข้อมูล | `exportJSON()`, `importJSON(text)`, `resetAll()` | `import` |
| อื่น ๆ | `on(event, fn)` คืน unsubscribe, `GIFT_REACTIONS` | — |

`importJSON` ตรวจโครงสร้าง (`date`, `checks`) และ normalize ใหม่; ถ้าผิดจะ `throw Error` ข้อความภาษาไทย (view แสดงใน toast)
`resetAll` คืนค่าเริ่มต้น (spring 1 ปี 1, แดดออก) และปล่อย event `import`

## 5. ตรรกะเกม (`js/logic.js`)

### 5.1 ปฏิทินและสัปดาห์
- 1 ฤดู = 28 วัน, 1 ปี = 4 ฤดู = 112 วัน; **วันที่ 1 ของฤดูคือวันจันทร์** → `weekdayIndex(day) = (day − 1) % 7` (0 = จันทร์ … 6 = อาทิตย์)
- `globalDay = (year − 1)·112 + seasonIndex·28 + (day − 1)`
- **สัปดาห์ของของขวัญเริ่มวันอาทิตย์** (ตามกลไกเกม):
  `weekKey = floor(((year − 1)·112 + seasonIndex·28 + day) / 7)`
  → สัปดาห์คือช่วงวันอาทิตย์–เสาร์: วันอาทิตย์ที่ 7, 14, 21, 28 เริ่มคีย์ใหม่ (ของขวัญที่จดไว้ของสัปดาห์ก่อนจะถูกมองข้าม/ล้างเมื่อบันทึกครั้งถัดไป) และคาบเกี่ยวข้ามฤดูได้ (เช่น spring 28 กับ summer 1 อยู่สัปดาห์เดียวกัน)
- `plantDaysLeft = 28 − day` — จำนวนคืนที่ยังปลูกพืชได้ (ปลูกวันนี้ โต g คืน ต้องเก็บภายในวันที่ 28 → ต้อง `g ≤ 28 − day`)
- `daysUntilBirthday(date, birthday) = (b − cur + 112) % 112` โดย `cur = seasonIndex·28 + day` (0 = วันนี้)

### 5.2 ปลา
- `fishForDate(date, { period })` กรองจาก `seasons`, `weather`, และ `time` เทียบกับช่วงเวลา `PERIODS`:
  `any` ทั้งวัน · `morning` 06–12 · `afternoon` 12–18 · `evening` 18–24 · `night` 00–02 (นาทีที่ 1440–1560)
- `parseTimeWindows(str)` แปลง `"6:00 PM – 2:00 AM"` เป็น `[start, end]` ในหน่วยนาที (ถ้า end ≤ start จะ +1440 เพื่อข้ามเที่ยงคืน); `null` = ทั้งวัน
- ช่วงเวลา overlaps กันถ้า `min(end1, end2) − max(start1, start2) > 0`

### 5.3 คุณภาพพืช (สูตรจริงในเกม)
ให้ `L` = ระดับ Farming (0–10), `F` = ระดับปุ๋ยคุณภาพ (`none 0 · basic 1 · quality 2 · deluxe 3`)

```
goldRoll   = 0.2·(L/10) + 0.2·F·((L+2)/12) + 0.01
silverRoll = min(0.75, 2·goldRoll)

ถ้า F = 3 (Deluxe Fertilizer):
    P(iridium) = goldRoll / 2
    P(gold)    = (1 − P(iridium)) · goldRoll
    P(silver)  = 1 − P(iridium) − P(gold)          // การันตีอย่างน้อย Silver
    P(base)    = 0
ถ้า F ≤ 2:
    P(gold)    = goldRoll
    P(silver)  = (1 − P(gold)) · silverRoll        // ต้องพลาด gold ก่อน
    P(base)    = 1 − P(gold) − P(silver)
    P(iridium) = 0

ตัวคูณราคาเฉลี่ย = P(base)·1.0 + P(silver)·1.25 + P(gold)·1.5 + P(iridium)·2.0
```
(ตรงกับตาราง Wiki: Lv10 ไม่ใส่ปุ๋ย → 1.18795; Deluxe Lv10 → 1.6742375)

### 5.4 วางแผนปลูกพืช (`planCrop(crop, date, { fert, level, tiller })`)
- **สารเร่งโต** (ใช้ได้อย่างเดียวกับปุ๋ยคุณภาพ): `g = max(1, growDays − ceil(growDays × speed))`
  โดย `speed` = 0.10 (Speed-Gro), 0.25 (Deluxe Speed-Gro), 0.33 (Hyper Speed-Gro) — เป็นการประมาณแบบปัดขึ้น
- ปลูกได้ถ้า `season ∈ crop.seasons` และ `g ≤ 28 − day`
- จำนวนรอบเก็บเกี่ยว: `harvests = regrowDays ? 1 + floor((avail − g) / regrowDays) : 1` โดย `avail = 28 − day`
- รายได้ต่อรอบ (ต่อหลุม):
  `perHarvest = ( sellPrice × ตัวคูณคุณภาพ + (expectedYield − 1) × sellPrice ) × (tiller ? 1.1 : 1)`
  — เฉพาะผลชิ้นแรกที่ได้คุณภาพ, ผลเสริม (เศษของ `expectedYield − 1`) เป็นคุณภาพปกติ
- `revenue = perHarvest × harvests`
- `profit = revenue − (seedCost ?? 0)`; `hasSeedCost = seedCost != null`
- `daysUsed = regrowDays ? (29 − day) : g` (พืชเก็บซ้ำใช้ดินจนถึงสิ้นฤดู), `perDay = profit / daysUsed`
- วันเก็บเกี่ยว: `firstDay = day + g`, `lastDay = regrowDays ? firstDay + (harvests − 1)·regrowDays : firstDay`

### 5.5 ความคืบหน้า
- **บันเดิล**: `bundleCheckedCount(b)` = จำนวน item ที่ติ๊ก; เสร็จเมื่อ `checked ≥ itemsRequired`; `bundleProgress()` รวมทุกบันเดิลและแยกตามห้อง
- **พิพิธภัณฑ์**: นับ `m:<name>` ใน 42 โบราณ + 53 แร่
- **Perfection**: `perfCategoryDone(cat)` = ค่าตัวนับ (clamp 0..count) หรือจำนวนรายการที่ติ๊กในลิสต์ของ `source` (clamp 0..count)
  `percent = Σ (done / count) × weight` (น้ำหนักรวม 100)
- **ของขวัญ**: `giftsFor(npcId)` คืนเฉพาะของขวัญที่มี `week === currentWeek()`; `addGift` ปฏิเสธเมื่อครบ 2 ชิ้น; `removeGift` ลบตามลำดับ

## 6. Routing และ UI shell (`js/app.js`)

- Hash routing: `#/<tab>/<sub>` — parse ด้วย `decodeURIComponent`; tab ที่ไม่รู้จักจะ fallback เป็น `today`
- `App.go(tab, sub)` เปลี่ยน `location.hash` (ถ้าเป็นปลายทางเดียวกันจะ rerender ตรง ๆ)
- แถบบน (Date Bar): ฤดู 4 ปุ่ม, stepper วัน −/+ (ข้ามฤดู/ปีอัตโนมัติ, ปี 1–99), stepper ปี, สลับอากาศ แดดออก/ฝนตก
  - `#datebar` อยู่ **นอก `<header>`** และเป็น `position: sticky; top: 0` เพื่อให้ติดขอบบนตลอดการเลื่อนหน้า
  - มุมมองย่อ: "วันจันทร์ · ปลูกได้อีก N วัน" หรือ "วันสุดท้ายของฤดู" เมื่อวันที่ 28
- แถบล่าง (Tab Bar): 5 แท็บ `today / checklists / crops / builder / db` เป็น `<a href="#/...">` รองรับปุ่มย้อนกลับของเบราว์เซอร์
- Toast: `UI.toast(msg)` แสดง 2.2 วินาที
- Error boundary: ถ้า `Views[tab].render` โยน error จะถูกจับและแสดงการ์ดแจ้งเตือนแทนหน้าจอขาว

### หน้าย่อย
- `checklists`: `bundles` (ค่าเริ่มต้น) · `museum` · `perfection` · `npc`
- `db`: `fish` (ค่าเริ่มต้น) · `npc` · `settings`

## 7. PWA และการออฟไลน์

- `manifest.webmanifest`: `start_url: "./"`, `scope: "./"`, `display: "standalone"`, `theme_color`/`background_color` `#0d1815`, ไอคอน 192/512 (any + maskable)
- `index.html` มี `apple-touch-icon`, `theme-color`, `apple-mobile-web-app-*`
- `sw.js`:
  - `CACHE_VERSION` (ค่าเริ่มต้น `v1`) → ชื่อ cache `sdv-companion-v1`; **เปลี่ยนเลขนี้ทุกครั้งที่แก้ไฟล์แอป**
  - `install`: `cache.addAll(ASSETS)` (ทุกไฟล์ของแอปแบบ relative) → `skipWaiting()`
  - `activate`: ลบ cache เวอร์ชันเก่าที่ขึ้นต้น `sdv-companion-` → `clients.claim()`
  - `fetch`: cache-first (จับกับ `ignoreSearch`) → ถ้าไม่มีค่อย fetch แล้วเก็บเข้า cache; ถ้าออฟไลน์และเป็นการ navigate จะ fallback เป็น `index.html`
- ลงทะเบียนใน `app.js` เฉพาะเมื่อ `location.protocol` เป็น `http:`/`https:` — เปิดผ่าน `file://` จะข้ามไปเงียบ ๆ
- **ข้อควรระวังเวลาแก้ไฟล์**: ต้อง bump `CACHE_VERSION` ไม่งั้นเครื่องเดิมจะใช้ไฟล์เก่าใน cache ต่อไป (cache-first)

## 8. การ deploy (GitHub Actions → Pages)

`.github/workflows/deploy.yml` ทำงานเมื่อ push ขึ้น `main` หรือสั่ง manual:

1. `actions/checkout@v4`
2. `actions/setup-node@v4` (Node 20) → `node tools/smoke-test.mjs` (ถ้าตกจะไม่ deploy)
3. `actions/configure-pages@v5`
4. `actions/upload-pages-artifact@v3` โดย `path: .` (ทั้ง repo เป็นไฟล์ static)
5. `actions/deploy-pages@v4`

- ไม่มีขั้นตอน build — สิ่งที่ commit คือสิ่งที่ deploy
- `.nojekyll` กันไม่ให้ Pages ประมวลผลผ่าน Jekyll
- Repository settings → Pages → Source ต้องเป็น **GitHub Actions**
- URL: `https://<user>.github.io/stardew-companion/` — path ทั้งหมด relative จึงไม่ต้องตั้ง base path

## 9. การทดสอบ

| ชุดทดสอบ | คำสั่ง | ครอบคลุม |
| --- | --- | --- |
| Smoke test (ไม่ต้องใช้เบราว์เซอร์) | `node tools/smoke-test.mjs` | ความสมบูรณ์ของข้อมูล, weekKey/วันเกิด/อีเวนต์, ตัวกรองปลา, สูตรคุณภาพ/แผนปลูกพืช, ความคืบหน้า bundle/museum/perfection, ของขวัญรายสัปดาห์, export/import/reset — 113 checks (รันใน CI ก่อน deploy) |
| E2E เบราว์เซอร์ (ไม่ commit ไว้ใน repo) | Playwright + Chrome | คลิกจริงทุกแท็บ, persistence หลัง reload, Service Worker + โหมดออฟไลน์, เปิดผ่าน `file://`, ตรวจไม่มี console error / horizontal overflow, ตรวจ Screenshot |

## 10. การต่อยอดในอนาคต (ยังไม่ทำ)

- คำนวณของแปรรูป (Keg/Jar/Preserves Jar) และปศุสัตว์
- ตัวกรองบันเดิลแบบ Remixed / เส้นทาง Joja
- รายการครบของ "Produce & Forage Shipped" (154 ชนิด) สำหรับ Perfection
- ตั้งเตือนวันเกิด/เทศกาลผ่าน Notification
- หลายเซฟ (multi-profile) ในเครื่องเดียว
