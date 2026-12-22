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
| ข้อมูลผู้เล่นไม่หลุดออกจากเครื่อง เว้นแต่เลือกเซฟบนคลาวด์ | เก็บใน `localStorage` คีย์เดียว + ปุ่มสำรอง/นำเข้า JSON |

## 2. แผนผังไฟล์และลำดับการโหลด

```
index.html
 ├─ data/meta.js, npcs.js, crops.js, fish.js, bundles.js, museum.js,
 │       buildings.js, perfection.js, animals.js, calendar.js  → ผูกกับ window.SDV.*
 ├─ data/wiki.js      → window.SDV_WIKI (กลุ่ม → คีย์ → path ของรูปจริงใน assets/wiki/i/)
 ├─ data/item-images.js → window.SDV_IMG ({ item, animal } → รูปเสริมใน assets/items/)
 ├─ data/game-images.js → ต่อเพิ่มใน SDV_IMG.item + SDV_IMG_ALIAS (รูปใน assets/game/)
 ├─ data/schedules.js → SDV.schedules (ใช้โดย js/schedule.js)
 ├─ js/logic.js      → window.Logic   (ตรรกะเกมล้วน ไม่แตะ DOM)
 ├─ js/store.js      → window.Store   (สถานะ + localStorage + event emitter)
 ├─ js/ui.js         → window.UI      (toast, progress bar, empty state, ico/wimg)
 ├─ js/cloud.js      → window.Cloud   (เซฟบนคลาวด์ ฟัง Store "*")
 ├─ js/cloud-ui.js   → window.CloudUI (หน้าเซฟ + ปุ่มบนหัวแอป)
 ├─ js/dashboard.js  → window.Views.today
 ├─ js/checklists.js → window.Views.checklists
 ├─ js/crops.js      → window.Views.crops
 ├─ js/guide.js      → window.Guide   (รายการ “ใช้ทำอะไร” จาก data/uses.js)
 ├─ js/shops.js      → window.Shops   (ราคาสินค้าแต่ละร้าน จาก data/shops.js)
 ├─ js/builder.js    → window.Views.builder
 ├─ js/database.js   → window.Views.db
 ├─ js/fx.js         → window.Fx      (เอฟเฟกต์อนุภาคตามฤดู/อากาศ ใน #fx)
 └─ js/app.js        → window.App     (hash router, Date Bar, Tab Bar, ธีมสี, subscribe Store)
```

- **ไม่มีตัวแปร global ลอย ๆ** นอกจาก `window.SDV`, `window.SDV_WIKI`, `Logic`, `Store`, `UI`, `Views`, `Fx`, `App`
- แต่ละ view เป็น IIFE เก็บ state เฉพาะหน้า (ตัวกรอง, คำค้น, แท็บย่อย) ไว้ในตัวแปร module-level และมีฟังก์ชัน `paint()` วาด `innerHTML` ใหม่ทั้งหน้า
- `app.js` เรียก `Views[tab].render(viewEl, sub)` ทุกครั้งที่ route เปลี่ยนหรือ Store แจ้ง event

### การไหลของข้อมูล (unidirectional)

```
ผู้ใช้แตะปุ่ม
  → เรียก Store.toggle / setDate / setPref / addGift / setCounter ...
  → Store อัปเดต state + เขียน localStorage + emit(event)
  → app.js ฟัง event: 'date'/'import' → applyTheme() + วาด Date Bar ใหม่ + rerender
                         'checks'/'counters'/'gifts' → rerender
                         'prefs' → applyTheme() + rerender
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
{ categories: [{ id, name, nameTh, kind: 'counter'|'list', source: 'cooking'|'crafting'|'fish'|'shipped'|null,
                 count, weight, emoji }],
  cooking: [string],   // 81 สูตร
  crafting: [string],  // 149 สูตร (ไม่รวม Wedding Ring)
  shipped: [string] }  // 154 ชนิดที่ต้องส่งขาย (แปลง id → ชื่อใน tools/shipped-items.mjs)
```

