# Refresh the Sand drift extracts. See public/qsat-credits.txt for terms.
# [west, south, east, north, width, height] in lon/lat and output pixels.
param([string[]]$Frames)
$ErrorActionPreference = 'Stop'
$folder = Join-Path $PSScriptRoot '../public/images/amity-coast'
$bounds = Get-Content (Join-Path $folder 'frames.json') -Raw | ConvertFrom-Json -AsHashtable
$radius = 6378137
$rad = [Math]::PI / 180
foreach ($name in $bounds.Keys) {
    if ($Frames -and $name -notin $Frames) { continue }
    $west, $south, $east, $north, $width, $height = $bounds[$name]
    if ($name -in 'tweed','spit') {
        $extent = $west,$south,$east,$north -join ','
        $uri = "https://spatial-img.information.qld.gov.au/arcgis/rest/services/Basemaps/LatestStateProgram_AllUsers/ImageServer/exportImage?bbox=$extent&bboxSR=4326&imageSR=4326&size=$width,$height&format=jpg&compressionQuality=90&interpolation=RSP_BilinearInterpolation&f=image"
    } else {
        $extent = @(
            [math]::Round($radius * $west * $rad)
            [math]::Round($radius * [math]::Asinh([math]::Tan($south * $rad)))
            [math]::Round($radius * $east * $rad)
            [math]::Round($radius * [math]::Asinh([math]::Tan($north * $rad)))
        ) -join ','
        $uri = "https://tiles.maps.eox.at/map?VERSION=1.1.1&SERVICE=WMS&REQUEST=GetMap&LAYERS=s2cloudless-2025_3857&STYLES=&SRS=EPSG:3857&WIDTH=$width&HEIGHT=$height&FORMAT=image/jpeg&BBOX=$extent"
    }
    $temp = [IO.Path]::GetTempFileName()
    try {
        Invoke-WebRequest -Uri $uri -TimeoutSec 70 -MaximumRetryCount 1 -OutFile $temp
        $jpg = [IO.File]::ReadAllBytes($temp)
        # The Queensland service adds binary metadata after the JPEG end marker.
        $tailSize = [math]::Min(1024,$jpg.Length)
        $tail = [Convert]::ToHexString($jpg, $jpg.Length - $tailSize, $tailSize)
        if ($jpg[0] -ne 255 -or $jpg[1] -ne 216 -or !$tail.Contains("FFD9")) {
            throw "Invalid JPEG response for $name ($uri)"
        }
    } finally {
        Remove-Item -LiteralPath $temp
    }
    [IO.File]::WriteAllBytes((Join-Path $folder "$name.jpg"), $jpg)
    Write-Output "$name $width x $height  $($jpg.Length) bytes"
}
