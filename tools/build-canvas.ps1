$ErrorActionPreference = 'Stop'
$base = Split-Path -Parent $PSScriptRoot
Set-Location $base

function Compact-Js([string]$code) {
  # Safe conservative minifier: drop pure comment lines & blank lines without touching string/regex literals
  $lines = $code -split "`r?`n"
  $out = New-Object System.Collections.Generic.List[string]
  foreach ($ln in $lines) {
    $trim = $ln.Trim()
    if ($trim.Length -eq 0) { continue }
    if ($trim.StartsWith('//')) { continue }
    $out.Add($ln.TrimEnd())
  }
  return ($out -join "`n")
}

$importEntries = [ordered]@{}

# 1. Embed vendored Three.js 0.160.0 (100% offline, zero external CDN dependency!)
$threeMinPath = "$base\vendor\three\build\three.module.min.js"
if (!(Test-Path $threeMinPath)) { throw "Missing vendored Three.js at $threeMinPath" }
$threeB64 = [Convert]::ToBase64String([System.IO.File]::ReadAllBytes($threeMinPath))
$importEntries["three"] = "data:text/javascript;base64,$threeB64"

$jsmRoot = (Resolve-Path "$base\vendor\three\examples\jsm").Path
$addonFiles = Get-ChildItem $jsmRoot -Recurse -File -Filter "*.js"
foreach ($f in $addonFiles) {
  $rel = $f.FullName.Substring($jsmRoot.Length + 1).Replace('\', '/')
  $dir = [System.IO.Path]::GetDirectoryName($f.FullName)
  $text = [System.IO.File]::ReadAllText($f.FullName, [System.Text.Encoding]::UTF8)
  # Rewrite relative imports inside jsm addons to bare "three/addons/..." specifiers
  $rewritten = [regex]::Replace($text, 'from\s+([''"])(\.[^''"]+)\1', {
    param($m)
    $targetPath = [System.IO.Path]::GetFullPath((Join-Path $dir $m.Groups[2].Value))
    $targetRel = $targetPath.Substring($jsmRoot.Length + 1).Replace('\', '/')
    return "from `"three/addons/$targetRel`""
  })
  $compact = Compact-Js $rewritten
  $b64 = [Convert]::ToBase64String([System.Text.Encoding]::UTF8.GetBytes($compact))
  $importEntries["three/addons/$rel"] = "data:text/javascript;base64,$b64"
}

# 2. Embed all application ES modules except main.js
$modNames = Get-ChildItem "$base\src\*.js" | Where-Object { $_.Name -ne 'main.js' } | ForEach-Object { $_.Name }
foreach ($name in $modNames) {
  $srcText = [System.IO.File]::ReadAllText("$base\src\$name", [System.Text.Encoding]::UTF8)
  $rewritten = [regex]::Replace($srcText, 'from\s+([''"])\.\/([^''"]+)\1', 'from "popup-atlas/$2"')
  $compact = Compact-Js $rewritten
  $b64 = [Convert]::ToBase64String([System.Text.Encoding]::UTF8.GetBytes($compact))
  $importEntries["popup-atlas/$name"] = "data:text/javascript;base64,$b64"
}

$mainJs = [System.IO.File]::ReadAllText("$base\src\main.js", [System.Text.Encoding]::UTF8)
$mainRewritten = Compact-Js ([regex]::Replace($mainJs, 'from\s+([''"])\.\/([^''"]+)\1', 'from "popup-atlas/$2"'))

$washiB64 = [Convert]::ToBase64String([System.IO.File]::ReadAllBytes("$base\assets\washi_atlas_page.jpg"))
$emblemB64 = [Convert]::ToBase64String([System.IO.File]::ReadAllBytes("$base\assets\atlas_bookplate_emblem.jpg"))
$faviconB64 = [Convert]::ToBase64String([System.IO.File]::ReadAllBytes("$base\assets\favicon.svg"))

$importMapJson = @{ imports = $importEntries } | ConvertTo-Json -Depth 5

$html = [System.IO.File]::ReadAllText("$base\index.html", [System.Text.Encoding]::UTF8)
$html = [regex]::Replace($html, '(?s)<script type="importmap">.*?</script>', "<script>window.__WASHI_PAGE_URI__ = 'data:image/jpeg;base64,$washiB64';</script>`n  <script type=`"importmap`">`n$importMapJson`n  </script>")
$html = $html.Replace('./assets/atlas_bookplate_emblem.jpg', "data:image/jpeg;base64,$emblemB64")
$html = $html.Replace('./assets/favicon.svg', "data:image/svg+xml;base64,$faviconB64")
$html = $html.Replace('<script type="module" src="./src/main.js"></script>', "<script type=`"module`">`n$mainRewritten`n</script>")

[System.IO.File]::WriteAllText("$base\popup-atlas-canvas.html", $html, (New-Object System.Text.UTF8Encoding($false)))
$len = (Get-Item "$base\popup-atlas-canvas.html").Length
Write-Output ("Bundled {0} app modules + {1} vendored Three.js modules -> popup-atlas-canvas.html ({2:N0} bytes, 100% offline)" -f $modNames.Count, ($addonFiles.Count + 1), $len)
