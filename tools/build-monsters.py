#!/usr/bin/env python
"""สร้าง data/monsters.js (มอนสเตอร์: ชั้นที่เจอ ของดรอป เป้าล่าของกิลด์) + รูปแผนที่ assets/map/ + รูปมอนสเตอร์ assets/monster/
อ่านจากไฟล์เกมที่ติดตั้งไว้ (อ่านอย่างเดียว) ชั้นที่เจออ่านจากโค้ดเกม 1.6.15 (MineShaft.getMonsterForThisLevel ฯลฯ) จดไว้ใน LIST
วิธีใช้:  python tools/build-monsters.py ["D:/.../Stardew Valley/Content"]
"""
import json
import os
import re
import struct
import sys

from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import xnb  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
C = sys.argv[1] if len(sys.argv) > 1 else 'D:/SteamLibrary/steamapps/common/Stardew Valley/Content'
load = lambda p: xnb.load(os.path.join(C, p + '.xnb'))

# ---------- แผนที่ ----------
os.makedirs(ROOT + '/assets/map', exist_ok=True)
os.makedirs(ROOT + '/assets/monster', exist_ok=True)
for src, out in [('map', 'spring'), ('map_summer', 'summer'), ('map_fall', 'fall'), ('map_winter', 'winter'), ('map_island', 'island')]:
    load('LooseSprites/' + src).crop((0, 0, 300, 180)).convert('RGB').quantize(128).save(ROOT + '/assets/map/' + out + '.png', optimize=True)

# ---------- ชื่อไอเทม ----------
ob = load('Data/Objects')[2]
names = {}
for m in re.finditer(rb'\x02[\x01-\x28]([\w.]+)\x03\x02', ob):
    if ob[m.start() + 1] == len(m.group(1)):
        n = ob[m.end()]
        names[m.group(1).decode()] = ob[m.end() + 1:m.end() + 1 + n].decode('utf8', 'replace')
names.update({'96': 'Dwarf Scroll I', '97': 'Dwarf Scroll II', '98': 'Dwarf Scroll III', '99': 'Dwarf Scroll IV', '-4': 'Coal', '-6': 'Gold Ore'})

