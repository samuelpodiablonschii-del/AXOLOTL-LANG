@echo off
setlocal
pushd "%~dp0" || exit /b 1
where gcc.exe >nul 2>nul
if errorlevel 1 (
    echo ERROR: gcc.exe was not found. Install MinGW-w64 and add it to PATH.
    popd
    exit /b 1
)
if not exist build\axolotl-c-runtime mkdir build\axolotl-c-runtime
for /f "delims=" %%M in ('gcc.exe -dumpmachine') do set TARGET_MACHINE=%%M
set ASM_DEFINE=
set FAST_ASM=
if "%TARGET_MACHINE:~0,6%"=="x86_64" set ASM_DEFINE=-DAXOLOTL_HAVE_ASM=1
if "%TARGET_MACHINE:~0,4%"=="i686" set ASM_DEFINE=-DAXOLOTL_HAVE_ASM=1
if "%TARGET_MACHINE:~0,4%"=="i386" set ASM_DEFINE=-DAXOLOTL_HAVE_ASM=1
if "%TARGET_MACHINE:~0,7%"=="aarch64" set ASM_DEFINE=-DAXOLOTL_HAVE_ASM=1
if "%TARGET_MACHINE:~0,3%"=="arm" set ASM_DEFINE=-DAXOLOTL_HAVE_ASM=1
set SOURCES=axolotl-c\runtime\src\axolotl_memory.c axolotl-c\runtime\src\axolotl_string.c axolotl-c\runtime\src\axolotl_value.c axolotl-c\runtime\src\axolotl_diagnostic.c axolotl-c\runtime\src\axolotl_platform.c axolotl-c\runtime\src\axolotl_lexer.c axolotl-c\runtime\src\axolotl_parser.c axolotl-c\runtime\src\axolotl_safety.c axolotl-c\runtime\src\axolotl_vm.c axolotl-c\runtime\src\axolotl_regex.c axolotl-c\runtime\src\axolotl_database.c axolotl-c\runtime\src\axolotl_network.c axolotl-c\runtime\src\axolotl_fast.c
if defined ASM_DEFINE set SOURCES=%SOURCES% axolotl-c\runtime\src\axolotl_fast_arch.S
if defined ASM_DEFINE set FAST_ASM=axolotl-c\runtime\src\axolotl_fast_arch.S

gcc.exe -std=c11 -O2 -Wall -Wextra -Wpedantic %ASM_DEFINE% -Iaxolotl-c\runtime\include %SOURCES% axolotl-c\runtime\tests\runtime_smoke.c -lm -o build\axolotl-c-runtime\runtime-smoke.exe
if errorlevel 1 ( echo C runtime build failed. & popd & exit /b 1 )
build\axolotl-c-runtime\runtime-smoke.exe
if errorlevel 1 ( echo C runtime tests failed. & popd & exit /b 1 )

gcc.exe -std=c11 -O2 -Wall -Wextra -Wpedantic %ASM_DEFINE% -Iaxolotl-c\runtime\include axolotl-c\runtime\src\axolotl_fast.c %FAST_ASM% axolotl-c\runtime\tests\fast_smoke.c -o build\axolotl-c-runtime\fast-smoke.exe
if errorlevel 1 ( echo Fast primitive build failed. & popd & exit /b 1 )
build\axolotl-c-runtime\fast-smoke.exe
if errorlevel 1 ( echo Fast primitive tests failed. & popd & exit /b 1 )

gcc.exe -std=c11 -O2 -Wall -Wextra -Wpedantic -Iaxolotl-c\runtime\include axolotl-c\runtime\src\axolotl_fast.c axolotl-c\runtime\tests\fast_smoke.c -o build\axolotl-c-runtime\fast-fallback-smoke.exe
if errorlevel 1 ( echo C fallback build failed. & popd & exit /b 1 )
build\axolotl-c-runtime\fast-fallback-smoke.exe
if errorlevel 1 ( echo C fallback tests failed. & popd & exit /b 1 )

gcc.exe -std=c11 -O2 -Wall -Wextra -Wpedantic %ASM_DEFINE% -Iaxolotl-c\runtime\include %SOURCES% axolotl-c\runtime\tests\lexer_smoke.c -lm -o build\axolotl-c-runtime\lexer-smoke.exe
if errorlevel 1 ( echo Lexer test build failed. & popd & exit /b 1 )
build\axolotl-c-runtime\lexer-smoke.exe
if errorlevel 1 ( echo Lexer tests failed. & popd & exit /b 1 )

