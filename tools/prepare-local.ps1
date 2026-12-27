# Rebuild the playable character from the project artwork and the shop from Sculta.
param(
  [Parameter(Mandatory)]
  [string]$Sculta
)
$ErrorActionPreference = 'Stop'
$Sculta = (Resolve-Path -LiteralPath $Sculta).Path
Set-Location -LiteralPath (Split-Path $PSScriptRoot)
New-Item -ItemType Directory -Force -Path 'tmp' | Out-Null
python.exe tools/character/meher.py
if ($LASTEXITCODE -ne 0) { throw 'Character conversion failed.' }
Add-Type -AssemblyName System.IO.Compression.FileSystem
$archive = [IO.Compression.ZipFile]::OpenRead($Sculta)
try {
  $entry = $archive.GetEntry('sculta-main/wasm/sculta.wasm')
  [IO.Compression.ZipFileExtensions]::ExtractToFile($entry,(Join-Path $PWD 'tmp/sculta.wasm'),$true)
} finally {
  $archive.Dispose()
}
node.exe tools/sculta/export.mjs
if ($LASTEXITCODE -ne 0) { throw 'Shopfront export failed.' }