### `SDV.animals`
สัตว์ 11 ชนิด เขียนมือใน `tools/build-data.mjs` (ราคาซื้อในชุดข้อมูลต้นทางเป็นครึ่งหนึ่งของราคาจริง จึงไม่ใช้)
ฟิลด์หลัก: `price` (`null` = ซื้อไม่ได้), `mature`, `every` (ทุกกี่วัน), `raw`/`good` และ `rawLarge`/`goodLarge` (ของสด/ของแปรรูป), `noWinter`, `noRancher`

### `SDV.calendar`
```js
{ seasons: [{ id, name, totalDays: 28,
              festivals: [{ name, startDay, endDay }],
              bookseller: [day] }],   // วันที่ "มีโอกาส" มา — วันจริงอยู่ที่ prefs.bookseller["<ปี>-<ฤดู>"]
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
    cropTiller: false,         // เวอร์ชันเก่า — ใช้เมื่อยังไม่มี farmProf
    farmProf: 'none',          // 'none'|'tiller'|'artisan'|'rancher'
    cropSell: 'raw',           // 'raw'|'best'|'keg'|'jar'|'dehydrator'
    animalSell: 'best', animalLarge: false, animalHay: false,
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
- Perfection หมวด `produce-forage-shipped` เคยเป็น `counter` ตอนนี้เป็น `list` 154 ชนิด — ตัวเลขเดิมที่ผู้ใช้กรอกไว้ไม่ถูกลบ (`perfLegacyCount`) และนับเป็น `max(จำนวนที่ติ๊ก, ตัวเลขเดิม)` จนกว่าจะกดล้าง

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

### เซฟบนคลาวด์ (`js/cloud.js`)

- ไม่มีล็อกอิน เซฟแต่ละอันมีรหัสสุ่ม 4 ตัว (ราว 1 ล้านแบบ สั้นตามที่เจ้าของเลือก จึงเดาได้ถ้าตั้งใจยิงสุ่ม) เป็นกุญแจ ใครมีรหัสก็เปิด แก้ และลบได้
- ตาราง `public.stardew_code_saves` (`supabase/stardew_saves.sql`) อ่านตรงไม่ได้ ต้องเรียกฟังก์ชัน `stardew_save_create/get/update/rename/delete` ซึ่งรับรหัส จึงขอรายการเซฟทั้งหมดไม่ได้ และจำกัดรวม 200 เซฟ
- `localStorage['sdv-companion:cloud']` = `{id, name, rev, dirty, syncedAt}` คือเซฟที่เลือกอยู่, `sdv-companion:cloud-saves` คือรายการเซฟที่เครื่องนี้รู้รหัส
- ลิงก์ `#/db/cloud/<รหัส>` เปิดเซฟนั้นเลย
- ทุก event ของ Store → `dirty` → ส่งขึ้นหลังหยุดแก้ 1.5 วินาที, ตอนซ่อนแอป และตอนเน็ตกลับมา ถ้าพลาดจะลองใหม่ทุก 30 วินาที
- ตอนเปิดแอปหรือสลับกลับมา จะอ่านแถวบนคลาวด์ก่อน: คลาวด์ใหม่กว่าและเครื่องไม่มีของค้าง → โหลดลงมา, มีของค้างทั้งคู่ → แถบให้เลือก (ไม่ทับให้เอง)
- `update` ใส่เงื่อนไข `rev` เสมอ และเพิ่ม `rev` ทุกครั้งที่บันทึก จึงไม่ทับของอีกเครื่องโดยไม่รู้ตัว
- “ล้างข้อมูลทั้งหมด” จะเลิกผูกกับเซฟก่อน เซฟบนคลาวด์ยังอยู่
- เปิดผ่าน `file://` จะปิดส่วนนี้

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

