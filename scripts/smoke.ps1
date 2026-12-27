# Installs the built installer, starts the game with an older save in place, and checks that the game upgraded and stored
# it. That only happens when the page, its scripts, the save commands and the window permissions all work in WebView2.
$ErrorActionPreference = 'Stop'
$setup = Get-ChildItem 'src-tauri/target/release/bundle/nsis/*.exe' | Select-Object -First 1
Start-Process $setup.FullName -ArgumentList '/S' -Wait
$exe = Join-Path $env:LOCALAPPDATA 'Vector Warfare\vector-warfare.exe'
if (-not (Test-Path $exe)) { throw "Not installed at $exe" }

$saves = Join-Path $env:APPDATA 'com.frosttyyy.vectorwarfare\saves'
New-Item -ItemType Directory -Force $saves | Out-Null
Set-Content -Encoding ascii (Join-Path $saves 'vectorwarfare.save.v19.json') '{"v":19,"account":{"level":37,"scrap":4242}}'

$app = Start-Process $exe -PassThru
$current = Join-Path $saves 'vectorwarfare.save.v20.json'
foreach ($i in 1..60) { if ((Test-Path $current) -or $app.HasExited) { break }; Start-Sleep 1 }
Start-Sleep 5
Add-Type -AssemblyName System.Windows.Forms, System.Drawing
$b = [System.Windows.Forms.Screen]::PrimaryScreen.Bounds
$shot = New-Object System.Drawing.Bitmap $b.Width, $b.Height
[System.Drawing.Graphics]::FromImage($shot).CopyFromScreen($b.Location, [System.Drawing.Point]::Empty, $b.Size)
$shot.Save((Join-Path (Get-Location) 'smoke.png'))

if ($app.HasExited) { throw "The game closed on its own (exit code $($app.ExitCode))" }
if (-not (Test-Path $current)) { throw 'The game never wrote its save' }
$level = (Get-Content -Raw $current | ConvertFrom-Json).account.level
if ($level -ne 37) { throw "Save not carried over: account level $level" }
$app.Refresh()
[void]$app.CloseMainWindow()
if (-not $app.WaitForExit(10000)) { throw 'The window did not close' }
Write-Host 'Installed, launched, upgraded the save and closed cleanly.'
