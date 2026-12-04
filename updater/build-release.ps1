param(
    [Parameter(Mandatory = $true)]
    [ValidatePattern('^[0-9]+(\.[0-9]+){1,3}([._-][A-Za-z0-9]+)?$')]
    [string]$Version
)

$ErrorActionPreference = 'Stop'
$UpdaterDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$ProjectDir = Split-Path -Parent $UpdaterDir
$Stage = Join-Path $env:TEMP "sonic-router-$Version"
$Output = Join-Path $UpdaterDir 'release'
$Dist = Join-Path $ProjectDir 'dist'
$Archive = Join-Path $Output 'sonic-router-update.tar.gz'

Remove-Item $Stage -Recurse -Force -ErrorAction SilentlyContinue
Remove-Item $Output -Recurse -Force -ErrorAction SilentlyContinue
Remove-Item $Dist -Recurse -Force -ErrorAction SilentlyContinue

New-Item (Join-Path $Stage 'www\vpn') -ItemType Directory -Force | Out-Null
New-Item (Join-Path $Stage 'www\cgi-bin') -ItemType Directory -Force | Out-Null
New-Item (Join-Path $Stage 'updater') -ItemType Directory -Force | Out-Null
New-Item $Output -ItemType Directory -Force | Out-Null
New-Item $Dist -ItemType Directory -Force | Out-Null

Copy-Item (Join-Path $ProjectDir 'vpn\index.html') (Join-Path $Stage 'www\vpn\index.html')
Copy-Item (Join-Path $ProjectDir 'vpn\style.css') (Join-Path $Stage 'www\vpn\style.css')
Copy-Item (Join-Path $ProjectDir 'vpn\app.js') (Join-Path $Stage 'www\vpn\app.js')
Copy-Item (Join-Path $ProjectDir 'cgi-bin\vpn') (Join-Path $Stage 'www\cgi-bin\vpn')
Copy-Item (Join-Path $UpdaterDir 'vpnsonic-update') (Join-Path $Stage 'updater\vpnsonic-update')
Copy-Item (Join-Path $UpdaterDir 'install.sh') (Join-Path $Stage 'install.sh')

$Migration = @'
#!/bin/sh
# Добавляйте сюда UCI-миграции для конкретного выпуска.
# Команды выполняются только после проверки SHA-256 архива.
exit 0
'@
[IO.File]::WriteAllText(
    (Join-Path $Stage 'migrate.sh'),
    $Migration,
    [Text.UTF8Encoding]::new($false)
)

Push-Location $Stage
try {
    tar -czf $Archive .
    if ($LASTEXITCODE -ne 0) {
        throw 'tar завершился с ошибкой'
    }
}
finally {
    Pop-Location
}

$Hash = (Get-FileHash $Archive -Algorithm SHA256).Hash.ToLowerInvariant()
$Manifest = "VERSION=$Version`nARCHIVE=sonic-router-update.tar.gz`nSHA256=$Hash`n"
[IO.File]::WriteAllText(
    (Join-Path $Output 'manifest.txt'),
    $Manifest,
    [Text.Encoding]::ASCII
)
Copy-Item $Archive (Join-Path $Dist 'sonic-router-update.tar.gz')
Copy-Item (Join-Path $Output 'manifest.txt') (Join-Path $Dist 'manifest.txt')

Write-Host "Готово: $Output"
Write-Host "Версия: $Version"
Write-Host "SHA256: $Hash"
