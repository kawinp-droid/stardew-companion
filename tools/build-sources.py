#!/usr/bin/env python
"""สร้าง data/sources.js — ของป่าขึ้นฤดูไหน/ที่ไหน, ผลไม้จากต้น, ของพิพิธภัณฑ์หาจากไหน
อ่านจากไฟล์เกมที่ติดตั้งไว้ (อ่านอย่างเดียว)
วิธีใช้:  python tools/build-sources.py ["D:/.../Stardew Valley/Content/Data"]
"""
import json
import os
import re
import struct
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import xnb  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ARGS = [a for a in sys.argv[1:] if not a.startswith('--')]
DATA = ARGS[0] if ARGS else 'D:/SteamLibrary/steamapps/common/Stardew Valley/Content/Data'
SEASONS = ['spring', 'summer', 'fall', 'winter']
raw = lambda n: xnb.load(os.path.join(DATA, n + '.xnb'))[2]


def lstr(b, p):
    """nullable string → (ค่า, ตำแหน่งถัดไป)"""
    if b[p] == 0:
        return None, p + 1
    if b[p] != 2:
        raise ValueError
    n = b[p + 1]
    if n > 127:
        n = (n & 127) | b[p + 2] << 7
        p += 1
    return b[p + 2:p + 2 + n].decode('utf8'), p + 2 + n


# ---------- Objects: id → ชื่อ / จีโอด / จุดขุด ----------
ob = raw('Objects')
heads = []
for m in re.finditer(rb'\x02[\x01-\x28]([\w.]+)\x03\x02', ob):
    if ob[m.start() + 1] != len(m.group(1)):
        continue
    name, end = lstr(ob, m.end() - 1)
    heads.append((m.start(), end, m.group(1).decode(), name))
names, geode, spots = {}, {}, {}
for i, (_, a, oid, name) in enumerate(heads):
    names[oid] = name
    rec = ob[a:heads[i + 1][0] if i + 1 < len(heads) else len(ob)]
    drops = [x.decode() for x in re.findall(rb'\(O\)(\d+)', rec)]
    if drops and ('Geode' in name or name in ('Artifact Trove', 'Golden Coconut')):
        geode[name] = drops
    sp = []
    if b'\x02\x04Arch' in rec:
        for m in re.finditer(rb'\x02([\x03-\x20])([A-Za-z]+)(....)', rec, re.S):
            c = struct.unpack('<f', m.group(3))[0]
            if m.group(1)[0] == len(m.group(2)) and 0 < c <= 1:
                sp.append((m.group(2).decode(), round(c, 4)))
        spots[name] = sp

# ---------- Locations: ของป่าตามฤดู ----------
lo = raw('Locations')
LOCS = {'Town', 'Beach', 'Mountain', 'Forest', 'BusStop', 'Desert', 'Woods', 'Railroad', 'Backwoods', 'IslandWest', 'IslandNorth', 'IslandSouth', 'IslandEast', 'IslandSouthEast'}
starts = sorted((m.start(), m.group(1).decode()) for m in re.finditer(rb'\x02[\x04-\x20]([A-Z][A-Za-z_]+)\x03', lo) if lo[m.start() + 1] == len(m.group(1)))
forage = {}


def record(p):
    """SpawnForageData หนึ่งรายการ (ลำดับฟิลด์ตาม StardewValley.GameData.xml)"""
    if lo[p] != 0x21:
        raise ValueError
    _, p = lstr(lo, p + 1)
    item, p = lstr(lo, p)
    if lo[p:p + 2] != b'\0\0':
        raise ValueError
    p += 2 + 12 + 3 + 4 + 1  # MaxItems · Min/Max/Quality · ชื่อ/สี · ToolUpgrade · IsRecipe
    p += 1 + 4 + 1 + 4 + 1  # modifiers · modData
    _, p = lstr(lo, p)  # PerItemCondition
    cond, p = lstr(lo, p)
    chance = struct.unpack_from('<d', lo, p)[0]
    p += 8
    season = None
    if lo[p]:
        season = SEASONS[struct.unpack_from('<i', lo, p + 1)[0]]
        p += 4
    if not 0 < chance <= 1:
        raise ValueError
    return (item, cond, chance, season), p + 1


for m in re.finditer(rb'\x20(.)\0\0\0\x21', lo, re.S):
    loc = [n for s, n in starts if s < m.start()][-1]
    p = m.end() - 1
    for _ in range(m.group(1)[0]):
        (item, cond, chance, season), p = record(p)
        ids = re.findall(r'\(O\)(\d+)', item or '')
        for i in ids:
            se = [season] if season else SEASONS
            if cond:
                c = re.fullmatch(r'LOCATION_SEASON Here ([a-z ]+)', cond, re.I)
                if not c:
                    continue
                se = c.group(1).lower().split()
            for s in se:
                forage.setdefault(names[i], {}).setdefault(s, set()).add(loc)

