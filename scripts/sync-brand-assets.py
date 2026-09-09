#!/usr/bin/env python3
"""Sync neoCanvas brand mark into mobile + frame light-theme splash/icons."""

from __future__ import annotations

import shutil
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
LIGHT_BG = (240, 236, 227, 255)  # #F0ECE3
LIGHT_BG_RGB = (240, 236, 227)

SRC_CANDIDATES = (
    ROOT / "assets" / "brand" / "neocanvas-app-icon.png",
    Path(r"C:\Users\yuvi1\.cursor\projects\c-Users-yuvi1-Desktop-Frame-App\assets\neocanvas-app-icon.png"),
)
FG_CANDIDATES = (
    ROOT / "assets" / "brand" / "neocanvas-adaptive-fg.png",
    Path(r"C:\Users\yuvi1\.cursor\projects\c-Users-yuvi1-Desktop-Frame-App\assets\neocanvas-adaptive-fg.png"),
)


def first_existing(paths: tuple[Path, ...]) -> Path:
    for p in paths:
        if p.exists():
            return p
    raise SystemExit("Brand icon not found. Place neocanvas-app-icon.png under assets/brand/")


def composite_on_bg(src: Image.Image, size: int, bg: tuple[int, int, int, int]) -> Image.Image:
    canvas = Image.new("RGBA", (size, size), bg)
    mark = src.resize((size, size), Image.Resampling.LANCZOS)
    canvas.paste(mark, (0, 0), mark)
    return canvas


def main() -> None:
    src_path = first_existing(SRC_CANDIDATES)
    brand_dir = ROOT / "assets" / "brand"
    brand_dir.mkdir(parents=True, exist_ok=True)
    dest_icon = brand_dir / "neocanvas-app-icon.png"
    if src_path.resolve() != dest_icon.resolve():
        shutil.copy2(src_path, dest_icon)

    fg_src = None
    for p in FG_CANDIDATES:
        if p.exists():
            fg_path = brand_dir / "neocanvas-adaptive-fg.png"
            if p.resolve() != fg_path.resolve():
                shutil.copy2(p, fg_path)
            fg_src = Image.open(fg_path).convert("RGBA")
            break

    icon = Image.open(dest_icon).convert("RGBA")

    # --- Mobile Expo assets (light) ---
    mobile_assets = ROOT / "mobile" / "assets"
    mobile_assets.mkdir(parents=True, exist_ok=True)

    icon_1024 = composite_on_bg(icon, 1024, LIGHT_BG).convert("RGB")
    icon_1024.save(mobile_assets / "icon.png", "PNG", optimize=True)

    fg = fg_src if fg_src is not None else icon
    adaptive = Image.new("RGBA", (1024, 1024), (0, 0, 0, 0))
    mark = fg.resize((680, 680), Image.Resampling.LANCZOS)
    ox = (1024 - 680) // 2
    oy = (1024 - 680) // 2
    adaptive.paste(mark, (ox, oy), mark)
    adaptive.save(mobile_assets / "adaptive-icon.png", "PNG", optimize=True)

    splash = Image.new("RGBA", (1284, 1284), LIGHT_BG)
    logo = icon.resize((488, 488), Image.Resampling.LANCZOS)
    sx = (1284 - 488) // 2
    sy = (1284 - 488) // 2
    splash.paste(logo, (sx, sy), logo)
    splash.convert("RGB").save(mobile_assets / "splash.png", "PNG", optimize=True)

    # --- Frame Android launcher + window splash ---
    res = ROOT / "frame-android" / "app" / "src" / "main" / "res"
    drawable = res / "drawable"
    drawable.mkdir(parents=True, exist_ok=True)

    # Full launcher icon on light bg
    launcher = composite_on_bg(icon, 512, LIGHT_BG).convert("RGB")
    launcher.save(drawable / "ic_launcher.png", "PNG", optimize=True)

    # Foreground mark for adaptive / legacy reference
    fg_512 = Image.new("RGBA", (512, 512), (0, 0, 0, 0))
    m = (fg_src if fg_src is not None else icon).resize((360, 360), Image.Resampling.LANCZOS)
    fg_512.paste(m, ((512 - 360) // 2, (512 - 360) // 2), m)
    fg_512.save(drawable / "ic_launcher_foreground_bitmap.png", "PNG", optimize=True)

    # App splash bitmap (windowBackground layer)
    splash_frame = Image.new("RGB", (1280, 800), LIGHT_BG_RGB)
    mark_s = icon.resize((220, 220), Image.Resampling.LANCZOS)
    splash_frame.paste(mark_s, ((1280 - 220) // 2, (800 - 220) // 2 - 20), mark_s)
    splash_frame.save(drawable / "splash_brand.png", "PNG", optimize=True)

    # Density mipmaps
    for density, size in (("mdpi", 48), ("hdpi", 72), ("xhdpi", 96), ("xxhdpi", 144), ("xxxhdpi", 192)):
        d = res / f"mipmap-{density}"
        d.mkdir(parents=True, exist_ok=True)
        composite_on_bg(icon, size, LIGHT_BG).convert("RGB").save(d / "ic_launcher.png", "PNG", optimize=True)
        composite_on_bg(icon, size, LIGHT_BG).convert("RGB").save(d / "ic_launcher_round.png", "PNG", optimize=True)

    for name in (
        "mobile/assets/icon.png",
        "mobile/assets/adaptive-icon.png",
        "mobile/assets/splash.png",
        "frame-android/app/src/main/res/drawable/ic_launcher.png",
        "frame-android/app/src/main/res/drawable/splash_brand.png",
    ):
        p = ROOT / name
        im = Image.open(p)
        print(f"{name}: {im.size} {im.mode} {p.stat().st_size} bytes")


if __name__ == "__main__":
    main()
