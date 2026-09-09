# Boot to stock Android launcher without disabling the OEM stock *app*.
# - OEM package stays installed + openable
# - Only OEM BootCompleteReceiver is disabled (no splash on reboot)
# - Smart Launcher disabled (it was stealing boot via BOOT_COMPLETED)
# - Stock com.android.launcher is always-HOME
$ErrorActionPreference = "Stop"
. (Join-Path $PSScriptRoot "adb.ps1")

$serial = Get-AdbDeviceSerial
if (-not $serial) { throw "No ADB device connected." }

function Su0([string]$cmd) {
    Write-Host "su 0 $cmd"
    Invoke-Adb -CmdArgs @("-s", $serial, "shell", "/system/bin/su", "0", $cmd)
}
function SuSys([string]$cmd) {
    Invoke-Adb -CmdArgs @("-s", $serial, "shell", "/system/bin/su", "1000", $cmd)
}

$who = (Invoke-Adb -CmdArgs @("-s", $serial, "shell", "/system/bin/su", "0", "id") | Out-String).Trim()
if ($who -notmatch "uid=0") { throw "Root failed: $who" }

Su0 "pm enable net.frameo.frame"
Su0 "pm unhide net.frameo.frame"
Su0 "pm enable net.frameo.frame/.ui.activities.AWaitForDeferredInitCompleted"
Su0 "pm disable net.frameo.frame/.core.BootCompleteReceiver"
Su0 "pm disable ginlemon.flowerfree"
Su0 "pm enable com.android.systemui"
Su0 "pm enable com.android.launcher"
Su0 "pm enable com.android.launcher/com.android.launcher2.Launcher"

$preferred = @'
    <preferred-activities>
        <item name="com.android.launcher/com.android.launcher2.Launcher" match="100000" always="true" set="2">
            <set name="com.android.launcher/com.android.launcher2.Launcher" />
            <set name="net.frameo.frame/.ui.activities.AWaitForDeferredInitCompleted" />
            <filter>
                <action name="android.intent.action.MAIN" />
                <cat name="android.intent.category.HOME" />
                <cat name="android.intent.category.DEFAULT" />
            </filter>
        </item>
    </preferred-activities>
'@

$raw = (Invoke-Adb -CmdArgs @("-s", $serial, "shell", "/system/bin/su", "1000", "cat", "/data/system/users/0/package-restrictions.xml") | Out-String)
if ($raw -notmatch 'name="ginlemon.flowerfree"') {
    $raw = $raw -replace '<package-restrictions>', "<package-restrictions>`n    <pkg name=`"ginlemon.flowerfree`" enabled=`"2`" enabledCaller=`"shell:0`" />"
} else {
    $raw = [regex]::Replace($raw, '<pkg name="ginlemon.flowerfree"[^>]*(/)?>', '<pkg name="ginlemon.flowerfree" enabled="2" enabledCaller="shell:0"$1>')
}
$fixed = [regex]::Replace($raw, '(?s)<preferred-activities>.*?</preferred-activities>', $preferred.TrimEnd())
$out = Join-Path $env:TEMP "boot-stock-pr.xml"
[System.IO.File]::WriteAllText($out, $fixed.Trim() + "`n")
Invoke-Adb -CmdArgs @("-s", $serial, "push", $out, "/data/local/tmp/pr.xml")
SuSys "cp /data/local/tmp/pr.xml /data/system/users/0/package-restrictions.xml"
SuSys "chmod 660 /data/system/users/0/package-restrictions.xml"
SuSys "chown system:system /data/system/users/0/package-restrictions.xml"

Invoke-Adb -CmdArgs @("-s", $serial, "shell", "am", "force-stop", "ginlemon.flowerfree")
Invoke-Adb -CmdArgs @("-s", $serial, "shell", "am", "start", "-n", "com.android.launcher/com.android.launcher2.Launcher")

Write-Host ""
Write-Host "Done. Reboot to verify: stock Launcher, no OEM splash."
Write-Host "Open OEM stock app:  adb shell am start -n net.frameo.frame/.ui.activities.AWaitForDeferredInitCompleted"
Write-Host "Re-enable Smart Launcher later:  adb shell /system/bin/su 0 pm enable ginlemon.flowerfree"
