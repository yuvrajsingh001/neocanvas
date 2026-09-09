# Shared ADB path helper
$script:AdbPath = $null
if ($env:ADB) {
    if (Test-Path -LiteralPath $env:ADB -PathType Leaf) {
        $script:AdbPath = $env:ADB
    } elseif (Test-Path -LiteralPath (Join-Path $env:ADB "adb.exe") -PathType Leaf) {
        $script:AdbPath = Join-Path $env:ADB "adb.exe"
    }
}
if (-not $script:AdbPath) {
    $candidates = @(
        (Join-Path $env:LOCALAPPDATA "Android\Sdk\platform-tools\adb.exe"),
        (Join-Path $env:USERPROFILE "AppData\Local\Android\Sdk\platform-tools\adb.exe"),
        "C:\Users\yuvi1\AppData\Local\Android\Sdk\platform-tools\adb.exe"
    )
    foreach ($candidate in $candidates) {
        if ($candidate -and (Test-Path -LiteralPath $candidate -PathType Leaf)) {
            $script:AdbPath = $candidate
            break
        }
    }
}
if (-not $script:AdbPath) {
    $cmd = Get-Command adb -ErrorAction SilentlyContinue
    if ($cmd) { $script:AdbPath = $cmd.Source }
}
if (-not $script:AdbPath -or -not (Test-Path -LiteralPath $script:AdbPath -PathType Leaf)) {
    throw "adb not found. Install Android SDK platform-tools or set ADB to adb.exe (or its folder)."
}

# Always pass adb CLI args as an array so -s is not eaten by PowerShell.
function Invoke-Adb {
    param(
        [Parameter(Mandatory = $false)]
        [string[]]$CmdArgs = @()
    )
    & $script:AdbPath @CmdArgs
}

function Get-AdbDeviceSerial {
    $lines = @(Invoke-Adb -CmdArgs @("devices") | Where-Object { $_ -match '\s+device(\s|$)' })
    if ($lines.Count -eq 0) { return $null }
    return ($lines[0] -split '\s+')[0]
}