### 5.4 วางแผนปลูกพืช (`planCrop(crop, date, { fert, level, tiller, artisan, sell })`)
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
- **แปรรูป** (`sell`: `raw|best|keg|jar|dehydrator`, `processOptions()`): คิดจากราคาฐาน คุณภาพพืชไม่มีผล; Artisan ×1.4 (ปัดลง)
  - Wine `3p`, Juice `2.25p`, Jelly/Pickles `2p + 50`, ผลไม้แห้ง `7.5p + 25` ต่อ 5 ผล, Raisins 600 ต่อ 5 ผล
  - ราคาตายตัว: Pale Ale 300, Beer 200, Green Tea 100, Coffee 150 ต่อ 5 เมล็ด (Coffee ไม่คิดโบนัส Artisan)
  - `perHarvest = ราคาต่อชิ้น × expectedYield`; พืชที่ทำแบบที่เลือกไม่ได้ใช้ราคาขายสด; `best` แปรรูปเฉพาะเมื่อได้มากกว่าขายสด
  - ไม่รวมค่าเครื่อง เวลารอเครื่อง และ Cask

### 5.4.1 ปศุสัตว์ (`planAnimal(a, { season, prof, sell, large, hay })`)
- `perDay = ราคา × จำนวน / every − ค่าหญ้า` (หญ้าแห้ง 50g/วัน ถ้าเปิด); ของสด ×1.2 เมื่อเป็น Rancher (ยกเว้น Truffle), ของแปรรูป ×1.4 เมื่อเป็น Artisan
- `noWinter` (หมู) ในฤดูหนาวได้ 0 เหลือแต่ค่าหญ้า
- `payback = ceil(mature + (price + mature × ค่าหญ้า) / กำไรต่อวัน)`

### 5.5 ความคืบหน้า
- **บันเดิล**: `bundleCheckedCount(b)` = จำนวน item ที่ติ๊ก; เสร็จเมื่อ `checked ≥ itemsRequired`; `bundleProgress()` รวมทุกบันเดิลและแยกตามห้อง
- **พิพิธภัณฑ์**: นับ `m:<name>` ใน 42 โบราณ + 53 แร่
- **Perfection**: `perfCategoryDone(cat)` = ค่าตัวนับ (clamp 0..count) หรือจำนวนรายการที่ติ๊กในลิสต์ของ `source` (clamp 0..count)
  `percent = Σ (done / count) × weight` (น้ำหนักรวม 100)
- **ของขวัญ**: `giftsFor(npcId)` คืนเฉพาะของขวัญที่มี `week === currentWeek()`; `addGift` ปฏิเสธเมื่อครบ 2 ชิ้น (วันเกิด 3 ชิ้น); `removeGift` ลบตามลำดับ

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
- `crops`: พืช (ค่าเริ่มต้น) · `animals`
- `checklists`: `bundles` (ค่าเริ่มต้น) · `museum` · `perfection` (`npc` เก่า → แท็บ `gifts`)
- `db`: `fish` (ค่าเริ่มต้น) · `npc` · `settings`

## 7. PWA และการออฟไลน์

- `manifest.webmanifest`: `start_url: "./"`, `scope: "./"`, `display: "standalone"`, `theme_color`/`background_color` `#0d1815`, ไอคอน 192/512 (any + maskable)
- `index.html` มี `apple-touch-icon`, `theme-color`, `apple-mobile-web-app-*`
- `sw.js`:
  - `CACHE_VERSION` (ปัจจุบัน `v13`) → ชื่อ cache `sdv-companion-v13`, `ASSETS` มี 1120 ไฟล์ (รวม `assets/**` ทั้งหมด รวม `assets/wiki/i/` 336 รูป, `assets/items/` 516 รูป); **เปลี่ยนเลขนี้ทุกครั้งที่แก้ไฟล์แอป** — ใช้ `node tools/update-sw.mjs v5` (ระบุเลขเวอร์ชันใหม่) เพื่อสร้างรายการ `ASSETS` ใหม่จากไฟล์จริงพร้อมเปลี่ยนเลขเวอร์ชัน; สคริปต์จะไล่ไฟล์ใน `assets/{bg,ui,ic,wiki/i,items}/` ให้อัตโนมัติ
  - `install`: `cache.addAll(ASSETS)` (ทุกไฟล์ของแอปแบบ relative) → `skipWaiting()`
  - `activate`: ลบ cache เวอร์ชันเก่าที่ขึ้นต้น `sdv-companion-` → `clients.claim()`
  - `fetch`: cache-first (จับกับ `ignoreSearch`) → ถ้าไม่มีค่อย fetch แล้วเก็บเข้า cache; ถ้าออฟไลน์และเป็นการ navigate จะ fallback เป็น `index.html`
