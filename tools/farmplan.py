"""จุดแนะนำสำหรับสร้างอาคารในฟาร์มแต่ละแบบ (ใช้โดย build-farms.py)
TARGET = มุมซ้ายบนที่อยากวาง แล้วเลื่อนไปช่องใกล้สุดที่เกมให้สร้างได้จริงทั้งหลัง
"""
# ขนาดฐาน (กว้าง, สูง) ตาม Data/Buildings
SIZE = {'silo': (3, 3), 'coop': (6, 3), 'barn': (7, 4), 'stable': (4, 2), 'shed': (7, 3), 'fish-pond': (5, 5), 'mill': (4, 2)}
# ของที่มีมาแต่แรก: บ้าน, เรือนกระจก (มุมซ้ายบน)
HOUSE = {'beach': (69, 8), 'meadowlands': (76, 16)}
GREEN = {'beach': (14, 14), 'meadowlands': (37, 19), 'fourcorners': (36, 29)}
TARGET = {
    'standard': {'silo': (53, 11), 'coop': (45, 11), 'barn': (44, 17), 'stable': (73, 20), 'shed': (56, 21), 'fish-pond': (72, 24), 'mill': (66, 21)},
    'riverland': {'silo': (45, 11), 'coop': (36, 11), 'barn': (35, 17), 'stable': (72, 20), 'shed': (56, 20), 'fish-pond': (47, 16), 'mill': (66, 21)},
    'forest': {'silo': (55, 11), 'coop': (47, 11), 'barn': (45, 17), 'stable': (72, 20), 'shed': (58, 21), 'fish-pond': (62, 27), 'mill': (67, 21)},
    'hilltop': {'silo': (54, 11), 'coop': (46, 13), 'barn': (35, 13), 'stable': (72, 19), 'shed': (56, 28), 'fish-pond': (70, 28), 'mill': (65, 28)},
    'wilderness': {'silo': (53, 11), 'coop': (45, 11), 'barn': (44, 17), 'stable': (72, 20), 'shed': (59, 21), 'fish-pond': (62, 27), 'mill': (67, 21)},
    'fourcorners': {'silo': (54, 11), 'coop': (46, 11), 'barn': (45, 17), 'stable': (73, 20), 'shed': (56, 21), 'fish-pond': (66, 25), 'mill': (66, 21)},
    'beach': {'silo': (57, 41), 'coop': (49, 41), 'barn': (48, 35), 'stable': (75, 18), 'shed': (64, 20), 'fish-pond': (64, 27), 'mill': (74, 23)},
    'meadowlands': {'silo': (66, 16), 'barn': (63, 22), 'stable': (86, 36), 'shed': (60, 30), 'fish-pond': (66, 38), 'mill': (73, 36)},
}
TIP = {
    'standard': 'ที่เหลือเฟือ รวมอาคารไว้แถวบ้าน แล้วเก็บลานกว้างไว้ปลูกพืช',
    'riverland': 'ที่ดินแยกเป็นเกาะ วางสัตว์ไว้ฝั่งเดียวกับบ้านจะไม่ต้องข้ามสะพานทุกเช้า ส่วนเกาะกลางใช้ปลูกพืช',
    'forest': 'ลานหญ้าขุดปลูกพืชไม่ได้แต่สร้างอาคารได้ เอาอาคารไปลงตรงนั้น แล้วเก็บดินไว้ปลูก',
    'hilltop': 'มีหน้าผากับแม่น้ำคั่น วางเล้ากับโรงนาไว้ชั้นบนที่เดียวกับบ้าน',
    'wilderness': 'กลางคืนมีมอนสเตอร์ รวมอาคารไว้ใกล้บ้านจะเดินเก็บของได้ปลอดภัยกว่า',
    'fourcorners': 'ใช้แปลงขวาบนที่มีบ้านเป็นที่ตั้งอาคาร แปลงอื่นปลูกพืช',
    'beach': 'สปริงเกลอร์ใช้ได้แค่แปลงดินฝั่งซ้าย ห้ามเอาอาคารไปทับ วางสัตว์ไว้ใกล้ดินที่หญ้าขึ้นได้ ส่วนอาคารอื่นลงบนทราย',
    'meadowlands': 'มีเล้าไก่มาให้แล้ว เริ่มที่ไซโลกับโรงนาได้เลย',
}


