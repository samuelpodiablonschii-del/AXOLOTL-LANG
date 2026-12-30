@echo off
setlocal EnableExtensions
pushd "%~dp0" >nul 2>nul
if errorlevel 1 goto :failed_no_push

title Axolotl - Windows Desktop Builder
set "ROOT=%~dp0"
set "OUTPUT=%ROOT%Axolotl-build.exe"
set "RESOURCE_OBJ=%ROOT%axolotl-resource.o"
set "RESOURCE_RES=%ROOT%axolotl-resource.res"

echo ========================================
echo       AXOLOTL - WINDOWS DESKTOP BUILD
echo ========================================
echo.

for %%F in ("Axolotl.cpp" "Axolotl-Connect-Windows.cpp" "Axolotl-Art.h" "Axolotl-UI.h" "EditorSources.h" "Axolotl-interpreter.cpp" "Axolotl-VM.cpp" "Checker.cpp" "Axolotl.rc" "resource.h" "tools\generate-studio-icon.cpp" "android-app\app\src\main\assets\axolotl-icon.svg" "axolotl-game-engine\include\axolotl_game_engine.h" "axolotl-game-engine\src\axolotl_game_engine.cpp") do if not exist "%ROOT%%%~F" (
    echo ERROR: Required build file is missing: %%~F
    goto :failed
)

if exist "C:\mingw64\bin\g++.exe" set "PATH=C:\mingw64\bin;%PATH%"
if exist "C:\msys64\mingw64\bin\g++.exe" set "PATH=C:\msys64\mingw64\bin;%PATH%"

where g++.exe >nul 2>nul
if not errorlevel 1 goto :build_mingw

where cl.exe >nul 2>nul
if not errorlevel 1 goto :build_msvc

echo ERROR: No supported C++ compiler was found.
echo Install MinGW-w64 or open a Visual Studio Developer Command Prompt.
goto :failed

:build_mingw
echo Using MinGW:
where g++.exe
where windres.exe >nul 2>nul
if errorlevel 1 (
    echo ERROR: windres.exe was not found.
    goto :failed
)

echo.
echo [0/8] Generating the Axolotl logo...
g++.exe -std=c++17 -O2 "%ROOT%tools\generate-studio-icon.cpp" -o "%ROOT%tools\generate-studio-icon.exe"
if errorlevel 1 goto :failed
"%ROOT%tools\generate-studio-icon.exe" "%ROOT%android-app\app\src\main\assets\axolotl-icon.svg" "%ROOT%axolotl.ico"
if errorlevel 1 goto :failed

echo.
echo [1/8] Compiling the Axolotl icon resource...
windres.exe "%ROOT%Axolotl.rc" -O coff -o "%RESOURCE_OBJ%"
if errorlevel 1 goto :failed

echo.
echo [2/8] Building Axolotl Studio...
g++.exe -std=c++17 -O2 -pipe -static -static-libgcc -static-libstdc++ -mwindows -municode "%ROOT%Axolotl.cpp" "%RESOURCE_OBJ%" -lcomdlg32 -lshell32 -lgdiplus -lgdi32 -luser32 -lwinhttp -lwinspool -lwinmm -ladvapi32 -loleacc -luuid -lole32 -loleaut32 -o "%OUTPUT%"
if errorlevel 1 goto :failed
copy /Y "%OUTPUT%" "%ROOT%Axolotl.exe" >nul
if errorlevel 1 (
    echo WARNING: Could not update the legacy Axolotl.exe alias. Close Axolotl Studio and rebuild.
)
copy /Y "%OUTPUT%" "%ROOT%Axolotl.exe" >nul
if errorlevel 1 goto :failed

echo.
echo [3/8] Building UI-app.exe...
g++.exe -std=c++17 -O2 -pipe -static -static-libgcc -static-libstdc++ -mwindows -municode -DAXOLOTL_FORCE_UI_APP "%ROOT%Axolotl.cpp" "%RESOURCE_OBJ%" -lcomdlg32 -lshell32 -lgdiplus -lgdi32 -luser32 -lwinhttp -lwinmm -ladvapi32 -loleacc -luuid -lole32 -loleaut32 -o "%ROOT%UI-app.exe"
if errorlevel 1 goto :failed

echo.
echo [4/8] Building Console-app.exe...
g++.exe -std=c++17 -O2 -pipe -static -static-libgcc -static-libstdc++ -mwindows -municode -DAXOLOTL_FORCE_CONSOLE_APP "%ROOT%Axolotl.cpp" "%RESOURCE_OBJ%" -lcomdlg32 -lshell32 -lgdiplus -lgdi32 -luser32 -lwinhttp -lwinmm -ladvapi32 -loleacc -luuid -lole32 -loleaut32 -o "%ROOT%Console-app.exe"
if errorlevel 1 goto :failed