# id: (ชื่อไทย, [(จุด, ชั้นต่ำสุด, ชั้นสูงสุด, หมายเหตุ)], กรอบรูป (ไฟล์, กว้าง, สูง, สีย้อม), ของดรอปเสริมจากโค้ด)
D = 'เฉพาะเหมืองโหมดอันตราย'
MI, SK, VO, QU, BL = 'mines', 'skull', 'volcano', 'quarrymine', 'bugland'
LIST = {
    'Green Slime': ('สไลม์เขียว', [(MI, 1, 29, ''), ('woods', 0, 0, 'ในป่าลับทุกวัน')], (None, 16, 24, (110, 230, 60)), {}),
    'Frost Jelly': ('สไลม์น้ำแข็ง', [(MI, 41, 79, '')], ('Green Slime', 16, 24, (90, 180, 255)), {}),
    'Sludge': ('สไลม์แดง / ม่วง', [(MI, 81, 119, 'ตัวแดง'), (SK, 1, 0, 'ตัวม่วง')], ('Green Slime', 16, 24, (255, 80, 60)), {}),
    'Big Slime': ('สไลม์ยักษ์', [(SK, 1, 0, '')], (None, 32, 32, (190, 110, 255)), {}),
    'Tiger Slime': ('สไลม์ลายเสือ', [(VO, 1, 9, '')], (None, 16, 24, None), {'Taro Tuber': 0, 'Ginger': 0, 'Pineapple Seeds': 0, 'Mango Sapling': 0}),
    'Bug': ('แมลง', [(MI, 1, 39, ''), (SK, 1, 0, 'ตัวเกราะ ต้องใช้อาวุธลงคาถา Bug Killer')], (None, 16, 16, None), {'Bug Steak': 0.1}),
    'Grub': ('หนอน', [(MI, 15, 29, ''), (BL, 0, 0, 'ตัวกลายพันธุ์')], (None, 16, 24, None), {}),
    'Fly': ('แมลงวันถ้ำ', [(MI, 15, 29, ''), (BL, 0, 0, 'ตัวกลายพันธุ์')], (None, 16, 24, None), {}),
    'Duggy': ('ตุ่นดิน', [(MI, 1, 29, 'โผล่จากดินที่ขุดได้')], (None, 16, 24, None, 0, 24), {}),
    'Rock Crab': ('ปูหิน', [(MI, 1, 29, 'ปลอมตัวเป็นก้อนหิน')], (None, 16, 24, None), {}),
    'Bat': ('ค้างคาว', [(MI, 31, 39, '')], (None, 16, 24, None), {}),
    'Stone Golem': ('โกเลมหิน', [(MI, 31, 39, '')], (None, 16, 24, None), {}),
    'Dust Spirit': ('ภูตฝุ่น', [(MI, 41, 79, 'เจอบ่อยสุดในช่วงนี้')], (None, 16, 24, None), {}),
    'Frost Bat': ('ค้างคาวน้ำแข็ง', [(MI, 41, 79, '')], (None, 16, 24, None), {}),
    'Ghost': ('ผี', [(MI, 51, 79, 'ชั้นละไม่เกิน 1 ตัว')], (None, 16, 24, None), {}),
    'Skeleton': ('โครงกระดูก', [(MI, 71, 79, ''), (QU, 0, 0, 'นาน ๆ เจอที')], (None, 16, 32, None), {}),
    'Lava Bat': ('ค้างคาวลาวา', [(MI, 81, 119, 'ชั้นที่มืด')], (None, 16, 24, None), {}),
    'Lava Crab': ('ปูลาวา', [(MI, 81, 119, 'ปลอมตัวเป็นก้อนหิน')], (None, 16, 24, None), {}),
    'Shadow Brute': ('เงานักสู้', [(MI, 81, 119, '')], (None, 16, 32, None), {}),
    'Shadow Shaman': ('เงาหมอผี', [(MI, 81, 119, '')], (None, 16, 24, None), {}),
    'Metal Head': ('หัวเหล็ก', [(MI, 81, 119, '')], (None, 16, 16, None), {}),
    'Squid Kid': ('หมึกไฟ', [(MI, 91, 119, '')], (None, 16, 16, None), {}),
    'Serpent': ('งูบิน', [(SK, 1, 0, '')], (None, 32, 32, None), {'Red Cabbage Seeds': 0.002}),
    'Mummy': ('มัมมี่', [(SK, 1, 0, 'ชั้นที่มืด ต้องใช้ระเบิดหลังล้ม')], (None, 16, 32, None), {'Red Cabbage Seeds': 0.002}),
    'Carbon Ghost': ('ผีคาร์บอน', [(SK, 1, 0, 'ชั้นที่มีมัมมี่')], (None, 16, 24, None), {}),
    'Pepper Rex': ('ไดโนเสาร์พ่นไฟ', [(SK, 6, 0, 'เจอบ่อยในชั้นป่าไดโนเสาร์')], (None, 32, 32, None), {'Dinosaur Egg': 0.1}),
    'Iridium Crab': ('ปูอิริเดียม', [(SK, 26, 0, 'ปลอมตัวเป็นก้อนหิน')], (None, 16, 24, None), {}),
    'Iridium Bat': ('ค้างคาวอิริเดียม', [(SK, 51, 0, '')], (None, 16, 24, None), {}),
    'Haunted Skull': ('หัวกะโหลกผีสิง', [(QU, 0, 0, '')], (None, 16, 16, None), {'Omni Geode': 0, 'Rice Shoot': 0, 'Magic Rock Candy': 0}),
    'Hot Head': ('หัวไฟ', [(VO, 1, 9, '')], (None, 16, 16, None), {}),
    'Lava Lurk': ('ตัวซุ่มลาวา', [(VO, 1, 9, 'โผล่จากลาวา')], (None, 16, 16, None, 16, 16), {}),
    'Magma Sprite': ('ภูตแมกมา', [(VO, 1, 9, '')], (None, 16, 16, None), {}),
    'Magma Sparker': ('ประกายแมกมา', [(VO, 1, 9, '')], (None, 16, 16, None), {}),
    'Magma Duggy': ('ตุ่นแมกมา', [(VO, 1, 9, 'โผล่จากพื้นดิน')], (None, 16, 24, None, 0, 24), {}),
    'False Magma Cap': ('เห็ดแมกมาปลอม', [(VO, 1, 9, 'ชั้นเห็ด')], (None, 16, 24, None), {}),
    'Dwarvish Sentry': ('ยามคนแคระ', [(VO, 1, 9, '')], (None, 16, 16, None), {}),
    'Shadow Sniper': ('เงาพลธนู', [(MI, 81, 119, D)], (None, 32, 32, None), {}),
    'Skeleton Mage': ('โครงกระดูกจอมเวท', [(MI, 71, 79, D)], (None, 16, 32, None), {}),
    'Putrid Ghost': ('ผีเน่า', [(MI, 51, 79, D)], (None, 16, 24, None), {}),
    'Spider': ('แมงมุมกระโดด', [(MI, 41, 79, D)], (None, 32, 32, None), {}),
    'Blue Squid': ('หมึกน้ำเงิน', [(MI, 81, 119, D)], (None, 24, 24, None), {}),
    'Royal Serpent': ('งูบินหลายหัว', [(SK, 1, 0, 'เฉพาะถ้ำโครงกระดูกโหมดอันตราย')], (None, 32, 32, None), {}),
    'Truffle Crab': ('ปูทรัฟเฟิล', [('farm', 0, 0, 'โอกาส 0.2% ตอนหมูขุดทรัฟเฟิล')], (None, 16, 24, None), {}),
    'Wilderness Golem': ('โกเลมป่าเถื่อน', [('farm', 0, 0, 'ฟาร์มแบบ Wilderness ตอนกลางคืน')], (None, 16, 24, None), {}),
}

