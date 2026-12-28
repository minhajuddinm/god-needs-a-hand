# Connects a Quest over USB so its browser can open the game at http://localhost:8080/god
# Leave it running: if the cable slips, it restores the link when the headset comes back. Ctrl+C stops it.
param([int]$Port = 8080)
$adb = (Get-Command adb -ErrorAction SilentlyContinue).Source
if (-not $adb) { $adb = Get-ChildItem 'D:\Unity\*\Editor\Data\PlaybackEngines\AndroidPlayer\SDK\platform-tools\adb.exe' -ErrorAction SilentlyContinue | Select-Object -First 1 -ExpandProperty FullName }
if (-not $adb) { Write-Host 'adb was not found. Install Android platform-tools.'; exit 1 }
$was = ''
while ($true) {
  $ready = & $adb devices | Select-String "\tdevice$"; $now = 'none'
  if ($ready) {
    $links = (& $adb reverse --list) -join ' '
    if ($links -notmatch "tcp:$Port tcp:$Port") { & $adb reverse "tcp:$Port" "tcp:$Port" | Out-Null }
    if ($LASTEXITCODE -eq 0) { $now = 'ready' }
  }
  if ($now -ne $was) {
    if ($now -eq 'ready') { Write-Host "$(Get-Date -Format T)  Ready. In the Quest browser open http://localhost:$Port/god and press Enter headset." }
    else { Write-Host "$(Get-Date -Format T)  No headset found. Check the cable, developer mode, and the USB prompt inside the headset." }
    $was = $now
  }
  Start-Sleep -Seconds 2
}
