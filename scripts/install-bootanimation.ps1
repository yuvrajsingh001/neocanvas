param(
    [switch]$SkipBuild,
    [switch]$SkipReboot,
    [switch]$ReplaceSystem
)

$ErrorActionPreference = "Stop"
. (Join-Path $PSScriptRoot "adb.ps1")

$root = Resolve-Path (Join-Path $PSScriptRoot "..")
$serial = Get-AdbDeviceSerial
if (-not $serial) { throw "No ADB device connected." }

function Su0([string[]]$CmdArgs) {
    $line = "su 0 " + ($CmdArgs -join " ")
    Write-Host "  $line"
    $all = @("-s", $serial, "shell", "/system/bin/su", "0") + $CmdArgs
    Invoke-Adb -CmdArgs $all
}

function Su0Text([string[]]$CmdArgs) {
    $all = @("-s", $serial, "shell", "/system/bin/su", "0") + $CmdArgs
    return (Invoke-Adb -CmdArgs $all | Out-String).Trim()
}

$who = Su0Text @("id")
if ($who -notmatch "uid=0") { throw "Root required (eng build su 0). Got: $who" }

$zip = Join-Path $root "assets\boot\bootanimation.zip"
$make = Join-Path $PSScriptRoot "make-bootanimation.py"
$muteSh = Join-Path $PSScriptRoot "frame-mute.sh"
$watchdogSh = Join-Path $PSScriptRoot "boot-watchdog.sh"
$initRc = Join-Path $PSScriptRoot "init.frame.rc"

if (-not $SkipBuild) {
    Write-Host "Building neoCanvas bootanimation..."
    python $make
}
if (-not (Test-Path $zip)) { throw "Missing $zip - run make-bootanimation.py first." }

Write-Host "=== Install neoCanvas boot animation on $serial ==="

Invoke-Adb -CmdArgs @("-s", $serial, "push", $zip, "/data/local/tmp/bootanimation.zip")
Invoke-Adb -CmdArgs @("-s", $serial, "push", $muteSh, "/data/local/tmp/frame-mute.sh")
Invoke-Adb -CmdArgs @("-s", $serial, "push", $watchdogSh, "/data/local/tmp/boot-watchdog.sh")
Su0 @("cp", "/data/local/tmp/bootanimation.zip", "/data/local/bootanimation.zip")
Su0 @("cp", "/data/local/tmp/frame-mute.sh", "/data/local/frame-mute.sh")
Su0 @("cp", "/data/local/tmp/boot-watchdog.sh", "/data/local/boot-watchdog.sh")
Su0 @("chmod", "644", "/data/local/bootanimation.zip")
Su0 @("chmod", "755", "/data/local/frame-mute.sh")
Su0 @("chmod", "755", "/data/local/boot-watchdog.sh")

if (-not (Su0Text @("test", "-f", "/data/local/bootanimation.oem.bak"))) {
    Su0 @("cp", "/system/media/bootanimation.zip", "/data/local/bootanimation.oem.bak")
}

Su0 @("setprop", "persist.sys.nobootanimation", "0")
Su0 @("setprop", "debug.sf.nobootanimation", "0")

$systemReplaced = $false
if ($ReplaceSystem) {
    Write-Host "Attempting persistent replace of /system/media/bootanimation.zip..."
    Su0 @("blockdev", "--setrw", "/dev/block/by-name/system")
    Su0 @("mount", "-o", "remount,rw", "/system")
    Su0 @("cp", "/data/local/bootanimation.zip", "/system/media/bootanimation.zip")
    $sysSize = Su0Text @("stat", "-c", "%s", "/system/media/bootanimation.zip")
    $localSize = Su0Text @("stat", "-c", "%s", "/data/local/bootanimation.zip")
    if ($sysSize -eq $localSize -and $sysSize -match "^\d+$") {
        $systemReplaced = $true
        Write-Host "  Replaced /system/media/bootanimation.zip (persists across reboot)."
    } else {
        Write-Host "  /system not writable - using bind mount instead."
    }
}

if (-not $systemReplaced) {
    Su0 @("mount", "-o", "bind", "/data/local/bootanimation.zip", "/system/media/bootanimation.zip")
    Invoke-Adb -CmdArgs @("-s", $serial, "push", $initRc, "/data/local/tmp/init.frame.rc")
    Su0 @("cp", "/data/local/tmp/init.frame.rc", "/data/local/init.frame.rc")
}

# Do not run frame-mute here; boot-watchdog launches launcher on next reboot.

Write-Host (Su0Text @("ls", "-la", "/data/local/bootanimation.zip"))

if (-not $SkipReboot) {
    Write-Host "Rebooting to verify boot animation..."
    Invoke-Adb -CmdArgs @("-s", $serial, "reboot")
    Invoke-Adb -CmdArgs @("wait-for-device")
    Start-Sleep -Seconds 40
    $anim = (Invoke-Adb -CmdArgs @("-s", $serial, "shell", "getprop", "init.svc.bootanim") | Out-String).Trim()
    $noboot = (Invoke-Adb -CmdArgs @("-s", $serial, "shell", "getprop", "persist.sys.nobootanimation") | Out-String).Trim()
    $focus = (Invoke-Adb -CmdArgs @("-s", $serial, "shell", "dumpsys", "window") | Select-String "mCurrentFocus" | Select-Object -First 1)
    Write-Host "bootanim=$anim noboot=$noboot"
    Write-Host $focus
} else {
    Write-Host "Skipped reboot (-SkipReboot)."
}

Write-Host "Done. Rebuild: python scripts/make-bootanimation.py"
Write-Host "Reinstall:  .\scripts\install-bootanimation.ps1 -SkipBuild"
