from pathlib import Path
import re
import subprocess
import tempfile

adb = Path.home() / "AppData/Local/Android/Sdk/platform-tools/adb.exe"
raw = subprocess.check_output(
    [str(adb), "shell", "run-as", "com.frameapp.kiosk", "cat", "shared_prefs/frame_prefs.xml"],
    text=True,
    errors="ignore",
).strip()
# strip BOM if present
if raw.startswith("\ufeff"):
    raw = raw.lstrip("\ufeff")
if "weather_city" not in raw:
    raw = raw.replace("</map>", '    <string name="weather_city">Sydney</string>\n</map>')
else:
    raw = re.sub(
        r'<string name="weather_city">[^<]*</string>',
        '<string name="weather_city">Sydney</string>',
        raw,
    )
# ensure onboarding stays done
if "onboarding_done" not in raw:
    raw = raw.replace("</map>", '    <boolean name="onboarding_done" value="true" />\n</map>')

p = Path(tempfile.gettempdir()) / "frame_prefs.xml"
p.write_bytes(raw.encode("utf-8"))  # no BOM
print(p.read_text(encoding="utf-8"))
subprocess.check_call([str(adb), "push", str(p), "/data/local/tmp/frame_prefs.xml"])
# copy via run-as using dd from world-readable tmp
subprocess.check_call(
    [
        str(adb),
        "shell",
        "run-as",
        "com.frameapp.kiosk",
        "sh",
        "-c",
        "cat /data/local/tmp/frame_prefs.xml > shared_prefs/frame_prefs.xml",
    ]
)
print("ok")
