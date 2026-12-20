# PowerShell 7 and FFmpeg with libwebp. Keep the original grid and its
# one-pixel border intact so both encodings use the same projected bounds.
$ErrorActionPreference = 'Stop'
$grid = Join-Path $PSScriptRoot '../public/images/qsat'
$tiles = Get-ChildItem -LiteralPath $grid -Filter '*.png' -File
if ($tiles.Count -ne 228) { throw 'Expected 210 native and 18 overview tiles. Check fetch-qsat.ps1.' }
$tiles | ForEach-Object -ThrottleLimit 3 -Parallel {
    $ErrorActionPreference = 'Stop'
    $target = [IO.Path]::ChangeExtension($_.FullName, '.webp')
    if ((Test-Path -LiteralPath $target) -and
        (Get-Item -LiteralPath $target).LastWriteTimeUtc -ge $_.LastWriteTimeUtc) { return }
    & ffmpeg -nostdin -hide_banner -loglevel error -y -i $_.FullName -frames:v 1 -c:v libwebp -quality 90 -compression_level 5 $target
    if ($LASTEXITCODE -ne 0) { throw "Could not encode $target" }
}
