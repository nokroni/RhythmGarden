Option Explicit
Dim shell, fso, folder, result
Set shell = CreateObject("WScript.Shell")
Set fso = CreateObject("Scripting.FileSystemObject")
folder = fso.GetParentFolderName(WScript.ScriptFullName)
shell.CurrentDirectory = folder

If Not fso.FileExists(fso.BuildPath(folder, "node_modules\electron\dist\electron.exe")) Then
  MsgBox "RhythmGarden's local dependencies are missing. Please restore the project folder before opening the app.", vbExclamation, "RhythmGarden"
  WScript.Quit 1
End If

' Run the same local app as the development launcher so existing session data stays available.
' The command window is hidden; it exits when the app closes.
result = shell.Run("cmd.exe /d /c npm run desktop", 0, True)
If result <> 0 Then
  MsgBox "RhythmGarden could not start. It may already be open, or its local server may be in use. Close the existing app and try again.", vbExclamation, "RhythmGarden"
End If
