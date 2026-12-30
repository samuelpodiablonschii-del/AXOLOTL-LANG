@echo off
setlocal
pushd "%~dp0" || exit /b 1
if exist "C:\mingw64\bin\g++.exe" set "PATH=C:\mingw64\bin;%PATH%"
if exist "C:\msys64\mingw64\bin\g++.exe" set "PATH=C:\msys64\mingw64\bin;%PATH%"
where g++.exe >nul 2>nul
if errorlevel 1 (
  echo ERROR: MinGW-w64 g++ was not found.
  popd
  exit /b 1
)
g++ -std=c++17 -O2 -Wall -Wextra -pedantic axolotl_native.cpp -o axolotl-native.exe
if errorlevel 1 (
  echo ERROR: Native compiler build failed.
  popd
  exit /b 1
)
echo Built axolotl-native.exe
echo Usage: axolotl-native.exe tests\basic.trg output.elf
popd
endlocal
