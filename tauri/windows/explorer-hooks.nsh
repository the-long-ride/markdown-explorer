Var ME_CreateDesktopShortcut
Var ME_CreateStartMenuShortcut
Var ME_AddMarkdownContext
Var ME_AddFolderContext
Var ME_DesktopShortcutCheckbox
Var ME_StartMenuShortcutCheckbox
Var ME_MarkdownContextCheckbox
Var ME_FolderContextCheckbox

; Tauri includes installerHooks before it declares the built-in NSIS pages, so
; this direct declaration becomes a real installer page. A custom macro is not
; used because Tauri's default template would never invoke it.
Page custom MarkdownExplorerOptions MarkdownExplorerOptionsLeave

Function MarkdownExplorerOptions
  ${If} $PassiveMode = 1
    Abort
  ${EndIf}

  !insertmacro MUI_HEADER_TEXT "Markdown Explorer options" "Choose the shortcuts and File Explorer integration to install."
  nsDialogs::Create 1018
  Pop $0

  ${NSD_CreateCheckbox} 0 8u 100% 12u "Create desktop shortcut"
  Pop $ME_DesktopShortcutCheckbox


  ${NSD_CreateCheckbox} 0 28u 100% 12u "Add Markdown Explorer to Start menu"
  Pop $ME_StartMenuShortcutCheckbox
  ${NSD_Check} $ME_StartMenuShortcutCheckbox

  ${NSD_CreateCheckbox} 0 48u 100% 24u "Add Markdown Explorer to .md and .mdx context menus"
  Pop $ME_MarkdownContextCheckbox
  ${NSD_Check} $ME_MarkdownContextCheckbox

  ${NSD_CreateCheckbox} 0 78u 100% 24u "Add Open Folder in Markdown Explorer to File Explorer"
  Pop $ME_FolderContextCheckbox
  ${NSD_Check} $ME_FolderContextCheckbox

  nsDialogs::Show
FunctionEnd

Function MarkdownExplorerOptionsLeave
  ${NSD_GetState} $ME_DesktopShortcutCheckbox $ME_CreateDesktopShortcut
  ${NSD_GetState} $ME_StartMenuShortcutCheckbox $ME_CreateStartMenuShortcut
  ${NSD_GetState} $ME_MarkdownContextCheckbox $ME_AddMarkdownContext
  ${NSD_GetState} $ME_FolderContextCheckbox $ME_AddFolderContext
FunctionEnd

Function un.RemoveTempEntries
  Exch $R0
  Push $R1
  Push $R2
  FindFirst $R1 $R2 "$TEMP\$R0"
  un_temp_loop:
    StrCmp $R2 "" un_temp_done
    StrCmp $R2 "." un_temp_next
    StrCmp $R2 ".." un_temp_next
    IfFileExists "$TEMP\$R2\*.*" 0 un_temp_file
      RMDir /r "$TEMP\$R2"
      Goto un_temp_next
    un_temp_file:
      Delete "$TEMP\$R2"
    un_temp_next:
      FindNext $R1 $R2
      Goto un_temp_loop
  un_temp_done:
    FindClose $R1
  Pop $R2
  Pop $R1
  Pop $R0
FunctionEnd

!macro NSIS_HOOK_PREINSTALL
!macroend

