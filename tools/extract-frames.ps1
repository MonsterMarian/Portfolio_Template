# Extract a scroll-scrub frame sequence from a generated clip.
# Usage:
#   .\extract-frames.ps1 -Video C:\path\hero.mp4 -Name hero
#   .\extract-frames.ps1 -Video C:\path\builder.mp4 -Name builder -Fps 12 -Width 1600
# Writes frames + manifest.json into portfolio\frames\<Name>\.
param(
    [Parameter(Mandatory = $true)][string]$Video,
    [Parameter(Mandatory = $true)][ValidateSet('hero', 'builder', 'closer')][string]$Name,
    [int]$Fps = 15,
    [int]$Width = 1600,
    [int]$Quality = 4
)

$out = Join-Path (Split-Path $PSScriptRoot -Parent) "frames\$Name"
New-Item -ItemType Directory -Force -Path $out | Out-Null
Remove-Item -Path (Join-Path $out '*.jpg') -Force -ErrorAction SilentlyContinue

ffmpeg -y -i $Video -vf "fps=$Fps,scale=${Width}:-2" -q:v $Quality "$out\frame_%04d.jpg"
if ($LASTEXITCODE -ne 0) { throw "ffmpeg failed with exit code $LASTEXITCODE" }

$count = (Get-ChildItem $out -Filter 'frame_*.jpg').Count
Set-Content -Path (Join-Path $out 'manifest.json') `
    -Value "{`"count`":$count,`"ext`":`"jpg`",`"pad`":4,`"prefix`":`"frame_`"}" `
    -Encoding ascii

Write-Host "Wrote $count frames + manifest to $out"
