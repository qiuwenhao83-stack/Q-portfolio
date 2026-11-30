param([switch]$NoBrowser)
$ErrorActionPreference = 'Stop'
$taskName = 'QiuWenhao-Portfolio-5173'
$url = 'http://127.0.0.1:5173/'

function Test-PortfolioReady {
    try {
        $request = [System.Net.HttpWebRequest]::Create($url)
        $request.Proxy = $null
        $request.Timeout = 2000
        $response = $request.GetResponse()
        try { return $response.Headers['X-Portfolio-Id'] -eq 'qiu-wenhao-portfolio' }
        finally { $response.Close() }
    } catch { return $false }
}

$task = Get-ScheduledTask -TaskName $taskName -ErrorAction SilentlyContinue
if (-not $task) {
    & (Join-Path $PSScriptRoot 'enable-portfolio-autostart.ps1')
} else {
    Start-ScheduledTask -TaskName $taskName
}

for ($attempt = 0; $attempt -lt 30; $attempt++) {
    if (Test-PortfolioReady) {
        Write-Output "Portfolio is ready: $url"
        if (-not $NoBrowser) { Start-Process $url }
        exit 0
    }
    Start-Sleep -Seconds 1
}
throw 'Portfolio could not start on port 5173. Check .portfolio-logs\service.log for a port conflict or startup error.'
