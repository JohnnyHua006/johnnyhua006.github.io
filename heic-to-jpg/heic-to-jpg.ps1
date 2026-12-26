# The web page in this folder does the same thing from any device: https://johnnyhua006.github.io/heic-to-jpg/
# Turns every HEIC photo in a folder into a JPG next to it. The HEIC files are left alone.
# The JPGs carry no location or camera details, so they are safe to post.
param([Parameter(Mandatory = $true)][string]$Folder, [string]$Out = $Folder, [int]$MaxSide = 3000)
Add-Type -AssemblyName PresentationCore
$photos = @(Get-ChildItem -LiteralPath $Folder -File | Where-Object { $_.Extension -match '^\.hei[cf]$' })
if (-not $photos) { Write-Output "No HEIC photos in $Folder"; exit 0 }
foreach ($p in $photos) {
  $jpg = Join-Path (Resolve-Path -LiteralPath $Out).Path ($p.BaseName + '.jpg')
  if (Test-Path -LiteralPath $jpg) { Write-Output "Skipped $($p.Name), the JPG is already there"; continue }
  $in = $null; $to = $null
  try {
    $in = [IO.File]::OpenRead($p.FullName)
    $frame = [Windows.Media.Imaging.BitmapDecoder]::Create($in, 'PreservePixelFormat', 'OnLoad').Frames[0]
    $k = [Math]::Min(1.0, [double]$MaxSide / [Math]::Max($frame.PixelWidth, $frame.PixelHeight))
    $img = New-Object Windows.Media.Imaging.TransformedBitmap $frame, (New-Object Windows.Media.ScaleTransform $k, $k)
    $enc = New-Object Windows.Media.Imaging.JpegBitmapEncoder
    $enc.QualityLevel = 90
    # Windows has already converted the colors to sRGB here, so do not attach the photo's own color profile.
    $enc.Frames.Add([Windows.Media.Imaging.BitmapFrame]::Create($img))
    $to = [IO.File]::Create($jpg)
    $enc.Save($to)
    Write-Output "Made $($p.BaseName).jpg, $($img.PixelWidth) x $($img.PixelHeight)"
  } catch { Write-Output "Could not convert $($p.Name): $($_.Exception.Message)" }
  finally { if ($to) { $to.Close() }; if ($in) { $in.Close() } }
}
