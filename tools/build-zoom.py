"""ภาพใกล้ของแต่ละจุดในแผนที่ → assets/zoom/<จุด>.webp + data/zoom.js (อ่านไฟล์เกมอย่างเดียว)"""
import json, os
import tbin
from PIL import Image
OUT = 'assets/zoom/'
W, H = 480, 288
# จุด: (แผนที่, x, y) เป็นช่องในเกม ส่วนใหญ่มาจากประตู/ทางเข้าในไฟล์แผนที่
SPOT = {
    'townriver': ('Town', 80, 62), 'angler': ('Town', 94, 13), 'lake': ('Mountain', 64, 31),
    'forestriver': ('Forest', 97, 44), 'forestpond': ('Forest', 35, 29), 'waterfall': ('Forest', 56, 99), 'arrowhead': ('Forest', 58, 86),
    'woods': ('Forest', 1, 7), 'eastpier': ('Beach', 87, 41), 'tidepools': ('Beach', 76, 18), 'submarine': ('Beach-NightMarket', 5, 35),
    'sewer': ('Forest', 94, 99), 'bugland': ('Sewer', 3, 18), 'swamp': ('Railroad', 54, 34), 'mines': ('Mountain', 54, 5),
    'quarrymine': ('Mountain', 103, 16), 'desert': ('Desert', 9, 15), 'trader': ('Desert', 41, 23), 'skull': ('Desert', 8, 5), 'oasis': ('Desert', 6, 51),
    'pierre': ('Town', 43.5, 56), 'harvey': ('Town', 36, 55), 'saloon': ('Town', 45, 70), 'clint': ('Town', 94, 81), 'joja': ('Town', 95.5, 50),
    'bookseller': ('Town', 109, 26), 'robin': ('Mountain', 12, 25), 'guild': ('Mountain', 76, 8), 'marnie': ('Forest', 90, 15),
    'wizard': ('Forest', 5, 27), 'cart': ('Forest', 27, 11), 'willy': ('Beach', 30, 33), 'dwarf': ('Mine', 43, 6),
    'islandocean': ('Island_S', 21, 43), 'islandwest': ('Island_W', 13, 62), 'islandriver': ('Island_W', 44, 53),
    'piratecove': ('Island_SE', 31, 18), 'volcano': ('Island_N', 40, 20), 'caldera': ('Caldera', 23, 25), 'islandnorth': ('Island_N', 36, 71), 'qi': ('Island_W', 20, 22),
}
# เดินหาได้ทั้งโซน: ภาพกว้าง ไม่มีหมุด
AREA = {'town': ('Town', 45, 66), 'busstop': ('BusStop', 25, 15), 'backwoods': ('Backwoods', 25, 18), 'mountain': ('Mountain', 34, 20),
        'railroad': ('Railroad', 35, 43), 'forest': ('Forest', 60, 28), 'beach': ('Beach', 45, 22)}

os.makedirs(OUT, exist_ok=True)
maps, zoom = {}, {}
for ids, tw, th in ((SPOT, 30, 18), (AREA, 60, 36)):
    for k, (n, x, y) in ids.items():
        if n not in maps: maps[n] = tbin.draw(tbin.read(n)).convert('RGB')
        im = maps[n]
        w, h = min(tw * 16, im.width), min(th * 16, im.height)
        s = min(w / 5, h / 3); w, h = int(s * 5), int(s * 3)
        cx, cy = x * 16 + 8, y * 16 + 8
        l, t = int(min(max(cx - w / 2, 0), im.width - w)), int(min(max(cy - h / 2, 0), im.height - h))
        c = im.crop((l, t, l + w, t + h))
        if c.size != (W, H): c = c.resize((W, H), Image.BOX if w > W else Image.NEAREST)
        if n == 'Sewer':  # น้ำในท่อเป็นสีเขียวล้วนในไฟล์ เกมวาดทับให้เข้มลง
            c.putdata([(38, 92, 70) if g > 140 and r < 40 and b < 40 else (r, g, b) for r, g, b in c.getdata()])
        c.save(OUT + k + '.webp', quality=78, method=6)
        zoom[k] = [] if ids is AREA else [round((cx - l) / w * 100, 1), round((cy - t) / h * 100, 1)]
open('data/zoom.js', 'w', encoding='utf8', newline='\n').write(
    '/* สร้างจาก tools/build-zoom.py — ตำแหน่งหมุด (%) ในภาพ assets/zoom/<จุด>.webp, [] = เดินหาได้ทั้งโซน */\nwindow.SDV = window.SDV || {};\nwindow.SDV.zoom = ' + json.dumps(zoom) + ';\n')
print(len(zoom), 'zooms', sum(os.path.getsize(OUT + f) for f in os.listdir(OUT)) // 1024, 'KB')