!macro NSIS_HOOK_POSTINSTALL
  ${If} $ME_CreateDesktopShortcut == ${BST_CHECKED}
    Call CreateOrUpdateDesktopShortcut
  ${EndIf}
  ${If} $ME_CreateDesktopShortcut != ${BST_CHECKED}
    Delete "$DESKTOP\Markdown Explorer.lnk"
  ${EndIf}
  ${If} $ME_CreateStartMenuShortcut == ${BST_CHECKED}
    CreateDirectory "$SMPROGRAMS\Markdown Explorer"
    CreateShortCut "$SMPROGRAMS\Markdown Explorer\Markdown Explorer.lnk" "$INSTDIR\${MAINBINARYNAME}.exe"
  ${Else}
    Delete "$SMPROGRAMS\Markdown Explorer\Markdown Explorer.lnk"
    RMDir "$SMPROGRAMS\Markdown Explorer"
  ${EndIf}
  ${If} $ME_AddMarkdownContext == ${BST_CHECKED}
    WriteRegStr HKCU "Software\Classes\SystemFileAssociations\.md\shell\MarkdownExplorer" "" "Open in Markdown Explorer"
    WriteRegStr HKCU "Software\Classes\SystemFileAssociations\.md\shell\MarkdownExplorer" "Icon" '"$INSTDIR\${MAINBINARYNAME}.exe",0'
    WriteRegStr HKCU "Software\Classes\SystemFileAssociations\.md\shell\MarkdownExplorer\command" "" '"$INSTDIR\${MAINBINARYNAME}.exe" "%1"'
    WriteRegStr HKCU "Software\Classes\SystemFileAssociations\.md\shell\MarkdownExplorerWithFolder" "" "Open in Markdown Explorer with this folder"
    WriteRegStr HKCU "Software\Classes\SystemFileAssociations\.md\shell\MarkdownExplorerWithFolder" "Icon" '"$INSTDIR\${MAINBINARYNAME}.exe",0'
    WriteRegStr HKCU "Software\Classes\SystemFileAssociations\.md\shell\MarkdownExplorerWithFolder\command" "" '"$INSTDIR\${MAINBINARYNAME}.exe" --open-with-folder "%1"'
    WriteRegStr HKCU "Software\Classes\SystemFileAssociations\.mdx\shell\MarkdownExplorer" "" "Open in Markdown Explorer"
    WriteRegStr HKCU "Software\Classes\SystemFileAssociations\.mdx\shell\MarkdownExplorer" "Icon" '"$INSTDIR\${MAINBINARYNAME}.exe",0'
    WriteRegStr HKCU "Software\Classes\SystemFileAssociations\.mdx\shell\MarkdownExplorer\command" "" '"$INSTDIR\${MAINBINARYNAME}.exe" "%1"'
    WriteRegStr HKCU "Software\Classes\SystemFileAssociations\.mdx\shell\MarkdownExplorerWithFolder" "" "Open in Markdown Explorer with this folder"
    WriteRegStr HKCU "Software\Classes\SystemFileAssociations\.mdx\shell\MarkdownExplorerWithFolder" "Icon" '"$INSTDIR\${MAINBINARYNAME}.exe",0'
    WriteRegStr HKCU "Software\Classes\SystemFileAssociations\.mdx\shell\MarkdownExplorerWithFolder\command" "" '"$INSTDIR\${MAINBINARYNAME}.exe" --open-with-folder "%1"'
  ${EndIf}
  ${If} $ME_AddFolderContext == ${BST_CHECKED}
    WriteRegStr HKCU "Software\Classes\Directory\shell\MarkdownExplorer" "" "Open Folder in Markdown Explorer"
    WriteRegStr HKCU "Software\Classes\Directory\shell\MarkdownExplorer" "Icon" '"$INSTDIR\${MAINBINARYNAME}.exe",0'
    WriteRegStr HKCU "Software\Classes\Directory\shell\MarkdownExplorer\command" "" '"$INSTDIR\${MAINBINARYNAME}.exe" "%1"'
    WriteRegStr HKCU "Software\Classes\Directory\Background\shell\MarkdownExplorer" "" "Open Folder in Markdown Explorer"
    WriteRegStr HKCU "Software\Classes\Directory\Background\shell\MarkdownExplorer" "Icon" '"$INSTDIR\${MAINBINARYNAME}.exe",0'
    WriteRegStr HKCU "Software\Classes\Directory\Background\shell\MarkdownExplorer\command" "" '"$INSTDIR\${MAINBINARYNAME}.exe" "%V"'
  ${EndIf}
!macroend

!macro NSIS_HOOK_PREUNINSTALL
  ; Silent/passive uninstalls skip the confirm page checkbox, so accept the same
  ; opt-in flag as the Electron uninstaller to remove all app data.
  Push $R0
  ClearErrors
  ${GetOptions} $CMDLINE "--delete-app-data" $R0
  ${IfNot} ${Errors}
    StrCpy $DeleteAppDataCheckboxState 1
  ${EndIf}
  ClearErrors
  ${GetOptions} $CMDLINE "/DELETEAPPDATA" $R0
  ${IfNot} ${Errors}
    StrCpy $DeleteAppDataCheckboxState 1
  ${EndIf}
  Pop $R0
  Delete "$DESKTOP\Markdown Explorer.lnk"
  Delete "$SMPROGRAMS\Markdown Explorer\Markdown Explorer.lnk"
  RMDir "$SMPROGRAMS\Markdown Explorer"
  DeleteRegKey HKCU "Software\Classes\SystemFileAssociations\.md\shell\MarkdownExplorer"
  DeleteRegKey HKCU "Software\Classes\SystemFileAssociations\.md\shell\MarkdownExplorerWithFolder"
  DeleteRegKey HKCU "Software\Classes\SystemFileAssociations\.mdx\shell\MarkdownExplorer"
  DeleteRegKey HKCU "Software\Classes\SystemFileAssociations\.mdx\shell\MarkdownExplorerWithFolder"
  DeleteRegKey HKCU "Software\Classes\Directory\shell\MarkdownExplorer"
  DeleteRegKey HKCU "Software\Classes\Directory\Background\shell\MarkdownExplorer"
!macroend

!macro NSIS_HOOK_POSTUNINSTALL
  ${If} $DeleteAppDataCheckboxState = 1
  ${AndIf} $UpdateMode <> 1
    SetShellVarContext current
    RMDir /r "$APPDATA\com.the-long-ride.markdown-explorer"
    RMDir /r "$LOCALAPPDATA\com.the-long-ride.markdown-explorer"
    RMDir /r "$LOCALAPPDATA\com.the-long-ride.markdown-explorer-updater"
    RMDir /r "$TEMP\markdown-explorer-updater"
    RMDir /r "$TEMP\markdown-explorer-external-open"
    Push "markdown-explorer-*"
    Call un.RemoveTempEntries
    Push "md-explorer-*"
    Call un.RemoveTempEntries
    Push "Markdown Explorer*"
    Call un.RemoveTempEntries
    Push "com.the-long-ride.markdown-explorer*"
    Call un.RemoveTempEntries
    Push "com.thelongride.markdownexplorer*"
    Call un.RemoveTempEntries
  ${EndIf}
!macroend
