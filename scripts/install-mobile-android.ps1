param(
    [switch]$SkipBuild,
    [switch]$StartMetro
)

$ErrorActionPreference = "Stop"
. (Join-Path $PSScriptRoot "adb.ps1")

$root = Resolve-Path (Join-Path $PSScriptRoot "..")
$mobile = Join-Path $root "mobile"
$android = Join-Path $mobile "android"
$apk = Join-Path $android "app\build\outputs\apk\debug\app-debug.apk"
$pkg = "com.frameapp.companion"
$activity = "$pkg/.MainActivity"

$serial = Get-AdbDeviceSerial
if (-not $serial) {
    throw @"
No Android phone detected via ADB.

1. Plug in phone with USB data (not charge-only)
2. Enable Developer options + USB debugging
3. Accept the 'Allow USB debugging?' prompt on the phone
4. Run: adb devices
"@
}

Write-Host "=== Install neoCanvas companion on $serial ==="

if (-not $SkipBuild -or -not (Test-Path $apk)) {
    Write-Host "Building debug APK (first build can take ~10 min)..."
    Push-Location $android
    $env:JAVA_HOME = "C:\Program Files\Android\Android Studio\jbr"
    $env:ANDROID_SERIAL = $serial
    .\gradlew :app:assembleDebug
    Pop-Location
}

if (-not (Test-Path $apk)) { throw "Missing $apk" }

Invoke-Adb -CmdArgs @("-s", $serial, "install", "-r", "-d", $apk)
# Debug builds load JS from Metro on the PC; USB reverse maps phone localhost:8081 -> PC.
Invoke-Adb -CmdArgs @("-s", $serial, "reverse", "tcp:8081", "tcp:8081")
Invoke-Adb -CmdArgs @("-s", $serial, "shell", "am", "start", "-n", $activity)

Write-Host "Installed $pkg"
Write-Host "Make sure phone and frame/backend are on the same Wi-Fi (apiBaseUrl in mobile/app.json)."

if ($StartMetro) {
    Write-Host "Starting Metro bundler..."
    Push-Location $mobile
    npx expo start
    Pop-Location
} else {
    Write-Host "Metro must be running for the debug app to load:"
    Write-Host "  cd mobile"
    Write-Host "  npx expo start"
    Write-Host "USB dev (already set): adb -s $serial reverse tcp:8081 tcp:8081"
}
