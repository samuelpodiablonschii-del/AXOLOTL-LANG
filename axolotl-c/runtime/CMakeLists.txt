cmake_minimum_required(VERSION 3.16)
project(axolotl_c_runtime C)

include(CheckLanguage)
check_language(ASM)
if(CMAKE_ASM_COMPILER AND NOT MSVC)
    enable_language(ASM)
endif()

set(CMAKE_C_STANDARD 11)
set(CMAKE_C_STANDARD_REQUIRED ON)
set(CMAKE_C_EXTENSIONS OFF)

option(AXOLOTL_ENABLE_SANITIZERS "Enable AddressSanitizer and UndefinedBehaviorSanitizer" OFF)
option(AXOLOTL_ENABLE_CPP_DIFFERENTIAL_TESTS "Build tests that compare the C VM with the legacy C++ AXOLOTLVM reference" OFF)

add_library(axolotl_runtime STATIC
    src/axolotl_memory.c
    src/axolotl_string.c
    src/axolotl_value.c
    src/axolotl_diagnostic.c
    src/axolotl_platform.c
    src/axolotl_lexer.c
    src/axolotl_parser.c
    src/axolotl_safety.c
    src/axolotl_vm.c
    src/axolotl_regex.c
    src/axolotl_database.c
    src/axolotl_network.c
    src/axolotl_fast.c
)

# Use handwritten assembly only on the four maintained CPU families.
# Every other target keeps the portable C implementation.
if(CMAKE_ASM_COMPILER AND NOT MSVC AND
   CMAKE_SYSTEM_PROCESSOR MATCHES "^(x86_64|AMD64|i.86|aarch64|arm64|arm|armv[7-9].*)$")
    target_sources(axolotl_runtime PRIVATE src/axolotl_fast_arch.S)
    target_compile_definitions(axolotl_runtime PRIVATE AXOLOTL_HAVE_ASM=1)
endif()
target_include_directories(axolotl_runtime PUBLIC include)

add_executable(axolotl_runtime_smoke tests/runtime_smoke.c)
target_link_libraries(axolotl_runtime_smoke PRIVATE axolotl_runtime)
add_executable(axolotl_lexer_smoke tests/lexer_smoke.c)
target_link_libraries(axolotl_lexer_smoke PRIVATE axolotl_runtime)
add_executable(axolotl_parser_smoke tests/parser_smoke.c)
target_link_libraries(axolotl_parser_smoke PRIVATE axolotl_runtime)
add_executable(axolotl_safety_smoke tests/safety_smoke.c)
target_link_libraries(axolotl_safety_smoke PRIVATE axolotl_runtime)
add_executable(axolotl_vm_smoke tests/vm_smoke.c)
target_link_libraries(axolotl_vm_smoke PRIVATE axolotl_runtime)
add_executable(axolotl_fast_smoke tests/fast_smoke.c)
target_link_libraries(axolotl_fast_smoke PRIVATE axolotl_runtime)

# Build the portable C path unconditionally as a fallback regression test.
add_executable(axolotl_fast_fallback_smoke tests/fast_smoke.c src/axolotl_fast.c)
target_include_directories(axolotl_fast_fallback_smoke PRIVATE include)
add_executable(axolotl-c src/axolotl_cli.c)
target_link_libraries(axolotl-c PRIVATE axolotl_runtime)

# The tiny profile is built separately as strict C89 and has no dependency on
# the full runtime, heap allocator, floating point, or OS services.
add_library(axolotl_tiny STATIC ../../axolotl-tiny/axolotl_tiny.c)
target_include_directories(axolotl_tiny PUBLIC ../../axolotl-tiny)
set_target_properties(axolotl_tiny PROPERTIES C_STANDARD 90 C_STANDARD_REQUIRED ON C_EXTENSIONS OFF)
add_executable(axolotl_tiny_smoke ../../axolotl-tiny/tests/tiny_smoke.c)
target_link_libraries(axolotl_tiny_smoke PRIVATE axolotl_tiny)
set_target_properties(axolotl_tiny_smoke PROPERTIES C_STANDARD 90 C_STANDARD_REQUIRED ON C_EXTENSIONS OFF)

if(UNIX OR MINGW)
    target_link_libraries(axolotl_runtime PUBLIC m)
endif()

