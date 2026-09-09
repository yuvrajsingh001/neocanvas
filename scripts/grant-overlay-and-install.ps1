# Install kiosk APK (no soft-nav overlay / overscan)
$ErrorActionPreference = "Stop"
. (Join-Path $PSScriptRoot "adb.ps1")

$serial = Get-AdbDeviceSerial
if (-not $serial) { throw "No ADB device connected." }

& (Join-Path $PSScriptRoot "install-frame-app.ps1")

$pkg = "com.frameapp.kiosk"

Write-Host "Disabling soft nav accessibility + clearing overscan margins"
Invoke-Adb -CmdArgs @("-s", $serial, "shell", "settings", "delete", "secure", "enabled_accessibility_services") 2>$null
Invoke-Adb -CmdArgs @("-s", $serial, "shell", "settings", "put", "secure", "accessibility_enabled", "0")
Invoke-Adb -CmdArgs @("-s", $serial, "shell", "wm", "overscan", "reset")
Invoke-Adb -CmdArgs @("-s", $serial, "shell", "am", "force-stop", $pkg)

Write-Host "Done. Soft nav overlay and bottom margins cleared."