echo.
echo [5/8] Building Checker.exe...
g++.exe -std=c++17 -O2 -pipe -static -static-libgcc -static-libstdc++ -mwindows -municode "%ROOT%Checker.cpp" "%RESOURCE_OBJ%" -lshell32 -luser32 -o "%ROOT%Checker.exe"
if errorlevel 1 goto :failed

echo.
echo [6/8] Building standalone Axolotl interpreter (no IDE source assets)...
g++.exe -std=c++17 -O2 -pipe -static -static-libgcc -static-libstdc++ -mconsole -ffunction-sections -fdata-sections "%ROOT%Axolotl-interpreter.cpp" -Wl,--gc-sections -lcomdlg32 -lshell32 -lgdiplus -lgdi32 -luser32 -lwinhttp -lwinmm -ladvapi32 -loleacc -luuid -lole32 -loleaut32 -o "%ROOT%Axolotl-interpreter.exe"
if errorlevel 1 goto :failed

echo.
echo [7/8] Building AXOLOTLVM bytecode compiler/runtime...
g++.exe -std=c++17 -O2 -pipe -static -static-libgcc -static-libstdc++ -Wall -Wextra -pedantic "%ROOT%Axolotl-VM.cpp" -o "%ROOT%AXOLOTLVM.exe"
if errorlevel 1 goto :failed

echo.
echo [8/8] Building Axolotl Connect for Windows...
g++.exe -std=c++17 -O2 -pipe -static -static-libgcc -static-libstdc++ -mwindows -municode "%ROOT%Axolotl-Connect-Windows.cpp" "%RESOURCE_OBJ%" -lwinhttp -lcomctl32 -lcomdlg32 -lgdi32 -luser32 -o "%ROOT%Axolotl-Connect.exe"
if errorlevel 1 goto :failed
copy /Y "%ROOT%Axolotl-Connect.exe" "%ROOT%Axolotl-Connect.exe" >nul
if errorlevel 1 goto :failed
goto :check_output

:build_msvc
echo Using Microsoft C++ compiler:
where cl.exe
where rc.exe >nul 2>nul
if errorlevel 1 (
    echo ERROR: rc.exe was not found. Use a Visual Studio Developer Command Prompt.
    goto :failed
)

echo.
echo [0/8] Generating the Axolotl logo...
cl.exe /nologo /std:c++17 /EHsc /O2 "%ROOT%tools\generate-studio-icon.cpp" /Fe:"%ROOT%tools\generate-studio-icon.exe"
if errorlevel 1 goto :failed
"%ROOT%tools\generate-studio-icon.exe" "%ROOT%android-app\app\src\main\assets\axolotl-icon.svg" "%ROOT%axolotl.ico"
if errorlevel 1 goto :failed

echo.
echo [1/8] Compiling the Axolotl icon resource...
rc.exe /nologo /fo "%RESOURCE_RES%" "%ROOT%Axolotl.rc"
if errorlevel 1 goto :failed

echo.
echo [2/8] Building Axolotl Studio...
cl.exe /nologo /std:c++17 /EHsc /O2 /MT "%ROOT%Axolotl.cpp" "%RESOURCE_RES%" /link /SUBSYSTEM:WINDOWS comdlg32.lib shell32.lib gdiplus.lib user32.lib gdi32.lib winhttp.lib winspool.lib winmm.lib advapi32.lib oleacc.lib uuid.lib ole32.lib oleaut32.lib /OUT:"%OUTPUT%"
if errorlevel 1 goto :failed
copy /Y "%OUTPUT%" "%ROOT%Axolotl.exe" >nul
if errorlevel 1 (
    echo WARNING: Could not update the legacy Axolotl.exe alias. Close Axolotl Studio and rebuild.
)
copy /Y "%OUTPUT%" "%ROOT%Axolotl.exe" >nul
if errorlevel 1 goto :failed

echo.
echo [3/8] Building UI-app.exe...
cl.exe /nologo /std:c++17 /EHsc /O2 /MT /DAXOLOTL_FORCE_UI_APP "%ROOT%Axolotl.cpp" "%RESOURCE_RES%" /link /SUBSYSTEM:WINDOWS comdlg32.lib shell32.lib gdiplus.lib user32.lib gdi32.lib winhttp.lib winmm.lib advapi32.lib oleacc.lib uuid.lib ole32.lib oleaut32.lib /OUT:"%ROOT%UI-app.exe"
if errorlevel 1 goto :failed

