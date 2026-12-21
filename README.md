# 🌾 Stardew Companion — คู่มือส่วนตัวสำหรับ Nintendo Switch

เว็บแอป (PWA) สำหรับช่วยเล่น **Stardew Valley** บน Nintendo Switch แบบออฟไลน์ได้ — ธีมมืด ถนอมสายตา ปุ่มใหญ่กดง่ายด้วยนิ้วโป้ง ข้อมูลเกมเป็นภาษาไทย (ชื่อไอเทม/NPC คงชื่ออังกฤษตามเกม)

> 🔗 เปิดใช้งาน: **https://kawinp-droid.github.io/stardew-companion/**

---

## ✨ ฟีเจอร์

| แท็บ | ทำอะไรได้ |
| --- | --- |
| 🏡 **วันนี้** (Daily Dashboard) | วันที่ในเกม + วันในสัปดาห์ + สภาพอากาศ (ตั้งได้จาก Date Bar ด้านบน), ความคืบหน้า Community Center / พิพิธภัณฑ์ / Perfection, วันเกิดวันนี้และวันเกิดที่กำลังจะถึง + ของขวัญที่ชอบที่สุด, กิจกรรมวันนี้ (เทศกาล, Traveling Cart ศุกร์/อาทิตย์, Bookseller, Salmonberry/Blackberry, รีเซ็ตของขวัญวันอาทิตย์), **ปลาเป้าหมายวันนี้** กรองตามฤดู/อากาศ/ช่วงเวลา แตะ ✓ เพื่อซ่อนที่จับแล้ว, **พืชที่ยังปลูกทันวันนี้** |
| ✅ **เช็กลิสต์** | **Community Center** ครบ 31 บันเดิลใน 7 ห้อง (รวม Vault และ The Missing Bundle) รองรับบันเดิลแบบ "เลือกได้ N จาก M" · **พิพิธภัณฑ์** 95 ชิ้น (ของโบราณ 42 + แร่ 53) พร้อมค้นหา/ตัวกรอง · **Perfection** ถ่วงน้ำหนักตามน้ำหนักจริงในเกม 11 หมวด (ตัวเลข/เช็กลิสต์ปลา 72, อาหาร 81, คราฟต์ 149) · **ของขวัญ NPC** 34 คน จดของขวัญได้ 2 ชิ้น/สัปดาห์ รีเซ็ตอัตโนมัติวันอาทิตย์ |
| 🌱 **ปลูกพืช** | เครื่องคิดกำไรพืช 47 ชนิด: ปลูกทันก่อนสิ้นฤดูไหม (นับคืนถึงวันที่ 28), เก็บซ้ำได้กี่รอบ, ปุ๋ย/สารเร่งโต 7 แบบ, อาชีพ Tiller, ระดับ Farming คิดความน่าจะเป็นคุณภาพตามสูตรจริง, กำไร/หลุม และกำไร/วัน |
| 🔨 **ก่อสร้าง** | เลือกสิ่งก่อสร้าง/อัปเกรดบ้านที่วางแผนจะสร้าง แล้วรวม **เงิน, จำนวนวัน, วัสดุทุกชนิด** ให้อัตโนมัติ (25 รายการ: อาคารฟาร์ม, บ้าน 3 ระดับ, สิ่งก่อสร้างพิเศษ) |
| 📖 **ข้อมูล** | ฐานข้อมูลปลา 72 ชนิด (ฤดู/อากาศ/เวลา/สถานที่/ราคา/ระดับความยาก) พร้อมบันทึกว่าจับแล้ว, ทำเนียบชาวเมือง 34 คน (วันเกิด/ที่อยู่/ของที่ชอบ), **ตั้งค่า & สำรองข้อมูล** (ดาวน์โหลด/คัดลอก/นำเข้า JSON, ล้างข้อมูล, วิธีติดตั้งลงหน้าจอโฮม) |

