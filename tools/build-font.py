"""สร้าง assets/fonts/silver{,-bold}.woff2 จากฟอนต์พิกเซล Silver (Poppy Works, CC BY 4.0)
https://poppyworks.itch.io/silver — ต้องมี: pip install fonttools brotli

ใช้: python tools/build-font.py "<ที่อยู่ Silver.ttf>"

สิ่งที่แก้จากต้นฉบับ:
- เหลือเฉพาะตัวไทย ละติน และเครื่องหมายที่ใช้ (อีโมจิและสัญลักษณ์ใช้ฟอนต์ของเครื่อง)
- em 1900 → 1300 หน่วย: ที่ font-size 13px หนึ่งพิกเซลของฟอนต์ = 1px พอดี
- เพิ่มกฎวางสระ/วรรณยุกต์ไทย (ต้นฉบับซ้อนทับกันใน นี้ ซื้อ ปี ฝั่ง) และตัดเชิง ญ ฐ เมื่อมีสระล่าง
- สร้างตัวหนาโดยเพิ่มความหนาเส้นครึ่งพิกเซล
"""
import copy, os, sys
from fontTools import subset
from fontTools.feaLib.builder import addOpenTypeFeaturesFromString
from fontTools.ttLib import TTFont, newTable
from fontTools.ttLib.tables._g_l_y_f import GlyphCoordinates

if len(sys.argv) < 2: sys.exit(__doc__)
OUT = os.path.join(os.path.dirname(__file__), '..', 'assets', 'fonts')
CHARS = [*range(0x20, 0x7f), *range(0xa0, 0x180), *range(0xe01, 0xe3b), *range(0xe3f, 0xe5c),
         *map(ord, '–—‘’“”•…‹›×÷−≈≤≥←↑→↓')]
PX = 100
VOWELS, TONES = 'ัิีึื็ํ', '่้๊๋์'

def keep_contours(glyph, glyf, test):
    """คัดเฉพาะเส้นที่ผ่าน test(รายการจุด)"""
    g = copy.deepcopy(glyph); pts, ends, flags, start = [], [], [], 0
    for e in g.endPtsOfContours:
        c = list(g.coordinates[start:e + 1])
        if test(c): pts += c; flags += list(g.flags[start:e + 1]); ends.append(len(pts) - 1)
        start = e + 1
    g.coordinates, g.flags, g.endPtsOfContours, g.numberOfContours = GlyphCoordinates(pts), bytearray(flags), ends, len(ends)
    g.recalcBounds(glyf); return g

def build(bold):
    f = TTFont(sys.argv[1])
    o = subset.Options(); o.layout_features = []; o.name_IDs = ['*']; o.notdef_outline = True; o.hinting = False
    s = subset.Subsetter(o); s.populate(unicodes=CHARS); s.subset(f)
    c, glyf, hmtx = f.getBestCmap(), f['glyf'], f['hmtx']
    G = lambda chars: ' '.join(c[ord(x)] for x in chars)
    # ญ ฐ แบบไม่มีเชิง
    for ch, name in (('ญ', 'yoYing.short'), ('ฐ', 'thoThan.short')):
        src = c[ord(ch)]
        glyf[name] = keep_contours(glyf[src], glyf, lambda p: max(y for _, y in p) > 0)
        hmtx[name] = hmtx[src]
    for ch in VOWELS + TONES + 'ฺุู': hmtx[c[ord(ch)]] = (0, hmtx[c[ord(ch)]][1])
    if bold:
        for name in f.getGlyphOrder():
            g = glyf[name]
            if g.isComposite(): raise SystemExit('composite: ' + name)
            if g.numberOfContours <= 0: continue
            n = len(g.coordinates); pts = list(g.coordinates)
            g.coordinates = GlyphCoordinates(pts + [(x + PX // 2, y) for x, y in pts])
            g.flags = bytearray(list(g.flags) * 2); g.flags[0] |= 0x40  # OVERLAP_SIMPLE
            g.endPtsOfContours = list(g.endPtsOfContours) + [e + n for e in g.endPtsOfContours]
            g.numberOfContours *= 2; g.recalcBounds(glyf)
    addOpenTypeFeaturesFromString(f, f"""
languagesystem DFLT dflt; languagesystem thai dflt; languagesystem latn dflt;
@TALL = [{G('ปฝฟฬ')}]; @UP = [{G(VOWELS)}]; @TONE = [{G(TONES)}]; @LOW = [{G('ฺุู')}];
table GDEF {{ GlyphClassDef , , [@UP @TONE @LOW], ; }} GDEF;
feature ccmp {{ sub {G('ญ')}' @LOW by yoYing.short; sub {G('ฐ')}' @LOW by thoThan.short; }} ccmp;
lookup LEFT {{ pos @UP <-200 0 0 0>; pos @TONE <-200 0 0 0>; }} LEFT;
lookup LEFT3 {{ pos [{G('ัํ')}] <-300 0 0 0>; pos {G('้')} <-300 0 0 0>; }} LEFT3;
lookup UP4 {{ pos @TONE <0 400 0 0>; }} UP4;
lookup UP3 {{ pos @TONE <0 300 0 0>; }} UP3;
feature mark {{
  lookup X {{ pos @TALL [{G('ัํ')}]' lookup LEFT3; pos @TALL {G('้')}' lookup LEFT3;
              pos @TALL @UP' lookup LEFT; pos @TALL @TONE' lookup LEFT;
              pos @TALL @UP @TONE' lookup LEFT; pos @TALL @LOW @TONE' lookup LEFT; }} X;
  lookup Y {{ pos [{G('ีึื')}] @TONE' lookup UP4; pos [{G('ัิํ็')}] @TONE' lookup UP3; }} Y;
}} mark;
""")
    f['head'].unitsPerEm = 1300
    os2, hh = f['OS/2'], f['hhea']
    hh.ascent = os2.sTypoAscender = os2.usWinAscent = 1150
    os2.usWinDescent = 500; hh.descent = os2.sTypoDescender = -500; hh.lineGap = os2.sTypoLineGap = 0
    if bold: os2.usWeightClass = 700
    f.flavor = 'woff2'; os.makedirs(OUT, exist_ok=True)
    p = os.path.join(OUT, 'silver-bold.woff2' if bold else 'silver.woff2'); f.save(p); print(p, os.path.getsize(p))

build(False); build(True)
