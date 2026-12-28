# Turns paper/figures/layout.html into one PDF and one PNG per figure, using Microsoft Edge.
$dir = Join-Path (Split-Path $PSScriptRoot) 'paper\figures'
$edge = "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe"
$url = 'file:///' + ($dir -replace '\\', '/') + '/layout.html'
$figs = @(@(1, 'teaser', 700), @(2, 'gestures', 372), @(3, 'round', 452), @(4, 'setup', 700))
$prof = Join-Path $env:TEMP 'twohands-edge'
foreach ($f in $figs) {
  $base = Join-Path $dir ("fig{0}-{1}" -f $f[0], $f[1])
  Start-Process $edge -Wait -ArgumentList "--headless=new", "--user-data-dir=`"$prof`"", "--allow-file-access-from-files", "--no-pdf-header-footer", "--virtual-time-budget=6000", "--print-to-pdf=`"$base.pdf`"", "`"$url`?fig=$($f[0])`""
  Start-Process $edge -Wait -ArgumentList "--headless=new", "--user-data-dir=`"$prof`"", "--allow-file-access-from-files", "--hide-scrollbars", "--force-device-scale-factor=2", "--virtual-time-budget=6000", "--window-size=1400,$($f[2])", "--screenshot=`"$base.png`"", "`"$url`?fig=$($f[0])`""
}
Get-ChildItem $dir -File | Select-Object Name, Length