# จุดขุด (ArtifactSpots) ของแต่ละที่
src = open(os.path.join(ROOT, 'data/museum.js'), encoding='utf8').read()
mus = json.loads(re.search(r'museum = (\{.*\});', src).group(1))
idof = {}
for k, v in names.items():
    idof.setdefault(v, k)
digs = {}
for n in mus['artifacts'] + mus['minerals']:
    if n in idof:
        for m in re.finditer(rb'\x02.\(O\)' + idof[n].encode() + rb'(?!\d)', lo, re.S):
            digs.setdefault(n, []).append([x for q, x in starts if q < m.start()][-1])
if '--debug' in sys.argv:
    print(digs)

# ---------- ผลไม้จากต้น ----------
ft = raw('FruitTrees')
trees = {}
cut = [m.start() for m in re.finditer(rb'\x02[\x02-\x04]\d{2,4}\x03\x02', ft)] + [len(ft)]
for a, b in zip(cut, cut[1:]):
    rec = ft[a:b]
    se = re.search(rb'\]\x04(.)\0\0\0(.*?)\x07', rec, re.S)
    n = se.group(1)[0]
    fruit = re.search(rb'\(O\)(\d+)', rec).group(1).decode()
    ss = [SEASONS[x] for x in struct.unpack('<%di' % n, se.group(2)[-4 * n:])] if len(se.group(2)) == 4 * n else None
    if ss is None:  # มีไบต์ชนิดนำหน้าแต่ละค่า
        ss = [SEASONS[x] for x in se.group(2) if x < 4][:n]
    trees[names[fruit]] = ss
if '--debug' in sys.argv:
    print(trees)