- 📴 **ออฟไลน์ได้**: Service Worker แคชทุกไฟล์ไว้หลังเปิดครั้งแรก (ต้องเปิดผ่าน `https` หรือ `localhost`)
- 🌙 **Dark mode + มือถือก่อน**: ปุ่มสูงอย่างน้อย ~42–44px, รองรับ safe-area ของ iPhone, ใช้ได้ทั้งจอเล็กและเดสก์ท็อป
- 💾 **ข้อมูลอยู่ในเครื่อง**: เก็บใน `localStorage` ของเบราว์เซอร์ (ไม่มีการส่งข้อมูลออกไปไหน) — มีปุ่มสำรอง/นำเข้าไว้ย้ายเครื่อง
- 🧩 **ไม่มี build step**: Vanilla JS + CSS ล้วน ไม่มีเฟรมเวิร์ก ไม่มีฟอนต์/CDN ภายนอก เปิดจาก `file://` ก็ได้ (ยกเว้นโหมดออฟไลน์ที่ต้องผ่าน http/https)

---

## 📱 วิธีติดตั้งเป็นแอป (Add to Home Screen)

- **iPhone / iPad (Safari):** เปิดลิงก์ → ปุ่ม Share → *Add to Home Screen*
- **Android (Chrome):** เมนู ⋮ → *Add to Home screen / Install app*
- หลังเปิดครั้งแรกแล้ว เปิดใช้ตอนไม่มีเน็ตได้เลย

---

## 🚀 รันบนเครื่อง / ทดสอบ

ไม่ต้องติดตั้งอะไรเพิ่ม (ต้องมี Node.js 18+ สำหรับรันเทสต์และสคริปต์ข้อมูลเท่านั้น):

```bash
# ทดสอบตรรกะ + ข้อมูล + store (ไม่ต้องใช้เบราว์เซอร์)
node tools/smoke-test.mjs

# เสิร์ฟในเครื่อง (ตัวอย่างด้วย Python ที่ติดมากับเครื่อง)
python -m http.server 8080
# แล้วเปิด http://localhost:8080
```

เปิด `index.html` ตรง ๆ ผ่าน `file://` ก็ใช้งานได้ครบทุกหน้าจอ (แต่ Service Worker/การติดตั้งเป็นแอปจะทำงานเมื่อเปิดผ่าน http/https เท่านั้น)

---

## 📂 โครงสร้างโปรเจกต์

```
index.html              หน้าเดียวของแอป (โหลดสคริปต์ทั้งหมดแบบ relative)
manifest.webmanifest    Manifest สำหรับ PWA
sw.js                   Service Worker (cache-first, ออฟไลน์)
css/style.css           ธีมมืดทั้งหมด
js/
  logic.js              ตรรกะเกมล้วน ๆ (วันที่, ปลา, พืช, Perfection, ของขวัญ, ความคืบหน้า)
  store.js              สถานะผู้เล่น + localStorage + event
  ui.js                 ตัวช่วย UI (toast, progress bar, empty state)
  dashboard.js          หน้า "วันนี้"
  checklists.js         หน้า "เช็กลิสต์" (bundles / museum / perfection / npc)
  crops.js              หน้า "ปลูกพืช"
  builder.js            หน้า "ก่อสร้าง"
  database.js           หน้า "ข้อมูล" (fish / npc / settings)
  app.js                hash router, Date Bar, Tab Bar
data/                   ข้อมูลเกมที่แปลงแล้ว (window.SDV.*) — ดู data/README.md
icons/                  ไอคอนแอป (PNG หลายขนาด) + โลโก้หัวแอป
tools/
  build-data.mjs        ตัวแปลงข้อมูลจากชุดข้อมูลต้นทาง → data/*.js
  make_icons.py         สร้างไอคอน PWA จาก icons/logo-source.jpg (ต้องมี Pillow)
  smoke-test.mjs        ชุดทดสอบตรรกะ/ข้อมูล
docs/ARCHITECTURE.md    สถาปัตยกรรม รูปแบบข้อมูล สูตรคำนวณ และวิธี deploy
.github/workflows/deploy.yml   GitHub Actions → GitHub Pages
```

---

## 🗺️ แผนที่แฮช (Hash routing)

```
#/today                 หน้าแรก (ค่าเริ่มต้น)
#/checklists            → bundles (Community Center)
#/checklists/museum     พิพิธภัณฑ์
#/checklists/perfection Perfection
#/checklists/npc        ของขวัญ NPC
#/crops                 เครื่องคิดกำไรพืช
#/builder               เครื่องคิดวัสดุก่อสร้าง
#/db                    → fish
#/db/npc                ชาวเมือง
#/db/settings           ตั้งค่า & สำรองข้อมูล
```

---

## 🔄 อัปเดตข้อมูลเกม

