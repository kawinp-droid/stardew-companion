"""ฟาร์มทั้ง 8 แบบ → data/farms.js + assets/farm/<แบบ>.webp (อ่านไฟล์เกมอย่างเดียว)
ปลาอ่านจาก Data/Locations, บ่อ/แม่น้ำอ่านจากช่องที่มีคุณสมบัติ Water ในแผนที่ฟาร์ม
"""
import json, os, re, struct
import farmplan, tbin, xnb
from PIL import Image

C = 'D:/SteamLibrary/steamapps/common/Stardew Valley/Content/Data/'
OUT = 'assets/farm/'
W = 480
# แบบ: (แผนที่, ชื่อใน Data/Locations, ชื่อไทย, ชื่ออังกฤษ, จุดเด่น, ตกปลาตรงไหน)
FARMS = {
    'standard': ('Farm', 'Farm_Standard', 'ฟาร์มมาตรฐาน', 'Standard Farm', ['พื้นที่ปลูกพืชกว้างที่สุด'], 'บ่อในฟาร์มแบบนี้ตกได้แต่ขยะ ไปตกที่แม่น้ำในเมืองหรือทะเลแทน'),
    'riverland': ('Farm_Fishing', 'Farm_Riverland', 'ฟาร์มริมน้ำ', 'Riverland Farm', ['น้ำล้อมรอบ ตกปลาในฟาร์มได้ดีที่สุด', 'เริ่มเกมมาพร้อม Fish Smoker'], 'ตกตรงไหนในฟาร์มก็ได้ ได้ปลาแบบแม่น้ำในเมืองเป็นหลัก ปนปลาจากป่า Cindersap'),
    'forest': ('Farm_Foraging', 'Farm_Forest', 'ฟาร์มป่า', 'Forest Farm', ['ฝั่งซ้ายมีตอไม้ใหญ่ให้ตัด Hardwood ทุกวัน', 'มีของป่าตามฤดูขึ้นในฟาร์ม'], 'ตกได้ทุกบ่อ ได้ปลาจากป่า Cindersap และ Woodskip'),
    'hilltop': ('Farm_Mining', 'Farm_Hilltop', 'ฟาร์มเนินเขา', 'Hill-top Farm', ['ลานดินฝั่งซ้ายมีหินแร่เกิดใหม่เรื่อย ๆ แร่ดีขึ้นตามเลเวลขุดแร่'], 'ตกได้ทั้งแม่น้ำและบ่อมุมซ้ายล่าง ได้ปลาจากป่า Cindersap'),
    'wilderness': ('Farm_Combat', 'Farm_Wilderness', 'ฟาร์มพงไพร', 'Wilderness Farm', ['กลางคืนมีมอนสเตอร์ออกมาในฟาร์ม'], 'ตกได้ทั้งบ่อกลางและบ่อมุมซ้ายล่าง ได้ปลาแบบทะเลสาบบนภูเขา'),
    'fourcorners': ('Farm_FourCorners', 'Farm_FourCorners', 'ฟาร์มสี่มุม', 'Four Corners Farm', ['แบ่งเป็น 4 แปลง เหมาะกับเล่นหลายคน', 'มุมขวาล่างมีลานหินแร่เล็ก ๆ'], 'ยืนตกที่บ่อมุมซ้ายล่างเท่านั้น ได้ปลาจากป่า Cindersap'),
    'beach': ('Farm_Island', 'Farm_Beach', 'ฟาร์มชายหาด', 'Beach Farm', ['พื้นทรายส่วนใหญ่ใช้สปริงเกลอร์ไม่ได้ ใช้ได้เฉพาะแปลงดิน', 'บางวันมีลังของลอยมาเกยหาด'], 'ตกในทะเลรอบฟาร์ม ได้ปลาทะเล ส่วนบ่อน้ำจืดเล็ก 2 บ่อตกได้แต่ขยะ'),
    'meadowlands': ('Farm_Ranching', 'Farm_MeadowlandsFarm', 'ฟาร์มทุ่งหญ้า', 'Meadowlands Farm', ['เริ่มเกมมาพร้อมเล้าไก่และไก่ 2 ตัว', 'มีหญ้าสีฟ้าที่สัตว์ชอบเป็นพิเศษ'], 'ตกที่แม่น้ำฝั่งซ้ายหรือบ่อใหญ่ ได้ปลาจากป่า Cindersap ส่วนบ่อเล็กด้านล่างตกได้แต่ขยะ'),
}


def raw(n):
    r = xnb.load(C + n + '.xnb')
    return bytes(next(x for x in r if isinstance(x, (bytes, bytearray)))) if isinstance(r, tuple) else bytes(r)


b, ob = raw('Locations'), raw('Objects')
NAMES = {}
for m in re.finditer(rb'\x02[\x01-\x28]([\w.]+)\x03\x02', ob):
    if ob[m.start() + 1] == len(m[1]):
        NAMES[m[1].decode()] = ob[m.end() + 1:m.end() + 1 + ob[m.end()]].decode('utf8', 'replace')

# SpawnFishData: id, item, …, condition, chance, season, area, bobber, player, 3 ระยะ, …, precedence, ignoreReq, inherited
REC = re.compile(rb'\x02.[\x20-\x7e]+\x02.([\x20-\x7e]+)\x00\x00\xff{12}\x00\x00\x00\xff{4}\x00\x00\x00{4}\x00\x00{4}\x00\x00(?:\x00|\x02.\x01?[\x20-\x7e]+?)(.{4})'
                 rb'(?:\x00|\x01.{4})(\x00|\x02.[A-Za-z]+)(\x00|\x01.{16})(\x00|\x01.{16}).{12}.{13}.{4}(?:\x00|\x01.)(.)(?:\x00|\x02.[\x20-\x7e]+?)[\x00\x01].{4}[\x00\x01]([\x00\x01])', re.S)


