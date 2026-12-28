' Starts the whole project without any console window, then opens the game.
Set fso = CreateObject("Scripting.FileSystemObject")
Set sh = CreateObject("WScript.Shell")
root = fso.GetParentFolderName(WScript.ScriptFullName)
sh.CurrentDirectory = root
' 0 = hidden window, False = do not wait (servers keep running in the background)
sh.Run "cmd /c node start-all.js", 0, False
WScript.Sleep 3000
sh.Run "http://localhost:3000", 1, False
