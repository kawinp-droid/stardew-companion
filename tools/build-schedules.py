#!/usr/bin/env python3
"""สร้าง data/schedules.js — ตารางเดินของชาวเมือง จากไฟล์ของเกมที่ติดตั้งในเครื่อง (อ่านอย่างเดียว)

วิธีใช้:  python tools/build-schedules.py "D:/SteamLibrary/steamapps/common/Stardew Valley"

เก็บเฉพาะ เวลา / สถานที่ / กิจกรรม ไม่คัดลอกบทพูดของเกม
พิกัดในเกมแปลเป็นชื่อจุดภาษาไทยด้วยตาราง PLACES (กรอบสี่เหลี่ยมแรกที่ตรงชนะ)
"""
import json, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from xnb import load

ANY = (0, 0, 999, 999)
# แผนที่: (ชื่อไทย, [((x0, y0, x1, y1), จุด), ...])  จุดว่าง = บอกแค่ชื่อแผนที่
PLACES = {
    'SeedShop': ('ร้าน Pierre', [((1, 4, 11, 9), 'ห้อง Abigail'), ((20, 4, 27, 7), 'ห้องนอน Pierre กับ Caroline'), ((34, 5, 39, 9), 'ห้องครัว'),
                 ((36, 20, 38, 22), 'ศาลเจ้า Yoba'), ((21, 14, 28, 22), 'ห้องนั่งเล่น'), ((4, 17, 4, 17), 'หลังเคาน์เตอร์'), (ANY, 'ในร้าน')]),
    'Saloon': ('Stardrop Saloon', [((16, 4, 23, 4), 'ห้อง Gus'), ((32, 7, 36, 8), 'ห้องเก็บถังเบียร์'), ((33, 17, 43, 21), 'ห้องเกม'),
               ((10, 17, 15, 18), 'หลังเคาน์เตอร์'), ((21, 17, 25, 18), 'หน้าเตาผิง'), (ANY, 'ในร้าน')]),
    'ScienceHouse': ('บ้าน Robin', [((2, 4, 9, 6), 'ห้อง Maru'), ((15, 4, 21, 5), 'ห้องนอน Robin กับ Demetrius'), ((26, 9, 29, 13), 'ห้องครัว'),
                     ((7, 18, 8, 18), 'เคาน์เตอร์ร้านช่างไม้'), ((2, 18, 7, 21), 'หน้าร้านช่างไม้'), ((16, 18, 22, 20), 'ห้องแล็บ')]),
    'SebastianRoom': ('บ้าน Robin', [(ANY, 'ห้อง Sebastian (ชั้นใต้ดิน)')]),
    'Hospital': ('คลินิก Harvey', [((1, 5, 5, 7), 'ห้องตรวจ'), ((3, 15, 6, 15), 'หลังเคาน์เตอร์'), ((4, 14, 15, 17), 'ที่นั่งรอตรวจ')]),
    'HarveyRoom': ('ห้องพัก Harvey', [((19, 7, 21, 7), 'มุมครัว (ชั้นบนคลินิก)'), (ANY, 'ชั้นบนคลินิก')]),
    'JoshHouse': ('บ้าน Evelyn กับ George', [((2, 5, 3, 5), 'ห้องนอน Evelyn กับ George'), ((14, 4, 21, 5), 'ห้อง Alex'), ((3, 17, 6, 21), 'ห้องครัว'),
                  ((16, 17, 20, 22), 'ห้องนั่งเล่น'), ((8, 19, 8, 19), 'โถงทางเดิน')]),
    'HaleyHouse': ('บ้าน Haley กับ Emily', [((1, 4, 8, 8), 'ห้อง Haley'), ((16, 4, 21, 5), 'ห้อง Emily'), ((19, 16, 19, 16), 'ห้องครัว'), ((3, 15, 12, 23), 'ห้องนั่งเล่น')]),
    'SamHouse': ('บ้าน Sam', [((1, 5, 8, 9), 'ห้องครัว'), ((21, 5, 22, 5), 'ห้องนอน Jodi กับ Kent'), ((15, 12, 23, 18), 'ห้อง Sam'),
                 ((8, 21, 12, 22), 'ห้อง Vincent'), ((2, 11, 8, 22), 'ห้องนั่งเล่น')]),
    'AnimalShop': ('ฟาร์ม Marnie', [((1, 4, 8, 8), 'ห้อง Jas'), ((12, 5, 17, 8), 'ห้อง Marnie'), ((24, 4, 27, 5), 'ห้อง Shane'), ((22, 14, 26, 17), 'ห้องครัว'),
                   ((12, 14, 12, 14), 'หลังเคาน์เตอร์'), ((5, 14, 8, 17), 'ห้องเตาผิง'), (ANY, 'หน้าร้าน')]),
    'ArchaeologyHouse': ('พิพิธภัณฑ์และห้องสมุด', [((2, 10, 3, 10), 'เคาน์เตอร์'), ((10, 4, 22, 12), 'มุมหนังสือ'), ((35, 1, 49, 12), 'ห้องจัดแสดง')]),
    'LeahHouse': ('กระท่อม Leah', []),
    'ElliottHouse': ('กระท่อม Elliott', []),
    'Trailer': ('รถบ้าน Pam', [((1, 4, 6, 9), 'ห้อง Penny'), ((9, 6, 12, 7), 'ครัว'), ((14, 4, 15, 4), 'โซฟาหน้าทีวี')]),
    'ManorHouse': ('บ้านนายก Lewis', [((22, 4, 22, 4), 'ห้องนอน'), (ANY, 'ห้องครัว')]),
    'JojaMart': ('JojaMart', []),
    'CommunityCenter': ('Community Center', [((5, 5, 5, 5), 'ห้องครัว'), ((7, 18, 19, 27), 'ห้องงานฝีมือ'), ((23, 8, 33, 17), 'ห้องโถงใหญ่'),
                        ((46, 13, 47, 13), 'หน้ากระดานข่าว'), ((47, 4, 55, 6), 'ห้องนิรภัย'), ((62, 14, 62, 14), 'ห้องหม้อไอน้ำ')]),
    'SandyHouse': ('ร้าน Oasis ในทะเลทราย', []),
    'Blacksmith': ('ร้านตีเหล็ก Clint', [((10, 4, 10, 4), 'ห้องนอน'), ((8, 12, 8, 12), 'หน้าเตาหลอม'), ((3, 13, 3, 13), 'หลังเคาน์เตอร์'), (ANY, 'หน้าร้าน')]),
    'Tent': ('เต็นท์ Linus', []),
    'LeoTreeHouse': ('บ้านต้นไม้ Leo บนภูเขา', []),
    'FishShop': ('ร้านปลา Willy', []),
    'BathHouse_Entry': ('โรงอาบน้ำ', [(ANY, 'โถงทางเข้า')]),
    'BathHouse_MensLocker': ('โรงอาบน้ำ', [(ANY, 'ห้องแต่งตัวชาย')]),
    'Sunroom': ('ร้าน Pierre', [(ANY, 'ห้องกระจกปลูกต้นไม้')]),
    'BusStop': ('ป้ายรถบัส', []),
    'Railroad': ('ทางรถไฟ', [((20, 57, 20, 57), 'ใกล้โรงอาบน้ำ')]),
    'IslandHut': ('เกาะ Ginger', [(ANY, 'ในกระท่อม Leo')]),
    'IslandEast': ('เกาะ Ginger ฝั่งตะวันออก', [((21, 11, 21, 11), 'หน้ากระท่อม Leo')]),
    'IslandSouth': ('เกาะ Ginger ฝั่งใต้ (ชายหาด)', []),
    'IslandNorth': ('เกาะ Ginger ฝั่งเหนือ', []),
    'IslandShrine': ('เกาะ Ginger', [(ANY, 'ศาลเจ้าในป่า')]),
    'Town': ('ในเมือง', [
        ((12, 11, 24, 14), 'สนามเด็กเล่น'), ((63, 15, 64, 16), 'สวนข้าง Community Center'), ((82, 15, 82, 15), 'ทางขึ้นภูเขา'), ((96, 18, 96, 18), 'ริมแม่น้ำเหนือ JojaMart'),
        ((23, 22, 31, 27), 'รอบน้ำพุ'), ((23, 36, 23, 36), 'สนามหญ้าใต้น้ำพุ'), ((48, 33, 48, 33), 'ใต้ต้นไม้หน้า Community Center'), ((65, 48, 65, 48), 'เนินหญ้าเหนือบ้าน Alex'),
        ((73, 52, 75, 54), 'สะพานไป JojaMart'), ((30, 56, 30, 56), 'หน้าคลินิก'), ((41, 57, 41, 57), 'หน้าร้าน Pierre'), ((50, 61, 64, 68), 'ข้างบ้าน Alex'),
        ((20, 62, 20, 62), 'แปลงดอกไม้ข้างลานกลางเมือง'), ((22, 71, 23, 72), 'ลานกลางเมือง'), ((6, 64, 12, 72), 'สนามหญ้าเหนือบ้าน Sam'),
        ((36, 77, 44, 79), 'สวนหย่อมใต้ Saloon'), ((86, 66, 86, 66), 'ริมแม่น้ำฝั่งตะวันออก'), ((62, 86, 65, 88), 'หน้าบ้านนายก Lewis'), ((47, 87, 47, 87), 'สุสาน'),
        ((28, 89, 35, 91), 'ใต้ต้นไม้ข้างสุสาน'), ((6, 89, 17, 91), 'หน้าบ้าน Sam'), ((10, 94, 18, 95), 'ริมแม่น้ำหน้าบ้าน Sam'), ((24, 97, 25, 98), 'ใต้ต้นไม้ริมแม่น้ำหน้าบ้าน Haley'),
        ((33, 101, 46, 102), 'ริมแม่น้ำใต้สุสาน'), ((55, 104, 55, 104), 'สะพานไปชายหาด'), ((59, 99, 71, 100), 'ริมแม่น้ำใต้บ้าน Lewis'), ((78, 93, 79, 95), 'สะพานใกล้พิพิธภัณฑ์'),
        ((88, 89, 104, 91), 'หน้าพิพิธภัณฑ์'), ((83, 100, 91, 104), 'ริมแม่น้ำใต้พิพิธภัณฑ์')]),
    'Mountain': ('ภูเขา', [
        ((17, 7, 18, 8), 'ใต้ต้นไม้ใหญ่ใกล้เต็นท์ Linus'), ((25, 5, 30, 9), 'หน้าเต็นท์ Linus'), ((39, 5, 39, 5), 'ข้างเต็นท์ Linus'), ((45, 8, 45, 8), 'ริมน้ำใกล้ทางเข้าเหมือง'),
        ((34, 15, 35, 15), 'หน้าผาใต้เต็นท์ Linus'), ((64, 14, 64, 14), 'ริมทะเลสาบใกล้สมาคมนักผจญภัย'), ((8, 23, 8, 23), 'ลานกล้องดูดาวข้างบ้าน Robin'), ((15, 26, 15, 26), 'หน้าบ้าน Robin'),
        ((24, 31, 30, 36), 'พงหญ้าใต้บ้าน Robin'), ((42, 13, 58, 35), 'ริมทะเลสาบ')]),
    'Beach': ('ชายหาด', [
        ((19, 4, 21, 7), 'ต้นหาดด้านบน'), ((46, 11, 46, 11), 'หน้ากระท่อม Elliott'), ((49, 19, 49, 19), 'กองไฟ'), ((30, 13, 30, 13), 'กลางหาด'), ((72, 18, 72, 18), 'แอ่งน้ำฝั่งตะวันออก (ข้ามสะพาน)'),
        ((38, 23, 46, 24), 'ริมน้ำ'), ((19, 24, 27, 24), 'ทางเดินไม้'), ((10, 31, 13, 39), 'ท่าเรือฝั่งซ้าย'), ((24, 31, 41, 36), 'ท่าเรือรอบร้าน Willy')]),
    'Forest': ('ป่า Cindersap', [
        ((37, 10, 38, 10), 'ใต้ต้นไม้เหนือบ่อน้ำ'), ((33, 25, 33, 25), 'สะพานไม้กลางบ่อน้ำ'), ((21, 29, 21, 29), 'ริมบ่อน้ำ'), ((14, 40, 14, 40), 'ใต้หอคอยพ่อมด'), ((92, 20, 92, 20), 'หน้าฟาร์ม Marnie'),
        ((105, 33, 106, 34), 'หน้ากระท่อม Leah'), ((63, 39, 96, 50), 'ริมแม่น้ำ')]),
    'Desert': ('ทะเลทราย', [
        ((3, 10, 14, 18), 'ริมบ่อน้ำ'), ((27, 23, 30, 24), 'ป้ายรถบัส'), ((5, 33, 7, 33), 'กองกระดูกยักษ์'), ((1, 51, 11, 55), 'หน้าร้าน Oasis')]),
}
ACTS = [('sleep', 'นอน'), ('sit', 'นั่งพัก'), ('exercise', 'ออกกำลังกาย'), ('lift_weights', 'ยกเวต'), ('football', 'เล่นลูกบอล'), ('flute', 'เป่าขลุ่ย'),
        ('videogames', 'เล่นเกม'), ('gameboy', 'เล่นเกม'), ('read', 'อ่านหนังสือ'), ('drink', 'ดื่ม'), ('hammer', 'ตีเหล็ก'), ('notes', 'จดบันทึก'), ('hazmat', 'เก็บตัวอย่าง'),
        ('dance', 'เต้น'), ('garden', 'ดูแลต้นไม้'), ('clean', 'เช็ดแก้ว'), ('photo', 'ถ่ายรูป'), ('examine', 'ตรวจคนไข้'), ('radio', 'ฟังวิทยุ'), ('jumprope', 'กระโดดเชือก'),
        ('dishes', 'ล้างจาน'), ('sculpt', 'ปั้นงาน'), ('draw', 'วาดรูป'), ('tinker', 'ประดิษฐ์ของ'), ('guitar', 'เล่นกีตาร์'), ('skateboarding', 'เล่นสเกตบอร์ด'), ('pool', 'เล่นพูล'),
        ('work', 'ทำงาน'), ('computer', 'ทำงานที่คอม'), ('smoking', 'สูบบุหรี่'), ('cards', 'เล่นไพ่'), ('keyboard', 'เล่นคีย์บอร์ด'), ('play', 'เล่นของเล่น'), ('beach', 'เล่นทราย'), ('fish', 'ตกปลา')]