if(MSVC)
    target_compile_options(axolotl_runtime PRIVATE /W4)
    target_compile_options(axolotl_runtime_smoke PRIVATE /W4)
    target_compile_options(axolotl_lexer_smoke PRIVATE /W4)
    target_compile_options(axolotl_parser_smoke PRIVATE /W4)
    target_compile_options(axolotl_safety_smoke PRIVATE /W4)
    target_compile_options(axolotl_vm_smoke PRIVATE /W4)
    target_compile_options(axolotl_fast_smoke PRIVATE /W4)
    target_compile_options(axolotl_fast_fallback_smoke PRIVATE /W4)
    target_compile_options(axolotl_tiny PRIVATE /W4)
    target_compile_options(axolotl_tiny_smoke PRIVATE /W4)
    target_compile_options(axolotl-c PRIVATE /W4)
else()
    target_compile_options(axolotl_runtime PRIVATE -Wall -Wextra -Wpedantic)
    target_compile_options(axolotl_runtime_smoke PRIVATE -Wall -Wextra -Wpedantic)
    target_compile_options(axolotl_lexer_smoke PRIVATE -Wall -Wextra -Wpedantic)
    target_compile_options(axolotl_parser_smoke PRIVATE -Wall -Wextra -Wpedantic)
    target_compile_options(axolotl_safety_smoke PRIVATE -Wall -Wextra -Wpedantic)
    target_compile_options(axolotl_vm_smoke PRIVATE -Wall -Wextra -Wpedantic)
    target_compile_options(axolotl_fast_smoke PRIVATE -Wall -Wextra -Wpedantic)
    target_compile_options(axolotl_fast_fallback_smoke PRIVATE -Wall -Wextra -Wpedantic)
    target_compile_options(axolotl_tiny PRIVATE -Wall -Wextra -Wpedantic)
    target_compile_options(axolotl_tiny_smoke PRIVATE -Wall -Wextra -Wpedantic)
    target_compile_options(axolotl-c PRIVATE -Wall -Wextra -Wpedantic)
    if(AXOLOTL_ENABLE_SANITIZERS AND CMAKE_C_COMPILER_ID MATCHES "GNU|Clang")
        target_compile_options(axolotl_runtime PRIVATE -fsanitize=address,undefined -fno-omit-frame-pointer)
        target_compile_options(axolotl_runtime_smoke PRIVATE -fsanitize=address,undefined -fno-omit-frame-pointer)
        target_compile_options(axolotl_lexer_smoke PRIVATE -fsanitize=address,undefined -fno-omit-frame-pointer)
        target_compile_options(axolotl_parser_smoke PRIVATE -fsanitize=address,undefined -fno-omit-frame-pointer)
        target_compile_options(axolotl_safety_smoke PRIVATE -fsanitize=address,undefined -fno-omit-frame-pointer)
        target_compile_options(axolotl_vm_smoke PRIVATE -fsanitize=address,undefined -fno-omit-frame-pointer)
        target_compile_options(axolotl_fast_smoke PRIVATE -fsanitize=address,undefined -fno-omit-frame-pointer)
        target_link_options(axolotl_runtime_smoke PRIVATE -fsanitize=address,undefined)
        target_link_options(axolotl_lexer_smoke PRIVATE -fsanitize=address,undefined)
        target_link_options(axolotl_parser_smoke PRIVATE -fsanitize=address,undefined)
        target_link_options(axolotl_safety_smoke PRIVATE -fsanitize=address,undefined)
        target_link_options(axolotl_vm_smoke PRIVATE -fsanitize=address,undefined)
        target_link_options(axolotl_fast_smoke PRIVATE -fsanitize=address,undefined)
        target_compile_options(axolotl-c PRIVATE -fsanitize=address,undefined -fno-omit-frame-pointer)
        target_link_options(axolotl-c PRIVATE -fsanitize=address,undefined)
    endif()
endif()

