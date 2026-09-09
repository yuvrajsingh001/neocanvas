# Enable Developer Floating Soft Navigation Bar on Frame
$ErrorActionPreference = "Stop"
. (Join-Path $PSScriptRoot "adb.ps1")

$serial = Get-AdbDeviceSerial
if (-not $serial) { throw "No ADB device connected." }

$pkg = "com.frameapp.kiosk"

Write-Host "Granting SYSTEM_ALERT_WINDOW to $pkg..."
Invoke-Adb -CmdArgs @("-s", $serial, "shell", "appops", "set", $pkg, "SYSTEM_ALERT_WINDOW", "allow")

Write-Host "Starting FloatingNavService..."
Invoke-Adb -CmdArgs @("-s", $serial, "shell", "am", "startservice", "-a", "com.frameapp.kiosk.START_FLOATING_NAV")

Write-Host "Done! Soft navigation bar (Back / Home / Recents) is now floating at the bottom of the screen."
