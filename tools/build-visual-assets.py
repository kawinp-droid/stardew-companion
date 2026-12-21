#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
สร้าง assets ภาพทั้งหมดของแอปจากไฟล์ต้นฉบับใน assets-src/

  assets/bg/       พื้นหลังฤดู 4 ภาพ (1280x720 JPG) — spring/fall มาจากภาพต้นฉบับ,
                   summer/winter สร้างจากการปรับสีภาพ spring
  assets/ui/       กรอบไม้ (9-slice), กระดาษ (9-slice), ปุ่มไม้/ปุ่มทอง (9-slice),
                   ปุ่มลูกศร, checkbox, ตัวมาสคอต Junimo
  assets/ic/       ไอคอน pixel art (ตัดพื้นหลังออกแล้ว) สำหรับแท็บ/ฤดู/หัวข้อ

วิธีใช้:  python tools/build-visual-assets.py
ต้องมี:   Pillow, numpy, scipy
"""
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'assets-src'
OUT = ROOT / 'assets'
LANCZOS = Image.Resampling.LANCZOS

# ---------------------------------------------------------------------------
# helpers
# ---------------------------------------------------------------------------

def save_jpg(img, path, quality=80):
    path.parent.mkdir(parents=True, exist_ok=True)
    img.convert('RGB').save(path, 'JPEG', quality=quality, optimize=True, progressive=True)


def save_png(img, path):
    path.parent.mkdir(parents=True, exist_ok=True)
    img.save(path, 'PNG', optimize=True)


def _estimate_bg(rgb, thresh):
    """ประมาณสีพื้นหลัง: เลือกสีจากผู้สมัคร (ขอบทั้งหมด / มุมทั้ง 4 / แต่ละมุม) ที่ทำให้ขอบภาพเป็นพื้นหลังได้มากที่สุด
    (กันปัญหา crop ที่ชิดขอบปุ่มจนขอบภาพมีสีเข้มของปุ่มปนอยู่)"""
    h, w = rgb.shape[:2]
    k = 5
    border = np.concatenate([rgb[0], rgb[-1], rgb[:, 0], rgb[:, -1]]).astype(np.float32)
    patches = [
        rgb[:k, :k].reshape(-1, 3), rgb[:k, w - k:].reshape(-1, 3),
        rgb[h - k:, :k].reshape(-1, 3), rgb[h - k:, w - k:].reshape(-1, 3),
    ]
    corners = np.concatenate(patches).astype(np.float32)
    pm = [np.median(p.astype(np.float32), axis=0) for p in patches]
    # ถ้าทั้ง 4 มุมเป็นสีเดียวกัน (พื้นหลังทึบ) → ใช้สีนั้นเป็นพื้นหลังทันที
    mutual = max(np.sqrt(((pm[i] - pm[j]) ** 2).sum()) for i in range(4) for j in range(i + 1, 4))
    if mutual <= thresh * 1.4:
        return np.median(corners, axis=0)
    cands = [np.median(border, axis=0), np.median(corners, axis=0)] + pm
    best, best_n = cands[0], -1
    for c in cands:
        n = int((np.sqrt(((border - c) ** 2).sum(axis=1)) <= thresh).sum())
        if n > best_n:
            best, best_n = c, n
    return best


def cutout(arr, thresh=30):
    """ลบพื้นหลังสีเดียว (เฉพาะพื้นที่ว่างที่เชื่อมกับขอบภาพ) → RGBA"""
    rgb = arr.astype(np.int16)
    bgc = _estimate_bg(arr, thresh)
    dist = np.sqrt(((rgb - bgc) ** 2).sum(axis=2))
    bgmask = dist <= thresh
    lab, _n = ndimage.label(bgmask)
    border = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    exterior = np.isin(lab, list(border))
    alpha = np.where(exterior, 0, 255).astype(np.uint8)
    return Image.fromarray(np.dstack([arr, alpha]), 'RGBA')


def trim_alpha(img, pad=0):
    a = np.asarray(img)[..., 3]
    ys, xs = np.where(a > 8)
    if len(xs) == 0:
        return img
    x0, x1 = max(0, xs.min() - pad), min(img.width, xs.max() + 1 + pad)
    y0, y1 = max(0, ys.min() - pad), min(img.height, ys.max() + 1 + pad)
    return img.crop((x0, y0, x1, y1))


def fit_square(img, size=96, inner=84):
    """วางภาพให้พอดีในกรอบสี่เหลี่ยมจัตุรัส size×size (ด้านยาวสุด = inner)"""
    w, h = img.size
    scale = inner / max(w, h)
    nw, nh = max(1, round(w * scale)), max(1, round(h * scale))
    resized = img.resize((nw, nh), LANCZOS)
    canvas = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    canvas.paste(resized, ((size - nw) // 2, (size - nh) // 2), resized)
    return canvas


# ---------------------------------------------------------------------------
# 1) backgrounds
# ---------------------------------------------------------------------------

def _to_img(a):
    return Image.fromarray((np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8), 'RGB')


def _to_arr(img):
    return np.asarray(img.convert('RGB')).astype(np.float32) / 255.0


def _rgb_to_hsv(a):
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    mx = a.max(axis=-1)
    mn = a.min(axis=-1)
    df = mx - mn
    h = np.zeros_like(mx)
    mask = df > 1e-6
    rm = mask & (mx == r)
    gm = mask & (mx == g) & ~rm
    bm = mask & ~rm & ~gm
    h[rm] = ((g - b)[rm] / df[rm]) % 6
    h[gm] = ((b - r)[gm] / df[gm]) + 2
    h[bm] = ((r - g)[bm] / df[bm]) + 4
    h = h / 6.0
    s = np.where(mx > 1e-6, df / np.maximum(mx, 1e-6), 0).astype(np.float32)
    return h.astype(np.float32), s, mx.astype(np.float32)


def _hsv_to_rgb(h, s, v):
    h6 = (h % 1.0) * 6.0
    i = np.floor(h6).astype(np.int32) % 6
    f = h6 - np.floor(h6)
    p = v * (1 - s)
    q = v * (1 - s * f)
    t = v * (1 - s * (1 - f))
    r = np.choose(i, [v, q, p, p, t, v])
    g = np.choose(i, [t, v, v, q, p, p])
    b = np.choose(i, [p, p, t, v, v, q])
    return np.stack([r, g, b], axis=-1).astype(np.float32)


def make_summer(spring):
    """ฤดูร้อน: ดอกซากุระชมพู → ใบไม้เขียวชอุ่ม, เขียวสดใสขึ้น, ท้องฟ้าครามเข้ม, แสงอาทิตย์อุ่นขึ้น"""
    a = _to_arr(spring)
    h, s, v = _rgb_to_hsv(a)
    # 1) เปลี่ยนกลีบซากุระสีชมพู (hue ม่วงแดง) ให้เป็นใบไม้สีเขียวชอุ่ม
    pink = (h > 0.84) & (v > 0.30)
    w = np.clip((s - 0.045) / 0.075, 0, 1) * np.clip((v - 0.30) / 0.15, 0, 1) * pink
    # เขียวอมเหลืองแบบใบไม้ฤดูร้อน (ไล่เฉดตามความสว่างเดิมให้ยังเห็นมิติของพุ่มไม้)
    leaf_h = 0.265 + (v - 0.75) * 0.10 + np.clip((h - 0.93) * 0.4, -0.025, 0.025)
    leaf_s = np.clip(0.44 + s * 0.55, 0, 0.70)
    leaf_v = np.clip(v * 0.80, 0, 1)
    h = h * (1 - w) + leaf_h * w
    s = s * (1 - w) + leaf_s * w
    v = v * (1 - w) + leaf_v * w
    # 2) ใบไม้เดิม: เขียวสดขึ้น
    green = (h > 0.18) & (h < 0.46) & (s > 0.12)
    s = np.where(green, np.clip(s * 1.14 + 0.04, 0, 1), s)
    # 3) ท้องฟ้าด้านบน: ฟ้าเข้มใสขึ้น
    top = np.linspace(1, 0, a.shape[0], dtype=np.float32)[:, None]
    sky = (h > 0.5) & (h < 0.7) & (s > 0.07) & (v > 0.6) & (top > 0.62)
    s = np.where(sky, np.clip(s * 1.28 + 0.06, 0, 1), s)
    v = np.where(sky, np.clip(v * 0.975, 0, 1), v)
    a = _hsv_to_rgb(h, s, v)
    # 4) แสงแดดอุ่น ๆ + คอนทราสต์/ความสดเล็กน้อย
    lum = (a * np.array([0.3, 0.59, 0.11], dtype=np.float32)).sum(axis=2, keepdims=True)
    a = np.clip(lum + (a - lum) * 1.08, 0, 1)
    yy = np.linspace(0, 1, a.shape[0], dtype=np.float32)[:, None]
    warm = np.clip((yy - 0.42) / 0.58, 0, 1)
    a[..., 0] *= (1 + 0.055 * warm)
    a[..., 1] *= (1 + 0.02 * warm)
    a[..., 2] *= (1 - 0.045 * warm)
    a = np.clip((a - 0.5) * 1.08 + 0.5 + 0.002, 0, 1)
    return _to_img(a)


def make_winter(spring):
    """ฤดูหนาว: ลดความอิ่มสี  tints ฟ้าเย็น + หิมะคลุมพื้นที่สว่าง"""
    a = _to_arr(spring)
    lum = (a * np.array([0.3, 0.59, 0.11], dtype=np.float32)).sum(axis=2, keepdims=True)
    cool_gray = lum * np.array([0.84, 0.94, 1.09], dtype=np.float32)
    b = a * 0.34 + cool_gray * 0.66
    # ยกโทนให้สว่างแบบเช้าหนาว ๆ
    b = b * 0.82 + 0.18 * np.array([0.86, 0.92, 1.0], dtype=np.float32)
    # หิมะเกาะบนส่วนสว่าง (ท้องฟ้า หลังคา ทุ่งหญ้า)
    snow_mask = np.clip((lum - 0.52) / 0.34, 0, 1) ** 1.4
    snow = np.array([0.93, 0.96, 1.0], dtype=np.float32)
    b = b * (1 - 0.5 * snow_mask) + snow * (0.5 * snow_mask)
    # ฝุ่นหิมะบาง ๆ ทั่วภาพ
    b = b * 0.86 + snow * 0.14
    # เงาเข้มขึ้นเป็นสีน้ำเงิน
    b[..., 0] *= 0.97
    b[..., 2] = b[..., 2] * 1.03 + 0.01
    return _to_img(b)


def build_backgrounds():
    spring = Image.open(SRC / 'scene-spring.jpg').convert('RGB')
    fall = Image.open(SRC / 'scene-fall.jpg').convert('RGB')
    size = (1280, 720)
    bg = OUT / 'bg'
    save_jpg(spring.resize(size, LANCZOS), bg / 'spring.jpg', 80)
    save_jpg(fall.resize(size, LANCZOS), bg / 'fall.jpg', 80)
    save_jpg(make_summer(spring).resize(size, LANCZOS), bg / 'summer.jpg', 80)
    save_jpg(make_winter(spring).resize(size, LANCZOS), bg / 'winter.jpg', 80)


# ---------------------------------------------------------------------------
# 2) UI frames / buttons (9-slice)
# ---------------------------------------------------------------------------

PANEL_TOP = np.array([0x1f, 0x39, 0x2f], dtype=np.float32)
PANEL_BOTTOM = np.array([0x16, 0x2a, 0x23], dtype=np.float32)


def build_frame(src, crop, slice_px, out_name, thresh=42):
    x0, y0, x1, y1 = crop
    img = cutout(np.asarray(src.crop((x0, y0, x1, y1))), thresh)
    arr = np.asarray(img).copy()
    h, w = arr.shape[:2]
    s = slice_px
    t = np.linspace(0, 1, h - 2 * s, dtype=np.float32)[:, None]
    grad = PANEL_TOP[None, :] * (1 - t) + PANEL_BOTTOM[None, :] * t  # (h-2s, 3)
    arr[s:h - s, s:w - s, :3] = grad[:, None, :].astype(np.uint8)
    arr[s:h - s, s:w - s, 3] = 255
    save_png(Image.fromarray(arr, 'RGBA'), OUT / 'ui' / out_name)


def build_ui9(crop, out_name, src, thresh=42):
    x0, y0, x1, y1 = crop
    img = cutout(np.asarray(src.crop((x0, y0, x1, y1))), thresh)
    save_png(trim_alpha(img), OUT / 'ui' / out_name)


# ---------------------------------------------------------------------------
# 3) icons
# ---------------------------------------------------------------------------

ICON_CELLS = {
    # seasons (tiles 4 สี)
    'spring': ('icons', (978, 626, 1101, 737)),
    'summer': ('icons', (1100, 626, 1224, 737)),
    'fall': ('icons', (1227, 626, 1350, 737)),
    'winter': ('icons', (1349, 626, 1473, 737)),
    # items / tabs
    'fish': ('icons', (86, 633, 197, 730)),
    'rod': ('icons', (308, 635, 403, 729)),
    'seeds': ('icons', (413, 636, 512, 727)),
    'watering': ('icons', (524, 639, 619, 729)),
    'star': ('icons', (634, 634, 725, 726)),
    'star-silver': ('icons', (740, 635, 832, 725)),
    'hammer': ('icons', (202, 749, 293, 835)),
    'pickaxe': ('icons', (308, 745, 403, 835)),
    'pot': ('icons', (524, 753, 619, 836)),
    'potato': ('icons', (635, 749, 721, 836)),
    'stone': ('icons', (745, 745, 827, 836)),
    'bread': ('icons', (851, 749, 933, 836)),
    'leek': ('icons', (96, 851, 186, 942)),
    'scythe': ('icons', (311, 850, 403, 947)),
    'coffee': ('icons', (422, 855, 505, 946)),
    'cheese': ('icons', (528, 876, 615, 942)),
    'bowl': ('icons', (639, 863, 721, 938)),
    'bowl-green': ('icons', (745, 863, 827, 938)),
    'keg': ('icons', (108, 965, 174, 1052)),
    'crystal': ('icons', (213, 965, 284, 1048)),
    'ore': ('icons', (310, 974, 394, 1053)),
    'goldbar': ('icons', (422, 970, 501, 1048)),
    'gem': ('icons', (533, 969, 608, 1049)),
    'gift': ('icons', (639, 965, 721, 1052)),
    'heart': ('icons', (847, 965, 938, 1052)),
    # UI sheet
    'backpack': ('ui', (1095, 1010, 1179, 1099)),
    'book': ('ui', (1189, 1018, 1289, 1094)),
    'magnifier': ('ui', (1300, 1014, 1379, 1095)),
    'parsnip': ('ui', (1391, 1014, 1473, 1095)),
    'box': ('ui', (906, 958, 970, 1020)),
    'box-on': ('ui', (824, 956, 890, 1019)),
    'junimo': ('ui', (1024, 922, 1102, 1002)),
}


def build_icons(sheet_icons, sheet_ui):
    ic_dir = OUT / 'ic'
    sheets = {'icons': sheet_icons, 'ui': sheet_ui}
    for name, (which, box) in ICON_CELLS.items():
        arr = np.asarray(sheets[which].convert('RGB').crop(box))
        cut = cutout(arr, thresh=34)
        cut = trim_alpha(cut)
        out = fit_square(cut, 96, 86)
        save_png(out, ic_dir / (name + '.png'))


def build_tab_today(spring_scene):
    # ภาพบ้านฟาร์มจากฉากฤดูใบไม้ผลิ → ไอคอนแท็บ "วันนี้"
    crop = spring_scene.crop((286, 318, 634, 666)).resize((96, 96), LANCZOS)
    save_png(crop.convert('RGB'), OUT / 'ic' / 'tab-today.png')


def build_arrow_buttons(ui):
    cells = {
        'arrow-left': (824, 780, 896, 849),
        'arrow-right': (903, 780, 973, 849),
        'arrow-up': (980, 780, 1051, 849),
        'arrow-down': (1134, 780, 1204, 849),
    }
    for name, box in cells.items():
        arr = np.asarray(ui.convert('RGB').crop(box))
        cut = trim_alpha(cutout(arr, thresh=42))
        out = fit_square(cut, 96, 88)
        save_png(out, OUT / 'ui' / (name + '.png'))


def main():
    OUT.mkdir(exist_ok=True)
    ui = Image.open(SRC / 'sheet-ui.jpg').convert('RGB')
    icons = Image.open(SRC / 'sheet-icons.jpg').convert('RGB')
    spring_scene = Image.open(SRC / 'scene-spring.jpg').convert('RGB')

    build_backgrounds()

    # กรอบไม้การ์ดหลัก (มุมโค้งมน stud ทอง 4 มุม) — 9-slice 62px, เติมพื้นหลังเขียวเข้มตรงกลาง
    build_frame(ui, (92, 94, 505, 312), 62, 'frame-wood.png')
    # กระดาษ parchment มีกรอบไม้ (ใช้กับป้ายวันที่ในหน้าแรก / การ์ดพิเศษ)
    build_ui9((587, 884, 775, 1097), 'paper.png', ui)
    # ปุ่มไม้ (ธรรมดา) / ปุ่มทอง (ปุ่มหลัก)
    build_ui9((830, 884, 911, 938), 'btn-wood.png', ui)
    build_ui9((1026, 696, 1200, 757), 'btn-gold.png', ui)
    # ริบบิ้นไม้ปลายเขียว (แท็บย่อยที่เลือกอยู่)
    build_ui9((829, 611, 1005, 674), 'tab-ribbon.png', ui)
    # ปุ่มลูกศรไม้
    build_arrow_buttons(ui)

    build_icons(icons, ui)
    build_tab_today(spring_scene)

    # ---- สรุปรายการ ----
    for sub in ('bg', 'ui', 'ic'):
        files = sorted((OUT / sub).glob('*'))
        total = sum(f.stat().st_size for f in files)
        print(f'assets/{sub}: {len(files)} files, {total / 1024:.0f} KB')


if __name__ == '__main__':
    main()