echo.
echo [4/8] Building Console-app.exe...
cl.exe /nologo /std:c++17 /EHsc /O2 /MT /DAXOLOTL_FORCE_CONSOLE_APP "%ROOT%Axolotl.cpp" "%RESOURCE_RES%" /link /SUBSYSTEM:WINDOWS comdlg32.lib shell32.lib gdiplus.lib user32.lib gdi32.lib winhttp.lib winmm.lib advapi32.lib oleacc.lib uuid.lib ole32.lib oleaut32.lib /OUT:"%ROOT%Console-app.exe"
if errorlevel 1 goto :failed

echo.
echo [5/8] Building Checker.exe...
cl.exe /nologo /std:c++17 /EHsc /O2 /MT "%ROOT%Checker.cpp" "%RESOURCE_RES%" /link /SUBSYSTEM:WINDOWS shell32.lib user32.lib /OUT:"%ROOT%Checker.exe"
if errorlevel 1 goto :failed

echo.
echo [6/8] Building standalone Axolotl interpreter (no IDE source assets)...
cl.exe /nologo /std:c++17 /EHsc /O2 /MT /Gy /Gw "%ROOT%Axolotl-interpreter.cpp" /link /OPT:REF /SUBSYSTEM:CONSOLE comdlg32.lib shell32.lib gdiplus.lib user32.lib gdi32.lib winhttp.lib winmm.lib advapi32.lib oleacc.lib uuid.lib ole32.lib oleaut32.lib /OUT:"%ROOT%Axolotl-interpreter.exe"
if errorlevel 1 goto :failed

echo.
echo [7/8] Building AXOLOTLVM bytecode compiler/runtime...
cl.exe /nologo /std:c++17 /EHsc /O2 /MT "%ROOT%Axolotl-VM.cpp" /link /SUBSYSTEM:CONSOLE /OUT:"%ROOT%AXOLOTLVM.exe"
if errorlevel 1 goto :failed

echo.
echo [8/8] Building Axolotl Connect for Windows...
cl.exe /nologo /std:c++17 /EHsc /O2 /MT "%ROOT%Axolotl-Connect-Windows.cpp" "%RESOURCE_RES%" /link /SUBSYSTEM:WINDOWS winhttp.lib comctl32.lib comdlg32.lib gdi32.lib user32.lib /OUT:"%ROOT%Axolotl-Connect.exe"
if errorlevel 1 goto :failed
copy /Y "%ROOT%Axolotl-Connect.exe" "%ROOT%Axolotl-Connect.exe" >nul
if errorlevel 1 goto :failed

:check_output
for %%F in ("%ROOT%Axolotl-build.exe" "%ROOT%Axolotl.exe" "%ROOT%Axolotl.exe" "%ROOT%UI-app.exe" "%ROOT%Console-app.exe" "%ROOT%Checker.exe" "%ROOT%Axolotl-interpreter.exe" "%ROOT%AXOLOTLVM.exe" "%ROOT%Axolotl-Connect.exe" "%ROOT%Axolotl-Connect.exe") do (
    if not exist "%%~F" (
        echo ERROR: The build did not produce %%~nxF.
        goto :failed
    )
    for %%S in ("%%~F") do if %%~zS LEQ 0 (
        echo ERROR: %%~nxF is empty.
        goto :failed
    )
)

echo.
echo ========================================
echo           BUILD SUCCESSFUL
echo ========================================
echo Created:
echo   %ROOT%Checker.exe  (source checker and launcher)
echo   %ROOT%UI-app.exe
echo   %ROOT%Console-app.exe
echo   %ROOT%Axolotl-interpreter.exe  (legacy source interpreter; no IDE assets)
echo   %ROOT%AXOLOTLVM.exe  (portable bytecode compiler and VM)
echo   %ROOT%Axolotl-Connect.exe  (Axolotl collaboration and live file sync)
echo   %ROOT%Axolotl-Connect.exe  (legacy compatibility alias)
echo   %ROOT%Axolotl.exe  (primary desktop editor)
echo   %ROOT%Axolotl.exe  (legacy compatibility alias)
echo.
echo Double-click an .axo file after installing the Axolotl file handler. Legacy .trg files remain supported.
goto :success

:failed
echo.
echo ========================================
echo             BUILD FAILED
echo ========================================
echo The build output above contains the compiler error.
popd
if not defined CI if not defined AXOLOTL_NO_PAUSE pause
endlocal
exit /b 1

:success
popd
if not defined CI if not defined AXOLOTL_NO_PAUSE pause
endlocal
exit /b 0

:failed_no_push
echo ERROR: Could not enter the Axolotl repository folder.
if not defined CI if not defined AXOLOTL_NO_PAUSE pause
endlocal
exit /b 1
