"""ตัดชิ้นส่วนเมนูกับพื้นหญ้าจากไฟล์เกมที่ติดตั้งในเครื่อง → assets/ui, assets/bg, assets/ic
(อ่านอย่างเดียว ไม่แก้ไฟล์เกม) ใช้: python tools/extract-game-ui.py "<โฟลเดอร์ Stardew Valley>"
ถ้ารัน build-visual-assets.py ใหม่ ต้องรันไฟล์นี้ตามหลัง (ปุ่มลูกศรใช้ชื่อไฟล์เดียวกัน)"""
import os, random, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import xnb
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if len(sys.argv) < 2: sys.exit(__doc__)
C = os.path.join(sys.argv[1], 'Content')


def load(name):
    im = xnb.load(C + '/' + name + '.xnb').convert('RGBA')
    im.putdata([(min(255, r * 255 // a), min(255, g * 255 // a), min(255, b * 255 // a), a) if 0 < a < 255 else (r, g, b, a)
                for r, g, b, a in im.get_flattened_data()])
    return im


def save(im, path):
    im.save(os.path.join(ROOT, 'assets', path), optimize=True)


cur = load('LooseSprites/Cursors')
# ชื่อ: (x, y, w, h, ขยาย)
PIECES = {
    'ui/slot.png': (384, 396, 15, 15, 1),
    'ui/btn.png': (432, 439, 9, 9, 1),
    'ui/btn-cream.png': (403, 373, 9, 9, 1),
    'ui/tab.png': (16, 368, 16, 16, 1),
    'ui/check.png': (227, 425, 9, 9, 1),
    'ui/check-on.png': (236, 425, 9, 9, 1),
    'ui/drop.png': (437, 450, 10, 11, 1),
    'ui/arrow-left.png': (352, 495, 12, 11, 1),
    'ui/arrow-right.png': (365, 495, 12, 11, 1),
    'ui/arrow-up.png': (421, 459, 11, 12, 1),
    'ui/arrow-down.png': (421, 472, 11, 12, 1),
    'ui/close.png': (337, 494, 12, 12, 1),
    'ic/w-sunny.png': (341, 421, 12, 8, 1),
    'ic/w-rainy.png': (365, 421, 12, 8, 1),
    'ic/s-spring.png': (406, 441, 12, 8, 1),
    'ic/s-summer.png': (406, 449, 12, 8, 1),
    'ic/s-fall.png': (406, 457, 12, 8, 1),
    'ic/s-winter.png': (406, 465, 12, 8, 1),
}
for path, (x, y, w, h, k) in PIECES.items():
    save(cur.crop((x, y, x + w, y + h)).resize((w * k, h * k), 0), path)

# ม้วนกระดาษ: ลบลายกลางให้เรียบ เพราะจะถูกยืดตามความกว้างหัวข้อ
s = cur.crop((325, 318, 350, 336))
s.paste(cur.getpixel((337, 327)), (8, 2, 17, 16))
save(s, 'ui/scroll.png')

# กรอบไม้ของหน้าต่างเมนู: มุม 4 ชิ้น + ขอบ 4 ชิ้น พื้นในใช้สีครีมของกล่องเมนู (อ่านง่ายกว่าสีแทนเดิม)
m = load('Maps/MenuTiles').crop((0, 0, 256, 256)).resize((64, 64), 0)
t = lambda c, r: m.crop((c * 16, r * 16, c * 16 + 16, r * 16 + 16))
f = Image.new('RGBA', (48, 48))
fill = cur.getpixel((393, 382))
f.paste(fill, (6, 6, 42, 42))
for c, sc in enumerate((0, 2, 3)):
    for r, sr in enumerate((0, 2, 3)):
        if (c, r) != (1, 1):
            f.alpha_composite(t(sc, sr), (c * 16, r * 16))
save(f.crop((4, 4, 44, 44)), 'ui/frame.png')
print('fill', '#%02x%02x%02x' % fill[:3])

# แผ่นไม้ของแถบบน/ล่าง
p = load('Maps/MenuTiles').crop((0, 1024, 192, 1088)).resize((48, 16), 0)
plank = Image.new('RGBA', (32, 16))
plank.paste(p.crop((0, 0, 16, 16)), (0, 0))
plank.paste(p.crop((32, 0, 48, 16)), (16, 0))
save(plank, 'ui/plank.png')

# แผ่นไม้ของแถบบน/ล่าง
p = load('Maps/MenuTiles').crop((0, 1024, 192, 1088)).resize((48, 16), 0)
plank = Image.new('RGBA', (32, 16))
plank.paste(p.crop((0, 0, 16, 16)), (0, 0))
plank.paste(p.crop((32, 0, 48, 16)), (16, 0))
save(plank, 'ui/plank.png')

# พื้นหญ้า: ปูไทล์ของเกมเป็นผืนต่อกันได้ 16×16 ช่อง
N = 16
for s in ('spring', 'summer', 'fall', 'winter'):
    sheet = load('Maps/%s_outdoorsTileSheet' % s)
    g = lambda c, r: sheet.crop((c * 16, r * 16, c * 16 + 16, r * 16 + 16))
    rnd = random.Random(7)
    im = Image.new('RGBA', (N * 16, N * 16))
    for y in range(N):
        for x in range(N):
            q = rnd.random()
            im.paste(g(rnd.randrange(3), 6) if q < .09 else g(0, 7), (x * 16, y * 16))
    for px, py in ((2, 3), (10, 9)):
        for y in range(3):
            for x in range(3):
                im.alpha_composite(g(x, 13 + y), ((px + x) * 16, (py + y) * 16))
    save(im.convert('RGB').quantize(64), 'bg/ground-%s.png' % s)
