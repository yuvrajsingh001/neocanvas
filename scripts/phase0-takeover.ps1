param(
    [switch]$DisableOemStock,
    [switch]$SkipReboot,
    [string]$ApkPath = ""
)

$ErrorActionPreference = "Stop"
. (Join-Path $PSScriptRoot "adb.ps1")

$root = Resolve-Path (Join-Path $PSScriptRoot "..")
if (-not $ApkPath) {
    $ApkPath = Join-Path $root "frame-android\app\build\outputs\apk\debug\app-debug.apk"
}

$serial = Get-AdbDeviceSerial
if (-not $serial) {
    throw "No ADB device. Enable OEM Beta ADB and connect a data USB cable."
}

Write-Host "=== Phase 0 takeover on $serial ==="
Write-Host "OEM stock app stays installed (backup). We only set our app as default HOME / boot launcher."
Write-Host "Pass -DisableOemStock only if you intentionally want to disable net.frameo.frame."

Write-Host "Opening Android Settings Wi-Fi (system Wi-Fi). Connect/confirm network here if needed."
Invoke-Adb -CmdArgs @("-s", $serial, "shell", "am", "start", "-a", "android.settings.WIFI_SETTINGS") | Out-Null
Start-Sleep -Seconds 2

if (-not (Test-Path $ApkPath)) {
    Write-Host "APK missing at $ApkPath - building debug APK..."
    Push-Location (Join-Path $root "frame-android")
    try {
        $env:JAVA_HOME = "C:\Program Files\Android\Android Studio\jbr"
        if (Test-Path ".\gradlew.bat") {
            .\gradlew.bat assembleDebug --quiet
        } else {
            throw "frame-android/gradlew.bat not found."
        }
    } finally {
        Pop-Location
    }
    if (-not (Test-Path $ApkPath)) {
        throw "Build did not produce $ApkPath"
    }
}

Write-Host "Installing $ApkPath"
Invoke-Adb -CmdArgs @("-s", $serial, "install", "-r", (Resolve-Path $ApkPath).Path)

Write-Host "Starting kiosk MainActivity"
Invoke-Adb -CmdArgs @("-s", $serial, "shell", "am", "start", "-n", "com.frameapp.kiosk/.MainActivity")

Write-Host "Setting our app as HOME (default launcher on power-on / Home)"
Invoke-Adb -CmdArgs @("-s", $serial, "shell", "cmd", "package", "set-home-activity", "com.frameapp.kiosk/.MainActivity") 2>$null
Invoke-Adb -CmdArgs @("-s", $serial, "shell", "cmd", "role", "add-role-holder", "android.app.role.HOME", "com.frameapp.kiosk") 2>$null

if ($DisableOemStock) {
    Write-Host "Disabling OEM stock package net.frameo.frame (-DisableOemStock)"
    $disableOut = Invoke-Adb -CmdArgs @("-s", $serial, "shell", "pm", "disable-user", "--user", "0", "net.frameo.frame") 2>&1 | Out-String
    Write-Host $disableOut
} else {
    Write-Host "OEM stock app left enabled as backup. To open it later:"
    Write-Host "  adb shell monkey -p net.frameo.frame -c android.intent.category.LAUNCHER 1"
}

if (-not $SkipReboot) {
    Write-Host "Rebooting to verify default app..."
    Invoke-Adb -CmdArgs @("-s", $serial, "reboot")
    Write-Host "Waiting for device..."
    Invoke-Adb -CmdArgs @("wait-for-device")
    Start-Sleep -Seconds 25
    $fg = Invoke-Adb -CmdArgs @("-s", $serial, "shell", "dumpsys", "window") 2>$null | Select-String -Pattern "mCurrentFocus|mFocusedApp" | Select-Object -First 3
    Write-Host "Foreground after reboot:"
    Write-Host ($fg | Out-String)
    $home = Invoke-Adb -CmdArgs @("-s", $serial, "shell", "cmd", "package", "resolve-activity", "--brief", "android.intent.action.MAIN", "-c", "android.intent.category.HOME") 2>$null
    Write-Host "HOME resolver:"
    Write-Host ($home | Out-String)
} else {
    Write-Host "Skipped reboot (-SkipReboot)"
}

Write-Host "Done. OEM stock package was not removed. Re-run scripts/phase0-probe.ps1 to refresh HARDWARE_REPORT.md"
