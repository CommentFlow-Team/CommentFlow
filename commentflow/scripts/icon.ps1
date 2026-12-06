# Render the original CommentFlow mark at the extension icon resolution.
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
$bitmap = [Drawing.Bitmap]::new(256, 256)
$graphics = [Drawing.Graphics]::FromImage($bitmap)
$graphics.SmoothingMode = [Drawing.Drawing2D.SmoothingMode]::AntiAlias
function New-RoundedRect([float]$x, [float]$y, [float]$w, [float]$h, [float]$r) {
    $shape = [Drawing.Drawing2D.GraphicsPath]::new()
    $d = 2 * $r
    $shape.AddArc($x, $y, $d, $d, 180, 90)
    $shape.AddArc($x+$w-$d, $y, $d, $d, 270, 90)
    $shape.AddArc($x+$w-$d, $y+$h-$d, $d, $d, 0, 90)
    $shape.AddArc($x, $y+$h-$d, $d, $d, 90, 90)
    $shape.CloseFigure()
    return $shape
}
$bg = [Drawing.SolidBrush]::new([Drawing.ColorTranslator]::FromHtml('#102b36'))
$mint = [Drawing.SolidBrush]::new([Drawing.ColorTranslator]::FromHtml('#68eed0'))
$paper = [Drawing.SolidBrush]::new([Drawing.ColorTranslator]::FromHtml('#f3fffa'))
$square = New-RoundedRect 4 4 248 248 48
$bubble = New-RoundedRect 42 55 172 124 23
$graphics.FillPath($bg, $square)
$graphics.FillPath($paper, $bubble)
$tail = [Drawing.Point[]]@([Drawing.Point]::new(62,164),[Drawing.Point]::new(62,203),[Drawing.Point]::new(111,168))
$graphics.FillPolygon($paper, $tail)
foreach ($x in @(79,107)) {
    $slash = [Drawing.Point[]]@([Drawing.Point]::new($x+16,91),[Drawing.Point]::new($x+31,91),[Drawing.Point]::new($x+6,142),[Drawing.Point]::new($x-9,142))
    $graphics.FillPolygon($bg, $slash)
}
$cursor = New-RoundedRect 151 128 38 14 7
$graphics.FillPath($mint, $cursor)
$mediaDir = Join-Path $PSScriptRoot '../media'
[void][IO.Directory]::CreateDirectory($mediaDir)
$bitmap.Save((Join-Path $mediaDir 'icon.png'), [Drawing.Imaging.ImageFormat]::Png)
foreach ($item in @($square,$bubble,$cursor,$paper,$bg,$mint,$graphics,$bitmap)) { $item.Dispose() }