- ลงทะเบียนใน `app.js` เฉพาะเมื่อ `location.protocol` เป็น `http:`/`https:` — เปิดผ่าน `file://` จะข้ามไปเงียบ ๆ
- รูปใน `assets/` แยก cache ตาม `IMG_VERSION` (hash ที่ `update-sw.mjs` คำนวณให้) อัปเดตโค้ดจึงไม่ต้องโหลดรูปใหม่; เมื่อเวอร์ชันใหม่พร้อม แอปแสดงปุ่ม “มีเวอร์ชันใหม่” และเช็กอัปเดตทุกครั้งที่สลับกลับมา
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
| Smoke test (ไม่ต้องใช้เบราว์เซอร์) | `node tools/smoke-test.mjs` | ความสมบูรณ์ของข้อมูล, weekKey/วันเกิด/อีเวนต์, ตัวกรองปลา, สูตรคุณภาพ/แผนปลูกพืช, ความคืบหน้า bundle/museum/perfection, ของขวัญรายสัปดาห์, export/import/reset — 147 checks (รันใน CI ก่อน deploy) |
| E2E เบราว์เซอร์ (ไม่ commit ไว้ใน repo) | Playwright + Chrome | คลิกจริงทุกแท็บ, persistence หลัง reload, Service Worker + โหมดออฟไลน์, เปิดผ่าน `file://`, ตรวจไม่มี console error / horizontal overflow, ตรวจ Screenshot |

## 10. การต่อยอดในอนาคต (ยังไม่ทำ)

- ตัวกรองบันเดิลแบบ Remixed / เส้นทาง Joja
- ตั้งเตือนวันเกิด/เทศกาลผ่าน Notification

## 11. ชั้นภาพและธีม (Visual / Theme layer)

- **ที่มาของภาพ**: `tools/build-visual-assets.py` อ่าน `assets-src/` แล้วสร้าง `assets/` ทั้งหมด (ไม่มีการแก้ไฟล์ใน `assets/` ด้วยมือ)
  - `assets/bg/{spring,summer,fall,winter}.jpg` — 1280×720; spring/fall มาจาก `scene-spring.jpg` / `scene-fall.jpg`; summer เกิดจากสลับ hue กลีบซากุระชมพู → ใบไม้เขียว + เพิ่มความสด; winter เกิดจากลดความอิ่มสี ลงโทนฟ้าเย็น + หิมะบนส่วนสว่าง
  - `assets/fonts/silver*.woff2` — ฟอนต์พิกเซล Silver (CC BY 4.0) จาก `tools/build-font.py`; 13px = 1 พิกเซลฟอนต์ต่อ 1px จึงใช้ขนาด 13 / 15 / 17 / 19.5 / 26 / 39 และไม่ใช้ต่ำกว่า 13px; อีโมจิ/สัญลักษณ์ใช้ฟอนต์ของเครื่อง
  - `assets/ui/`, `assets/bg/ground-*.png`, `assets/ic/{s,w}-*.png` — ตัดจากไฟล์เกมด้วย `tools/extract-game-ui.py` ขนาดพิกเซลจริง แล้วขยายด้วย CSS (`image-rendering: pixelated`): `frame.png` (slice 8), `slot.png` (5), `btn.png`/`btn-cream.png` (3), `scroll.png` (3 8 4), `tab.png` (6), `plank.png`, `check*.png`, `drop.png`, `close.png`, `arrow-*.png`; พื้นหญ้า `ground-{ฤดู}.png` 256×256 ปูต่อกันได้ (ถ้ารัน `build-visual-assets.py` ใหม่ ต้องรัน `extract-game-ui.py` ตามหลัง)
  - `assets/ic/` — ไอคอน pixel art 96×96 (ตัดพื้นหลังด้วย flood-fill จากขอบภาพ, ครอบเฉพาะพื้นที่ว่างที่เชื่อมกับขอบ; ประมาณสีพื้นหลังจากมุมภาพ/ขอบภาพอัตโนมัติ)
