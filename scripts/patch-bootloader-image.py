#!/usr/bin/env python3
"""Patch neoCanvas bootlogo BMP into a pulled bootloader partition image."""

from __future__ import annotations

import struct
import sys
from pathlib import Path

# From investigate-boot-splash.py on device serial a00c2ca887a700000000
BOOTLOGO_OFFSETS = (281088, 3703296)
EXPECTED_BMP_SIZE = 3072054

ROOT = Path(__file__).resolve().parent.parent
DEFAULT_BOOTLOADER = Path.home() / "AppData/Local/Temp/bootloader-full.img"
DEFAULT_LOGO = ROOT / "assets" / "boot" / "bootlogo-neo.bmp"


def bmp_size(path: Path) -> int:
    data = path.read_bytes()
    if data[:2] != b"BM":
        raise ValueError(f"Not a BMP: {path}")
    return struct.unpack_from("<I", data, 2)[0]


def patch_image(bootloader: Path, logo: Path, out: Path) -> None:
    bl = bytearray(bootloader.read_bytes())
    logo_bytes = logo.read_bytes()
    logo_file_size = bmp_size(logo)
    if len(logo_bytes) != EXPECTED_BMP_SIZE or logo_file_size != EXPECTED_BMP_SIZE:
        raise ValueError(f"Logo must be {EXPECTED_BMP_SIZE} bytes, got file={len(logo_bytes)} header={logo_file_size}")

    for offset in BOOTLOGO_OFFSETS:
        end = offset + EXPECTED_BMP_SIZE
        if end > len(bl):
            raise ValueError(f"Offset {offset} + {EXPECTED_BMP_SIZE} exceeds image ({len(bl)} bytes)")
        existing = bl[offset : offset + 2]
        if existing != b"BM":
            raise ValueError(f"No BMP signature at offset {offset}: {existing!r}")
        bl[offset:end] = logo_bytes
        print(f"Patched offset {offset} ({EXPECTED_BMP_SIZE} bytes)")

    out.write_bytes(bl)
    print(f"Wrote {out} ({len(bl)} bytes)")


def main() -> None:
    bootloader = Path(sys.argv[1] if len(sys.argv) > 1 else DEFAULT_BOOTLOADER)
    logo = Path(sys.argv[2] if len(sys.argv) > 2 else DEFAULT_LOGO)
    out = Path(sys.argv[3] if len(sys.argv) > 3 else ROOT / "assets" / "boot" / "bootloader-neo.img")

    if not bootloader.exists():
        raise SystemExit(f"Missing bootloader image: {bootloader}")
    if not logo.exists():
        raise SystemExit(f"Missing logo BMP: {logo} — run make-bootlogo-bmp.py first")

    patch_image(bootloader, logo, out)


if __name__ == "__main__":
    main()