ข้อมูลใน `data/*.js` สร้างจากชุดข้อมูล [stardew-valley-data](https://github.com/chiefpansancolt/stardew-valley-data) (MIT)

```bash
# 1) ดาวน์โหลดไฟล์ JSON ต้นทาง (crops, fish, villagers, bundles, seasons, buildings,
#    artifacts, minerals, perfection, forageables, universal-gifts, events, weather,
#    cooking, crafting) ไว้ในโฟลเดอร์เดียว
# 2) แปลงเป็น data/*.js
node tools/build-data.mjs <source-dir> data
# 3) ตรวจสอบ + อัปเดตเลข CACHE_VERSION ใน sw.js แล้ว commit/push
node tools/smoke-test.mjs
```

ถ้าแก้ไฟล์ใดในแอป **ควรเปลี่ยน `CACHE_VERSION` ใน `sw.js`** (เช่น `'v1'` → `'v2'`) เพื่อให้เครื่องที่เคยเปิดแล้วโหลดเวอร์ชันใหม่จาก cache มาใช้

---

## 🚀 Deployment

- Push ขึ้น branch `main` → GitHub Actions (`.github/workflows/deploy.yml`) รัน smoke test → อัปโหลดทั้งโฟลเดอร์เป็น artifact → deploy ขึ้น GitHub Pages อัตโนมัติ
- ทุก path ในแอปเป็น **relative** (`./`, `icons/...`, `data/...`) จึงทำงานที่ subpath `/stardew-companion/` ได้ทันที
- ตั้งค่า Pages: Source = **GitHub Actions** (ไม่ต้องมี branch `gh-pages`)

---

## ⚠️ ข้อจำกัด / หมายเหตุ

- ตัวเลขกำไรพืชเป็น **การประมาณเพื่อช่วยตัดสินใจ**: คิดจากการขายผลสดอย่างเดียว ไม่รวมค่าปุ๋ย/ค่าคราฟต์และของแปรรูป (ไวน์/ผักดอง/น้ำผลไม้), ผลผลิตหลายชิ้นมีคุณภาพเฉพาะชิ้นแรก (มันฝรั่งใช้ค่าเฉลี่ย ~1.2 หัว/รอบ), การลดวันโตของสารเร่งโตเป็นการปัดขึ้นแบบประมาณ (10% / 25% / 33%)
- ข้อมูลบันเดิลเป็นชุดมาตรฐาน (ไม่รวมแบบ Remixed) และไม่รวมเส้นทาง Joja
- "ส่งของครบ (Produce & Forage Shipped)" ใน Perfection ไม่มีรายชื่อไอเทมครบในชุดข้อมูลนี้ จึงให้กรอกจำนวนเอง
- สัปดาห์ของของขวัญเริ่ม **วันอาทิตย์** ตามเกม: วันอาทิตย์ (วันที่ 7, 14, 21, 28) เช้าวันใหม่ของขวัญจะถูกล้างให้กรอกใหม่ได้
- ข้อมูลผูกกับเบราว์เซอร์เครื่องนั้น ๆ — เปลี่ยนเครื่อง/ล้างเบราว์เซอร์ให้ใช้ปุ่มสำรองข้อมูลในแท็บ "ข้อมูล → ตั้งค่า"
- หากเปิดผ่าน Safari แบบส่วนตัว (Private Browsing) หรือพื้นที่เก็บข้อมูลเต็ม อาจบันทึกสถานะไม่ได้

---

## 📜 เครดิต & ลิขสิทธิ์

- **Stardew Valley** และชื่อไอเทม/ตัวละคร/ตัวเลขทั้งหมดเป็นลิขสิทธิ์ของ **ConcernedApe** — โปรเจกต์นี้เป็นแฟนเมดเพื่อการใช้งานส่วนตัว ไม่มีส่วนเกี่ยวข้องกับ ConcernedApe และไม่ได้จำหน่าย
- ข้อมูลเกมแปลงจากชุดข้อมูลโอเพนซอร์ส **[chiefpansancolt/stardew-valley-data](https://github.com/chiefpansancolt/stardew-valley-data)** (สัญญาอนุญาต MIT) ดูรายละเอียดใน [`data/README.md`](data/README.md)
- ดูรายละเอียดสถาปัตยกรรมและสูตรคำนวณทั้งหมดใน [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)