- **ธีมตามฤดู/อากาศ/ช่วงเวลา** (`applyTheme()` ใน `js/app.js`):
  - `<body data-theme-season="spring|summer|fall|winter" data-theme-weather="sunny|rainy" data-theme-tod="day|sunset|night">` — ใช้ชื่อ `data-theme-*` เพื่อไม่ชนกับ selector ของปุ่มใน Date Bar (`[data-season]`, `[data-weather]`, `[data-tod]`)
  - CSS variables `--ground`/`--grass` (พื้นหญ้าตามฤดู) และ `--tint` (สีทับพื้นตอนฝนตก/อาทิตย์ตก/กลางคืน) เปลี่ยนตาม `data-theme-*`; ข้อความที่ไม่ได้อยู่ในการ์ดต้องมีพื้นกระดาษ (ดูกฎ `.view > .fine …` ใน `css/style.css`) เพราะอ่านไม่ออกบนหญ้า
  - `<meta name="theme-color" id="theme-color">` เป็นสีแผ่นไม้ของแถบบน
  - `prefs.tod` (`day|sunset|night`, ค่าเริ่มต้น `day`) เก็บใน `localStorage` เดิม (ไม่ bump schema) — ปุ่ม ☀️/🌇/🌙 อยู่ในฉาก hero ของหน้า "วันนี้" (`[data-tod]`); กลางวัน = ภาพปกติ, อาทิตย์ตก = CSS filter sepia/warm + overlay ส้ม-ม่วง, กลางคืน = filter มืดลง + overlay น้ำเงินเข้ม
- **ฉาก hero** (`js/dashboard.js`): `.hero > .hero-scene` (`.hero-bg` พื้นหลังตาม `body[data-theme-season]`, `.hero-tint`, `.hero-tod`, `.hero-plaque` ป้ายกระดาษ 9-slice ที่ยังคง `.hero-date`/`.hero-sub` ไว้ข้างใน) + `.hero-body` (`.hero-bar`, `.hero-stats .stat`) — selector เดิมทั้งหมดยังอยู่
- **9-slice และ CSS**: ใช้ `border-image` (ไม่ใช้ `border-radius` ร่วมกัน) — `.card`/`.use-dlg` ใช้ `frame.png` ความหนา `--px` (16px มือถือ / 24px เดสก์ท็อป), ปุ่มทั่วไป = `btn-cream.png`, ปุ่มหลักและตัวที่เลือกอยู่ = `btn.png` (ส้ม), หัวข้อ = `scroll.png`, `.step-btn.ico-*` = รูปลูกศร (ซ่อนตัวอักษรด้วย `font-size: 0` แต่คง `aria-label`), `.check-btn`/`.box`/checkbox = `check.png` / `check-on.png`
- **เอฟเฟกต์อนุภาค** (`js/fx.js`): `Fx.apply(season, weather, tod)` สร้าง `<span class="fx-p fx-*">` ภายใน `#fx` (`position: fixed; z-index: 35; pointer-events: none;` — อยู่ใต้ Date Bar 40 / Tab Bar 60) โดยใช้ตัวแปร CSS ต่ออนุภาค (`--x, --s, --dur, --delay, --wind, --sway, --rot`) และ keyframes `fx-drift` (ร่วง), `fx-rise` (หิ่งห้อยลอยขึ้น), `fx-rain` (ฝนเอียง) — จำนวน 15–28 อนุภาค, ฝนตกใช้เฉพาะเส้นฝน, สร้างใหม่เฉพาะเมื่อฤดู/อากาศเปลี่ยน, และ **ไม่สร้างเลยถ้า `prefers-reduced-motion: reduce`**
- **ข้อควรระวัง**: อย่าตั้ง `data-season`/`data-weather`/`data-tod` บน `<body>` หรือ element ที่เป็นบรรพบุรุษของ Date Bar/หน้าเว็บ เพราะ handler ใช้ `e.target.closest('[data-season]')` — ให้ใช้ `data-theme-*` เท่านั้น