data = load('Data/Monsters')
monsters, missing = [], []
for mid, (th, at, (sheet, w, h, tint, *off), extra) in LIST.items():
    f = data[mid].split('/') if mid in data else None  # Haunted Skull ไม่มีในตาราง ใช้ของดรอปจากโค้ด
    parts = f[6].split() if f else []
    keep = {}
    for i in range(0, len(parts) - 1, 2):
        n = names.get(parts[i].replace('(O)', ''))
        if not n:
            missing.append((mid, parts[i]))
            continue
        if float(parts[i + 1]) <= 0:
            continue
        keep[n] = keep.get(n, 1) * (1 - min(1, float(parts[i + 1])))
    drops = {n: 1 - q for n, q in keep.items()}
    for n, p in extra.items():
        drops[n] = 1 - (1 - drops.get(n, 0)) * (1 - p)  # 0 = ได้บางครั้ง ไม่รู้โอกาสแน่นอน
    rows = sorted(([n, round(p * 100, 2 if p < .01 else 1)] for n, p in drops.items()), key=lambda r: -r[1])
    monsters.append({'id': mid, 'th': th, 'hp': int(f[0]) if f else 0, 'dmg': int(f[1]) if f else 0, 'at': [list(a) for a in at], 'drops': rows})
    ox, oy = off or (0, 0)
    im = load('Characters/Monsters/' + (sheet or mid)).convert('RGBA').crop((ox, oy, ox + w, oy + h))
    if tint:
        px = im.load()
        for y in range(h):
            for x in range(w):
                r, g, b, a = px[x, y]
                if abs(r - g) < 12 and abs(g - b) < 12:
                    px[x, y] = tuple(v * t // 255 for v, t in zip((r, g, b), tint)) + (a,)
    box = im.getbbox()
    im = im.crop(box) if box else im
    side = max(im.size)
    out = Image.new('RGBA', (side, side))
    out.paste(im, ((side - im.width) // 2, side - im.height))
    out.save(ROOT + '/assets/monster/' + mid.lower().replace(' ', '-') + '.png', optimize=True)

# ---------- เป้าล่ามอนสเตอร์ของกิลด์ ----------
GOALS = {'Slimes': 'สไลม์', 'Shadows': 'วิญญาณเงา', 'Bats': 'ค้างคาว', 'Skeletons': 'โครงกระดูก', 'Insects': 'แมลงถ้ำ', 'Duggy': 'ตุ่นดิน', 'DustSpirits': 'ภูตฝุ่น',
         'Crabs': 'ปูหิน', 'Mummies': 'มัมมี่', 'Dinos': 'ไดโนเสาร์พ่นไฟ', 'Serpents': 'งูบิน', 'FlameSpirits': 'ภูตไฟ'}
HAT = {'(H)8': 'Skeleton Mask', '(H)27': 'Hard Hat', '(H)60': 'Arcane Hat', '(H)50': "Knight's Helmet", '(W)13': 'Insect Head'}
b = load('Data/MonsterSlayerQuests')[2]
goals = []
for key, th in GOALS.items():
    p = b.index(bytes([len(key)]) + key.encode() + b'\x03')
    p = b.index(b']', p) + 1
    p = b.index(b'\x04', p) + 1
    n = struct.unpack_from('<i', b, p)[0]
    p += 4
    targets = []
    for _ in range(n):
        ln = b[p + 1]
        targets.append(b[p + 2:p + 2 + ln].decode())
        p += 2 + ln
    count = struct.unpack_from('<i', b, p)[0]
    p += 4
    ln = b[p + 1]
    reward = b[p + 2:p + 2 + ln].decode() if b[p] == 2 else ''
    reward = HAT.get(reward) or names.get(reward[3:], '') if reward else ''
    goals.append({'id': key, 'th': th, 'of': [t for t in targets if t in LIST], 'n': count, 'reward': reward})
print('missing ids:', missing)
with open(ROOT + '/data/monsters.js', 'w', encoding='utf8', newline='\n') as fo:
    fo.write('/* สร้างโดย tools/build-monsters.py จากไฟล์เกม 1.6.15 — อย่าแก้มือ */\nwindow.SDV = window.SDV || {};\nwindow.SDV.monsters = [\n' + ',\n'.join(json.dumps(m, ensure_ascii=False) for m in monsters) + '\n];\nwindow.SDV.slayer = ' + json.dumps(goals, ensure_ascii=False) + ';\n')
print(len(monsters), 'monsters')
