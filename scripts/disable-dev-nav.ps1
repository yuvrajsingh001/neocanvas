# Disable Developer Floating Soft Navigation Bar on Frame
$ErrorActionPreference = "Stop"
. (Join-Path $PSScriptRoot "adb.ps1")

$serial = Get-AdbDeviceSerial
if (-not $serial) { throw "No ADB device connected." }

$pkg = "com.frameapp.kiosk"

Write-Host "Stopping FloatingNavService..."
Invoke-Adb -CmdArgs @("-s", $serial, "shell", "am", "stopservice", "-a", "com.frameapp.kiosk.START_FLOATING_NAV")

Write-Host "Done! Soft navigation bar removed."
