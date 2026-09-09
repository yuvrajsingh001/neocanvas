# Frame already has setuid root (eng build): /system/bin/su 0 <cmd>
# Disables OEM stock app so it cannot splash on boot. Keeps APK on disk for later re-enable.
$ErrorActionPreference = "Stop"
. (Join-Path $PSScriptRoot "adb.ps1")

$serial = Get-AdbDeviceSerial
if (-not $serial) { throw "No ADB device connected." }

function Invoke-Su([string]$RemoteCmd) {
    Write-Host "su 0 $RemoteCmd"
    Invoke-Adb -CmdArgs @("-s", $serial, "shell", "/system/bin/su", "0", $RemoteCmd)
}

# Confirm root
$who = (Invoke-Adb -CmdArgs @("-s", $serial, "shell", "/system/bin/su", "0", "id") | Out-String).Trim()
if ($who -notmatch "uid=0") { throw "Root failed: $who" }
Write-Host "Root OK: $who"

$comps = @(
    "net.frameo.frame/.core.BootCompleteReceiver",
    "net.frameo.frame/.ui.activities.AWaitForDeferredInitCompleted",
    "net.frameo.frame/com.instacart.library.truetime.BootCompletedBroadcastReceiver",
    "net.frameo.frame/androidx.work.impl.background.systemalarm.RescheduleReceiver"
)
foreach ($c in $comps) {
    Invoke-Su "pm disable $c"
}

Invoke-Su "pm disable net.frameo.frame"
Invoke-Su "pm hide net.frameo.frame"
Invoke-Su "am force-stop net.frameo.frame"

Write-Host ""
Write-Host "OEM stock app disabled. Reboot to confirm no splash."
Write-Host "Re-enable later:"
Write-Host "  adb shell /system/bin/su 0 pm enable net.frameo.frame"
Write-Host "  adb shell /system/bin/su 0 pm unhide net.frameo.frame"
Write-Host "  adb shell /system/bin/su 0 pm enable net.frameo.frame/.ui.activities.AWaitForDeferredInitCompleted"
