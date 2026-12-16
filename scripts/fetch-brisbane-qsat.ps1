# Download Queensland's CC BY-SA 2017 mosaic and encode a local WebP.
# Geographic coordinates and source credits are in public/qsat-credits.txt.
# Requires PowerShell 7 and FFmpeg with libwebp. Refuses to replace a file.
$ErrorActionPreference = 'Stop'
$target = Join-Path $PSScriptRoot '../public/images/brisbane-qsat.webp'
if (Test-Path -LiteralPath $target) { throw 'Brisbane QSat already present' }
$service = 'https://spatial-img.information.qld.gov.au/arcgis/rest/services/Basemaps/LatestSatelliteWOS_AllUsers/ImageServer/exportImage'
$query = 'bbox=152.87,-27.63,153.21,-27.32&bboxSR=4326&imageSR=4326&size=2040,1860&format=png24&interpolation=RSP_BilinearInterpolation'
$export = Invoke-RestMethod -Uri "$service`?$query&f=json" -TimeoutSec 80
$bounds = $export.extent
$bounds | ConvertTo-Json -Depth 4
if ($export.width -ne 2040 -or $export.height -ne 1860 -or $bounds.spatialReference.wkid -ne 4326 -or
    [math]::Abs($bounds.xmin - 152.87) -gt 1e-7 -or [math]::Abs($bounds.xmax - 153.21) -gt 1e-7 -or
    [math]::Abs($bounds.ymin + 27.63) -gt 1e-7 -or [math]::Abs($bounds.ymax + 27.32) -gt 1e-7) {
    throw 'The export does not fit the expected Brisbane extent'
}
$source = [uri]$export.href
if ($source.Scheme -ne 'https' -or $source.Host -ne ([uri]$service).Host) {
    throw 'Unexpected imagery host'
}
$bytes = (Invoke-WebRequest -Uri $source -TimeoutSec 80).Content
if ([BitConverter]::ToString($bytes,0,24) -ne '89-50-4E-47-0D-0A-1A-0A-00-00-00-0D-49-48-44-52-00-00-07-F8-00-00-07-44') {
    throw 'The expected 2040 x 1860 PNG was not returned'
}
$ffmpeg = [System.Diagnostics.ProcessStartInfo]::new((Get-Command ffmpeg -CommandType Application).Source)
$ffmpeg.UseShellExecute = $false
$ffmpeg.CreateNoWindow = $true
$ffmpeg.RedirectStandardInput = $true
foreach ($argument in @('-nostdin','-hide_banner','-loglevel','error','-n','-i','pipe:0','-frames:v','1','-c:v','libwebp','-quality','88','-compression_level','6',$target)) {
    $ffmpeg.ArgumentList.Add($argument)
}
$process = [System.Diagnostics.Process]::Start($ffmpeg)
try {
    $process.StandardInput.BaseStream.Write($bytes,0,$bytes.Length)
    $process.StandardInput.Close()
    $process.WaitForExit()
    if ($process.ExitCode -ne 0) { throw 'WebP conversion failed' }
} finally {
    $process.Dispose()
}
Get-Item -LiteralPath $target | Select-Object Name,Length
