#!/usr/bin/env python3
"""Unpack / patch / repack Allwinner Android boot.img for Frame mute."""
from __future__ import annotations

from pathlib import Path

import gzip
import io
import os
import struct
import subprocess
import sys
from pathlib import Path

WORK = Path(os.environ.get("TEMP", "."))
BOOT = WORK / "boot-full.img"
BOOT_OUT = WORK / "boot-patched.img"
RD_DIR = WORK / "rd"
META = WORK / "boot_hdr_meta.txt"

INIT_RC_SNIPPET = (Path(__file__).parent / "init.frame.rc").read_text(encoding="utf-8")
if not INIT_RC_SNIPPET.endswith("\n"):
    INIT_RC_SNIPPET += "\n"

DEFAULT_PROP_LINES = [
    "persist.sys.nobootanimation=0\n",
    "debug.sf.nobootanimation=0\n",
]


def parse_boot(data: bytes):
    if data[:8] != b"ANDROID!":
        raise SystemExit(f"bad magic {data[:8]!r}")
    kernel_size = struct.unpack_from("<I", data, 8)[0]
    ramdisk_size = struct.unpack_from("<I", data, 16)[0]
    second_size = struct.unpack_from("<I", data, 24)[0]
    page_size = struct.unpack_from("<I", data, 36)[0]
    name = data[48:64].split(b"\0", 1)[0]
    cmdline = data[64:576].split(b"\0", 1)[0]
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
        "koff": koff,
        "roff": roff,
        "soff": soff,
        "name": name,
        "cmdline": cmdline,
        "header": data[:page],
        "kernel": data[koff : koff + kernel_size],
        "ramdisk": data[roff : roff + ramdisk_size],
        "second": data[soff : soff + second_size] if second_size else b"",
        "raw": data,
    }


def pad(data: bytes, page: int) -> bytes:
    n = (len(data) + page - 1) // page * page
    return data + b"\x00" * (n - len(data))


def decompress_ramdisk(blob: bytes) -> bytes:
    # gzip
    if blob[:2] == b"\x1f\x8b":
        return gzip.decompress(blob)
    # lz4 frame
    if blob[:4] == b"\x02\x21\x4c\x18" or blob[:4] == b"\x04\"M\x18":
        import lz4.frame

        return lz4.frame.decompress(blob)
    # raw cpio
    if blob.startswith(b"0707") or blob.startswith(b"070701") or blob.startswith(b"070702"):
        return blob
    # try gzip anyway
    try:
        return gzip.decompress(blob)
    except Exception:
        pass
    raise SystemExit("unknown ramdisk compression")


def compress_ramdisk(cpio: bytes) -> bytes:
    buf = io.BytesIO()
    with gzip.GzipFile(fileobj=buf, mode="wb", compresslevel=9, mtime=0) as gz:
        gz.write(cpio)
    return buf.getvalue()


def main() -> None:
    data = BOOT.read_bytes()
    info = parse_boot(data)
    print(
        f"page={info['page']} kernel={info['kernel_size']} "
        f"ramdisk={info['ramdisk_size']} name={info['name']!r}"
    )
    META.write_text(
        f"page={info['page']}\nkernel_size={info['kernel_size']}\n"
        f"ramdisk_size={info['ramdisk_size']}\nroff={info['roff']}\n"
    )
    rd_blob = info["ramdisk"]
    (WORK / "ramdisk.raw.comp").write_bytes(rd_blob)
    cpio = decompress_ramdisk(rd_blob)
    (WORK / "ramdisk.cpio").write_bytes(cpio)

    if RD_DIR.exists():
        import shutil

        shutil.rmtree(RD_DIR)
    RD_DIR.mkdir()
    subprocess.run(["cpio", "-idm"], cwd=RD_DIR, input=cpio, check=True)

    # Patch default.prop
    dp = RD_DIR / "default.prop"
    text = dp.read_text(encoding="latin1") if dp.exists() else ""
    if "debug.sf.nobootanimation" not in text:
        text += "\n" + "".join(DEFAULT_PROP_LINES)
        dp.write_text(text, encoding="latin1")
        print("patched default.prop")
    else:
        print("default.prop already has nobootanimation")

    # Append init snippet into init.rc or create init.frame.rc and import
    init_rc = RD_DIR / "init.rc"
    frame_rc = RD_DIR / "init.frame.rc"
    frame_rc.write_text(INIT_RC_SNIPPET.lstrip() + "\n", encoding="latin1")
    ir = init_rc.read_text(encoding="latin1")
    if "init.frame.rc" not in ir:
        # Android init imports: `import /init.*.rc` sometimes; explicit import is safer
        ir = ir.replace(
            "on early-init\n",
            "import /init.frame.rc\n\non early-init\n",
            1,
        )
        if "init.frame.rc" not in ir:
            ir = "import /init.frame.rc\n" + ir
        init_rc.write_text(ir, encoding="latin1")
        print("imported init.frame.rc")
    else:
        print("init.frame.rc already imported")

    # Repack cpio (newc)
    proc = subprocess.run(
        ["bash", "-lc", "find . | cpio -H newc -o"],
        cwd=RD_DIR,
        capture_output=True,
        check=True,
    )
    new_cpio = proc.stdout
    new_rd = compress_ramdisk(new_cpio)
    print(f"new ramdisk compressed {len(new_rd)} bytes (was {info['ramdisk_size']})")

    page = info["page"]
    hdr = bytearray(info["header"])
    struct.pack_into("<I", hdr, 16, len(new_rd))  # ramdisk_size
    out = bytearray()
    out += pad(bytes(hdr[:page]), page)[:page]
    out += pad(info["kernel"], page)
    out += pad(new_rd, page)
    if info["second_size"]:
        out += pad(info["second"], page)
    # Keep original image size (partition size)
    if len(out) < len(data):
        out += data[len(out) :]
    elif len(out) > len(data):
        raise SystemExit(f"patched boot too large: {len(out)} > {len(data)}")
    BOOT_OUT.write_bytes(out)
    print(f"wrote {BOOT_OUT} ({len(out)} bytes)")


if __name__ == "__main__":
    main()
