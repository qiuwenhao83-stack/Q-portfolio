Option Explicit
Dim shell, files, projectRoot, serviceScript, nodePath, exitCode
Set shell = CreateObject("WScript.Shell")
Set files = CreateObject("Scripting.FileSystemObject")
projectRoot = files.GetParentFolderName(files.GetParentFolderName(WScript.ScriptFullName))
serviceScript = files.BuildPath(projectRoot, "scripts\portfolio-service.mjs")
nodePath = WScript.Arguments(0)
shell.CurrentDirectory = projectRoot
Do
    exitCode = shell.Run(Chr(34) & nodePath & Chr(34) & " " & Chr(34) & serviceScript & Chr(34), 0, True)
    WScript.Sleep 2000
Loop
