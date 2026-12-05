$ErrorActionPreference = 'Stop'
$base = Split-Path -Parent $PSScriptRoot
Set-Location $base

$dist = Join-Path $base "dist"
if (Test-Path $dist) { Remove-Item -Recurse -Force $dist }
New-Item -ItemType Directory -Path $dist | Out-Null

# Copy clean static web deployment files (zero dev scripts / git / temp files)
Copy-Item -Path "$base\index.html" -Destination "$dist\index.html"
Copy-Item -Path "$base\popup-atlas-canvas.html" -Destination "$dist\popup-atlas-canvas.html"
Copy-Item -Path "$base\src" -Destination "$dist\src" -Recurse
Copy-Item -Path "$base\assets" -Destination "$dist\assets" -Recurse
Copy-Item -Path "$base\vendor" -Destination "$dist\vendor" -Recurse

# Cloudflare Pages / Netlify friendly _headers file
@"
/vendor/*
  Cache-Control: public, max-age=31536000, immutable

/assets/*
  Cache-Control: public, max-age=604800

/*.html
  Cache-Control: public, max-age=300
"@ | Set-Content -Path "$dist\_headers" -Encoding UTF8

# Also create a clean ZIP ready for drag-and-drop web hosting (Netlify Drop / itch.io HTML5)
$zipPath = Join-Path $base "popup-atlas-web-release-v1.0.zip"
if (Test-Path $zipPath) { Remove-Item -Force $zipPath }
Compress-Archive -Path "$dist\*" -DestinationPath $zipPath -CompressionLevel Optimal

$count = (Get-ChildItem $dist -Recurse -File).Count
$zipLen = (Get-Item $zipPath).Length
Write-Output ("Built static web release dist/ ({0} files) + {1} ({2:N0} bytes)" -f $count, (Split-Path -Leaf $zipPath), $zipLen)
