$ErrorActionPreference = 'Stop'
$out = Join-Path $PSScriptRoot '../public/images/qsat'
New-Item -ItemType Directory -Path $out -Force | Out-Null
# Native zoom 16 Mercator pixel coordinates relative to the prime meridian and equator.
# Each tile includes one extra pixel on all sides to cover rotated canvas edges.
0..227 | ForEach-Object -Parallel {
    $ErrorActionPreference = 'Stop'
    $step = 1
    $prefix = ''
    $col = $_ % 10
    $row = [math]::Floor($_ / 10)
    if ($_ -ge 210) {
        # Keep a separate overview for wide-area views below native scale.
        $step = 4
        $prefix = 'overview-'
        $col = ($_ - 210) % 3
        $row = [math]::Floor(($_ - 210) / 3)
    }
    $target = Join-Path $using:out "$prefix$col-$row.png"
    if (Test-Path -LiteralPath $target) { return }
    $pixel = 2 * [math]::PI * 6378137 / 16777216
    $x = 7147280 + $col * 1024 * $step
    $y = -1326643 - $row * 1024 * $step
    $coords = @(($x-$step)*$pixel; ($y-1025*$step)*$pixel; ($x+1025*$step)*$pixel; ($y+$step)*$pixel)
    $bbox = ($coords | ForEach-Object { $_.ToString('F8',[cultureinfo]::InvariantCulture) }) -join ','
    $url = "https://spatial-img.information.qld.gov.au/arcgis/rest/services/Basemaps/LatestSatelliteWOS_AllUsers/ImageServer/exportImage?bbox=$bbox&bboxSR=3857&imageSR=3857&size=1026,1026&format=png24&interpolation=RSP_NearestNeighbor&f=image"
    for ($attempt=1; $attempt -le 4; $attempt++) {
        try {
            Invoke-WebRequest -Uri $url -OutFile "$target.part" -TimeoutSec 60
            $header = Get-Content -LiteralPath "$target.part" -AsByteStream -TotalCount 24
            if ([BitConverter]::ToString($header) -ne '89-50-4E-47-0D-0A-1A-0A-00-00-00-0D-49-48-44-52-00-00-04-02-00-00-04-02') { throw "Invalid tile $target" }
            Move-Item -LiteralPath "$target.part" -Destination $target
            if ($col -eq 9) { Write-Output "Downloaded through row $row" }
            break
        } catch {
            if ($attempt -eq 4) { throw }
            Start-Sleep -Seconds (2 * $attempt)
        }
    }
} -ThrottleLimit 4
if ((Get-ChildItem -LiteralPath $out -Filter '*.png').Count -ne 228) { throw 'Incomplete QSat tile set' }
