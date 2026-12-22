# Rebuilds the Java stub compiler outputs and re-exports scale-meta.json and
# the baseline oracle from the original Android scale registry.
# Usage (from anywhere):  powershell -NoProfile -ExecutionPolicy Bypass -File tools\dump-java.ps1
$ErrorActionPreference = 'Stop'
$site = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$project = (Resolve-Path (Join-Path $site '..')).Path
$dump = Join-Path $site 'tools\java-dump'
$out = Join-Path $dump 'out'
$src = Join-Path $project 'app\src\main\java\com\example\shkalakomglazgo'

New-Item -ItemType Directory -Force -Path $out | Out-Null
if (-not (Test-Path (Join-Path $dump 'src\com\example\shkalakomglazgo\R.java'))) {
    & python (Join-Path $PSScriptRoot 'gen_R.py') | Out-Null
}
$files = @()
$files += Get-ChildItem -LiteralPath (Join-Path $dump 'src') -Recurse -Filter '*.java' | ForEach-Object FullName
$files += @((Join-Path $src 'MeasurementUnit.java'), (Join-Path $src 'Units.java'), (Join-Path $src 'SkfCalculator.java'))
$files += Get-ChildItem -LiteralPath (Join-Path $src 'scales') -Filter '*.java' | ForEach-Object FullName
& javac -encoding UTF-8 -d $out @files
if ($LASTEXITCODE -ne 0) { throw 'javac failed' }
& java '-Duser.language=ru' '-Duser.country=RU' -cp $out DumpScales (Join-Path $site 'data\scale-meta.json')
if ($LASTEXITCODE -ne 0) { throw 'DumpScales failed' }
& java '-Duser.language=ru' '-Duser.country=RU' -cp $out DumpOracle (Join-Path $site 'data\oracle-blank.json')
if ($LASTEXITCODE -ne 0) { throw 'DumpOracle failed' }
& python (Join-Path $PSScriptRoot 'build_meta.py')
