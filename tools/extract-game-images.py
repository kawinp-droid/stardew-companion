"""ตัดรูปที่ Wiki และชุดข้อมูลไม่มี ออกจากไฟล์เกมที่ติดตั้งในเครื่อง (อ่านอย่างเดียว ไม่แก้ไฟล์เกม)
ใช้: python tools/extract-game-images.py "<โฟลเดอร์ Stardew Valley>"
ได้: assets/game/*.png และ data/game-images.js (ต่อเข้ากับ SDV_IMG จาก item-images.js)
"""
import json, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import xnb
from PIL import Image

sys.stdout.reconfigure(encoding='utf-8')
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if len(sys.argv) < 2: sys.exit(__doc__)
CONTENT = os.path.join(sys.argv[1], 'Content')

def cell(sheet, index, w=16, h=16):
    """ช่องที่ index ในแผ่นที่แต่ละช่องกว้าง w สูง h"""
    return (sheet, ('cell', index, w, h))
def obj(i): return cell('Maps/springobjects', i)
def obj2(i): return cell('TileSheets/Objects_2', i)
def big(i): return cell('TileSheets/Craftables', i, 16, 32)
def tool(i): return cell('TileSheets/tools', i)
def weapon(i): return cell('TileSheets/weapons', i)
def furn(i, w, h): return ('TileSheets/furniture', (i % 32 * 16, i // 32 * 16, w * 16, h * 16))
def rect(sheet, *r): return (sheet, r)

ITEMS = {
    # ของขวัญและของในสูตรที่ยังไม่มีรูป
    'Broken Glasses': obj(170), 'Driftwood': obj(169), 'Trash': obj(168), 'Soggy Newspaper': obj(172),
    'Piña Colada': obj(873), 'Dragon Tooth': obj(852), 'Stardrop Tea': obj2(68),
    'Jack Be Nimble Jack Be Thick': obj2(108), 'Jewels of the Sea': obj2(105), 'Book of Mysteries': obj2(117),
    'Geode': obj(535), 'Mystery Box': obj2(37), 'Parrot Egg': obj2(2), 'Fairy Box': obj2(74), 'Frog Egg': obj2(6), 'Basilisk Paw': obj2(77),
    # เครื่องมือ
    'Hoe': tool(47), 'Watering Can': tool(296), 'Axe': tool(215), 'Pickaxe': tool(131), 'Pan': tool(12),
    'Scythe': weapon(47), 'Golden Scythe': weapon(53), 'Iridium Scythe': weapon(66),
    'Trash Can': rect('LooseSprites/Cursors', 564, 102, 18, 26),
    # ของในร้าน
    'Workbench': big(208), 'Telephone': big(214), 'Mini-Fridge': big(216),
    'Furniture Catalogue': furn(1226, 2, 2), 'Deluxe Fish Tank': furn(2312, 5, 3), 'เฟอร์นิเจอร์สุ่ม': furn(0, 1, 2),
    'แมว / หมา': cell('Animals/cat', 18, 32, 32), 'เต่า': cell('Animals/turtle', 16, 32, 32),
    'Gold': rect('LooseSprites/Cursors', 193, 373, 9, 10),
    # ต้นไม้ที่ใช้กับ Tapper
    'ต้น Oak': rect('TerrainFeatures/tree1_summer', 0, 0, 48, 96), 'ต้น Maple': rect('TerrainFeatures/tree2_summer', 0, 0, 48, 96),
    'ต้น Pine': rect('TerrainFeatures/tree3_spring', 0, 0, 48, 96), 'ต้น Mystic': rect('TerrainFeatures/mystic_tree', 0, 0, 48, 96),
}
# ชื่อที่หมายถึงของหลายอย่าง หรือชื่ออื่นของรูปเดิม
ALIAS = {
    '2,500g': 'Gold', '5,000g': 'Gold', '10,000g': 'Gold', '25,000g': 'Gold',
    'ทุบ Geode (ต่อก้อน)': 'Geode', 'ปลาสุ่ม หรือ Magnet': 'Magnet', 'อาหารสุ่ม': 'Fried Egg', 'ของทั่วไปแบบสุ่ม': 'Mystery Box',
    'ผลไม้': 'Apple', 'ผัก': 'Parsnip', 'ไข่ปลา Sturgeon': 'Roe', 'เห็ดที่กินได้': 'Common Mushroom', 'ปลา': 'Sunfish',
}
NAMES = {'แมว / หมา': 'cat', 'เต่า': 'turtle', 'เฟอร์นิเจอร์สุ่ม': 'oak-chair', 'ต้น Oak': 'tree-oak', 'ต้น Maple': 'tree-maple',
         'ต้น Pine': 'tree-pine', 'ต้น Mystic': 'tree-mystic', 'Piña Colada': 'pina-colada'}

sheets = {}
def cut(sheet, box):
    if sheet not in sheets: sheets[sheet] = xnb.load(os.path.join(CONTENT, sheet + '.xnb'))
    im = sheets[sheet]
    if box[0] == 'cell':
        _, i, w, h = box
        cols = im.width // w
        box = (i % cols * w, i // cols * h, w, h)
    im = im.crop((box[0], box[1], box[0] + box[2], box[1] + box[3]))
    px = im.load()                       # ไฟล์เกมคูณ alpha มาแล้ว แปลงกลับเป็นสีปกติ
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, a = px[x, y]
            if 0 < a < 255: px[x, y] = tuple(min(255, c * 255 // a) for c in (r, g, b)) + (a,)
    im = im.crop(im.getbbox())
    side = max(16, im.width, im.height)  # จัดกลางในกรอบจัตุรัส รูปจะได้ไม่ยืด
    out = Image.new('RGBA', (side, side))
    out.paste(im, ((side - im.width) // 2, (side - im.height) // 2))
    k = max(1, round(48 / side))
    return out.resize((side * k, side * k), Image.NEAREST)

outdir = os.path.join(ROOT, 'assets', 'game')
os.makedirs(outdir, exist_ok=True)
paths = {}
for name, (sheet, box) in ITEMS.items():
    f = NAMES.get(name) or re.sub(r'[^a-z0-9]+', '-', name.lower()).strip('-')
    cut(sheet, box).save(os.path.join(outdir, f + '.png'), optimize=True)
    paths[name] = 'assets/game/' + f + '.png'
js = ('/* สร้างอัตโนมัติโดย tools/extract-game-images.py — ภาพจากไฟล์เกม Stardew Valley เป็นของ ConcernedApe */\n'
      'Object.assign(window.SDV_IMG.item, ' + json.dumps(paths, ensure_ascii=False, separators=(',', ':')) + ');\n'
      '/* ชื่อรวม → ใช้รูปของชิ้นตัวแทน */\n'
      'window.SDV_IMG_ALIAS = ' + json.dumps(ALIAS, ensure_ascii=False, separators=(',', ':')) + ';\n')
open(os.path.join(ROOT, 'data', 'game-images.js'), 'w', encoding='utf-8', newline='\n').write(js)
print(len(paths), 'รูป,', len(ALIAS), 'ชื่อรวม')
