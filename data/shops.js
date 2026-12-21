/* ราคาสินค้าแต่ละร้าน (หน้า ข้อมูล > ร้านค้า) — เขียนมือ แก้ได้
 * ตั้งต้นจากชุดข้อมูล stardew-valley-data (MIT) แล้วแก้ราคาที่ผิดตาม Stardew Valley Wiki
 *
 * แถวสินค้า: [ชื่ออังกฤษ, ราคา, ตัวเลือก]
 *   ราคา: ตัวเลข | [ปี 1, ปี 2 ขึ้นไป] | ข้อความ
 *   ตัวเลือก: r=1 สูตร · s='spring fall' ฤดูที่ขาย · d=0–6 วันที่ขาย (0 = จันทร์) · y=2 ขายตั้งแต่ปี 2
 *             on เงื่อนไขวัน: odd วันคี่ · even วันคู่ · last วันสุดท้ายของฤดู · sp15 หลังวันที่ 15 ใบไม้ผลิ ปี 1
 *             q จำนวนต่อครั้ง · c สกุลเงิน (g/coin/gem/walnut หรือชื่อไอเทมที่ใช้แลก) · m ราคาสมาชิก Joja · n หมายเหตุ
 * แถวอื่น: { b: id อาคาร } ดึงราคาจาก buildings.js · { a: id สัตว์ } ดึงราคาจาก animals.js
 * กลุ่ม e = ไอคอนแทนรูปเมื่อไม่มีรูป · away = ข้อความแทน “วันนี้ปิด”
 * closed = วันที่ปกติปิด · rainOpen = วันปิดนั้นยังเปิดถ้าฝนตก
 */
