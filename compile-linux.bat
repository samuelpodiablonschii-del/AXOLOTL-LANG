@echo off
setlocal EnableExtensions
pushd "%~dp0" >nul 2>nul
if errorlevel 1 goto :failed

title Axolotl - Linux Builder
set "ROOT=%~dp0"
set "WSL_ROOT="

echo ========================================
echo          Axolotl - LINUX BUILD
echo ========================================
echo.
echo This build uses WSL and the Linux g++ compiler.
echo Linux Axolotl Studio is built as a native SDL2 editor.
echo.

where wsl.exe >nul 2>nul
if errorlevel 1 (
    echo ERROR: WSL was not found. Install and configure WSL first.
    goto :failed
)

for /f "delims=" %%P in ('wsl.exe wslpath -a "%ROOT%" 2^>nul') do set "WSL_ROOT=%%P"
if not defined WSL_ROOT (
    echo ERROR: Could not convert the project path for WSL.
    goto :failed
)

if not exist "%ROOT%axolotl-linux-launcher.cpp" (
    echo ERROR: axolotl-linux-launcher.cpp is missing.
    goto :failed
)
if not exist "%ROOT%Axolotl.cpp" (
    echo ERROR: Axolotl.cpp is missing.
    goto :failed
)
if not exist "%ROOT%EditorSources.h" (
    echo ERROR: EditorSources.h is missing.
    goto :failed
)
if not exist "%ROOT%Axolotl-Linux-UI.inc" (
    echo ERROR: Axolotl-Linux-UI.inc is missing.
    goto :failed
)
if not exist "%ROOT%Axolotl-Linux-Studio.inc" (
    echo ERROR: Axolotl-Linux-Studio.inc is missing.
    goto :failed
)

echo Checking the WSL C++ compiler and SDL2 development libraries...
wsl.exe bash -lc "command -v g++ >/dev/null 2>&1 && command -v pkg-config >/dev/null 2>&1 && pkg-config --exists sdl2 SDL2_ttf"
if errorlevel 1 (
    echo ERROR: Linux build dependencies are missing inside WSL.
    echo Install them with:
    echo sudo apt install build-essential pkg-config libsdl2-dev libsdl2-ttf-dev fonts-dejavu-core
    goto :failed
)

echo.
echo [1/2] Building libaxolotl.so...
wsl.exe bash -lc "cd '%WSL_ROOT%' && g++ -std=c++17 -O2 -pipe -fPIC -shared -pthread -DAXOLOTL_BUILD_SHARED Axolotl.cpp -o libaxolotl.so $(pkg-config --cflags --libs sdl2 SDL2_ttf)"
if errorlevel 1 goto :failed

echo.
echo [2/2] Building the Linux command-line launcher...
wsl.exe bash -lc "cd '%WSL_ROOT%' && g++ -std=c++17 -O2 -pipe -pthread axolotl-linux-launcher.cpp -L. -laxolotl -Wl,-rpath,'$ORIGIN' -o axolotl-linux && chmod +x axolotl-linux"
if errorlevel 1 goto :failed

echo.
echo ========================================
echo           LINUX BUILD SUCCESSFUL
echo ========================================
echo Created:
echo   libaxolotl.so
echo   axolotl-linux
echo   install-linux.sh  (registers .axo and legacy .trg file associations)
echo.
echo Run from WSL/Linux:
echo   ./axolotl-linux                  (open Axolotl Studio)\necho   ./axolotl-linux edit file.axo    (edit a file)\necho   ./axolotl-linux your-program.axo
echo.
echo Keep libaxolotl.so beside axolotl-linux.
goto :success

:failed
echo.
echo ========================================
echo             LINUX BUILD FAILED
echo ========================================
echo Check the WSL/compiler error above.
popd
if not defined CI if not defined AXOLOTL_NO_PAUSE pause
endlocal
exit /b 1

:success
popd
if not defined CI if not defined AXOLOTL_NO_PAUSE pause
endlocal
exit /b 0