# แผนที่ที่ต้องรอให้เปิดก่อน — ถ้าไม่เปิด เกมใช้ <แผนที่>_Replacement แทน
GATED = ('JojaMart', 'CommunityCenter', 'Railroad')

places, unmatched = [], set()


def place(loc, x, y):
    name, spots = PLACES[loc]
    spot = next((t for (x0, y0, x1, y1), t in spots if x0 <= x <= x1 and y0 <= y <= y1), None)
    if spot is None and spots:
        unmatched.add((loc, x, y))
    v = [name, spot] if spot else [name]
    if v not in places:
        places.append(v)
    return places.index(v)


def act(tok):
    if not tok or tok.startswith('square_'):
        return ''
    return next((th for k, th in ACTS if '_' + k in tok), '')


def parse(raw, alt):
    """'900 Town 1 2 0 anim/…' → [[เวลา, สถานที่, กิจกรรม, 1=ถึงเวลานี้, ที่สำรอง]] หรือคำสั่ง {go}/{not}/{mail}"""
    out, loc = [], None
    for cmd in raw.split('/'):
        p = re.sub(r'\s*"[^"]*"?', '', cmd).split()
        if not p:
            continue
        if p[0] == 'GOTO':
            out.append({'go': p[1]})
        elif p[0] == 'NOT':
            assert p[1] == 'friendship', raw
            out.append({'not': [[p[i].lower(), int(p[i + 1])] for i in range(2, len(p), 2)]})
        elif p[0] == 'MAIL':
            out.append({'mail': p[1]})
        else:
            m = re.fullmatch(r'(a?)(\d+)', p[0])
            assert m, raw
            t = int(m[2])
            if p[1] == 'bed':
                out.append([t, -1, 'นอน'])
                continue
            if not p[1].isdigit():
                loc = p.pop(1)
            step = [t, place(loc, int(p[1]), int(p[2])), act(p[4] if len(p) > 4 else ''), 1 if m[1] else 0]
            if loc in GATED:
                step.append(alt.get(loc, -1))
            while step[-1] in ('', 0) and len(step) > 2:
                step.pop()
            out.append(step)
    return out


