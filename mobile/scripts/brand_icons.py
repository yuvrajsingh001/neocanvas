from PIL import Image
from pathlib import Path

# Prefer workspace brand; fall back to Cursor project assets.
candidates = [
    Path(__file__).resolve().parents[2] / "assets" / "brand" / "neocanvas-app-icon.png",
    Path(r"C:\Users\yuvi1\.cursor\projects\c-Users-yuvi1-Desktop-Frame-App\assets\neocanvas-app-icon.png"),
]
fg_candidates = [
    Path(__file__).resolve().parents[2] / "assets" / "brand" / "neocanvas-adaptive-fg.png",
    Path(r"C:\Users\yuvi1\.cursor\projects\c-Users-yuvi1-Desktop-Frame-App\assets\neocanvas-adaptive-fg.png"),
]

src = next(p for p in candidates if p.exists())
out = Path(__file__).resolve().parents[1] / "assets"
out.mkdir(parents=True, exist_ok=True)

BG = (240, 236, 227, 255)  # #F0ECE3 light museum

icon = Image.open(src).convert("RGBA")

# Full app icon 1024 on light brand background
canvas = Image.new("RGBA", (1024, 1024), BG)
mark = icon.resize((1024, 1024), Image.Resampling.LANCZOS)
canvas.paste(mark, (0, 0), mark)
canvas.convert("RGB").save(out / "icon.png", "PNG", optimize=True)

# Adaptive foreground on transparent, safe-zone inset
fg_src = next((p for p in fg_candidates if p.exists()), None)
try:
    fg = Image.open(fg_src).convert("RGBA") if fg_src else icon
except OSError:
    fg = icon
fg_1024 = Image.new("RGBA", (1024, 1024), (0, 0, 0, 0))
mark = fg.resize((680, 680), Image.Resampling.LANCZOS)
ox = (1024 - 680) // 2
oy = (1024 - 680) // 2
fg_1024.paste(mark, (ox, oy), mark)
fg_1024.save(out / "adaptive-icon.png", "PNG", optimize=True)

# Splash: logo centered on light brand background
splash = Image.new("RGBA", (1284, 1284), BG)
logo = icon.resize((488, 488), Image.Resampling.LANCZOS)
sx = (1284 - 488) // 2
sy = (1284 - 488) // 2
splash.paste(logo, (sx, sy), logo)
splash.convert("RGB").save(out / "splash.png", "PNG", optimize=True)

for name in ("icon.png", "adaptive-icon.png", "splash.png"):
    p = out / name
    im = Image.open(p)
    print(f"{name}: {im.size} {im.mode} {p.stat().st_size} bytes")
