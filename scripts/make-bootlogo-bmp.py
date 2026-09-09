#!/usr/bin/env python3
"""Build 800x1280 bootlogo.bmp for Allwinner bootloader partition (early splash)."""

from __future__ import annotations

from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

# Bootloader stores portrait framebuffer (800 wide); panel is 1280x800 landscape.
W, H = 800, 1280
EXPECTED_SIZE = 3072054

# mobile/lib/theme.ts lightColors
BG = (240, 236, 227)  # #F0ECE3
GOLD = (196, 162, 101)  # #C4A265

ROOT = Path(__file__).resolve().parent.parent
FONT_DIR = ROOT / "frame-android" / "app" / "src" / "main" / "res" / "font"
OUT = ROOT / "assets" / "boot" / "bootlogo-neo.bmp"
BRAND_CANDIDATES = (
    ROOT / "assets" / "brand" / "neocanvas-app-icon.png",
    Path(r"C:\Users\yuvi1\.cursor\projects\c-Users-yuvi1-Desktop-Frame-App\assets\neocanvas-app-icon.png"),
    ROOT / "mobile" / "assets" / "icon.png",
)


def load_font() -> ImageFont.ImageFont:
    for name, size in (
        ("borel_regular.ttf", 52),
        ("space_grotesk_semibold.ttf", 48),
        ("space_grotesk_medium.ttf", 48),
    ):
        path = FONT_DIR / name
        if path.exists():
            return ImageFont.truetype(str(path), size)
    for path in (r"C:\Windows\Fonts\segoeui.ttf", r"C:\Windows\Fonts\arial.ttf"):
        if Path(path).exists():
            return ImageFont.truetype(path, 48)
    return ImageFont.load_default()


def load_brand_mark() -> Image.Image | None:
    for path in BRAND_CANDIDATES:
        if path.exists():
            return Image.open(path).convert("RGBA")
    return None


def make_bootlogo() -> Image.Image:
    img = Image.new("RGB", (W, H), BG)
    draw = ImageDraw.Draw(img)
    font = load_font()
    mark = load_brand_mark()

    cy = H // 2
    if mark is not None:
        size = 220
        m = mark.resize((size, size), Image.Resampling.LANCZOS)
        mx = (W - size) // 2
        my = cy - size // 2 - 48
        img.paste(m, (mx, my), m)
        title_y = my + size + 28
    else:
        title_y = cy - 24

    title = "neoCanvas"
    bbox = draw.textbbox((0, 0), title, font=font)
    tw, th = bbox[2] - bbox[0], bbox[3] - bbox[1]
    draw.text(((W - tw) // 2, title_y), title, font=font, fill=GOLD)
    return img


def main() -> None:
    OUT.parent.mkdir(parents=True, exist_ok=True)
    img = make_bootlogo()
    img.save(OUT, "BMP")
    size = OUT.stat().st_size
    if size != EXPECTED_SIZE:
        raise SystemExit(f"Unexpected BMP size {size}, expected {EXPECTED_SIZE}")
    preview = OUT.with_suffix(".png")
    img.save(preview)
    print(f"Wrote {OUT} ({size} bytes)")
    print(f"Preview {preview}")


if __name__ == "__main__":
    main()
