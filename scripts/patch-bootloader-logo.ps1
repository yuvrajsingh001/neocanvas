param(
    [switch]$SkipBuild,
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
if ($who -notmatch "uid=0") { throw "Root required (eng build su 0). Got: $who" }

$makeLogo = Join-Path $PSScriptRoot "make-bootlogo-bmp.py"
$patchPy = Join-Path $PSScriptRoot "patch-bootloader-image.py"
$logo = Join-Path $root "assets\boot\bootlogo-neo.bmp"
$backupLocal = Join-Path $root "assets\boot\bootloader-backup.img"
$patchedLocal = Join-Path $root "assets\boot\bootloader-neo.img"
$backupDevice = "/data/local/bootloader-backup.img"
$patchedDevice = "/data/local/bootloader-neo.img"

if (-not $SkipBuild) {
    Write-Host "Building neoCanvas bootlogo BMP..."
    python $makeLogo
}
if (-not (Test-Path $logo)) { throw "Missing $logo - run make-bootlogo-bmp.py first." }

Write-Host "=== Patch bootloader early splash on $serial ==="

if (-not (Su0Text @("test", "-f", $backupDevice))) {
    Write-Host "Backing up bootloader partition to $backupDevice (~32MB)..."
    Su0 @("dd", "if=/dev/block/by-name/bootloader", "of=$backupDevice", "bs=4096")
    Su0 @("chmod", "644", $backupDevice)
}

if (-not (Test-Path $backupLocal)) {
    Write-Host "Pulling bootloader backup to $backupLocal..."
    Invoke-Adb -CmdArgs @("-s", $serial, "pull", $backupDevice, $backupLocal)
} elseif ((Get-Item $backupLocal).Length -lt 1000000) {
    Write-Host "Local backup looks truncated - re-pulling..."
    Invoke-Adb -CmdArgs @("-s", $serial, "pull", $backupDevice, $backupLocal)
}

Write-Host "Patching bootloader image locally..."
python $patchPy $backupLocal $logo $patchedLocal
if (-not (Test-Path $patchedLocal)) { throw "Patch failed - missing $patchedLocal" }

Write-Host "Flashing patched bootloader (~32MB)..."
Invoke-Adb -CmdArgs @("-s", $serial, "push", $patchedLocal, "/data/local/tmp/bootloader-neo.img")
Su0 @("cp", "/data/local/tmp/bootloader-neo.img", $patchedDevice)
Su0 @("dd", "if=$patchedDevice", "of=/dev/block/by-name/bootloader", "bs=4096")
Su0 @("sync")

Write-Host (Su0Text @("ls", "-la", $backupDevice, $patchedDevice))

if (-not $SkipReboot) {
    Write-Host "Rebooting to verify early splash..."
    Invoke-Adb -CmdArgs @("-s", $serial, "reboot")
    Invoke-Adb -CmdArgs @("wait-for-device")
    Start-Sleep -Seconds 45
    $focus = (Invoke-Adb -CmdArgs @("-s", $serial, "shell", "dumpsys", "window") | Select-String "mCurrentFocus" | Select-Object -First 1)
    Write-Host $focus
} else {
    Write-Host "Skipped reboot (-SkipReboot). Reboot manually to see early splash."
}

Write-Host "Rollback: .\scripts\restore-bootloader.ps1"
Write-Host "Done."
