' Starts only the admin panel without a console window, then opens it.
Set fso = CreateObject("Scripting.FileSystemObject")
Set sh = CreateObject("WScript.Shell")
folder = fso.GetParentFolderName(WScript.ScriptFullName)
sh.CurrentDirectory = folder
' 0 = hidden window, False = do not wait
sh.Run "cmd /c node admin-server.js", 0, False
WScript.Sleep 2500
sh.Run "http://localhost:3001", 1, False
