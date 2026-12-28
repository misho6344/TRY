$ErrorActionPreference = 'SilentlyContinue'
$adminDir = 'c:\Users\user\Desktop\reaction\admin'
$url = 'http://localhost:3001'

function Test-AdminUp {
  try {
    $tcp = New-Object System.Net.Sockets.TcpClient
    $iar = $tcp.BeginConnect('127.0.0.1', 3001, $null, $null)
    $wait = $iar.AsyncWaitHandle.WaitOne(300, $false)
    if ($wait -and $tcp.Connected) { $tcp.Close(); return $true }
    $tcp.Close()
  } catch {}
  return $false
}

if (-not (Test-AdminUp)) {
  Start-Process -FilePath 'node' -ArgumentList 'admin-server.js' -WorkingDirectory $adminDir -WindowStyle Hidden
  for ($i = 0; $i -lt 25; $i++) {
    Start-Sleep -Milliseconds 200
    if (Test-AdminUp) { break }
  }
}

$edgePaths = @(
  "$env:ProgramFiles (x86)\Microsoft\Edge\Application\msedge.exe",
  "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe"
)
$chromePaths = @(
  "$env:ProgramFiles\Google\Chrome\Application\chrome.exe",
  "$env:ProgramFiles (x86)\Google\Chrome\Application\chrome.exe",
  "$env:LOCALAPPDATA\Google\Chrome\Application\chrome.exe"
)
$browser = ($edgePaths + $chromePaths) | Where-Object { Test-Path $_ } | Select-Object -First 1
if ($browser) {
  Start-Process -FilePath $browser -ArgumentList "--app=$url", "--window-size=1180,760"
} else {
  Start-Process $url
}
