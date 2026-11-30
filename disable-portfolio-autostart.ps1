$ErrorActionPreference = 'Stop'
$taskName = 'QiuWenhao-Portfolio-5173'
$task = Get-ScheduledTask -TaskName $taskName -ErrorAction SilentlyContinue
if ($task) {
    $serviceScript = Join-Path $PSScriptRoot 'scripts\portfolio-service.mjs'
    $wrapperScript = Join-Path $PSScriptRoot 'scripts\portfolio-service.vbs'
    if ($task.Actions.Arguments -notcontains ('"' + $serviceScript + '"') -and -not $task.Actions.Arguments.Contains('"' + $wrapperScript + '"')) {
        throw 'The scheduled task belongs to another location. It was not changed.'
    }
    Stop-ScheduledTask -TaskName $taskName
    Unregister-ScheduledTask -TaskName $taskName -Confirm:$false
}
$shortcutPath = Join-Path ([Environment]::GetFolderPath('Startup')) 'Portfolio Website.lnk'
if (Test-Path -LiteralPath $shortcutPath) {
    $shortcut = (New-Object -ComObject WScript.Shell).CreateShortcut($shortcutPath)
    if ($shortcut.TargetPath -eq (Join-Path $PSScriptRoot 'open-portfolio.bat')) {
        Remove-Item -LiteralPath $shortcutPath
    }
}
Write-Output 'Portfolio automatic startup has been disabled.'
