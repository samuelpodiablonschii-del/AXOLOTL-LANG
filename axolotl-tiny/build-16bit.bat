@echo off
setlocal
pushd "%~dp0" || exit /b 1
where wcc.exe >nul 2>nul
if errorlevel 1 (
    echo ERROR: Open Watcom wcc.exe was not found on PATH.
    echo Install Open Watcom C/C++ and run this script from its configured environment.
    popd
    exit /b 1
)
if not exist build mkdir build
wcc.exe -q -bt=dos -ms -za -i=. -fo=build\axolotl_tiny.obj axolotl_tiny.c
if errorlevel 1 (
    echo ERROR: 16-bit DOS tiny runtime compilation failed.
    popd
    exit /b 1
)
echo Created axolotl-tiny\build\axolotl_tiny.obj for 16-bit DOS small model.
popd
endlocal
