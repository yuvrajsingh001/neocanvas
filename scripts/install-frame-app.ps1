param(
    [string]$ApkPath = (Join-Path $PSScriptRoot "..\frame-android\app\build\outputs\apk\debug\app-debug.apk"),
    [switch]$ResetData = $false
)

$ErrorActionPreference = "Stop"
. (Join-Path $PSScriptRoot "adb.ps1")

$serial = Get-AdbDeviceSerial
if (-not $serial) { throw "No ADB device connected." }
if (-not (Test-Path $ApkPath)) { throw "APK not found: $ApkPath" }

$resolvedApk = (Resolve-Path $ApkPath).Path

Write-Host "Pushing APK to device..."
Invoke-Adb -CmdArgs @("-s", $serial, "push", $resolvedApk, "/data/local/tmp/app-debug.apk")

Write-Host "Installing via root pm install..."
Invoke-Adb -CmdArgs @("-s", $serial, "shell", "/system/bin/su", "0", "pm", "install", "-r", "/data/local/tmp/app-debug.apk")

if ($ResetData) {
    Write-Host "Resetting app data to inspect as clean new user..."
    Invoke-Adb -CmdArgs @("-s", $serial, "shell", "/system/bin/su", "0", "pm", "clear", "com.frameapp.kiosk")
}

Write-Host "Granting runtime permissions for Wi-Fi and location..."
Invoke-Adb -CmdArgs @("-s", $serial, "shell", "/system/bin/su", "0", "pm", "grant", "com.frameapp.kiosk", "android.permission.ACCESS_FINE_LOCATION")
Invoke-Adb -CmdArgs @("-s", $serial, "shell", "/system/bin/su", "0", "pm", "grant", "com.frameapp.kiosk", "android.permission.ACCESS_COARSE_LOCATION")

Write-Host "Installed com.frameapp.kiosk"

# Disable the OEM stock app so its splash screen never hijacks boot.
try {
    Invoke-Adb -CmdArgs @("-s", $serial, "shell", "/system/bin/su", "0", "pm", "disable", "net.frameo.frame")
    Write-Host "Muted OEM stock boot splash (previous system app stays available on demand)"
} catch {
    Write-Host "Warning: Could not mute OEM stock app: $_"
}
