/* จุดในแผนที่เกม (พิกัดเป็นพิกเซลบนรูป assets/map/ ขนาด 300×180) + ของแต่ละอย่างอยู่จุดไหน
   ตำแหน่งอ่านจาก Data/WorldMap.xnb และปลาอ่านจาก Data/Locations.xnb ของเกม 1.6.15 */
window.SDV = window.SDV || {};
(function () {
  'use strict';
  // id: [แผนที่, x, y, ชื่อ, ยืนตรงไหน / ไปยังไง, วิธีปลดล็อก]
  const P = {
    farm: ['valley', 93, 79, 'ฟาร์มของเรา', 'ในฟาร์ม'],
    busstop: ['valley', 130, 64, 'ป้ายรถเมล์', 'ออกจากฟาร์มไปทางขวา'],
    backwoods: ['valley', 96, 50, 'Backwoods (หลังฟาร์ม)', 'ออกจากฟาร์มทางด้านบน ก่อนถึงภูเขา'],
    town: ['valley', 169, 96, 'ในเมือง Pelican Town', 'จากป้ายรถเมล์ไปทางขวา'],
    townriver: ['valley', 204, 95, 'แม่น้ำในเมือง', 'ฝั่งขวาของเมือง ยืนริมน้ำตรงไหนก็ได้ ใกล้สะพานไป JojaMart'],
    angler: ['valley', 212, 68, 'แม่น้ำเหนือ JojaMart', 'ยืนบนสะพานไม้กระดานเหนือ JojaMart'],
    lake: ['valley', 212, 37, 'ทะเลสาบบนภูเขา', 'เหนือเมือง หน้าบ้าน Robin ไปทางขวา โยนให้ห่างฝั่ง'],
    mountain: ['valley', 190, 40, 'ภูเขา', 'เหนือเมือง รอบบ้าน Robin และทะเลสาบ'],
    railroad: ['valley', 162, 18, 'ทางรถไฟ', 'ขึ้นทางเหนือจากบ้าน Robin', 'เปิดเองวันที่ 3 ฤดูร้อน ปีแรก'],
    forest: ['valley', 88, 112, 'ป่า Cindersap', 'ออกจากฟาร์มทางด้านล่าง'],
    forestriver: ['valley', 120, 122, 'แม่น้ำในป่า Cindersap', 'ใต้ฟาร์ม ฝั่งขวาของป่า ริมน้ำแถวบ้าน Leah'],
    forestpond: ['valley', 70, 112, 'บ่อน้ำในป่า Cindersap', 'ใต้ฟาร์ม บ่อใหญ่ฝั่งซ้าย ใกล้หอคอยพ่อมด'],
    waterfall: ['valley', 84, 150, 'น้ำตกในป่า Cindersap', 'ด้านล่างของป่า โยนให้ลงใต้น้ำตก'],
    arrowhead: ['valley', 84, 143, 'เกาะหัวลูกศร ป่า Cindersap', 'ด้านล่างของป่า ข้ามสะพานไม้ไปปลายเกาะ แล้วโยนลงน้ำลึก'],
    woods: ['valley', 37, 86, 'ป่าลับ (Secret Woods)', 'มุมซ้ายบนของป่า Cindersap', 'ใช้ Steel Axe ฟันท่อนซุงที่ขวางทาง'],
    beach: ['valley', 204, 150, 'ชายหาด', 'ใต้เมือง ตกจากฝั่งหรือท่าเรือก็ได้'],
    eastpier: ['valley', 232, 157, 'ท่าเรือฝั่งขวาของชายหาด', 'ข้ามสะพานฝั่งขวา ยืนปลายท่าแล้วโยนลงน้ำลึก', 'ใช้ไม้ 300 ซ่อมสะพาน'],
    tidepools: ['valley', 229, 148, 'แอ่งน้ำฝั่งขวาของชายหาด', 'ข้ามสะพานฝั่งขวาของชายหาด', 'ใช้ไม้ 300 ซ่อมสะพาน'],
    submarine: ['valley', 192, 157, 'เรือดำน้ำที่ตลาดกลางคืน', 'ชายหาด ฤดูหนาววันที่ 15–17 เวลา 17:00–02:00 ค่าลง 1,000g'],
    sewer: ['valley', 106, 154, 'ท่อระบายน้ำ', 'เข้าทางปากท่อล่างขวาของป่า Cindersap หรือฝาท่อในเมืองใกล้สุสาน', 'บริจาคพิพิธภัณฑ์ 60 ชิ้น เพื่อรับกุญแจ (Rusty Key)'],
    bugland: ['valley', 173, 117, 'รังแมลงกลายพันธุ์', 'เข้าท่อระบายน้ำ แล้วเดินผ่าน Krobus ไปประตูด้านใน', 'ทำเควสต์ Dark Talisman ของพ่อมด'],
    swamp: ['valley', 178, 14, 'บึงแม่มด (Witch\'s Swamp)', 'เข้าถ้ำที่ทางรถไฟ แล้วเดินทะลุไป', 'ทำเควสต์ Dark Talisman ของพ่อมด'],
    mines: ['valley', 204, 27, 'เหมือง', 'เหนือเมือง ซ้ายบนของทะเลสาบบนภูเขา ใช้ลิฟต์ลงได้ทุก 5 ชั้น', 'เปิดเองวันที่ 5 ฤดูใบไม้ผลิ ปีแรก'],
    quarrymine: ['valley', 253, 38, 'ถ้ำในเหมืองหิน (Quarry Mine)', 'ข้ามสะพานขวาสุดของภูเขา', 'ซ่อมสะพานด้วย Crafts Room หรือ Joja'],
    desert: ['valley', 36, 22, 'ทะเลทราย Calico', 'นั่งรถเมล์ 500g ที่ป้ายรถเมล์', 'ซ่อมรถเมล์ด้วย Vault หรือ Joja'],
    skull: ['valley', 12, 10, 'ถ้ำโครงกระดูก (Skull Cavern)', 'มุมซ้ายบนของทะเลทราย', 'ลงเหมืองถึงชั้น 120 เพื่อเอากุญแจกะโหลก (Skull Key)'],
    pierre: ['valley', 176, 83, 'ร้าน Pierre', 'กลางเมือง ข้างคลินิก'],
    harvey: ['valley', 171, 84, 'คลินิก Harvey', 'กลางเมือง ติดร้าน Pierre'],
    saloon: ['valley', 179, 95, 'ร้านอาหาร Gus', 'กลางเมือง ใต้ลานกลางเมือง'],
    clint: ['valley', 215, 104, 'ช่างตีเหล็ก Clint', 'ฝั่งขวาของเมือง ใกล้พิพิธภัณฑ์'],
    joja: ['valley', 218, 80, 'JojaMart', 'ข้ามแม่น้ำไปฝั่งขวาบนของเมือง'],
    bookseller: ['valley', 200, 60, 'คนขายหนังสือ', 'ด้านบนของเมือง เหนือ JojaMart'],
    robin: ['valley', 175, 35, 'ร้านไม้ Robin', 'ภูเขาเหนือเมือง'],
    guild: ['valley', 220, 27, 'กิลด์นักผจญภัย', 'ขวาของทางเข้าเหมือง', 'กำจัดสไลม์ 10 ตัวในเหมือง'],
    marnie: ['valley', 105, 103, 'ฟาร์ม Marnie', 'ใต้ฟาร์มของเรา'],
    wizard: ['valley', 51, 104, 'หอคอยพ่อมด', 'ซ้ายสุดของป่า Cindersap'],
    cart: ['valley', 80, 99, 'รถเข็นเร่ขาย', 'ด้านบนของป่า Cindersap เหนือบ่อน้ำ'],
    willy: ['valley', 204, 157, 'ร้านตกปลา Willy', 'บนท่าเรือที่ชายหาด'],
    dwarf: ['valley', 204, 27, 'Dwarf ในเหมือง', 'ในเหมืองชั้นบนสุด ทุบหินทางขวาของทางเข้า', 'ต้องมี Steel Pickaxe หรือระเบิด'],
    oasis: ['valley', 23, 23, 'ร้าน Oasis', 'ในทะเลทราย', 'ซ่อมรถเมล์ด้วย Vault หรือ Joja'],
    trader: ['valley', 42, 20, 'Desert Trader', 'ในทะเลทราย ริมถนนฝั่งขวาของป้ายรถเมล์', 'ซ่อมรถเมล์ด้วย Vault หรือ Joja'],
    islandocean: ['island', 157, 137, 'ทะเลเกาะ Ginger ฝั่งใต้', 'ลงเรือแล้วเดินขึ้นหาด ตกจากหาดได้เลย', 'ซ่อมเรือของ Willy หลังจบศูนย์ชุมชนหรือ Joja'],
    islandwest: ['island', 50, 130, 'ทะเลเกาะ Ginger ฝั่งตะวันตก', 'หาดฝั่งซ้ายของเกาะ', 'ให้วอลนัททองนกแก้ว 10 ลูก'],
    islandriver: ['island', 72, 120, 'แม่น้ำและบ่อฝั่งตะวันตกของเกาะ', 'ใกล้ฟาร์มบนเกาะ', 'ให้วอลนัททองนกแก้ว 10 ลูก'],
    piratecove: ['island', 200, 121, 'อ่าวโจรสลัด (Pirate Cove)', 'ถ้ำฝั่งตะวันออกเฉียงใต้ของเกาะ', 'สร้างรีสอร์ตบนเกาะก่อน (วอลนัททอง 20 ลูก)'],
    volcano: ['island', 160, 44, 'ดันเจี้ยนภูเขาไฟ', 'ด้านเหนือของเกาะ มีทั้งหมด 10 ชั้น', 'ต้องมีบัวรดน้ำสำหรับข้ามลาวา'],
    caldera: ['island', 160, 34, 'ปากปล่องภูเขาไฟ', 'ชั้น 10 บนสุดของภูเขาไฟ', 'ผ่านดันเจี้ยนภูเขาไฟให้ครบ 9 ชั้น'],
    islandnorth: ['island', 150, 80, 'เกาะ Ginger ฝั่งเหนือ', 'เดินขึ้นเหนือจากท่าเรือ', 'ให้วอลนัททองนกแก้ว 1 ลูก'],
    qi: ['island', 55, 99, 'ห้องของ Mr. Qi', 'หาดฝั่งตะวันตกของเกาะ เดินเลียบหาดขึ้นไปด้านบน', 'เก็บวอลนัททองครบ 100 ลูก'],
  };
  SDV.places = {};
  Object.keys(P).forEach((id) => { const p = P[id]; SDV.places[id] = { id, map: p[0], x: p[1], y: p[2], name: p[3], how: p[4], lock: p[5] || '' }; });

  const fish = {
    'beach': 'Anchovy|Sardine|Herring|Eel|Halibut|Red Mullet|Red Snapper|Albacore|Squid|Seaweed|Clam|Oyster|Mussel|Cockle|Lobster|Crab|Shrimp|Sea Cucumber',
    'beach islandocean': 'Flounder|Pufferfish|Tuna|Sea Jelly',
    'beach islandocean submarine': 'Super Cucumber',
    'beach islandwest submarine': 'Octopus',
    'beach islandriver': 'Tilapia',
    'eastpier': 'Crimsonfish',
    'submarine': 'Midnight Squid|Spook Fish|Blobfish',
    'townriver forestriver': 'Bream|Shad|Salmon|Tiger Trout|Sunfish|Pike',
    'townriver forestriver lake': 'Rainbow Trout|Walleye|Perch|Lingcod|River Jelly|Green Algae|Crayfish|Snail|Periwinkle',
    'townriver forestriver woods swamp': 'Catfish',
    'townriver forestpond': 'Smallmouth Bass',
    'forestriver': 'Dorado',
    'lake forestriver': 'Chub',
    'lake': 'Largemouth Bass|Bullhead|Sturgeon|Legend',
    'lake woods sewer bugland': 'Carp',
    'lake forestpond islandriver': 'Midnight Carp',
    'angler': 'Angler',
    'arrowhead': 'Glacierfish',
    'waterfall': 'Goby',
    'woods': 'Woodskip',
    'sewer': 'Mutant Carp',
    'mines sewer bugland swamp': 'White Algae',
    'bugland': 'Slimejack',
    'swamp': 'Void Salmon',
    'desert': 'Sandfish|Scorpion Carp',
    'mines': 'Ghostfish|Stonefish|Ice Pip|Cave Jelly',
    'mines caldera': 'Lava Eel',
    'piratecove': 'Stingray',
    'islandocean islandwest': 'Lionfish',
    'islandriver': 'Blue Discus',
  };
  SDV.fishAt = {};
  Object.keys(fish).forEach((k) => fish[k].split('|').forEach((n) => { SDV.fishAt[n] = k.split(' '); }));
  /** ชั้นในเหมืองที่ตกปลาได้ */
  SDV.fishFloors = { Ghostfish: [20, 60], Stonefish: [20], 'Ice Pip': [60], 'Lava Eel': [100], 'Cave Jelly': [20, 60, 100], 'White Algae': [20, 60] };

  /** ชื่อสถานที่ใน SDV.sources (ของป่า/จุดขุด) → จุด */
  SDV.areaAt = { 'Cindersap Forest': 'forest', Railroad: 'railroad', 'Pelican Town': 'town', 'Calico Desert': 'desert', 'Secret Woods': 'woods', 'ชายหาด': 'beach', Backwoods: 'backwoods', 'ภูเขา': 'mountain', 'Bus Stop': 'busstop', 'เหมือง': 'mines', 'ฟาร์ม': 'farm' };
  /** ร้าน → จุด (ร้านที่ไม่อยู่ในนี้มีจุดชื่อเดียวกับร้าน) */
  SDV.shopAt = { krobus: 'sewer', 'desert-trader': 'trader', casino: 'oasis', 'island-trader': 'islandnorth' };
  /** ของที่จดที่มาเป็นข้อความใน SDV.sources.get: [จุด, ชั้นต่ำสุด, ชั้นสูงสุด] */
  SDV.itemAt = {
    'Strange Doll (green)': [['town']], 'Strange Doll (yellow)': [['desert']],
    'Sea Urchin': [['tidepools']], Coral: [['tidepools']], Hardwood: [['woods']],
    Quartz: [['mines', 1, 119]], 'Earth Crystal': [['mines', 1, 39]], 'Frozen Tear': [['mines', 41, 79]], 'Fire Quartz': [['mines', 81, 119]],
    'Cave Carrot': [['mines', 1, 119]], 'Red Mushroom': [['mines', 1, 119]], 'Purple Mushroom': [['mines', 81, 119]],
    Geode: [['mines', 1, 39]], 'Frozen Geode': [['mines', 41, 79]], 'Magma Geode': [['mines', 81, 119]], 'Omni Geode': [['mines', 21, 119], ['skull']],
    'Copper Ore': [['mines', 1, 39]], 'Iron Ore': [['mines', 41, 79]], 'Gold Ore': [['mines', 81, 119]], 'Iridium Ore': [['skull']],
    Coal: [['mines', 1, 119]], Amethyst: [['mines', 1, 119]], Topaz: [['mines', 1, 119]], Aquamarine: [['mines', 41, 119]], Jade: [['mines', 41, 119]],
    Ruby: [['mines', 81, 119]], Emerald: [['mines', 81, 119]], Diamond: [['mines', 51, 119], ['skull']],
  };
})();