gcc.exe -std=c11 -O2 -Wall -Wextra -Wpedantic %ASM_DEFINE% -Iaxolotl-c\runtime\include %SOURCES% axolotl-c\runtime\tests\parser_smoke.c -lm -o build\axolotl-c-runtime\parser-smoke.exe
if errorlevel 1 ( echo Parser test build failed. & popd & exit /b 1 )
build\axolotl-c-runtime\parser-smoke.exe
if errorlevel 1 ( echo Parser tests failed. & popd & exit /b 1 )

gcc.exe -std=c11 -O2 -Wall -Wextra -Wpedantic %ASM_DEFINE% -Iaxolotl-c\runtime\include %SOURCES% axolotl-c\runtime\tests\safety_smoke.c -lm -o build\axolotl-c-runtime\safety-smoke.exe
if errorlevel 1 ( echo Safety test build failed. & popd & exit /b 1 )
build\axolotl-c-runtime\safety-smoke.exe
if errorlevel 1 ( echo Safety tests failed. & popd & exit /b 1 )

gcc.exe -std=c11 -O2 -Wall -Wextra -Wpedantic %ASM_DEFINE% -Iaxolotl-c\runtime\include %SOURCES% axolotl-c\runtime\tests\vm_smoke.c -lm -o build\axolotl-c-runtime\vm-smoke.exe
if errorlevel 1 ( echo VM test build failed. & popd & exit /b 1 )
build\axolotl-c-runtime\vm-smoke.exe
if errorlevel 1 ( echo VM tests failed. & popd & exit /b 1 )

gcc.exe -std=c11 -O2 -Wall -Wextra -Wpedantic %ASM_DEFINE% -Iaxolotl-c\runtime\include %SOURCES% axolotl-c\runtime\src\axolotl_cli.c -lm -o build\axolotl-c-runtime\axolotl-c.exe
if errorlevel 1 ( echo Axolotl-C CLI build failed. & popd & exit /b 1 )
build\axolotl-c-runtime\axolotl-c.exe --version
if errorlevel 1 ( echo Axolotl-C CLI version test failed. & popd & exit /b 1 )
set "CLI_OUTPUT="
for /f "delims=" %%A in ('build\axolotl-c-runtime\axolotl-c.exe run axolotl-c\runtime\tests\cli\smoke.trg') do set "CLI_OUTPUT=%%A"
if not "%CLI_OUTPUT%"=="23" ( echo Axolotl-C CLI source execution test failed: "%CLI_OUTPUT%" & popd & exit /b 1 )
build\axolotl-c-runtime\axolotl-c.exe compile axolotl-c\runtime\tests\cli\smoke.trg -o build\axolotl-c-runtime\cli-smoke.axolotlc
if errorlevel 1 ( echo Axolotl-C bytecode compile test failed. & popd & exit /b 1 )
set "BYTECODE_OUTPUT="
for /f "delims=" %%A in ('build\axolotl-c-runtime\axolotl-c.exe run build\axolotl-c-runtime\cli-smoke.axolotlc') do set "BYTECODE_OUTPUT=%%A"
if not "%BYTECODE_OUTPUT%"=="23" ( echo Axolotl-C bytecode execution test failed: "%BYTECODE_OUTPUT%" & popd & exit /b 1 )
del /q build\axolotl-c-runtime\cli-smoke.axolotlc 2>nul
build\axolotl-c-runtime\axolotl-c.exe build axolotl-c\runtime\tests\cli\smoke.trg -o build\axolotl-c-runtime\standalone.exe
if errorlevel 1 ( echo Standalone executable build failed. & popd & exit /b 1 )
set "STANDALONE_OUTPUT="
for /f "delims=" %%A in ('build\axolotl-c-runtime\standalone.exe') do set "STANDALONE_OUTPUT=%%A"
if not "%STANDALONE_OUTPUT%"=="23" ( echo Standalone executable smoke test failed: "%STANDALONE_OUTPUT%" & popd & exit /b 1 )
del /q build\axolotl-c-runtime\standalone.exe 2>nul

gcc.exe -std=c89 -pedantic -Wall -Wextra -Iaxolotl-tiny axolotl-tiny\axolotl_tiny.c axolotl-tiny\tests\tiny_smoke.c -o build\axolotl-c-runtime\tiny-smoke.exe
if errorlevel 1 ( echo Tiny runtime build failed. & popd & exit /b 1 )
build\axolotl-c-runtime\tiny-smoke.exe
if errorlevel 1 ( echo Tiny runtime tests failed. & popd & exit /b 1 )

echo Axolotl C runtime, fast primitives, tiny runtime, frontend, bytecode VM and CLI tests passed.
popd
endlocal
