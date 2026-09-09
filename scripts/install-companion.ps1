# Install neoCanvas companion on a connected Android phone (Pixel by default).
#
# Usage:
#   .\scripts\install-companion.ps1
#   .\scripts\install-companion.ps1 -Serial 57051FDCQ005KG
#   .\scripts\install-companion.ps1 -Rebuild
#   .\scripts\install-companion.ps1 -Apk "C:\path\to\app-release.apk"
#
param(
    [string]$Serial = "",
    [string]$Apk = "",
    [switch]$Rebuild
)

$ErrorActionPreference = "Stop"
. (Join-Path $PSScriptRoot "adb.ps1")

$repoRoot = Split-Path $PSScriptRoot -Parent
$workspaceApk = Join-Path $repoRoot "mobile\neocanvas-release.apk"
$mirrorRoot = "C:\build\neocanvas-mobile"
$mirrorApk = Join-Path $mirrorRoot "android\app\build\outputs\apk\release\app-release.apk"
$srcMobile = Join-Path $repoRoot "mobile"

function Get-CompanionDeviceSerial([string]$preferred) {
    $lines = @(Invoke-Adb -CmdArgs @("devices") | Where-Object { $_ -match "\tdevice$" })
    if (-not $lines.Count) {
        throw "No Android device connected. Plug in the Pixel (USB debugging on) and retry."
    }
    if ($preferred) {
        $hit = $lines | Where-Object { $_ -match "^$([regex]::Escape($preferred))\s+device" }
        if (-not $hit) { throw "Device not found or offline: $preferred`n$($lines -join "`n")" }
        return $preferred
    }
    foreach ($line in $lines) {
        if ($line -match "^(57051FDCQ005KG)\s+device") { return $Matches[1] }
    }
    foreach ($line in $lines) {
        if ($line -match "^([^\s]+)\s+device" -and $Matches[1] -notmatch "192\.168\.") {
            return $Matches[1]
        }
    }
    if ($lines[0] -match "^([^\s]+)\s+device") { return $Matches[1] }
    throw "Could not pick a device serial."
}

function Sync-MobileMirror {
    if (-not (Test-Path -LiteralPath $mirrorRoot)) {
        New-Item -ItemType Directory -Path $mirrorRoot -Force | Out-Null
        Write-Host "Mirror missing - copying full mobile tree to $mirrorRoot..."
        robocopy $srcMobile $mirrorRoot /E /XD node_modules .expo android\app\build android\.gradle /NFL /NDL /NJH /NJS /nc /ns /np | Out-Null
        if (-not (Test-Path (Join-Path $mirrorRoot "package.json"))) {
            throw "Failed to create build mirror at $mirrorRoot"
        }
        Push-Location $mirrorRoot
        try { npm install --silent } finally { Pop-Location }
        return
    }

    # /PURGE removes mirror files deleted from the workspace (e.g. old app/pair.tsx
    # after moving to app/pair/) so Expo Router does not register duplicate screens.
    robocopy (Join-Path $srcMobile "lib") (Join-Path $mirrorRoot "lib") /E /XO /PURGE /NFL /NDL /NJH /NJS /nc /ns /np | Out-Null
    robocopy (Join-Path $srcMobile "app") (Join-Path $mirrorRoot "app") /E /XO /PURGE /NFL /NDL /NJH /NJS /nc /ns /np | Out-Null
    robocopy (Join-Path $srcMobile "components") (Join-Path $mirrorRoot "components") /E /XO /PURGE /NFL /NDL /NJH /NJS /nc /ns /np | Out-Null
    Copy-Item (Join-Path $srcMobile "app.json") (Join-Path $mirrorRoot "app.json") -Force

    # Keep package.json in sync; reinstall when deps change (e.g. @supabase/supabase-js).
    $srcPkg = Join-Path $srcMobile "package.json"
    $dstPkg = Join-Path $mirrorRoot "package.json"
    $srcLock = Join-Path $srcMobile "package-lock.json"
    $dstLock = Join-Path $mirrorRoot "package-lock.json"
    $needInstall = $false
    if ((Get-FileHash $srcPkg -Algorithm SHA256).Hash -ne (Get-FileHash $dstPkg -Algorithm SHA256).Hash) {
        Copy-Item $srcPkg $dstPkg -Force
        $needInstall = $true
    }
    if ((Test-Path $srcLock) -and (
        -not (Test-Path $dstLock) -or
        (Get-FileHash $srcLock -Algorithm SHA256).Hash -ne (Get-FileHash $dstLock -Algorithm SHA256).Hash
    )) {
        Copy-Item $srcLock $dstLock -Force
        $needInstall = $true
    }
    if (-not (Test-Path (Join-Path $mirrorRoot "node_modules\@supabase\supabase-js"))) {
        $needInstall = $true
    }
    if ($needInstall) {
        Write-Host "Mirror deps out of date - npm install in $mirrorRoot..."
        Push-Location $mirrorRoot
        try { npm install --silent } finally { Pop-Location }
    }
}

function Build-CompanionRelease {
    Sync-MobileMirror
    $androidDir = Join-Path $mirrorRoot "android"
    if (-not (Test-Path (Join-Path $androidDir "gradlew.bat"))) {
        throw "Mirror android project missing. Run a full Expo prebuild into $mirrorRoot first."
    }
    $env:ANDROID_HOME = Join-Path $env:LOCALAPPDATA "Android\Sdk"
    if (-not (Test-Path $env:ANDROID_HOME)) {
        throw "Android Sdk not found under LOCALAPPDATA\Android\Sdk"
    }
    # JDK 26 breaks Android's jlink transform; prefer Studio JBR / JDK 17/21.
    $jdkCandidates = @(
        (Join-Path ${env:ProgramFiles} "Android\Android Studio\jbr"),
        (Join-Path ${env:ProgramFiles} "Eclipse Adoptium\jdk-17*"),
        (Join-Path ${env:ProgramFiles} "Microsoft\jdk-17*"),
        (Join-Path ${env:ProgramFiles} "Java\jdk-17*"),
        (Join-Path ${env:ProgramFiles} "Eclipse Adoptium\jdk-21*"),
        (Join-Path ${env:ProgramFiles} "Microsoft\jdk-21*"),
        (Join-Path ${env:ProgramFiles} "Java\jdk-21*")
    )
    foreach ($pattern in $jdkCandidates) {
        $hit = Get-Item $pattern -ErrorAction SilentlyContinue | Select-Object -First 1
        if ($hit -and (Test-Path (Join-Path $hit.FullName "bin\java.exe"))) {
            $env:JAVA_HOME = $hit.FullName
            Write-Host "Using JAVA_HOME=$($env:JAVA_HOME)"
            break
        }
    }

    Push-Location $androidDir
    try {
        Write-Host "Building release APK (mirror: $mirrorRoot)..."
        $env:NODE_ENV = "production"
        & .\gradlew.bat --stop 2>$null | Out-Null
        Remove-Item -Recurse -Force "app\build\outputs\apk\release" -ErrorAction SilentlyContinue
        & .\gradlew.bat assembleRelease --quiet
        if ($LASTEXITCODE -ne 0) { throw "assembleRelease failed (exit $LASTEXITCODE)" }
    } finally {
        Pop-Location
    }
    if (-not (Test-Path -LiteralPath $mirrorApk)) {
        throw "Release APK not produced at $mirrorApk"
    }
    Copy-Item $mirrorApk $workspaceApk -Force
    Write-Host "Copied APK to $workspaceApk"
}

function Get-CompanionApkPath([string]$explicit) {
    if ($explicit) {
        if (-not (Test-Path -LiteralPath $explicit)) { throw "APK not found: $explicit" }
        return (Resolve-Path -LiteralPath $explicit).Path
    }
    if (Test-Path -LiteralPath $workspaceApk) { return $workspaceApk }
    if (Test-Path -LiteralPath $mirrorApk) {
        Copy-Item $mirrorApk $workspaceApk -Force
        return $workspaceApk
    }
    return $null
}

$deviceSerial = Get-CompanionDeviceSerial $Serial
Write-Host "Device: $deviceSerial"

$existing = Get-CompanionApkPath $Apk
if ($Rebuild -or -not $existing) {
    if (-not $Rebuild -and -not $Apk) {
        Write-Host "No APK found - rebuilding release..."
    }
    Build-CompanionRelease
}

$apkPath = Get-CompanionApkPath $Apk
if (-not $apkPath) { throw "No APK available after build." }

$info = Get-Item -LiteralPath $apkPath
Write-Host ("Installing {0} ({1:N0} bytes, {2})" -f $info.Name, $info.Length, $info.LastWriteTime)

Invoke-Adb -CmdArgs @("-s", $deviceSerial, "install", "-r", $apkPath)
if ($LASTEXITCODE -ne 0) { throw "adb install failed (exit $LASTEXITCODE)" }

Write-Host "Done. Package: com.neocanvas.companion"
Write-Host "Launch: adb -s $deviceSerial shell monkey -p com.neocanvas.companion -c android.intent.category.LAUNCHER 1"
