@echo off
setlocal EnableExtensions
pushd "%~dp0\..\.." || exit /b 1
if not exist "AXOLOTLVM.exe" (
  echo Build the VM first with build-axolotlvm.bat
  popd
  exit /b 1
)
if exist ".axolotlvm-test" rmdir /s /q ".axolotlvm-test"
mkdir ".axolotlvm-test"
AXOLOTLVM.exe compile tests\vm\memory.trg -o .axolotlvm-test\memory.trgb
if errorlevel 1 goto :failed
AXOLOTLVM.exe run .axolotlvm-test\memory.trgb > .axolotlvm-test\memory.actual.txt
if errorlevel 1 goto :failed
fc /b tests\vm\memory.expected .axolotlvm-test\memory.actual.txt
if errorlevel 1 goto :failed
AXOLOTLVM.exe compile tests\vm\memory-variants.trg -o .axolotlvm-test\memory-variants.trgb
if errorlevel 1 goto :failed
AXOLOTLVM.exe run .axolotlvm-test\memory-variants.trgb > .axolotlvm-test\memory-variants.actual.txt
if errorlevel 1 goto :failed
fc /b tests\vm\memory-variants.expected .axolotlvm-test\memory-variants.actual.txt
if errorlevel 1 goto :failed
g++ -std=c++17 -O2 -Wall -Wextra -pedantic tests\memory_library_smoke.cpp -o .axolotlvm-test\memory-library-smoke.exe
if errorlevel 1 goto :failed
g++ -std=c++17 -O2 -Wall -Wextra -pedantic tests\memory_variant_smoke.cpp -o .axolotlvm-test\memory-variant-smoke.exe
if errorlevel 1 goto :failed
.axolotlvm-test\memory-variant-smoke.exe
if errorlevel 1 goto :failed
.axolotlvm-test\memory-library-smoke.exe
if errorlevel 1 goto :failed
AXOLOTLVM.exe compile tests\vm\core.trg -o .axolotlvm-test\core.trgb
if errorlevel 1 goto :failed
AXOLOTLVM.exe run .axolotlvm-test\core.trgb > .axolotlvm-test\actual.txt
if errorlevel 1 goto :failed
fc /b tests\vm\core.expected .axolotlvm-test\actual.txt
if errorlevel 1 goto :failed
AXOLOTLVM.exe compile tests\vm\unknown-identifiers.trg -o .axolotlvm-test\unknown-identifiers.trgb > .axolotlvm-test\unknown-identifiers.compile.out 2> .axolotlvm-test\unknown-identifiers.compile.err
if errorlevel 1 goto :failed
findstr /c:wsup .axolotlvm-test\unknown-identifiers.compile.err >nul
if errorlevel 1 goto :failed
findstr /c:"did you mean" .axolotlvm-test\unknown-identifiers.compile.err >nul
if errorlevel 1 goto :failed
AXOLOTLVM.exe run .axolotlvm-test\unknown-identifiers.trgb > .axolotlvm-test\unknown-identifiers.actual.txt
if errorlevel 1 goto :failed
fc /b tests\vm\unknown-identifiers.expected .axolotlvm-test\unknown-identifiers.actual.txt
if errorlevel 1 goto :failed
AXOLOTLVM.exe compile tests\vm\stack-trace.trg -o .axolotlvm-test\stack-trace.trgb
if errorlevel 1 goto :failed
AXOLOTLVM.exe run .axolotlvm-test\stack-trace.trgb > .axolotlvm-test\stack-trace.out 2> .axolotlvm-test\stack-trace.err
if not errorlevel 1 goto :failed
findstr /c:"at inner_task" .axolotlvm-test\stack-trace.err >nul
if errorlevel 1 goto :failed
findstr /c:"at outer_task" .axolotlvm-test\stack-trace.err >nul
if errorlevel 1 goto :failed
AXOLOTLVM.exe compile tests\vm\recursion-guard.trg -o .axolotlvm-test\recursion-guard.trgb
if errorlevel 1 goto :failed
AXOLOTLVM.exe run .axolotlvm-test\recursion-guard.trgb > .axolotlvm-test\recursion-guard.out 2> .axolotlvm-test\recursion-guard.err
if not errorlevel 1 goto :failed
findstr /c:"maximum function call depth exceeded" .axolotlvm-test\recursion-guard.err >nul
if errorlevel 1 goto :failed
del /q tests\vm\high-scores-output.csv 2>nul
AXOLOTLVM.exe compile tests\vm\dataframe.trg -o .axolotlvm-test\dataframe.trgb
if errorlevel 1 goto :failed
AXOLOTLVM.exe run .axolotlvm-test\dataframe.trgb > .axolotlvm-test\dataframe.actual.txt
if errorlevel 1 goto :failed
fc /b tests\vm\dataframe.expected .axolotlvm-test\dataframe.actual.txt
if errorlevel 1 goto :failed
fc /b tests\vm\dataframe-saved.expected.csv tests\vm\high-scores-output.csv
if errorlevel 1 goto :failed
del /q tests\vm\high-scores-output.csv tests\vm\multiline-output.csv 2>nul
AXOLOTLVM.exe compile tests\vm\multiline-csv.trg -o .axolotlvm-test\multiline-csv.trgb
if errorlevel 1 goto :failed
AXOLOTLVM.exe run .axolotlvm-test\multiline-csv.trgb > .axolotlvm-test\multiline-csv.actual.txt
if errorlevel 1 goto :failed
findstr /c:"CSV_MULTILINE_PASSED" .axolotlvm-test\multiline-csv.actual.txt >nul
if errorlevel 1 goto :failed
findstr /c:"second line" .axolotlvm-test\multiline-csv.actual.txt >nul
if errorlevel 1 goto :failed
findstr /c:"quoted" .axolotlvm-test\multiline-csv.actual.txt >nul
if errorlevel 1 goto :failed
findstr /c:"comma, inside" .axolotlvm-test\multiline-csv.actual.txt >nul
if errorlevel 1 goto :failed
fc /b tests\vm\multiline.csv tests\vm\multiline-output.csv
if errorlevel 1 goto :failed
del /q tests\vm\multiline-output.csv 2>nul
AXOLOTLVM.exe compile tests\vm\modules.trg -o .axolotlvm-test\modules.trgb
if errorlevel 1 goto :failed
AXOLOTLVM.exe run .axolotlvm-test\modules.trgb > .axolotlvm-test\modules.actual.txt
if errorlevel 1 goto :failed
fc /b tests\vm\modules.expected .axolotlvm-test\modules.actual.txt
if errorlevel 1 goto :failed
AXOLOTLVM.exe compile tests\vm\math-plain-english.trg -o .axolotlvm-test\math-plain-english.trgb
if errorlevel 1 goto :failed
AXOLOTLVM.exe run .axolotlvm-test\math-plain-english.trgb > .axolotlvm-test\math-plain-english.actual.txt
if errorlevel 1 goto :failed
fc /b tests\vm\math-plain-english.expected .axolotlvm-test\math-plain-english.actual.txt
if errorlevel 1 goto :failed
AXOLOTLVM.exe compile tests\vm\error-count.trg -o .axolotlvm-test\error-count.trgb
if errorlevel 1 goto :failed
AXOLOTLVM.exe run .axolotlvm-test\error-count.trgb > .axolotlvm-test\error-count.actual.txt 2> .axolotlvm-test\error-count.err
if errorlevel 1 goto :failed
fc /b tests\vm\error-count.expected .axolotlvm-test\error-count.actual.txt
if errorlevel 1 goto :failed
findstr /c:"unknown command: missing_command" .axolotlvm-test\error-count.err >nul
if errorlevel 1 goto :failed
AXOLOTLVM.exe compile tests\vm\exceptions.trg -o .axolotlvm-test\exceptions.trgb
if errorlevel 1 goto :failed
AXOLOTLVM.exe run .axolotlvm-test\exceptions.trgb > .axolotlvm-test\exceptions.actual.txt
if errorlevel 1 goto :failed
fc /b tests\vm\exceptions.expected .axolotlvm-test\exceptions.actual.txt
if errorlevel 1 goto :failed
AXOLOTLVM.exe compile tests\vm\dictionaries-sets.trg -o .axolotlvm-test\dictionaries-sets.trgb
if errorlevel 1 goto :failed
AXOLOTLVM.exe run .axolotlvm-test\dictionaries-sets.trgb > .axolotlvm-test\dictionaries-sets.actual.txt
if errorlevel 1 goto :failed
fc /b tests\vm\dictionaries-sets.expected .axolotlvm-test\dictionaries-sets.actual.txt
if errorlevel 1 goto :failed
AXOLOTLVM.exe compile tests\vm\strings.trg -o .axolotlvm-test\strings.trgb
if errorlevel 1 goto :failed
AXOLOTLVM.exe run .axolotlvm-test\strings.trgb > .axolotlvm-test\strings.actual.txt
if errorlevel 1 goto :failed
fc /b tests\vm\strings.expected .axolotlvm-test\strings.actual.txt
if errorlevel 1 goto :failed
AXOLOTLVM.exe compile tests\vm\lists.trg -o .axolotlvm-test\lists.trgb
if errorlevel 1 goto :failed
AXOLOTLVM.exe run .axolotlvm-test\lists.trgb > .axolotlvm-test\lists.actual.txt
if errorlevel 1 goto :failed
fc /b tests\vm\lists.expected .axolotlvm-test\lists.actual.txt
if errorlevel 1 goto :failed
AXOLOTLVM.exe compile tests\vm\function-calls.trg -o .axolotlvm-test\functions.trgb
if errorlevel 1 goto :failed
AXOLOTLVM.exe run .axolotlvm-test\functions.trgb > .axolotlvm-test\functions.actual.txt
if errorlevel 1 goto :failed
fc /b tests\vm\function-calls.expected .axolotlvm-test\functions.actual.txt
if errorlevel 1 goto :failed
AXOLOTLVM.exe compile tests\vm\flow-input.trg -o .axolotlvm-test\flow-input.trgb
if errorlevel 1 goto :failed
(echo Ada) | AXOLOTLVM.exe run .axolotlvm-test\flow-input.trgb > .axolotlvm-test\flow-input.actual.txt
if errorlevel 1 goto :failed
fc /b tests\vm\flow-input.expected .axolotlvm-test\flow-input.actual.txt
if errorlevel 1 goto :failed
gcc -std=c11 -Wall -Wextra -Wpedantic -c tests\vm\c-api-header.c -o .axolotlvm-test\c-api-header.o
if errorlevel 1 goto :failed
g++ -std=c++17 -O2 -Wall -Wextra -pedantic tests\vm\embed-api.cpp -o .axolotlvm-test\embed-api.exe
if errorlevel 1 goto :failed
.axolotlvm-test\embed-api.exe tests\vm\core.trg .axolotlvm-test\api.trgb > .axolotlvm-test\api.txt
if errorlevel 1 goto :failed
fc /b tests\vm\core.expected .axolotlvm-test\api.txt
if errorlevel 1 goto :failed
.axolotlvm-test\embed-api.exe tests\vm\core.trg .axolotlvm-test\output-callback.trgb --output > .axolotlvm-test\output-callback.txt
if errorlevel 1 goto :failed
fc /b tests\vm\core.expected .axolotlvm-test\output-callback.txt
if errorlevel 1 goto :failed
.axolotlvm-test\embed-api.exe tests\vm\flow-input.trg .axolotlvm-test\flow-api.trgb --input > .axolotlvm-test\flow-api.actual.txt
if errorlevel 1 goto :failed
fc /b tests\vm\flow-input.expected .axolotlvm-test\flow-api.actual.txt
if errorlevel 1 goto :failed
AXOLOTLVM.exe compile tests\vm\nonfinite-number.trg -o .axolotlvm-test\nonfinite.trgb
if errorlevel 1 goto :failed
AXOLOTLVM.exe run .axolotlvm-test\nonfinite.trgb > .axolotlvm-test\nonfinite.log 2>&1
if not errorlevel 1 goto :failed
findstr /c:"numeric value must be finite" .axolotlvm-test\nonfinite.log >nul
if errorlevel 1 goto :failed
AXOLOTLVM.exe compile tests\vm\unsupported.trg -o .axolotlvm-test\unsupported.trgb > .axolotlvm-test\unsupported.log 2>&1
if not errorlevel 1 goto :failed
findstr /c:"not supported by AXOLOTLVM yet" .axolotlvm-test\unsupported.log >nul
if errorlevel 1 goto :failed
AXOLOTLVM.exe compile tests\vm\undeclared-set.trg -o .axolotlvm-test\undeclared-set.trgb > .axolotlvm-test\undeclared-set.log 2>&1
if not errorlevel 1 goto :failed
findstr /c:"must be declared before assignment" .axolotlvm-test\undeclared-set.log >nul
if errorlevel 1 goto :failed
rmdir /s /q ".axolotlvm-test"
mkdir ".axolotlvm-test"
AXOLOTLVM.exe compile tests\vm\repeat-10000.trg -o .axolotlvm-test\repeat-10000.trgb
if errorlevel 1 goto :failed
AXOLOTLVM.exe run .axolotlvm-test\repeat-10000.trgb > .axolotlvm-test\repeat-10000.actual.txt
if errorlevel 1 goto :failed
fc /b tests\vm\repeat-10000.expected .axolotlvm-test\repeat-10000.actual.txt
if errorlevel 1 goto :failed
AXOLOTLVM.exe compile tests\vm\repeat-100000000.trg -o .axolotlvm-test\repeat-100000000.trgb
if errorlevel 1 goto :failed
AXOLOTLVM.exe run .axolotlvm-test\repeat-100000000.trgb > .axolotlvm-test\repeat-100000000.actual.txt
if errorlevel 1 goto :failed
fc /b tests\vm\repeat-100000000.expected .axolotlvm-test\repeat-100000000.actual.txt
if errorlevel 1 goto :failed
AXOLOTLVM.exe compile tests\vm\repeat-multiply.trg -o .axolotlvm-test\repeat-multiply.trgb
if errorlevel 1 goto :failed
AXOLOTLVM.exe run .axolotlvm-test\repeat-multiply.trgb > .axolotlvm-test\repeat-multiply.actual.txt
if errorlevel 1 goto :failed
fc /b tests\vm\repeat-multiply.expected .axolotlvm-test\repeat-multiply.actual.txt
if errorlevel 1 goto :failed
echo AXOLOTLVM core, memory, lists, dictionaries/sets, exceptions, error_count, dataframes, modules, math, plain-English commands, stack traces, recursion guard, strings, functions, recursion, flow-control, input, C API header, host I/O callbacks, and unsupported-feature tests passed.
popd
exit /b 0
:failed
echo AXOLOTLVM test failed.
popd
exit /b 1