# ---------- วิธีหาของที่ไม่อยู่ในไฟล์ข้อมูลเป็นรายการ (เขียนมือ) ----------
DIG = 'ใช้จอบขุดดินหรือจุดหนอนในฤดูหนาว'
GEM = 'ก้อนอัญมณีในเหมือง'
GET = {
    'Winter Root': DIG, 'Snow Yam': DIG,
    'Blackberry': 'พุ่มไม้ทั่วเมืองออกลูกวันที่ 8–11 ฤดูใบไม้ร่วง',
    'Cave Carrot': 'ขุดดินหรือทุบกล่องในเหมือง',
    'Red Mushroom': 'พื้นเหมือง หรือถ้ำฟาร์มแบบเห็ด', 'Purple Mushroom': 'เหมืองชั้น 81 ขึ้นไป หรือถ้ำฟาร์มแบบเห็ด',
    'Sea Urchin': 'แอ่งน้ำฝั่งตะวันออกของชายหาด (ต้องซ่อมสะพาน)',
    'Wood': 'ตัดต้นไม้', 'Stone': 'ทุบหิน', 'Hardwood': 'ตอไม้ใหญ่ใน Secret Woods หรือต้น Mahogany',
    'Maple Syrup': 'ติด Tapper ที่ต้น Maple', 'Oak Resin': 'ติด Tapper ที่ต้น Oak', 'Pine Tar': 'ติด Tapper ที่ต้น Pine',
    'Large Milk': 'วัวที่สนิทมากแล้ว', 'Large Egg': 'ไก่ขาวที่สนิทมากแล้ว', 'Large Egg (Brown)': 'ไก่น้ำตาลที่สนิทมากแล้ว',
    'Large Goat Milk': 'แพะที่สนิทมากแล้ว', 'Wool': 'แกะ หรือกระต่าย', 'Duck Egg': 'เป็ด', 'Duck Feather': 'เป็ดที่สนิทมากแล้ว', "Rabbit's Foot": 'กระต่ายที่สนิทมากแล้ว',
    'Truffle': 'หมูที่ออกไปเดินนอกโรง (ไม่ออกในฤดูหนาวและวันฝนตก)', 'Truffle Oil': 'ใส่ Truffle ใน Oil Maker',
    'Cloth': 'ใส่ Wool ใน Loom', 'Goat Cheese': 'ใส่นมแพะใน Cheese Press', 'Cheese': 'ใส่นมวัวใน Cheese Press',
    'Honey': 'Bee House กลางแจ้ง (ฤดูหนาวไม่ผลิต)', 'Jelly': 'ใส่ผลไม้ใน Preserves Jar', 'Wine': 'หมักผลไม้ใน Keg',
    'Copper Bar': 'หลอม Copper Ore 5 ใน Furnace', 'Iron Bar': 'หลอม Iron Ore 5 ใน Furnace', 'Gold Bar': 'หลอม Gold Ore 5 ใน Furnace',
    'Quartz': 'เก็บจากพื้นเหมืองทุกชั้น', 'Earth Crystal': 'เหมืองชั้น 1–39', 'Frozen Tear': 'เหมืองชั้น 41–79', 'Fire Quartz': 'เหมืองชั้น 81 ขึ้นไป',
    'Frozen Geode': 'ทุบหินในเหมืองชั้น 41–79',
    'Slime': 'สไลม์ทำตก', 'Bat Wing': 'ค้างคาวในเหมืองทำตก', 'Solar Essence': 'ผีและมัมมี่ทำตก หรือซื้อจาก Krobus', 'Void Essence': 'มอนสเตอร์เงาในเหมืองทำตก หรือซื้อจาก Krobus',
    'Maki Roll': 'ทำอาหารในครัว: ปลา, Seaweed, Rice', 'Fried Egg': 'ทำอาหารในครัว: ไข่ 1 ฟอง', 'Hay': 'ซื้อจาก Marnie หรือตัดหญ้าใส่ Silo',
    'Dinosaur Mayonnaise': 'ใส่ Dinosaur Egg ใน Mayonnaise Machine', 'Prismatic Shard': 'Skull Cavern หรือทุบ Omni Geode (หายากมาก)',
    'Caviar': 'ใส่ไข่ Sturgeon จากบ่อปลาใน Preserves Jar', 'Ancient Fruit': 'ปลูกจาก Ancient Seeds (โต 28 วัน ปลูกในโรงเรือนได้)',
    'Dwarf Scroll I': 'มอนสเตอร์ในเหมืองชั้น 1–39 ทำตก เช่น Green Slime, Bug, Duggy', 'Dwarf Scroll II': 'มอนสเตอร์ในเหมืองชั้น 41–79 ทำตก เช่น Dust Spirit, Ghost',
    'Dwarf Scroll III': 'มอนสเตอร์ในเหมืองชั้น 81 ขึ้นไปทำตก เช่น Squid Kid, Shadow Brute', 'Dwarf Scroll IV': 'มอนสเตอร์ในเหมืองทำตกได้เกือบทุกชนิด แต่หายาก',
    'Dinosaur Egg': 'Pepper Rex ใน Skull Cavern ทำตก', 'Skeletal Tail': 'หีบสมบัติตอนตกปลา',
    'Strange Doll (green)': 'ขุดตามคำใบ้ใน Secret Note #17', 'Strange Doll (yellow)': 'ขุดตามคำใบ้ใน Secret Note #18',
    'Emerald': GEM, 'Aquamarine': GEM, 'Ruby': GEM, 'Amethyst': GEM, 'Topaz': GEM, 'Jade': GEM, 'Diamond': GEM + 'ชั้นลึก',
}

PLACE = {'Town': 'Pelican Town', 'Forest': 'Cindersap Forest', 'Mountain': 'ภูเขา', 'Woods': 'Secret Woods', 'BusStop': 'Bus Stop', 'Desert': 'Calico Desert',
         'Beach': 'ชายหาด', 'Farm': 'ฟาร์ม', 'UndergroundMine': 'เหมือง', 'Mine': 'เหมือง', 'Farm_FourCorners': '', 'IslandHut': ''}
where = lambda xs: list(dict.fromkeys(p for p in (PLACE.get(x, x) for x in xs) if p))
out = {'forage': {}, 'trees': trees, 'museum': {}, 'get': GET}
for k, v in sorted(forage.items()):
    row = {s: where(sorted(v[s])) for s in SEASONS if s in v}
    row = {s: w for s, w in row.items() if w}
    if row:
        out['forage'][k] = row
for n in mus['artifacts'] + mus['minerals']:
    i = idof.get(n)
    dig = where([x for x, _ in sorted(spots.get(n) or [], key=lambda t: -t[1])] + digs.get(n, []))
    geo = [g for g, d in geode.items() if i in d]
    if not (dig or geo or n in GET):
        sys.exit('ไม่มีที่มาของ ' + n)
    out['museum'][n] = [dig, geo]
with open(os.path.join(ROOT, 'data/sources.js'), 'w', encoding='utf8', newline='\n') as f:
    f.write('/* สร้างโดย tools/build-sources.py จากไฟล์เกม 1.6.15 — อย่าแก้มือ */\nwindow.SDV = window.SDV || {};\nwindow.SDV.sources = ' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n')
print('forage', len(out['forage']), 'museum', len(out['museum']))