### 11.1 รูปจริงจาก Stardew Valley Wiki (`tools/fetch-wiki-assets.mjs`)

- **สคริปต์**: `node tools/fetch-wiki-assets.mjs [--probe|--force]` ใช้ `playwright-core` + Chrome จริง (ผ่าน Cloudflare ของเว็บ Wiki), ส่ง `Api-User-Agent` ระบุโปรเจกต์, ขอ `imageinfo` ทีละไม่เกิน 50 title, เว้นจังหวะ 250–300ms ต่อคำขอ และ 110ms ต่อไฟล์
  - รายการที่ต้องใช้สร้างจากข้อมูลจริงใน `data/*.js`: `npc` (34) · `crop` (47) · `fish` (72) · `building` (25) · `museum` (95 = โบราณ + แร่) · `item` (ชื่อไอเทมทั้งหมดในบันเดิล ยกเว้นรางวัลเงิน `2,500g` ฯลฯ → 119)
  - ชื่อไฟล์บน Wiki = `<ชื่ออังกฤษ>.png` เป็นค่าเริ่มต้น; ที่ไม่ตรงใช้ตาราง `OVERRIDES` (เช่น `house-1` → `House (tier 1)`, `stable` → `Horse Stable`, `pet-bowl` → `Pet Bowl empty`, `shipping-bin` → `Shipping Bin Anim.gif`, `Large Egg (Brown)` → `Large Brown Egg`); ที่ยังไม่พบจะค้นหาใน namespace 6 แล้วให้คะแนนชื่อที่ใกล้เคียงที่สุด (ตัดชื่อที่มี `Dev Update`, ภาพอื่น ๆ ที่ไม่ตรง base ออก)
  - ผลลัพธ์: `assets/wiki/i/<slug>.<ext>` (ตอนนี้ 336 ไฟล์ ~0.9 MB, PNG 335 + GIF 1), `assets/wiki/manifest.json` (`groups` สำหรับแอป, `files` เก็บ title/URL/ขนาด/วันที่ดาวน์โหลด ไว้ตรวจที่มา), `data/wiki.js` (`window.SDV_WIKI = { npc, crop, fish, building, museum, item }`, 392 mappings — คีย์คือ `npc.id` / `building.id` หรือชื่ออังกฤษของไอเทม)
  - `--probe` = ตรวจว่ามี/ไม่มีบน Wiki โดยไม่ดาวน์โหลด; `--force` = ดาวน์โหลดใหม่ทั้งหมด (ปกติข้ามไฟล์ที่มีอยู่แล้ว)
- **การใช้งานใน UI**: `UI.wimg(group, key, cls, size)` → `<img class="wiki-ic ..." src="assets/wiki/i/..." alt="" width height loading="lazy" decoding="async" aria-hidden="true">` หรือ `''` ถ้าไม่มีรูป (ทุกจุดจึงมี fallback เป็น emoji/ข้อความได้)
  - Today (`dashboard.js`): ภาพ NPC ใน `.npc-bday-card`, ภาพปลาใน `.fish-row`, ไอคอนพืชใน `.crop-mini`
  - เช็กลิสต์ (`checklists.js`): ไอเทมในแถวบันเดิล (`.check-row`), ไทล์พิพิธภัณฑ์ (`.tile` — แทน emoji `.tile-kind` เมื่อมีรูป), ภาพ NPC ใน `.npc-card`; แถว Perfection มีรูปครบ (ชื่อที่ไม่มีในกลุ่มของ Wiki ใช้ `SDV_IMG.item`)
  - ปลูกพืช (`crops.js`): ไอคอนพืช 48px ใน `.crop-name` (ทั้งการ์ดปกติและ notfit)
  - ก่อสร้าง (`builder.js`): ภาพอาคาร 64px หน้า `.build-info` (`.wiki-bldg`), รูปวัสดุใน `.mat-tile` และ `.mat-chip`
  - ข้อมูล (`database.js`): ภาพปลาใน `.fish-row`, ภาพ NPC ใน `.npc-ref-card`, ข้อความเครดิตที่มาของภาพในหน้า `settings`
