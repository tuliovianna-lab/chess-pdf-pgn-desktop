# Installs the app without questions, opens it, waits for the window, and removes it.
param([Parameter(Mandatory)][string] $Installer)
$ErrorActionPreference = "Stop"

function Wait-Until([string] $What, [int] $Seconds, [scriptblock] $Condition) {
    $end = (Get-Date).AddSeconds($Seconds)
    while (-not (& $Condition)) {
        if ((Get-Date) -gt $end) { throw "gave up waiting: $What" }
        Start-Sleep -Milliseconds 250
    }
    Write-Host "ok: $What"
}

$setup = Start-Process (Resolve-Path $Installer) "/S" -PassThru -Wait
if ($setup.ExitCode -ne 0) { throw "the installer ended with $($setup.ExitCode)" }

$keys = "HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\*"
$installed = Get-ItemProperty $keys | Where-Object { $_.PSObject.Properties["DisplayName"] -and $_.DisplayName -eq "Chess PDF to PGN" }
if (-not $installed) { throw "Windows does not list the app" }
Write-Host "version $($installed.DisplayVersion)"
$folder = $installed.InstallLocation.Trim('"')

foreach ($name in "chess-text.onnx", "DirectML.dll", "msvcp140.dll", "vcruntime140.dll", "LICENSE.txt", "THIRD_PARTY_NOTICES.txt") {
    if (-not (Test-Path (Join-Path $folder $name))) { throw "missing: $name" }
}

$app = Start-Process (Join-Path $folder "chess-pdf-pgn-desktop.exe") -PassThru
Wait-Until "the window is open" 60 {
    $app.Refresh()
    if ($app.HasExited) { throw "the app closed by itself with $($app.ExitCode)" }
    $app.MainWindowTitle -eq "Chess PDF to PGN"
}
[void] $app.CloseMainWindow()
Wait-Until "it closes" 30 { $app.HasExited }

Start-Process (Join-Path $folder "uninstall.exe") "/S" -Wait
Wait-Until "nothing is left" 60 { -not (Test-Path (Join-Path $folder "chess-pdf-pgn-desktop.exe")) }
