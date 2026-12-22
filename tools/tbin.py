"""อ่านและวาดแผนที่ (tBIN) จากไฟล์เกม — อ่านอย่างเดียว"""
import os, struct
import xnb
MAPS = 'D:/SteamLibrary/steamapps/common/Stardew Valley/Content/Maps/'

class Rd:
    def __init__(s, d, p): s.d = d; s.p = p
    def b(s): s.p += 1; return s.d[s.p - 1]
    def i(s): s.p += 4; return struct.unpack_from('<i', s.d, s.p - 4)[0]
    def s(s): n = s.i(); s.p += n; return s.d[s.p - n:s.p].decode('utf8')
    def props(s):
        o = {}
        for _ in range(s.i()):
            k = s.s(); t = s.b()
            if t == 0: o[k] = bool(s.b())
            elif t == 1: o[k] = s.i()
            elif t == 2: o[k] = struct.unpack_from('<f', s.d, s.p)[0]; s.p += 4
            else: o[k] = s.s()
        return o

def read(name):
    raw = xnb.load(MAPS + name + '.xnb')[2]
    r = Rd(raw, raw.index(b'tBIN10') + 6)
    r.s(); r.s()
    m = {'props': r.props(), 'sheets': {}, 'layers': {}, 'tileprops': [], 'sheetprops': {}}
    for _ in range(r.i()):
        k = r.s(); r.s(); src = r.s(); dim = [r.i() for _ in range(8)]; m['sheetprops'][k] = r.props(); m['sheets'][k] = (src, dim)
    for _ in range(r.i()):
        lid = r.s(); r.b(); r.s(); w, h = r.i(), r.i(); r.i(); r.i(); r.props()
        tiles = {}; cur = None
        def static(x, y):
            n = r.i(); r.b(); p = r.props()
            if p: m['tileprops'].append((lid, x, y, p))
            return (cur, n)
        for y in range(h):
            x = 0
            while x < w:
                c = chr(r.b())
                if c == 'T': cur = r.s()
                elif c == 'N': x += r.i()
                elif c == 'S': tiles[x, y] = static(x, y); x += 1
                elif c == 'A':
                    r.i(); n = r.i(); first = None
                    while n:
                        c = chr(r.b())
                        if c == 'T': cur = r.s()
                        else: t = static(x, y); first = first or t; n -= 1
                    p = r.props()
                    if p: m['tileprops'].append((lid, x, y, p))
                    tiles[x, y] = first; x += 1
                else: raise ValueError(c)
        m['layers'][lid] = (w, h, tiles)
    return m

_sheets = {}
def sheet(src):
    n = src.replace('\\', '/')
    n = n[:-4] if n.lower().endswith('.png') else n
    if n not in _sheets:
        im = None
        for d in (MAPS + os.path.dirname(n) + '/', MAPS + '../' + os.path.dirname(n) + '/', MAPS, MAPS + 'Mines/', MAPS + '../TileSheets/'):
            f = d + os.path.basename(n) + '.xnb'
            if os.path.exists(f):
                im = xnb.load(f)
                if not isinstance(im, tuple): break
                im = None
        if im is None: print('no sheet', src)
        _sheets[n] = im and im.convert('RGBA')
    return _sheets[n]

def draw(m):
    from PIL import Image
    w = max(l[0] for l in m['layers'].values()); h = max(l[1] for l in m['layers'].values())
    im = Image.new('RGBA', (w * 16, h * 16), (0, 0, 0, 255))
    for lid, (_, _, tiles) in m['layers'].items():
        if lid.rstrip('0123456789-') not in ('Back', 'Buildings', 'Front', 'AlwaysFront'): continue
        for (x, y), (k, n) in tiles.items():
            sh = sheet(m['sheets'][k][0])
            if sh is None: continue
            c = sh.width // 16; sx, sy = n % c * 16, n // c * 16
            im.alpha_composite(sh.crop((sx, sy, sx + 16, sy + 16)), (x * 16, y * 16))
    return im
