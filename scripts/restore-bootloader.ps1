param(
    [switch]$SkipReboot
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
if ($who -notmatch "uid=0") { throw "Root required. Got: $who" }

$backupLocal = Join-Path $root "assets\boot\bootloader-backup.img"
$backupDevice = "/data/local/bootloader-backup.img"

if (-not (Su0Text @("test", "-f", $backupDevice))) {
    if (-not (Test-Path $backupLocal)) {
        throw "No backup on device or PC. Cannot restore."
    }
    Write-Host "Pushing local backup to device..."
    Invoke-Adb -CmdArgs @("-s", $serial, "push", $backupLocal, "/data/local/tmp/bootloader-backup.img")
    Su0 @("cp", "/data/local/tmp/bootloader-backup.img", $backupDevice)
}

Write-Host "=== Restore bootloader partition on $serial ==="
Su0 @("dd", "if=$backupDevice", "of=/dev/block/by-name/bootloader", "bs=4096")
Su0 @("sync")

if (-not $SkipReboot) {
    Invoke-Adb -CmdArgs @("-s", $serial, "reboot")
    Invoke-Adb -CmdArgs @("wait-for-device")
} else {
    Write-Host "Reboot manually to apply restored bootloader."
}

Write-Host "Bootloader restored from $backupDevice"