def recs(p, e):
    out = []
    for m in REC.finditer(b, p, e):
        ch = struct.unpack('<f', m[2])[0]
        if 0 < ch <= 1:
            out.append({'item': m[1].decode(), 'ch': ch, 'area': m[3][2:].decode(), 'pos': len(m[4]) > 1, 'boss': m[6] == b'\1', 'inh': m[7] == b'\1'})
    return out


def zone(name, first, last):
    """ปลาที่ฟาร์มยืมจากโซนนี้ได้: ตัดปลาตำนานและปลาที่ผูกกับจุดเดียว"""
    p = next(m.start() for m in re.finditer(bytes([len(name)]) + name.encode() + rb'\x03\x02', b))
    out, on = [], False
    for r in recs(p, p + 12000):
        n = NAMES.get(r['item'][3:])
        on = on or n == first
        if on and n and r['inh'] and not r['boss'] and not r['pos'] and (n, r['area']) not in out: out.append((n, r['area']))
        if on and n == last: break
    return out


ZONE = {'Forest': zone('Forest', 'Green Algae', 'River Jelly'), 'Mountain': zone('Mountain', 'Largemouth Bass', 'River Jelly'),
        'Town': zone('Town', 'Smallmouth Bass', 'River Jelly'), 'Beach': zone('Beach', 'Anchovy', 'Squid')}


def water(m):
    wt = {(k, int(q.split('@')[2])) for k, ps in m['sheetprops'].items() for q in ps if q.startswith('@TileIndex@') and q.endswith('@Water')}
    w = {xy for xy, t in m['layers']['Back'][2].items() if t in wt} - set(m['layers']['Buildings'][2])
    seen, out = set(), []
    for s in sorted(w):
        if s in seen: continue
        q = [s]; seen.add(s)
        for x, y in q:
            for t in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
                if t in w and t not in seen: seen.add(t); q.append(t)
        if len(q) > 5: out.append(q)
    return sorted(out, key=len, reverse=True)


def main():
    os.makedirs(OUT, exist_ok=True)
    data = []
    starts = {k: b.find(f[1].encode()) for k, f in FARMS.items()}
    ends = sorted(starts.values())
    for k, (mp, loc, th, en, perks, how) in FARMS.items():
        p = starts[k]
        e = next((x for x in ends if x > p), p + 620)
        m = tbin.read(mp)
        im = tbin.draw(m).convert('RGB')
        ponds, fish, pct = water(m), [], 0
        if k == 'fourcorners': ponds = [q for q in ponds if min(y for _, y in q) >= 55]
        if k == 'meadowlands': ponds = [q for q in ponds if sum(x < 53 and y < 55 for x, y in q) > len(q) / 2]
        if k == 'beach': ponds = [q for q in ponds if not all(29 <= x < 57 and 47 <= y < 83 for x, y in q)]
        tiles = {t for q in ponds for t in q}
        for r in recs(p, e):
            if r['item'].startswith('LOCATION_FISH'):
                z = r['item'].split()[1]
                # โซนย่อยของป่า: ทะเลสาบ = x<53 y<43, ที่เหลือ = แม่น้ำ
                areas = {'Lake' if x < 53 and y < 43 else 'River' for x, y in tiles} if z == 'Forest' else set()
                add = [n for n, a in ZONE[z] if not a or a in areas]
            elif NAMES.get(r['item'][3:]) in ('Woodskip', 'Seaweed'): add = [NAMES[r['item'][3:]]]
            else: continue
            pct += r['ch'] * 100
            fish += [n for n in add if n not in fish]
        pins = []
        if fish:
            for q in ponds[:6]:
                cx, cy = sum(x for x, _ in q) / len(q), sum(y for _, y in q) / len(q)
                x, y = min(q, key=lambda t: (t[0] - cx) ** 2 + (t[1] - cy) ** 2)
                pins.append([round((x + .5) * 1600 / im.width, 1), round((y + .5) * 1600 / im.height, 1)])
        h = round(W * im.height / im.width)
        im.resize((W, h), Image.LANCZOS).save(OUT + k + '.webp', quality=78, method=6)
        data.append({'id': k, 'th': th, 'en': en, 'h': h, 'perks': perks, 'how': how, 'pct': min(100, round(pct)), 'fish': fish, 'pins': pins, 'plan': farmplan.plan(k, m, im)})
        print(k, min(100, round(pct)), len(pins), len(fish), ', '.join(fish))
    open('data/farms.js', 'w', encoding='utf8', newline='\n').write(
        '/* สร้างจาก tools/build-farms.py — ฟาร์ม 8 แบบ: ปลาที่ตกได้ในฟาร์ม, pct = โอกาสได้ปลา (ที่เหลือเป็นขยะ), pins = จุดตกปลา (%) ในภาพ assets/farm/<id>.webp\n   plan = จุดแนะนำให้สร้างอาคาร: at/house = [ซ้าย, บน, กว้าง, สูง] เป็น % ของภาพใกล้ <id>-plan.webp, field/home = % ของแผนที่รวม (แปลงปลูก, บ้าน), tiles = ขนาดแปลงเป็นช่อง (tools/farmplan.py) */\n'
        'window.SDV = window.SDV || {};\nwindow.SDV.farms = [\n' + ''.join('  ' + json.dumps(f, ensure_ascii=False) + ',\n' for f in data) + '];\n')
    print(sum(os.path.getsize(OUT + f) for f in os.listdir(OUT)) // 1024, 'KB')


main()
