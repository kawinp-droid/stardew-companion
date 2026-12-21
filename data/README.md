# data/ — ข้อมูลเกม Stardew Valley ที่แปลงแล้ว

ไฟล์ทั้งหมดในโฟลเดอร์นี้ **สร้างอัตโนมัติ** — ไฟล์ข้อมูลเกมสร้างโดย `tools/build-data.mjs` และ `wiki.js` สร้างโดย `tools/fetch-wiki-assets.mjs` — อย่าแก้ด้วยมือ (แก้ที่สคริปต์แล้วรันใหม่แทน)

แต่ละไฟล์เป็น JavaScript ธรรมดาที่ผูกค่าไว้กับ `window.SDV.<ชื่อ>` (หรือ `window.SDV_WIKI` สำหรับ `wiki.js`) ไม่ใช้ `fetch`/JSON เพื่อให้แอปเปิดจาก `file://` ได้โดยไม่ติด CORS และไม่ต้องมี build step

## ที่มาของข้อมูล

- ต้นทาง: **[chiefpansancolt/stardew-valley-data](https://github.com/chiefpansancolt/stardew-valley-data)** — ชุดข้อมูลโอเพนซอร์สภายใต้สัญญาอนุญาต **MIT** แปลงมาจากไฟล์เกม Stardew Valley 1.6.15
- ข้อมูลตั้งต้นของเกม: **Stardew Valley** © **ConcernedApe** — โปรเจกต์นี้เป็นแอปแฟนเมดเพื่อใช้ส่วนตัว ไม่ได้เกี่ยวข้องหรือได้รับการรับรองจาก ConcernedApe

## ไฟล์ที่สร้าง

| ไฟล์ | ตัวแปร | จำนวน | หมายเหตุ |
| --- | --- | --- | --- |
| `meta.js` | `SDV.meta` | — | เวอร์ชันเกม, แหล่งข้อมูล, วันที่ build, จำนวนรายการแต่ละชุด |
| `npcs.js` | `SDV.npcs` | 34 | ชื่ออังกฤษ/ไทย, วันเกิด, อาชีพ, ที่อยู่, สมรสได้?, ของที่รัก/ชอบ |
| `crops.js` | `SDV.crops` | 47 | ฤดู, วันโต, วันเก็บซ้ำ, ราคาเมล็ดถูกสุด + แหล่งขาย, ราคาขาย, ผลผลิตคาดเฉลี่ย, ต้องมีค้าง?, ปลูกยักษ์ได้?, โน้ตภาษาไทย |
| `fish.js` | `SDV.fish` | 72 | ประเภทการจับ (คันเบ็ด/ crab pot), หมวด, ฤดู, สถานที่, อากาศ, ช่วงเวลา, ความยาก, ราคาขาย (ไม่รวมปลา Legendary รุ่นที่ 2) |
| `bundles.js` | `SDV.bundles` | 7 ห้อง / 31 บันเดิล | เฉพาะชุดมาตรฐาน (ไม่รวม Remixed) รวม Vault 4 บันเดิล และ The Missing Bundle |
| `museum.js` | `SDV.museum` | 95 (42 โบราณ + 53 แร่) | รายชื่อของที่บริจาคได้ |
| `buildings.js` | `SDV.buildings` | 25 | 22 รายการจากชุดข้อมูล + `house-1/2/3` (อัปเกรดบ้าน) ที่เพิ่มเอง; หมวด `farm` / `house` / `special` |
| `perfection.js` | `SDV.perfection` | 11 หมวด | หมวดแบบ `counter` (กรอกตัวเลข) และ `list` (เช็กลิสต์จาก `cooking` 81, `crafting` 149, `fish` 72, `shipped` 154) พร้อมน้ำหนักรวม 100% |
| `animals.js` | `SDV.animals` | 11 | ราคาซื้อ, วันโต, รอบออกของ, ของสด/ของแปรรูป (เขียนมือใน `tools/build-data.mjs`) |
| `shops.js` | `SDV.shops` | 20 ร้าน 424 รายการ | ราคาขายของแต่ละร้าน (เขียนมือ แก้ราคาที่ชุดข้อมูลผิดแล้ว); อาคารและสัตว์ดึงราคาจาก `buildings.js` / `animals.js` |
| `calendar.js` | `SDV.calendar` | 4 ฤดู | เทศกาล, วันที่ Bookseller *มีโอกาส* มา (เกมสุ่ม 2 วันต่อเซฟ), อีเวนต์ตามฤดู (Salmonberry, Blackberry) |
| `wiki.js` | `SDV_WIKI` | 392 รายการ (336 ไฟล์) | แผนที่รูปจริงจาก Stardew Valley Wiki: กลุ่ม `npc` 34 · `crop` 47 · `fish` 72 · `building` 25 · `museum` 95 · `item` 119 → path `assets/wiki/i/...` (สร้างโดย `tools/fetch-wiki-assets.mjs`; ภาพ © ConcernedApe ใช้ส่วนตัว/ออฟไลน์) |
| `item-images.js` | `SDV_IMG` | 505 ไอเทม + 11 สัตว์ | รูปเสริมใน `assets/items/` สำหรับชื่อที่ไม่มีใน `wiki.js` (สร้างโดย `tools/fetch-dataset-images.mjs`) |
| `game-images.js` | `SDV_IMG` (ต่อเพิ่ม), `SDV_IMG_ALIAS` | 38 รูป | ตัดจากไฟล์เกมด้วย `tools/extract-game-images.py` สำหรับชื่อที่สองชุดข้างบนไม่มี |
| `schedules.js` | `SDV.schedules` | 32 ชุด 403 ตาราง | เวลาและสถานที่ของชาวเมือง อ่านจากไฟล์เกม 1.6.15 ด้วย `tools/build-schedules.py` |

## วิธีสร้างใหม่

```bash
# 1) วางไฟล์ JSON ต้นทางไว้ในโฟลเดอร์เดียว เช่น C:/sdv-src
#    (crops, fish, villagers, bundles, seasons, buildings, artifacts, minerals,
#     perfection, forageables, universal-gifts, events, weather, cooking, crafting, collections และไฟล์ JSON อื่นของชุดข้อมูล)
node tools/build-data.mjs C:/sdv-src data

# 2) ตรวจสอบ
node tools/smoke-test.mjs
```

รายละเอียด schema และสูตรคำนวณทั้งหมดดูที่ [`../docs/ARCHITECTURE.md`](../docs/ARCHITECTURE.md)
