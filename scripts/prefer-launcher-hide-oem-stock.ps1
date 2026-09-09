# Prefer Smart Launcher (or stock) on boot; stop OEM stock splash.
# OEM package stays installed but is "hidden" for this user (reversible).
$ErrorActionPreference = "Stop"
. (Join-Path $PSScriptRoot "adb.ps1")

$serial = Get-AdbDeviceSerial
if (-not $serial) { throw "No ADB device connected." }

$oemStock = "net.frameo.frame"
$sl5 = "ginlemon.flowerfree/ginlemon.flower.HomeScreen"
$stock = "com.android.launcher/com.android.launcher2.Launcher"

Write-Host "Hiding OEM stock app for user 0 (keeps APK; blocks boot splash / HOME)"
Invoke-Adb -CmdArgs @("-s", $serial, "shell", "pm", "hide", $oemStock)
Invoke-Adb -CmdArgs @("-s", $serial, "shell", "am", "force-stop", $oemStock)

Write-Host "Opening HOME chooser — pick Smart Launcher -> Always (if asked)"
Invoke-Adb -CmdArgs @("-s", $serial, "shell", "am", "start", "-a", "android.intent.action.MAIN", "-c", "android.intent.category.HOME")

Write-Host ""
Write-Host "Preferred HOME now:"
Invoke-Adb -CmdArgs @("-s", $serial, "shell", "dumpsys", "package") | Select-String -Pattern "Preferred Activities|flowerfree|net\.frameo\.frame|launcher2|mAlways" -Context 0,2 | Select-Object -First 30

Write-Host ""
Write-Host "To use OEM stock app again later:"
Write-Host "  adb shell pm unhide $oemStock"
Write-Host "  adb shell monkey -p $oemStock -c android.intent.category.LAUNCHER 1"
Write-Host ""
Write-Host "Stock Android launcher component (if you prefer that over SL5):"
Write-Host "  adb shell am start -n $stock"