enable_testing()
add_test(NAME axolotl_runtime_smoke COMMAND axolotl_runtime_smoke)
add_test(NAME axolotl_lexer_smoke COMMAND axolotl_lexer_smoke)
add_test(NAME axolotl_parser_smoke COMMAND axolotl_parser_smoke)
add_test(NAME axolotl_safety_smoke COMMAND axolotl_safety_smoke)
add_test(NAME axolotl_vm_smoke COMMAND axolotl_vm_smoke)
add_test(NAME axolotl_fast_smoke COMMAND axolotl_fast_smoke)
add_test(NAME axolotl_fast_fallback_smoke COMMAND axolotl_fast_fallback_smoke)
add_test(NAME axolotl_tiny_smoke COMMAND axolotl_tiny_smoke)
add_test(NAME axolotl_cli_smoke COMMAND axolotl-c run ${CMAKE_CURRENT_SOURCE_DIR}/tests/cli/smoke.trg)
set_tests_properties(axolotl_cli_smoke PROPERTIES PASS_REGULAR_EXPRESSION "23")
add_test(NAME axolotl_cli_diagnostic_typo COMMAND axolotl-c run ${CMAKE_CURRENT_SOURCE_DIR}/tests/cli/diagnostic_typo.trg)
set_tests_properties(axolotl_cli_diagnostic_typo PROPERTIES WILL_FAIL TRUE PASS_REGULAR_EXPRESSION "diagnostic_typo.trg.*syntax error.*line 1.*column 1.*sya.*try say")
set(AXOLOTL_C_BYTECODE_SMOKE ${CMAKE_CURRENT_BINARY_DIR}/cli-smoke.axolotlc)
add_test(NAME axolotl_cli_bytecode_compile COMMAND axolotl-c compile ${CMAKE_CURRENT_SOURCE_DIR}/tests/cli/smoke.trg -o ${AXOLOTL_C_BYTECODE_SMOKE})
add_test(NAME axolotl_cli_bytecode_run COMMAND axolotl-c run ${AXOLOTL_C_BYTECODE_SMOKE})
set_tests_properties(axolotl_cli_bytecode_run PROPERTIES DEPENDS axolotl_cli_bytecode_compile PASS_REGULAR_EXPRESSION "23")
set(AXOLOTL_C_STANDALONE ${CMAKE_CURRENT_BINARY_DIR}/axolotl-standalone${CMAKE_EXECUTABLE_SUFFIX})
add_test(NAME axolotl_cli_standalone_build COMMAND axolotl-c build ${CMAKE_CURRENT_SOURCE_DIR}/tests/cli/smoke.trg -o ${AXOLOTL_C_STANDALONE})
add_test(NAME axolotl_cli_standalone_run COMMAND ${AXOLOTL_C_STANDALONE})
set_tests_properties(axolotl_cli_standalone_run PROPERTIES DEPENDS axolotl_cli_standalone_build PASS_REGULAR_EXPRESSION "23")

if(AXOLOTL_ENABLE_CPP_DIFFERENTIAL_TESTS)
    enable_language(CXX)
    set(CMAKE_CXX_STANDARD 17)
    set(CMAKE_CXX_STANDARD_REQUIRED ON)
    set(CMAKE_CXX_EXTENSIONS OFF)
    add_executable(axolotl_differential_smoke
        tests/differential_smoke.cpp
        ${CMAKE_CURRENT_SOURCE_DIR}/../../Axolotl-VM.cpp
    )
    target_include_directories(axolotl_differential_smoke PRIVATE
        ${CMAKE_CURRENT_SOURCE_DIR}/../../
        ${CMAKE_CURRENT_SOURCE_DIR}/include
    )
    target_compile_definitions(axolotl_differential_smoke PRIVATE AXOLOTLVM_EMBEDDED)
    target_link_libraries(axolotl_differential_smoke PRIVATE axolotl_runtime)
    if(MSVC)
        target_compile_options(axolotl_differential_smoke PRIVATE /W4)
    else()
        target_compile_options(axolotl_differential_smoke PRIVATE -Wall -Wextra -Wpedantic)
        if(AXOLOTL_ENABLE_SANITIZERS AND CMAKE_CXX_COMPILER_ID MATCHES "GNU|Clang")
            target_compile_options(axolotl_differential_smoke PRIVATE -fsanitize=address,undefined -fno-omit-frame-pointer)
            target_link_options(axolotl_differential_smoke PRIVATE -fsanitize=address,undefined)
        endif()
    endif()
    add_test(NAME axolotl_cpp_c_differential_arithmetic
        COMMAND axolotl_differential_smoke
            ${CMAKE_CURRENT_SOURCE_DIR}/tests/differential/arithmetic.trg
            ${CMAKE_CURRENT_BINARY_DIR}/differential-arithmetic.trgb)
endif()
