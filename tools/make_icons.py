#!/usr/bin/env python3
"""สร้างไอคอน PWA + โลโก้หัวแอปจาก icons/logo-source.jpg (ต้องมี Pillow)

วิธีใช้:
    python tools/make_icons.py
"""
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
ICONS = ROOT / "icons"
SRC = ICONS / "logo-source.jpg"

img = Image.open(SRC).convert("RGB")
print("source:", img.size)

# ไอคอน PWA (PNG) — ใช้ภาพเต็มสี่เหลี่ยมจัตุรัส
for name, size in [("icon-512.png", 512), ("icon-192.png", 192), ("apple-touch-icon.png", 180), ("favicon-32.png", 32)]:
    out = img.resize((size, size), Image.LANCZOS)
    path = ICONS / name
    out.save(path, "PNG", optimize=True)
    print(f"  {name:24s} {path.stat().st_size / 1024:7.1f} KB")

# โลโก้เล็กในหัวแอป (JPEG น้ำหนักเบา)
logo = img.resize((160, 160), Image.LANCZOS)
logo.save(ICONS / "logo.jpg", "JPEG", quality=86, optimize=True, progressive=True)
print(f"  {'logo.jpg':24s} {(ICONS / 'logo.jpg').stat().st_size / 1024:7.1f} KB")
