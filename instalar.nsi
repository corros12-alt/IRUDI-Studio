Unicode true
RequestExecutionLevel user
Target amd64-unicode
SetCompressor /SOLID lzma
!include "MUI2.nsh"
!include "LogicLib.nsh"
Name "IRUDI Studio 1.0"
OutFile "IRUDI-Studio-1.0-Windows-x64.exe"
InstallDir "$LOCALAPPDATA\Programs\IRUDI Studio"
Icon "desktop/icons/icon.ico"
UninstallIcon "desktop/icons/icon.ico"
VIProductVersion "1.0.0.0"
VIAddVersionKey "ProductName" "IRUDI Studio"
VIAddVersionKey "FileDescription" "Instalador de IRUDI Studio para Windows x64"
VIAddVersionKey "FileVersion" "1.0.0"
VIAddVersionKey "LegalCopyright" "IRUDI Studio"
!define MUI_ABORTWARNING
!define MUI_FINISHPAGE_RUN "$INSTDIR\IRUDI-Studio.exe"
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "Spanish"
!define UNKEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\IRUDIStudio"
!define CL "Software\Classes"
Section "IRUDI Studio"
 SetShellVarContext current
 SetOutPath "$INSTDIR"
 File "release/IRUDI-Studio.exe"
 File "release/WebView2Loader.dll"
 File "release/LEEME.txt"
 File "release/AVISOS.txt"
 WriteUninstaller "$INSTDIR\Desinstalar.exe"
 CreateShortcut "$SMPROGRAMS\IRUDI Studio.lnk" "$INSTDIR\IRUDI-Studio.exe"
 CreateShortcut "$DESKTOP\IRUDI Studio.lnk" "$INSTDIR\IRUDI-Studio.exe"
 WriteRegStr HKCU "${UNKEY}" "DisplayName" "IRUDI Studio"
 WriteRegStr HKCU "${UNKEY}" "DisplayVersion" "1.0.0"
 WriteRegStr HKCU "${UNKEY}" "InstallLocation" "$INSTDIR"
 WriteRegStr HKCU "${UNKEY}" "DisplayIcon" "$INSTDIR\IRUDI-Studio.exe"
 WriteRegStr HKCU "${UNKEY}" "UninstallString" '"$INSTDIR\Desinstalar.exe"'
 WriteRegStr HKCU "${CL}\IRUDIStudio.Project" "" "Proyecto de IRUDI Studio"
 WriteRegStr HKCU "${CL}\IRUDIStudio.Project\DefaultIcon" "" "$INSTDIR\IRUDI-Studio.exe,0"
 WriteRegStr HKCU "${CL}\IRUDIStudio.Project\shell\open\command" "" '"$INSTDIR\IRUDI-Studio.exe" "%1"'
 WriteRegStr HKCU "${CL}\.irudi\OpenWithProgids" "IRUDIStudio.Project" ""
 ReadRegStr $0 HKCR ".irudi" ""
 ${If} $0 == ""
 WriteRegStr HKCU "${CL}\.irudi" "" "IRUDIStudio.Project"
 ${EndIf}
 System::Call 'shell32::SHChangeNotify(i 0x08000000, i 0, p 0, p 0)'
SectionEnd
Section "Uninstall"
 SetShellVarContext current
 Delete "$SMPROGRAMS\IRUDI Studio.lnk"
 Delete "$DESKTOP\IRUDI Studio.lnk"
 DeleteRegKey HKCU "${UNKEY}"
 ReadRegStr $0 HKCU "${CL}\.irudi" ""
 ${If} $0 == "IRUDIStudio.Project"
 DeleteRegValue HKCU "${CL}\.irudi" ""
 ${EndIf}
 DeleteRegValue HKCU "${CL}\.irudi\OpenWithProgids" "IRUDIStudio.Project"
 DeleteRegKey /ifempty HKCU "${CL}\.irudi\OpenWithProgids"
 DeleteRegKey /ifempty HKCU "${CL}\.irudi"
 DeleteRegKey HKCU "${CL}\IRUDIStudio.Project"
 System::Call 'shell32::SHChangeNotify(i 0x08000000, i 0, p 0, p 0)'
 Delete "$INSTDIR\IRUDI-Studio.exe"
 Delete "$INSTDIR\WebView2Loader.dll"
 Delete "$INSTDIR\LEEME.txt"
 Delete "$INSTDIR\AVISOS.txt"
 Delete "$INSTDIR\Desinstalar.exe"
 RMDir "$INSTDIR"
SectionEnd