window.SDV = window.SDV || {};
SDV.shops = [
  {
    id: 'pierre', emoji: '🌱', name: 'ร้าน Pierre', en: "Pierre's General Store",
    hours: '9:00–17:00', closed: [2], closedNote: 'ปิดวันพุธ จนกว่าจะซ่อม Community Center เสร็จ หรือมี Key To The Town',
    groups: [
      { t: 'เมล็ดใบไม้ผลิ', i: [
        ['Parsnip Seeds', 20, { s: 'spring' }], ['Tulip Bulb', 20, { s: 'spring' }], ['Jazz Seeds', 30, { s: 'spring' }], ['Potato Seeds', 50, { s: 'spring' }],
        ['Bean Starter', 60, { s: 'spring' }], ['Kale Seeds', 70, { s: 'spring' }], ['Cauliflower Seeds', 80, { s: 'spring' }],
        ['Garlic Seeds', 40, { s: 'spring', y: 2 }], ['Rice Shoot', 40, { s: 'spring', y: 2 }],
      ] },
      { t: 'เมล็ดฤดูร้อน', i: [
        ['Wheat Seeds', 10, { s: 'summer fall' }], ['Pepper Seeds', 40, { s: 'summer' }], ['Radish Seeds', 40, { s: 'summer' }], ['Tomato Seeds', 50, { s: 'summer' }],
        ['Spangle Seeds', 50, { s: 'summer' }], ['Hops Starter', 60, { s: 'summer' }], ['Blueberry Seeds', 80, { s: 'summer' }], ['Melon Seeds', 80, { s: 'summer' }],
        ['Poppy Seeds', 100, { s: 'summer' }], ['Corn Seeds', 150, { s: 'summer fall' }], ['Sunflower Seeds', 200, { s: 'summer fall', n: 'ที่ JojaMart ถูกกว่า' }],
        ['Red Cabbage Seeds', 100, { s: 'summer', y: 2 }],
      ] },
      { t: 'เมล็ดฤดูใบไม้ร่วง', i: [
        ['Eggplant Seeds', 20, { s: 'fall' }], ['Bok Choy Seeds', 50, { s: 'fall' }], ['Grape Starter', 60, { s: 'fall' }], ['Yam Seeds', 60, { s: 'fall' }],
        ['Amaranth Seeds', 70, { s: 'fall' }], ['Pumpkin Seeds', 100, { s: 'fall' }], ['Fairy Seeds', 200, { s: 'fall' }], ['Cranberry Seeds', 240, { s: 'fall' }],
        ['Artichoke Seeds', 30, { s: 'fall', y: 2 }],
      ] },
      { t: 'ต้นกล้าไม้ผล', e: '🌳', i: [
        ['Apricot Sapling', 2000], ['Cherry Sapling', 3400], ['Orange Sapling', 4000], ['Apple Sapling', 4000], ['Peach Sapling', 6000], ['Pomegranate Sapling', 6000],
      ] },
      { t: 'ปุ๋ย', e: '🌱', i: [
        ['Basic Fertilizer', 100, { on: 'sp15' }], ['Basic Retaining Soil', 100, { on: 'sp15' }], ['Speed-Gro', 100, { on: 'sp15' }],
        ['Quality Fertilizer', 150, { y: 2 }], ['Quality Retaining Soil', 150, { y: 2 }], ['Deluxe Speed-Gro', 150, { y: 2 }],
      ] },
      { t: 'วัตถุดิบและของใช้', e: '🧺', i: [
        ['Sugar', 100], ['Wheat Flour', 100], ['Rice', 200], ['Oil', 200], ['Vinegar', 200], ['Grass Starter', 100],
        ['Bouquet', 200, { n: 'เมื่อมีคนโสดที่คบได้ 8 หัวใจขึ้นไป' }],
        ['Large Pack', 2000, { n: 'กระเป๋า 24 ช่อง' }], ['Deluxe Pack', 10000, { n: 'กระเป๋า 36 ช่อง ต้องมี Large Pack ก่อน' }],
        ['Catalogue', 30000, { n: 'วอลเปเปอร์และพื้นใช้ฟรี' }],
        ['Grass Starter', 1000, { r: 1 }], ['Dehydrator', 10000, { r: 1 }],
      ] },
    ],
  },
  {
    id: 'joja', emoji: '🥤', name: 'JojaMart', en: 'JojaMart',
    hours: '9:00–23:00 ทุกวัน', note: 'ถ้าเป็นสมาชิก (5,000g) เมล็ดและวัตถุดิบลดเหลือราคาในวงเล็บ',
    groups: [
      { t: 'เมล็ดใบไม้ผลิ', i: [
        ['Parsnip Seeds', 25, { s: 'spring', m: 20 }], ['Tulip Bulb', 25, { s: 'spring', m: 20 }], ['Jazz Seeds', 37, { s: 'spring', m: 30 }], ['Potato Seeds', 62, { s: 'spring', m: 50 }],
        ['Bean Starter', 75, { s: 'spring', m: 60 }], ['Kale Seeds', 87, { s: 'spring', m: 70 }], ['Cauliflower Seeds', 100, { s: 'spring', m: 80 }],
      ] },
      { t: 'เมล็ดฤดูร้อน', i: [
        ['Wheat Seeds', 12, { s: 'summer fall', m: 10 }], ['Pepper Seeds', 50, { s: 'summer', m: 40 }], ['Radish Seeds', 50, { s: 'summer', m: 40 }], ['Tomato Seeds', 62, { s: 'summer', m: 50 }],
        ['Spangle Seeds', 62, { s: 'summer', m: 50 }], ['Hops Starter', 75, { s: 'summer', m: 60 }], ['Melon Seeds', 100, { s: 'summer', m: 80 }], ['Poppy Seeds', 125, { s: 'summer', m: 100 }],
        ['Sunflower Seeds', 125, { s: 'summer fall', m: 100, n: 'ถูกกว่าร้าน Pierre' }], ['Corn Seeds', 187, { s: 'summer fall', m: 150 }],
      ] },
      { t: 'เมล็ดฤดูใบไม้ร่วง', i: [
        ['Eggplant Seeds', 25, { s: 'fall', m: 20 }], ['Bok Choy Seeds', 62, { s: 'fall', m: 50 }], ['Grape Starter', 75, { s: 'fall', m: 60 }], ['Yam Seeds', 75, { s: 'fall', m: 60 }],
        ['Amaranth Seeds', 87, { s: 'fall', m: 70 }], ['Pumpkin Seeds', 125, { s: 'fall', m: 100 }], ['Fairy Seeds', 250, { s: 'fall', m: 200 }], ['Cranberry Seeds', 300, { s: 'fall', m: 240 }],
      ] },
      { t: 'ของใช้', i: [
        ['Sugar', 125, { m: 100 }], ['Wheat Flour', 125, { m: 100 }], ['Rice', 250, { m: 200 }], ['Grass Starter', 125, { m: 100 }], ['Joja Cola', 75],
        ['Joja Wallpaper', 20], ['J. Cola Light', 500], ['Joja Furniture Catalogue', 25000], ['Auto-Petter', 50000, { n: 'เมื่อทำเส้นทาง Joja Warehouse ครบ' }],
      ] },
    ],
  },
  {
    id: 'robin', emoji: '🪓', name: 'ร้านไม้ Robin', en: "Carpenter's Shop",
    hours: '9:00–17:00 (ศุกร์ถึง 16:00)', closed: [1], rainOpen: 1, closedNote: 'ปิดวันอังคาร ยกเว้นวันฝนตก',
    note: 'เฟอร์นิเจอร์อื่นหมุนเวียนทุกวัน จึงไม่ได้ใส่ไว้',
    groups: [
      { t: 'วัสดุ', i: [['Wood', [10, 50]], ['Stone', [20, 100]]] },
      { t: 'อุปกรณ์', e: '🧰', i: [
        ['Workbench', 2000], ['Telephone', 2000], ['Mini-Fridge', 3000, { n: 'หลังอัปเกรดบ้านครั้งแรก' }], ['Furniture Catalogue', 200000, { n: 'หลังอัปเกรดบ้านครั้งแรก' }], ['Big Chest', 5000, { r: 1 }],
      ] },
      { t: 'สิ่งปลูกสร้างและอัปเกรดบ้าน', i: [
        { b: 'silo' }, { b: 'well' }, { b: 'shipping-bin' }, { b: 'mill' }, { b: 'coop' }, { b: 'big-coop' }, { b: 'deluxe-coop' }, { b: 'barn' }, { b: 'big-barn' }, { b: 'deluxe-barn' },
        { b: 'fish-pond' }, { b: 'pet-bowl' }, { b: 'stable' }, { b: 'slime-hutch' }, { b: 'shed' }, { b: 'big-shed' }, { b: 'house-1' }, { b: 'house-2' }, { b: 'house-3' },
      ] },
      { t: 'สูตรพื้นและโคมไฟ', i: [
        ['Wood Floor', 100, { r: 1 }], ['Stone Floor', 100, { r: 1 }], ['Stepping Stone Path', 100, { r: 1 }], ['Rustic Plank Floor', 200, { r: 1 }], ['Stone Walkway Floor', 200, { r: 1 }],
        ['Straw Floor', 200, { r: 1 }], ['Crystal Path', 200, { r: 1 }], ['Brick Floor', 500, { r: 1 }],
        ['Wooden Brazier', 250, { r: 1 }], ['Stone Brazier', 400, { r: 1 }], ['Wood Lamp-post', 500, { r: 1 }], ['Barrel Brazier', 800, { r: 1 }], ['Stump Brazier', 800, { r: 1 }],
        ['Iron Lamp-post', 1000, { r: 1 }], ['Gold Brazier', 1000, { r: 1 }], ['Carved Brazier', 2000, { r: 1 }], ['Skull Brazier', 3000, { r: 1 }], ['Marble Brazier', 5000, { r: 1 }],
      ] },
    ],
  },
  {
    id: 'clint', emoji: '⚒️', name: 'ช่างตีเหล็ก Clint', en: 'Blacksmith',
    hours: '9:00–16:00', note: 'ปิดวันศุกร์หลังซ่อม Community Center เสร็จ',
    groups: [
      { t: 'แร่', i: [['Copper Ore', [75, 150]], ['Iron Ore', [150, 250]], ['Coal', [150, 250]], ['Gold Ore', [400, 750]]] },
      { t: 'อัปเกรดเครื่องมือ (ใช้เวลา 2 วัน)', i: [
        ['เครื่องมือทองแดง', 2000, { img: 'Copper Pickaxe', e: '⛏️', n: 'ใช้ Copper Bar 5' }], ['เครื่องมือเหล็ก', 5000, { img: 'Steel Pickaxe', e: '⛏️', n: 'ใช้ Iron Bar 5' }],
        ['เครื่องมือทอง', 10000, { img: 'Gold Pickaxe', e: '⛏️', n: 'ใช้ Gold Bar 5' }], ['เครื่องมืออิริเดียม', 25000, { img: 'Iridium Pickaxe', e: '⛏️', n: 'ใช้ Iridium Bar 5' }],
        ['ถังขยะทองแดง', 1000, { img: 'Copper Trash Can', e: '🗑️', n: 'ใช้ Copper Bar 5' }], ['ถังขยะเหล็ก', 2500, { img: 'Steel Trash Can', e: '🗑️', n: 'ใช้ Iron Bar 5' }],
        ['ถังขยะทอง', 5000, { img: 'Gold Trash Can', e: '🗑️', n: 'ใช้ Gold Bar 5' }], ['ถังขยะอิริเดียม', 12500, { img: 'Iridium Trash Can', e: '🗑️', n: 'ใช้ Iridium Bar 5' }],
      ] },
      { t: 'บริการ', i: [['ทุบ Geode (ต่อก้อน)', 25, { e: '🔨' }]] },
    ],
  },
  {
    id: 'marnie', emoji: '🐄', name: 'ฟาร์มปศุสัตว์ Marnie', en: "Marnie's Ranch",
    hours: '9:00–16:00', closed: [0, 1], closedNote: 'ปิดวันจันทร์และอังคาร',
    groups: [
      { t: 'สัตว์', i: [
        { a: 'chicken' }, { a: 'duck' }, { a: 'rabbit' }, { a: 'cow' }, { a: 'goat' }, { a: 'sheep' }, { a: 'pig' },
      ] },
      { t: 'สัตว์เลี้ยงเพิ่ม', i: [['แมว / หมา', 40000, { e: '🐈' }], ['เต่า', 60000, { e: '🐢' }]] },
      { t: 'อุปกรณ์', e: '🧰', i: [
        ['Hay', 50], ['Milk Pail', 1000], ['Shears', 1000], ['Heater', 2000], ['Auto-Grabber', 25000, { n: 'Farming เลเวล 10' }],
        ['Animal Catalogue', 5000, { y: 2 }], ['Golden Egg', 100000, { n: 'หลังได้ Perfection 100%' }],
      ] },
      { t: 'ของแต่ง', e: '🪑', i: [
        ['Ornamental Hay Bale', 250], ['Bird House', 5000], ['Doghouse', 10000], ['Dark Doghouse', 10000], ['Cat Tree', 10000], ['Dark Cat Tree', 10000],
        ['Cow Decal', 10000, { n: 'แลกรางวัล Prize Ticket ครบ 17 ครั้ง' }],
      ] },
    ],
  },
  {
    id: 'willy', emoji: '🎣', name: 'ร้านตกปลา Willy', en: 'Fish Shop',
    hours: '9:00–17:00', closed: [5], rainOpen: 1, closedNote: 'ปิดวันเสาร์ ยกเว้นวันฝนตก',
    groups: [
      { t: 'เบ็ด', e: '🎣', i: [
        ['Training Rod', 25], ['Bamboo Pole', 500], ['Fiberglass Rod', 1800, { n: 'Fishing เลเวล 2' }], ['Iridium Rod', 7500, { n: 'Fishing เลเวล 6' }],
        ['Advanced Iridium Rod', 25000, { n: 'ต้องมี Fishing Mastery' }],
      ] },
      { t: 'เหยื่อและอุปกรณ์ติดเบ็ด', e: '🪝', i: [
        ['Bait', 5, { n: 'Fishing เลเวล 2' }], ['Deluxe Bait', 100, { n: 'Fishing เลเวล 4' }], ['Lead Bobber', 200, { n: 'Fishing เลเวล 6' }], ['Spinner', 500, { n: 'Fishing เลเวล 6' }],
        ['Trap Bobber', 500, { n: 'Fishing เลเวล 6' }], ['Sonar Bobber', 500, { n: 'Fishing เลเวล 6' }], ['Treasure Hunter', 750, { n: 'Fishing เลเวล 7' }], ['Cork Bobber', 750, { n: 'Fishing เลเวล 7' }],
        ['Barbed Hook', 1000, { n: 'Fishing เลเวล 8' }], ['Dressed Spinner', 1000, { n: 'Fishing เลเวล 8' }], ['Magnet', 1000, { n: 'Fishing เลเวล 9' }],
      ] },
      { t: 'อื่น ๆ', i: [
        ['Trout Soup', 250], ['Crab Pot', 1500, { n: 'Fishing เลเวล 3' }], ['Copper Pan', 2500, { n: 'หลังทำบันเดิล Fish Tank ครบ' }], ['Fish Smoker', 10000, { r: 1 }],
        ['Small Fish Tank', 500], ['Large Fish Tank', 2000], ['Deluxe Fish Tank', 5000, { n: 'หลังทำเควสต์ Tropical Fish' }], ['Fisher Double Bed', 25000],
      ] },
    ],
  },
  {
    id: 'saloon', emoji: '🍺', name: 'ร้านอาหาร Gus', en: 'The Stardrop Saloon',
    hours: '12:00–24:00 ทุกวัน', note: 'มีเมนูหมุนเวียนรายวันเพิ่มจากรายการนี้',
    groups: [
      { t: 'อาหารและเครื่องดื่ม', e: '☕', i: [
        ['Bread', 120], ['Salad', 220], ['Spaghetti', 240], ['Coffee', 300], ['Beer', 400], ['Crab Cakes', 550, { n: 'หลังอีเวนต์ 6 หัวใจของ Willy' }], ['Pizza', 600],
      ] },
      { t: 'สูตรอาหาร', i: [
        ['Hashbrowns', 50, { r: 1 }], ['Omelet', 100, { r: 1 }], ['Pancakes', 100, { r: 1 }], ['Bread', 100, { r: 1 }], ['Tortilla', 100, { r: 1 }], ['Pizza', 150, { r: 1 }],
        ['Maki Roll', 300, { r: 1 }], ['Cookie', 300, { r: 1, n: 'ถ้าพลาดอีเวนต์ 4 หัวใจของ Evelyn' }], ['Triple Shot Espresso', 5000, { r: 1 }],
      ] },
    ],
  },
  {
    id: 'harvey', emoji: '💊', name: 'คลินิก Harvey', en: "Harvey's Clinic",
    hours: '9:00 ถึงเที่ยง (อังคาร/พฤหัสฯ ถึง 14:00)', closed: [5], closedNote: 'ปิดวันเสาร์',
    groups: [{ t: 'ยา', e: '💊', i: [['Energy Tonic', 1000, { n: 'พลังงาน +500' }], ['Muscle Remedy', 1000, { n: 'แก้อาการหมดแรง' }]] }],
  },
  {
    id: 'guild', emoji: '⚔️', name: 'กิลด์นักผจญภัย', en: "Adventurer's Guild",
    hours: '14:00–02:00', note: 'เข้าได้หลังทำเควสต์ Initiation · “ชั้น” คือชั้นเหมืองที่ต้องไปถึงก่อน',
    groups: [
      { t: 'อาวุธ', e: '⚔️', i: [
        ['Rusty Sword', 250], ['Wooden Blade', 250], ['Femur', 350, { n: 'ชั้น 10' }], ['Iron Dirk', 500, { n: 'ชั้น 15' }], ['Silver Saber', 750, { n: 'ชั้น 20' }],
        ['Elf Blade', 750, { n: 'ชั้น 20' }], ['Steel Smallsword', 750, { n: 'ชั้น 20' }], ["Pirate's Sword", 850, { n: 'ชั้น 25' }], ['Cutlass', 1500, { n: 'ชั้น 25' }],
        ['Wood Mallet', 2000, { n: 'ชั้น 40' }], ['Claymore', 2000, { n: 'ชั้น 45' }], ["Templar's Blade", 4000, { n: 'ชั้น 55' }], ['Crystal Dagger', 4500, { n: 'ชั้น 60' }],
        ['Bone Sword', 6000, { n: 'ชั้น 75' }], ['Steel Falchion', 9000, { n: 'ชั้น 90' }], ['Obsidian Edge', 9000, { n: 'ชั้น 90' }], ['Lava Katana', 25000, { n: 'ชั้น 120' }],
        ['Galaxy Dagger', 35000, { n: 'หลังได้ Galaxy Sword' }], ['Galaxy Sword', 50000, { n: 'หลังได้ Galaxy Sword' }], ['Galaxy Hammer', 75000, { n: 'หลังได้ Galaxy Sword' }],
        ['Slingshot', 500, { n: 'ชั้น 40' }], ['Master Slingshot', 1000, { n: 'ชั้น 70' }], ['Explosive Ammo', 300, { n: 'เมื่อรู้สูตรแล้ว' }],
      ] },
      { t: 'รองเท้า', e: '🥾', i: [
        ['Leather Boots', 500, { n: 'ชั้น 10' }], ['Work Boots', 700, { n: 'ชั้น 10' }], ['Tundra Boots', 750, { n: 'ชั้น 50' }], ['Combat Boots', 1250, { n: 'ชั้น 40' }],
        ['Firewalker Boots', 2000, { n: 'ชั้น 80' }], ['Dark Boots', 2500, { n: 'ชั้น 80' }], ['Space Boots', 5000, { n: 'ชั้น 110' }],
      ] },
      { t: 'แหวน', e: '💍', i: [
        ['Amethyst Ring', 1000], ['Topaz Ring', 1000], ['Aquamarine Ring', 2500, { n: 'ชั้น 40' }], ['Jade Ring', 2500, { n: 'ชั้น 40' }],
        ['Emerald Ring', 5000, { n: 'ชั้น 80' }], ['Ruby Ring', 5000, { n: 'ชั้น 80' }],
      ] },
      { t: 'ของแต่ง', e: '🪑', i: [['Wall Sword', 2000], ['Decorative Sword', 10000]] },
    ],
  },
  {
    id: 'dwarf', emoji: '⛏️', name: 'Dwarf ในเหมือง', en: 'Dwarf (The Mines)',
    note: 'ต้องอ่านภาษาคนแคระได้ก่อน (บริจาค Dwarf Scroll ครบ 4)',
    groups: [{ t: 'สินค้า', i: [
      ['Cherry Bomb', 450], ['Bomb', 1000], ['Mega Bomb', 1600], ["Miner's Treat", 1000], ['Life Elixir', 2000], ['Rarecrow #6', 2500, { img: 'Rarecrow 6' }], ['Oil Of Garlic', 3000],
      ['Dwarvish Safety Manual', 4000], ['Stone Cairn', 200], ['Weathered Floor', 500, { r: 1 }], ['Big Stone Chest', 5000, { r: 1 }],
    ] }],
  },
  {
    id: 'krobus', emoji: '👤', name: 'Krobus ในท่อระบายน้ำ', en: 'Krobus (The Sewers)',
    note: 'ต้องมี Rusty Key',
    groups: [
      { t: 'ขายทุกวัน', i: [
        ['Solar Essence', 80, { n: 'วันละ 10' }], ['Void Essence', 100, { n: 'วันละ 10' }], ['Sign Of The Vessel', 350], ['Void Egg', 5000],
        ['Stardrop', 20000, { n: 'ซื้อได้ครั้งเดียว' }], ['Monster Fireplace', 20000], ['Butterfly Powder', 20000], ['Wizard Catalogue', 150000], ['Return Scepter', 2000000, { n: 'ซื้อได้ครั้งเดียว' }],
        ['Crystal Floor', 500, { r: 1 }], ['Wicked Statue', 1000, { r: 1 }],
      ] },
      { t: 'ขายเฉพาะวัน', i: [
        ['Slime', 10, { d: 0, n: 'สูงสุด 50' }], ['Omni Geode', 300, { d: 1, n: '1 ก้อน' }], ['ปลาสุ่ม หรือ Magnet', 200, { d: 2, e: '🐟' }], ['Mixed Seeds', 30, { d: 3, n: 'สูงสุด 10' }],
        ['Iridium Sprinkler', 10000, { d: 4, n: '1 ชิ้น' }], ['อาหารสุ่ม', '50–500g', { d: 5, e: '🍲' }], ['Bat Wing', 30, { d: 6, n: 'สูงสุด 10' }],
      ] },
    ],
  },
  {
    id: 'wizard', emoji: '🔮', name: 'หอคอยพ่อมด', en: "Wizard's Tower",
    hours: '6:00–23:00', note: 'สั่งสร้างได้หลังทำเควสต์ Goblin Problem',
    groups: [{ t: 'อาคารเวทมนตร์', i: [{ b: 'junimo-hut' }, { b: 'earth-obelisk' }, { b: 'water-obelisk' }, { b: 'desert-obelisk' }, { b: 'island-obelisk' }, { b: 'gold-clock' }] }],
  },
  {
    id: 'oasis', emoji: '🌵', name: 'Oasis ของ Sandy', en: 'Oasis (Calico Desert)',
    hours: '9:00–23:50 ทุกวัน',
    groups: [
      { t: 'เมล็ด (ขายทุกฤดู)', i: [['Beet Seeds', 20], ['Rhubarb Seeds', 100], ['Cactus Seeds', 150, { n: 'ปลูกในร่มเท่านั้น' }], ['Starfruit Seeds', 400]] },
      { t: 'ขายเฉพาะวัน', i: [
        ['Coconut', 200, { d: 0 }], ['Cactus Fruit', 150, { d: 1 }], ['Omni Geode', 500, { d: 2 }], ['Deluxe Speed-Gro', 80, { d: 3 }], ['Honey', 200, { d: 4 }],
        ['Quality Retaining Soil', 200, { d: 5 }], ['Ice Cream', 240, { d: 6 }],
      ] },
      { t: 'ของแต่งและเสื้อผ้า', e: '🪑', i: [['Wall Cactus', 700], ['Farmer Pants', 1000], ['Coat Stand', 2000], ['Clothesline', 5000], ['Mannequin (Male)', 12000]] },
    ],
  },
  {
    id: 'desert-trader', emoji: '🐪', name: 'พ่อค้าทะเลทราย', en: 'Desert Trader', trade: 1,
    hours: '6:00–02:00', closedDates: { s: 'winter', from: 15, to: 17 }, closedNote: 'ปิดฤดูหนาววันที่ 15–17', note: 'ใช้ของแลกของ ไม่ใช้เงิน',
    groups: [
      { t: 'แลกได้ทุกวัน', i: [
        ['Warp Totem: Desert', 3, { c: 'Omni Geode' }], ['Artifact Trove', 5, { c: 'Omni Geode' }], ['Triple Shot Espresso', 1, { c: 'Diamond' }], ['Spicy Eel', 1, { c: 'Ruby' }],
        ['Bomb', 5, { c: 'Quartz' }], ['Mega Bomb', 5, { c: 'Iridium Ore' }], ['Warp Totem: Desert', 10, { c: 'Iridium Bar', r: 1 }],
        ['Void Ghost Pendant', 200, { c: 'Void Essence', n: 'Krobus 10 หัวใจ อัปเกรดบ้านแล้ว และยังโสด' }], ['Butterfly Hutch', 200, { c: 'Bat Wing' }],
        ['Green Turban', 50, { c: 'Omni Geode' }], ['Magic Cowboy Hat', 333, { c: 'Omni Geode', on: 'odd' }], ['Magic Turban', 333, { c: 'Omni Geode', on: 'even' }],
        ['Birch Double Bed', 1, { c: 'Pearl' }], ['Midnight Beach Bed', 15, { c: 'Iridium Bar' }], ['Midnight Beach Double Bed', 30, { c: 'Iridium Bar' }], ['Dark Piano', 999, { c: 'Coal' }],
      ] },
      { t: 'แลกได้เฉพาะวัน', i: [
        ['Hay', 1, { c: 'Omni Geode', d: 0, q: 3 }], ['Fiber', 5, { c: 'Stone', d: 1 }], ['Cloth', 3, { c: 'Aquamarine', d: 2 }], ['Magic Rock Candy', 3, { c: 'Prismatic Shard', d: 3 }],
        ['Cheese', 1, { c: 'Emerald', d: 4 }], ['Spring Seeds', 2, { c: 'Summer Seeds', d: 5 }], ['Summer Seeds', 2, { c: 'Fall Seeds', d: 5 }], ['Fall Seeds', 2, { c: 'Winter Seeds', d: 5 }],
        ['Winter Seeds', 2, { c: 'Spring Seeds', d: 5 }], ['Staircase', 1, { c: 'Jade', d: 6 }],
      ] },
    ],
  },
  {
    id: 'casino', emoji: '🎰', name: 'คาสิโน', en: 'Casino (Oasis)',
    hours: '9:00–23:50', note: 'จ่ายด้วยเหรียญ Qi (100 เหรียญ = 1,000g) ต้องมี Club Card',
    groups: [{ t: 'สินค้า', i: [
      ['Warp Totem: Farm', 500, { c: 'coin' }], ['Magnet', 1000, { c: 'coin' }], ['Rarecrow #3', 10000, { c: 'coin', img: 'Rarecrow 3' }], ['Top Hat', 8000, { c: 'coin' }], ['Hardwood Fence', 100, { c: 'coin' }],
      ['Fireworks (Red)', 200, { c: 'coin' }], ['Fireworks (Purple)', 200, { c: 'coin' }], ['Fireworks (Green)', 200, { c: 'coin' }],
      ['Spires', 3000, { c: 'coin' }], ['Burnt Offering', 4000, { c: 'coin' }], ['Highway 89', 4000, { c: 'coin' }], ['Primal Motion', 5000, { c: 'coin' }], ['Modern Double Bed', 8000, { c: 'coin' }],
    ] }],
  },
  {
    id: 'bookseller', emoji: '📚', name: 'คนขายหนังสือ', en: 'Bookseller', away: 'วันนี้ไม่มา',
    note: 'มาฤดูละ 2 วัน ดูวันที่ได้ที่หน้า “วันนี้”',
    groups: [
      { t: 'มีทุกครั้ง', e: '📕', i: [['Horse: The Book', 25000], ["Ol' Slitherlegs", 25000], ['Price Catalogue', 3000], ['Way Of The Wind pt. 1', 15000], ['Way Of The Wind pt. 2', 35000]] },
      { t: 'หนังสือเพิ่มสกิล (หมุนเวียน)', e: '📗', i: [
        ['Stardew Valley Almanac', '5,000–10,000g'], ['Bait And Bobber', '5,000–10,000g'], ['Mining Monthly', '5,000–10,000g'], ['Combat Quarterly', '5,000–10,000g'], ["Woodcutter's Weekly", '5,000–10,000g'],
        ['Book Of Stars', 15000, { n: 'มีโอกาสขาย' }],
      ] },
      { t: 'หนังสือพิเศษ (หมุนเวียน ตั้งแต่ปี 3)', e: '📘', i: [
        ['The Alleyway Buffet', 20000, { y: 3 }], ["The Art O' Crabbing", 20000, { y: 3 }], ['Dwarvish Safety Manual', 20000, { y: 3 }], ['Jewels Of The Sea', 20000, { y: 3 }], ['Ways Of The Wild', 20000, { y: 3 }],
        ["Woody's Secret", 20000, { y: 3 }], ['Jack Be Nimble, Jack Be Thick', 20000, { y: 3 }], ['Friendship 101', 20000, { y: 3 }], ['Monster Compendium', 20000, { y: 3 }],
        ['Mapping Cave Systems', 20000, { y: 3 }], ['Treasure Appraisal Guide', 20000, { y: 3 }],
      ] },
      { t: 'ปลายเกม', e: '📙', i: [['Queen Of Sauce Cookbook', 50000, { n: 'หลังเก็บ Golden Walnut ครบ 100' }]] },
    ],
  },
  {
    id: 'cart', emoji: '🛒', name: 'รถเข็นเร่ขาย', en: 'Traveling Cart', away: 'วันนี้ไม่มา',
    hours: 'ศุกร์และอาทิตย์ 6:00–20:00', closed: [0, 1, 2, 3, 5], closedNote: 'มาเฉพาะวันศุกร์และอาทิตย์ (และช่วง Night Market กับ Desert Festival)',
    note: 'ของสุ่มทุกครั้ง ราคาประมาณ 3–5 เท่าของราคาขาย ของถูกจะตั้งได้ถึง 1,000g',
    groups: [{ t: 'ของสุ่ม', i: [['ของทั่วไปแบบสุ่ม', '100g ขึ้นไป', { e: '🎲' }], ['เฟอร์นิเจอร์สุ่ม', '250–2,500g', { e: '🪑' }], ['Coffee Bean', 2500, { n: 'มีโอกาสขาย 25%' }]] }],
  },
  {
    id: 'island-trader', emoji: '🏝️', name: 'พ่อค้าบนเกาะ', en: 'Island Trader', trade: 1,
    note: 'ใช้ของแลกของ อยู่ที่ Ginger Island ฝั่งเหนือ',
    groups: [
      { t: 'แลกได้ทุกวัน', i: [
        ['Warp Totem: Farm', 5, { c: 'Taro Root' }], ['Taro Tuber', 2, { c: 'Bone Fragment' }], ['Pineapple Seeds', 1, { c: 'Magma Cap' }], ['Golden Coconut', 10, { c: 'Coconut', n: 'หลังเคยทุบ Golden Coconut แล้ว' }],
        ['Mahogany Seed', 1, { c: 'Stingray' }], ['Banana Sapling', 5, { c: 'Dragon Tooth' }], ['Mango Sapling', 75, { c: 'Mussel' }], ['Banana Pudding', 30, { c: 'Bone Fragment', r: 1 }],
        ['Deluxe Retaining Soil', 50, { c: 'Cinder Shard', r: 1 }], ['Tropical TV', 30, { c: 'Taro Root' }], ['Jungle Torch', 5, { c: 'Cinder Shard' }], ['Wild Double Bed', 100, { c: 'Cinder Shard' }],
        ['Tropical Bed', 20, { c: 'Ginger' }], ['Luau Skirt', 50, { c: 'Taro Root' }], ['Tropical Chair', 1, { c: 'Lionfish', on: 'even' }],
        ['Galaxy Soul', 10, { c: 'Radioactive Bar', on: 'last' }],
      ] },
      { t: 'แลกได้เฉพาะวัน', i: [
        ['Small Cap', 30, { c: 'Taro Root', d: 0 }], ['Palm Wall Ornament', 1, { c: 'Pineapple', d: 1 }], ['Bluebird Mask', 30, { c: 'Taro Root', d: 2 }], ["'Volcano' Photo", 5, { c: 'Mango', d: 3 }],
        ['Deluxe Cowboy Hat', 30, { c: 'Taro Root', d: 4 }], ['Oceanic Rug', 3, { c: 'Blue Discus', d: 5 }], ['Tropical Double Bed', 5, { c: 'Banana', d: 6 }],
      ] },
    ],
  },
  {
    id: 'volcano', emoji: '🌋', name: 'Dwarf ในภูเขาไฟ', en: 'Volcano Dungeon (ชั้น 5)',
    groups: [{ t: 'สินค้า', i: [
      ['Cherry Bomb', 450], ['Bomb', 1000], ['Mega Bomb', 1600], ['Roots Platter', 1200, { n: 'มีโอกาสขายวันละ 50%' }], ['Super Meal', 1200, { n: 'มีโอกาสขายวันละ 50%' }], ['Pink Bow', 10000],
      ['Cinderclown Shoes', 100, { c: 'Cinder Shard' }], ['The Diamond Hunter', 10, { c: 'Diamond', n: 'ซื้อได้ครั้งเดียว' }], ['Ginger Ale', 1000, { r: 1 }], ['Warp Totem: Island', 10000, { r: 1 }],
    ] }],
  },
  {
    id: 'qi', emoji: '💎', name: 'ห้องของ Mr. Qi', en: "Qi's Walnut Room",
    note: 'จ่ายด้วย Qi Gem ต้องมี Golden Walnut 100 ลูกจึงเข้าได้',
    groups: [
      { t: 'ไอเทม', i: [
        ['Magic Bait', 5, { c: 'gem', q: 20 }], ['Mushroom Tree Seed', 5, { c: 'gem' }], ['Qi Seasoning', 10, { c: 'gem', q: 10 }], ['Hopper', 10, { c: 'gem' }],
        ['Junimo Chest', 15, { c: 'gem', n: 'ครั้งแรกต้องซื้อคู่ รวม 30' }], ['Enricher', 20, { c: 'gem', q: 4 }], ['Pressure Nozzle', 20, { c: 'gem', q: 4 }], ['Deconstructor', 20, { c: 'gem' }],
        ['Key To The Town', 20, { c: 'gem' }], ['Galaxy Soul', 40, { c: 'gem' }], ['Horse Flute', 50, { c: 'gem' }], ["Pierre's Missing Stocklist", 50, { c: 'gem' }], ['Mini-Shipping Bin', 60, { c: 'gem' }],
        ['Golden Egg', 100, { c: 'gem', n: 'หลังได้ Perfection 100%' }], ['Qi Gem', 1, { c: 'Golden Walnut', q: 2, n: 'หลังอัปเกรดเกาะครบ' }],
      ] },
      { t: 'สูตร', i: [
        ['Heavy Tapper', 20, { c: 'gem', r: 1 }], ['Deluxe Fertilizer', 20, { c: 'gem', r: 1 }], ['Magic Bait', 20, { c: 'gem', r: 1 }], ['Hyper Speed-Gro', 30, { c: 'gem', r: 1 }],
        ['Blue Grass Starter', 40, { c: 'gem', r: 1 }], ['Hopper', 50, { c: 'gem', r: 1 }],
      ] },
      { t: 'ของแต่ง', e: '🪑', i: [
        ['Fireworks (Red)', 1, { c: 'gem' }], ['Fireworks (Purple)', 1, { c: 'gem' }], ['Fireworks (Green)', 1, { c: 'gem' }], ["Mr. Qi's Hat", 5, { c: 'gem' }], ['Aquatic Sanctuary', 20, { c: 'gem' }], ['Exotic Double Bed', 50, { c: 'gem' }],
      ] },
    ],
  },
];