def grid(m):
    """ช่องที่สร้างอาคารได้ กับช่องที่ขุดปลูกและวางสปริงเกลอร์ได้"""
    sp, tp = {}, {}
    for k, ps in m['sheetprops'].items():
        for q, v in ps.items():
            a = q.split('@')
            if a[1:2] == ['TileIndex']: sp.setdefault((k, int(a[2])), {})[a[3]] = str(v).lower()
    for l, x, y, p in m['tileprops']:
        if l == 'Back': tp.setdefault((x, y), {}).update({k: str(v).lower() for k, v in p.items()})
    build, dig = set(), set()
    for xy, t in m['layers']['Back'][2].items():
        p = {**sp.get(t, {}), **tp.get(xy, {})}
        if xy in m['layers']['Buildings'][2] or 'Water' in p: continue
        bu, d = p.get('Buildable', ''), 'Diggable' in p
        if bu in ('t', 'true') or (d and bu != 'f'): build.add(xy)
        if d and 'NoSprinklers' not in p: dig.add(xy)
    return build, dig


def rect(x, y, w, h): return {(i, j) for i in range(x, x + w) for j in range(y, y + h)}


def biggest(cells):
    """สี่เหลี่ยมใหญ่สุดในช่องที่ว่าง (ไม่เอาแถบแคบยาว)"""
    best, H = (0,), {}
    for y in range(max(y for _, y in cells) + 1):
        row = [H.get(x, 0) + 1 if (x, y) in cells else 0 for x in range(120)]
        H = dict(enumerate(row))
        for x in range(120):
            h = row[x]
            for x2 in range(x, 120):
                h = min(h, row[x2])
                if not h: break
                w = x2 - x + 1
                if w * h > best[0] and max(w, h) <= 3.5 * min(w, h): best = (w * h, x, y - h + 1, w, h)
    return best[1:]


def plan(k, m, im):
    build, dig = grid(m)
    hx, hy = HOUSE.get(k, (59, 12))
    gx, gy = GREEN.get(k, (25, 10))
    taken = rect(hx - 1, hy - 3, 16, 10) | rect(gx - 1, gy - 1, 9, 9)
    if k == 'meadowlands': taken |= rect(53, 8, 8, 6)  # เล้าไก่ที่มีมาให้
    # ทางเข้าออกฟาร์ม
    for i, w in enumerate(m['props']['Warp'].split()[::5]):
        x, y = int(w), int(m['props']['Warp'].split()[i * 5 + 1])
        taken |= rect(x - 3, y - 3, 7, 7)
    iw, ih, out, at = im.width, im.height, [], []
    pct = lambda x, y, w, h: [round(v, 1) for v in (x * 1600 / iw, y * 1600 / ih, w * 1600 / iw, h * 1600 / ih)]
    for b in SIZE:
        if b not in TARGET[k]: continue
        w, h = SIZE[b]; tx, ty = TARGET[k][b]
        ok = [(x, y) for x, y in build if rect(x, y, w, h + 1) <= build and not rect(x - 1, y - 1, w + 2, h + 3) & taken]
        x, y = min(ok, key=lambda t: (t[0] - tx) ** 2 + (t[1] - ty) ** 2 + t[0] / 1e3)
        taken |= rect(x, y, w, h + 1)
        at.append((b, x, y, w, h))
        print('  ', k, b, 'want', (tx, ty), 'got', (x, y))
    f = biggest(dig - taken)
    print('  ', k, 'field', f)
    # ภาพใกล้: ครอบบ้านกับอาคารทุกหลัง เผื่อขอบ
    box = [(hx, hy, 9, 5)] + [a[1:] for a in at]
    x0, y0 = max(0, min(a[0] for a in box) - 3), max(0, min(a[1] for a in box) - 4)
    x1, y1 = min(iw // 16, max(a[0] + a[2] for a in box) + 3), min(ih // 16, max(a[1] + a[3] for a in box) + 3)
    w, h = x1 - x0, y1 - y0
    near = lambda x, y, bw, bh: [round(v, 1) for v in ((x - x0) * 100 / w, (y - y0) * 100 / h, bw * 100 / w, bh * 100 / h)]
    ph = round(480 * h / w)
    im.crop((x0 * 16, y0 * 16, x1 * 16, y1 * 16)).resize((480, ph)).save('assets/farm/' + k + '-plan.webp', quality=74, method=6)
    out = [[a[0]] + near(*a[1:]) for a in at]
    return {'tip': TIP[k], 'h': ph, 'house': near(hx, hy, 9, 5), 'home': pct(hx, hy, 9, 5), 'at': out, 'field': pct(*f), 'tiles': f[2:]}
