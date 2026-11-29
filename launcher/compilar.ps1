$ErrorActionPreference = 'Stop'
$compiler = Join-Path $env:WINDIR 'Microsoft.NET\Framework64/v4.0.30319/csc.exe'
if (-not (Test-Path -LiteralPath $compiler)) {
    throw 'No se encontro el compilador de .NET Framework en Windows.'
}
$source = Join-Path $PSScriptRoot 'LynxMarket.cs'
$output = Join-Path $PSScriptRoot 'LynxMarket.exe'
$icono = Join-Path $PSScriptRoot 'lynx-market.ico'  # mismo logo que la terminal (favicon.svg)
& $compiler '/nologo' '/target:winexe' "/win32icon:$icono" "/out:$output" '/reference:System.dll' '/reference:System.Windows.Forms.dll' $source
if ($LASTEXITCODE -ne 0 -or -not (Test-Path -LiteralPath $output)) {
    throw 'No se pudo crear LynxMarket.exe.'
}
Write-Output $output