- **CSS**: `.wiki-ic` เป็น `flex: none; object-fit: contain`; `.wiki-npc` 64×64 (`image-rendering: pixelated` เพราะภาพต้นฉบับ 128×128), `.wiki-fish`/`.wiki-crop` 48×48 (ตรง 1:1 กับไฟล์ 48×48), `.wiki-item` 30px (`.sm` 26px), `.wiki-tile` 32px, `.wiki-mini` 24px, `.wiki-bldg` 64px, `.wiki-mat` 24px, `.wiki-chip` 20px; `.npc-who` และ `.crop-name` เป็น flex แถวสำหรับรูป + ข้อความ
- **ข้อควรระวัง**: อย่า hotlink URL ของ Wiki ในหน้าเว็บ (ติด Cloudflare/ต้องออนไลน์) — ต้องดาวน์โหลดมาไว้ใน `assets/wiki/i/` และเพิ่มเข้า `sw.js` ผ่าน `tools/update-sw.mjs` เสมอ; การรันสคริปต์ต้องมี Chrome + `playwright-core` (ตั้ง `PLAYWRIGHT_CORE` ถ้าไม่ได้ติดตั้งในโปรเจกต์) และไม่ควรลด delay ลงเพื่อไม่ให้รบกวนเซิร์ฟเวอร์ Wiki

## แผนที่และมอนสเตอร์ (`js/map.js`)

- `data/places.js` (เขียนมือ): `SDV.places[id]` = จุดบนแผนที่ พิกัดเป็นพิกเซลของภาพ 300×180 (`map`: `valley`/`island`), `fishAt` / `fishFloors` = ปลาแต่ละตัวอยู่จุดไหน, `areaAt` = ชื่อสถานที่ใน `sources.js` → id, `shopAt` = ร้าน → id, `itemAt` = ของอื่น ๆ `[จุด, ชั้นต่ำสุด, ชั้นสูงสุด]`
- `data/farms.js` + `assets/farm/*.webp` สร้างด้วย `tools/build-farms.py`: ฟาร์ม 8 แบบ ปลาที่ตกได้ จุดตกปลา จุดแนะนำสร้างอาคาร (`plan` จาก `tools/farmplan.py`); แบบที่เลือกอยู่ใน `prefs.farm` จึงไปกับเซฟ (`js/farm.js`)
- `data/zoom.js` + `assets/zoom/*.webp` สร้างด้วย `tools/build-zoom.py` (วาดแผนที่ tBIN ด้วย `tools/tbin.py`): ภาพใกล้ของแต่ละจุดกับตำแหน่งหมุดเป็น %; `[]` = เดินหาได้ทั้งโซน
- `data/monsters.js` สร้างด้วย `tools/build-monsters.py`: `at` = `[จุด, min, max, หมายเหตุ]` โดย `max` 0 = ชั้น min ขึ้นไป และทั้งคู่ 0 = ไม่มีชั้น; `drops` เป็น % โดย 0 = ไม่ทราบโอกาส แอปแสดงว่า "บางครั้ง"
- `GameMap.spotsOf(name, season)` รวมทุกแหล่งเป็นจุดเดียวต่อสถานที่; `lackingAt(id, date)` = ของที่ยังขาดและหาได้ที่จุดนั้นวันนี้
- ปุ่มบนหน้าเว็บใช้ `data-map` / `data-map-shop` / `data-goals` (ฟังที่ document); ในหน้าต่างใช้ `data-dlg-*` ผ่าน `Search.wire`
