$ErrorActionPreference = 'Stop'
$projectRoot = $PSScriptRoot
$taskName = 'QiuWenhao-Portfolio-5173'
$serviceScript = Join-Path $projectRoot 'scripts\portfolio-service.mjs'
$wrapperScript = Join-Path $projectRoot 'scripts\portfolio-service.vbs'
$nodePath = (Get-Command node.exe -ErrorAction Stop).Source
$wscriptPath = (Get-Command wscript.exe -ErrorAction Stop).Source
$wrapperArguments = '//B //Nologo "' + $wrapperScript + '" "' + $nodePath + '"'
$userName = [System.Security.Principal.WindowsIdentity]::GetCurrent().Name
if (-not (Test-Path -LiteralPath $serviceScript)) { throw "Missing service script: $serviceScript" }
if (-not (Test-Path -LiteralPath (Join-Path $projectRoot 'node_modules\vite\bin\vite.js'))) {
    throw 'Missing project dependencies. Run npm.cmd install in the project folder.'
}
$existing = Get-ScheduledTask -TaskName $taskName -ErrorAction SilentlyContinue
if ($existing -and $existing.Actions.Arguments -notcontains ('"' + $serviceScript + '"') -and $existing.Actions.Arguments -notcontains $wrapperArguments) {
    throw "Task $taskName already belongs to another location. It was not changed."
}
if ($existing -and $existing.State -eq 'Running' -and $existing.Actions.Arguments -notcontains $wrapperArguments) {
    Stop-ScheduledTask -TaskName $taskName
}
$action = New-ScheduledTaskAction -Execute $wscriptPath -Argument $wrapperArguments -WorkingDirectory $projectRoot
$trigger = New-ScheduledTaskTrigger -AtLogOn -User $userName
$principal = New-ScheduledTaskPrincipal -UserId $userName -LogonType Interactive -RunLevel Limited
$settings = New-ScheduledTaskSettingsSet -ExecutionTimeLimit ([TimeSpan]::Zero) -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -StartWhenAvailable -MultipleInstances IgnoreNew -RestartCount 3 -RestartInterval (New-TimeSpan -Minutes 1)
$definition = New-ScheduledTask -Action $action -Trigger $trigger -Principal $principal -Settings $settings -Description 'Portfolio localhost:5173. Starts at sign-in and restarts Vite after an unexpected exit.'
Register-ScheduledTask -TaskName $taskName -InputObject $definition -Force | Out-Null
Start-ScheduledTask -TaskName $taskName
$shortcutPath = Join-Path ([Environment]::GetFolderPath('Startup')) 'Portfolio Website.lnk'
if (Test-Path -LiteralPath $shortcutPath) {
    $shortcut = (New-Object -ComObject WScript.Shell).CreateShortcut($shortcutPath)
    if ($shortcut.TargetPath -eq (Join-Path $projectRoot 'open-portfolio.bat')) {
        Remove-Item -LiteralPath $shortcutPath
    }
}
Write-Output "Installed and started: $taskName"
Write-Output 'Fixed URL: http://127.0.0.1:5173/'
