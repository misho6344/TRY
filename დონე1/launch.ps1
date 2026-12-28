$ErrorActionPreference = 'SilentlyContinue'
$projectDir = 'c:\Users\user\Desktop\reaction\დონე1'
$url = 'http://localhost:3000'

function Test-ServerUp {
  try {
    $tcp = New-Object System.Net.Sockets.TcpClient
    $iar = $tcp.BeginConnect('127.0.0.1', 3000, $null, $null)
    $wait = $iar.AsyncWaitHandle.WaitOne(300, $false)
    if ($wait -and $tcp.Connected) {
      $tcp.Close()
      return $true
    }
    $tcp.Close()
  } catch {}
  return $false
}

if (-not (Test-ServerUp)) {
  Start-Process -FilePath 'node' -ArgumentList 'server.js' -WorkingDirectory $projectDir -WindowStyle Hidden
  for ($i = 0; $i -lt 25; $i++) {
    Start-Sleep -Milliseconds 200
    if (Test-ServerUp) { break }
  }
}

# Launch in standalone app window using Edge or Chrome if available, else default browser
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
  Start-Process -FilePath $browser -ArgumentList "--app=$url", "--window-size=1280,860"
} else {
  Start-Process $url
}
