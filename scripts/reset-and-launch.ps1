$ErrorActionPreference = "Stop"
. (Join-Path $PSScriptRoot "adb.ps1")

$serial = Get-AdbDeviceSerial
if (-not $serial) { throw "No ADB device connected. Please plug in the frame." }

Write-Host "Resetting com.frameapp.kiosk app data..."
Invoke-Adb -CmdArgs @("-s", $serial, "shell", "/system/bin/su", "0", "pm", "clear", "com.frameapp.kiosk")

Write-Host "Granting runtime permissions..."
Invoke-Adb -CmdArgs @("-s", $serial, "shell", "/system/bin/su", "0", "pm", "grant", "com.frameapp.kiosk", "android.permission.ACCESS_FINE_LOCATION")
Invoke-Adb -CmdArgs @("-s", $serial, "shell", "/system/bin/su", "0", "pm", "grant", "com.frameapp.kiosk", "android.permission.ACCESS_COARSE_LOCATION")

Write-Host "Launching neoCanvas as brand new user..."
Invoke-Adb -CmdArgs @("-s", $serial, "shell", "/system/bin/su", "0", "am", "start", "-n", "com.frameapp.kiosk/.MainActivity")

Write-Host "Done! Landed on fresh Onboarding flow."
