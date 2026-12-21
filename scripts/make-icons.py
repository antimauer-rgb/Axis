#!/usr/bin/env python3
"""Generuje komplet ikon Axis z public/logo.svg oraz przygotowuje tło z załącznika."""
import io, json, os
import cairosvg
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SVG = open(os.path.join(ROOT, "public/logo.svg"), encoding="utf-8").read()
# wersja pełnokadrowa: iOS maskuje rogi samodzielnie, a ikona nie może mieć kanału alfa
SVG_FULL = SVG.replace('rx="232"', 'rx="0"').replace('rx="229"', 'rx="0"')


def render(svg: str, size: int) -> Image.Image:
    data = cairosvg.svg2png(bytestring=svg.encode(), output_width=size, output_height=size)
    return Image.open(io.BytesIO(data)).convert("RGBA")


def out(rel: str) -> str:
    p = os.path.join(ROOT, rel)
    os.makedirs(os.path.dirname(p), exist_ok=True)
    return p


base = render(SVG, 1024)
render(SVG, 2048).save(out("public/logo-2048.png"))
render(SVG, 2048).save(out("site/assets/logo-2048.png"))

# ---------- Tauri desktop (Windows .ico, macOS .icns, PNG) ----------
for name, s in [("32x32.png", 32), ("128x128.png", 128), ("128x128@2x.png", 256), ("icon.png", 512)]:
    base.resize((s, s), Image.LANCZOS).save(out(f"src-tauri/icons/{name}"))
base.save(out("src-tauri/icons/app-icon.png"))
base.save(out("src-tauri/icons/icon.ico"), format="ICO",
          sizes=[(16, 16), (24, 24), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)])
base.save(out("src-tauri/icons/icon.icns"), format="ICNS")
base.resize((64, 64), Image.LANCZOS).save(out("src-tauri/icons/tray.png"))

# ---------- iOS AppIcon set ----------
full = render(SVG_FULL, 1024)
flat = Image.new("RGB", full.size, (95, 73, 214))
flat.paste(full, mask=full.split()[3])
specs = [  # (pt, scale, idiom)
    (20, 1, "ipad"), (20, 2, "iphone"), (20, 2, "ipad"), (20, 3, "iphone"),
    (29, 1, "ipad"), (29, 2, "iphone"), (29, 2, "ipad"), (29, 3, "iphone"),
    (40, 1, "ipad"), (40, 2, "iphone"), (40, 2, "ipad"), (40, 3, "iphone"),
    (60, 2, "iphone"), (60, 3, "iphone"),
    (76, 1, "ipad"), (76, 2, "ipad"), (83.5, 2, "ipad"),
    (1024, 1, "ios-marketing"),
]
images, written = [], set()
for pt, sc, idiom in specs:
    t = "%g" % pt
    px = int(round(pt * sc))
    name = f"AppIcon-{t}x{t}@{sc}x.png"
    if idiom == "ipad" and sc == 2 and pt in (20, 29, 40):
        name = f"AppIcon-{t}x{t}@{sc}x-1.png"
    if idiom == "ios-marketing":
        name = "AppIcon-512@2x.png"
    if name not in written:
        flat.resize((px, px), Image.LANCZOS).save(out(f"src-tauri/icons/ios/{name}"))
        written.add(name)
    images.append({"filename": name, "idiom": idiom, "scale": f"{sc}x", "size": f"{t}x{t}"})
with open(out("src-tauri/icons/ios/Contents.json"), "w") as f:
    json.dump({"images": images, "info": {"author": "xcode", "version": 1}}, f, indent=2)

# ---------- Web: favicon / PWA ----------
for rel_root in ("public", "site/assets"):
    base.resize((32, 32), Image.LANCZOS).save(out(f"{rel_root}/favicon-32.png"))
    base.resize((16, 16), Image.LANCZOS).save(out(f"{rel_root}/favicon-16.png"))
    base.save(out(f"{rel_root}/favicon.ico"), format="ICO", sizes=[(16, 16), (32, 32), (48, 48)])
    flat.resize((180, 180), Image.LANCZOS).save(out(f"{rel_root}/apple-touch-icon.png"))
    base.resize((192, 192), Image.LANCZOS).save(out(f"{rel_root}/icon-192.png"))
    base.resize((512, 512), Image.LANCZOS).save(out(f"{rel_root}/icon-512.png"))
    base.resize((512, 512), Image.LANCZOS).save(out(f"{rel_root}/logo-512.png"))
manifest = {
    "name": "Axis", "short_name": "Axis", "start_url": "/", "display": "standalone",
    "background_color": "#120a24", "theme_color": "#7a63f0",
    "icons": [{"src": "icon-192.png", "sizes": "192x192", "type": "image/png"},
              {"src": "icon-512.png", "sizes": "512x512", "type": "image/png", "purpose": "any maskable"}],
}
for rel_root in ("public", "site"):
    with open(out(f"{rel_root}/manifest.webmanifest"), "w") as f:
        json.dump(manifest, f, indent=2)

# ---------- Tło z załącznika 1 ----------
bg_src = "/mnt/user-data/uploads/9b6897de-image.png"
if os.path.exists(bg_src):
    bg = Image.open(bg_src).convert("RGB")
    bg.save(out("public/bg.jpg"), quality=88, optimize=True)
    bg.save(out("site/assets/bg.jpg"), quality=88, optimize=True)
print("OK ikony + tło")