def main():
    root = os.path.join(sys.argv[1], 'Content', 'Characters', 'schedules')
    npcs = {}
    for f in sorted(os.listdir(root)):
        n = f[:-4]
        if not f.endswith('.xnb') or '.' in n or n == 'template':
            continue
        data = load(os.path.join(root, f))
        alt = {}
        for k, v in data.items():
            if k.endswith('_Replacement'):
                loc, x, y = v.split()[:3]
                alt[k[:-12]] = place(loc, int(x), int(y))
        npcs[n.lower()] = {k: parse(v, alt) for k, v in data.items() if not k.endswith('_Replacement') and k != 'default'}
    out = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'data', 'schedules.js')
    with open(out, 'w', encoding='utf8', newline='\n') as fh:
        fh.write('/* สร้างอัตโนมัติโดย tools/build-schedules.py — ข้อมูลเกม Stardew Valley 1.6 (ConcernedApe) */\n'
                 'window.SDV = window.SDV || {};\nwindow.SDV.schedules = '
                 + json.dumps({'places': places, 'npc': npcs}, ensure_ascii=False, separators=(',', ':')) + ';\n')
    print(len(npcs), 'npcs', sum(map(len, npcs.values())), 'schedules', len(places), 'places', os.path.getsize(out) // 1024, 'KB')
    for u in sorted(unmatched):
        print('  ไม่มีจุดเฉพาะ:', u)


main()
