$ErrorActionPreference = 'Stop'
$base = Split-Path -Parent $PSScriptRoot
Set-Location $base

# All ES modules except main.js (which is inlined as the entry script)
$modNames = Get-ChildItem "$base\src\*.js" | Where-Object { $_.Name -ne 'main.js' } | ForEach-Object { $_.Name }

$importEntries = [ordered]@{
  "three" = "https://unpkg.com/three@0.160.0/build/three.module.js"
  "three/addons/" = "https://unpkg.com/three@0.160.0/examples/jsm/"
}

foreach ($name in $modNames) {
  $srcText = Get-Content -Path "$base\src\$name" -Raw -Encoding UTF8
  $rewritten = [regex]::Replace($srcText, 'from\s+([''"])\.\/([^''"]+)\1', 'from "popup-atlas/$2"')
  $b64 = [Convert]::ToBase64String([System.Text.Encoding]::UTF8.GetBytes($rewritten))
  $importEntries["popup-atlas/$name"] = "data:text/javascript;base64,$b64"
}

$mainJs = Get-Content -Path "$base\src\main.js" -Raw -Encoding UTF8
$mainRewritten = [regex]::Replace($mainJs, 'from\s+([''"])\.\/([^''"]+)\1', 'from "popup-atlas/$2"')

$washiB64 = [Convert]::ToBase64String([System.IO.File]::ReadAllBytes("$base\assets\washi_atlas_page.jpg"))
$emblemB64 = [Convert]::ToBase64String([System.IO.File]::ReadAllBytes("$base\assets\atlas_bookplate_emblem.jpg"))

$importMapJson = @{ imports = $importEntries } | ConvertTo-Json -Depth 5

$html = Get-Content -Path "$base\index.html" -Raw -Encoding UTF8
$html = [regex]::Replace($html, '(?s)<script type="importmap">.*?</script>', "<script>window.__WASHI_PAGE_URI__ = 'data:image/jpeg;base64,$washiB64';</script>`n  <script type=`"importmap`">`n$importMapJson`n  </script>")
$html = $html.Replace('./assets/atlas_bookplate_emblem.jpg', "data:image/jpeg;base64,$emblemB64")
$html = $html.Replace('<script type="module" src="./src/main.js"></script>', "<script type=`"module`">`n$mainRewritten`n</script>")

[System.IO.File]::WriteAllText("$base\popup-atlas-canvas.html", $html, (New-Object System.Text.UTF8Encoding($false)))
$len = (Get-Item "$base\popup-atlas-canvas.html").Length
Write-Output ("Bundled {0} modules -> popup-atlas-canvas.html ({1:N0} bytes)" -f $modNames.Count, $len)
