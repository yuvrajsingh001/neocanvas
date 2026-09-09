#!/usr/bin/env python3
"""Inspect Allwinner boot.img / bootloader for early splash assets."""

from __future__ import annotations

import gzip
import io
import struct
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "docs" / "adb" / "boot-investigation"
BOOT_IMG = Path(sys.argv[1] if len(sys.argv) > 1 else Path.home() / "AppData/Local/Temp/boot-full.img")
BOOTLOADER_IMG = Path(sys.argv[2] if len(sys.argv) > 2 else Path.home() / "AppData/Local/Temp/bootloader-full.img")


def parse_boot(data: bytes) -> dict:
    if data[:8] != b"ANDROID!":
        raise SystemExit(f"Not Android boot image: magic={data[:8]!r}")
    kernel_size = struct.unpack_from("<I", data, 8)[0]
    ramdisk_size = struct.unpack_from("<I", data, 16)[0]
    second_size = struct.unpack_from("<I", data, 24)[0]
    page_size = struct.unpack_from("<I", data, 36)[0]
    name = data[48:64].split(b"\0", 1)[0]
    page = page_size
    koff = page
    kpages = (kernel_size + page - 1) // page
    roff = koff + kpages * page
    rpages = (ramdisk_size + page - 1) // page
    soff = roff + rpages * page
    return {
        "page": page,
        "kernel_size": kernel_size,
        "ramdisk_size": ramdisk_size,
        "second_size": second_size,
        "name": name,
        "koff": koff,
        "roff": roff,
        "soff": soff,
        "kernel": data[koff : koff + kernel_size],
        "ramdisk": data[roff : roff + ramdisk_size],
        "second": data[soff : soff + second_size] if second_size else b"",
    }


def decompress_ramdisk(blob: bytes) -> bytes:
    if blob[:2] == b"\x1f\x8b":
        return gzip.decompress(blob)
    if blob.startswith(b"070701") or blob.startswith(b"070702"):
        return blob
    return gzip.decompress(blob)


def iter_cpio_newc(data: bytes):
    pos = 0
    while pos + 110 <= len(data):
        hdr = data[pos : pos + 110]
        if not hdr.startswith(b"070701") and not hdr.startswith(b"070702"):
            break
        namesize = int(hdr[94:100], 16)
        filesize = int(hdr[100:106], 16)
        name = data[pos + 110 : pos + 110 + namesize - 1].decode("latin1", errors="replace")
        body_start = pos + 110 + namesize
        body_start = (body_start + 3) & ~3
        body = data[body_start : body_start + filesize]
        yield name, body
        pos = body_start + filesize
        pos = (pos + 3) & ~3
        if name == "TRAILER!!!":
            break


def find_bmp_regions(blob: bytes, label: str) -> list[dict]:
    hits = []
    i = 0
    while True:
        idx = blob.find(b"BM", i)
        if idx < 0:
            break
        if idx + 26 <= len(blob):
            try:
                size = struct.unpack_from("<I", blob, idx + 2)[0]
                w = struct.unpack_from("<i", blob, idx + 18)[0]
                h = struct.unpack_from("<i", blob, idx + 22)[0]
                bpp = struct.unpack_from("<H", blob, idx + 28)[0]
                if 0 < size <= len(blob) - idx and 1 <= w <= 4096 and 1 <= abs(h) <= 4096 and bpp in (1, 4, 8, 16, 24, 32):
                    hits.append({"label": label, "offset": idx, "size": size, "w": w, "h": h, "bpp": bpp})
            except Exception:
                pass
        i = idx + 1
    return hits


def scan_strings(blob: bytes, needles: list[str]) -> list[str]:
    low = blob.lower()
    found = []
    for n in needles:
        nlow = n.lower()
        start = 0
        while True:
            idx = low.find(nlow.encode(), start)
            if idx < 0:
                break
            ctx = blob[max(0, idx - 40) : idx + 80]
            found.append(f"{n} @ {idx}: {ctx!r}")
            start = idx + 1
    return found


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    needles = ["frameo", "bootlogo", "logo", "bootanimation", "disp", "lcd", "114119", "manufacturertest"]

    if BOOT_IMG.exists():
        data = BOOT_IMG.read_bytes()
        info = parse_boot(data)
        print(f"boot.img: page={info['page']} kernel={info['kernel_size']} ramdisk={info['ramdisk_size']} second={info['second_size']}")
        (OUT / "boot-header.txt").write_text(
            f"name={info['name']!r}\n"
            f"koff={info['koff']} roff={info['roff']} soff={info['soff']}\n",
            encoding="utf-8",
        )

        for region_name, blob in [("kernel", info["kernel"]), ("ramdisk_comp", info["ramdisk"]), ("second", info["second"]), ("full", data)]:
            hits = find_bmp_regions(blob, region_name)
            if hits:
                print(f"BMP in {region_name}: {len(hits)} candidate(s)")
                for h in hits[:10]:
                    print(f"  offset={h['offset']} size={h['size']} {h['w']}x{h['h']} bpp={h['bpp']}")
                    out_bmp = OUT / f"{region_name}_bmp_{h['offset']}.bmp"
                    out_bmp.write_bytes(blob[h["offset"] : h["offset"] + h["size"]])

        try:
            cpio = decompress_ramdisk(info["ramdisk"])
            (OUT / "ramdisk.cpio").write_bytes(cpio)
            print(f"ramdisk decompressed: {len(cpio)} bytes")
            logo_files = []
            for name, body in iter_cpio_newc(cpio):
                low = name.lower()
                if any(x in low for x in ("logo", "boot", "bmp", "frameo", "disp", "lcd", "init")):
                    logo_files.append((name, len(body)))
                    safe = name.replace("/", "_").strip("_") or "root"
                    p = OUT / "ramdisk" / safe
                    p.parent.mkdir(parents=True, exist_ok=True)
                    if body and name != "TRAILER!!!":
                        p.write_bytes(body)
            (OUT / "ramdisk-interesting.txt").write_text(
                "\n".join(f"{n} ({sz} bytes)" for n, sz in sorted(logo_files)),
                encoding="utf-8",
            )
            print("interesting ramdisk files:")
            for line in sorted(logo_files)[:40]:
                print(f"  {line[0]} ({line[1]} bytes)")
        except Exception as e:
            print(f"ramdisk decompress failed: {e}")

        strings = scan_strings(data, needles)
        (OUT / "boot-strings.txt").write_text("\n".join(strings[:200]), encoding="utf-8")
        if strings:
            print("string hits in boot.img (first 15):")
            for s in strings[:15]:
                print(f"  {s[:120]}")

    if BOOTLOADER_IMG.exists():
        bl = BOOTLOADER_IMG.read_bytes()
        print(f"bootloader partition: {len(bl)} bytes")
        hits = find_bmp_regions(bl, "bootloader")
        if hits:
            print(f"BMP in bootloader: {len(hits)}")
            for h in hits[:10]:
                print(f"  offset={h['offset']} size={h['size']} {h['w']}x{h['h']} bpp={h['bpp']}")
                out_bmp = OUT / f"bootloader_bmp_{h['offset']}.bmp"
                out_bmp.write_bytes(bl[h["offset"] : h["offset"] + h["size"]])
        strings = scan_strings(bl, needles)
        (OUT / "bootloader-strings.txt").write_text("\n".join(strings[:200]), encoding="utf-8")
        if strings:
            print("string hits in bootloader (first 15):")
            for s in strings[:15]:
                print(f"  {s[:120]}")

    print(f"Artifacts written to {OUT}")


if __name__ == "__main__":
    main()
