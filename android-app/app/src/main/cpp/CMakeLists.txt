cmake_minimum_required(VERSION 3.22.1)
project(axolotl_android LANGUAGES C CXX ASM)

add_library(axolotl SHARED
    native_bridge.cpp
    ../../../../../Axolotl-VM.cpp
    ../../../../../axolotl-c/runtime/src/axolotl_fast.c
    ../../../../../axolotl-c/runtime/src/axolotl_fast_arch.S
)
if(ANDROID_ABI MATCHES "^(armeabi-v7a|arm64-v8a|x86|x86_64)$")
    target_compile_definitions(axolotl PRIVATE AXOLOTL_HAVE_ASM=1)
endif()
target_include_directories(axolotl PRIVATE ../../../../../axolotl-c/runtime/include)
target_compile_features(axolotl PRIVATE cxx_std_17)
target_compile_definitions(axolotl PRIVATE AXOLOTLVM_EMBEDDED=1)

# Axolotl.cpp is a large interpreter translation unit included by native_bridge.cpp.
# Keep native execution responsive in Debug without the peak compiler-memory
# cost of -O2 on the large interpreter translation unit. Release uses -O2 for
# runtime throughput; section GC and Gradle stripping remove unused code.
# LTO stays disabled to avoid excessive build RAM on Termux and low-memory PCs.
target_compile_options(axolotl PRIVATE
    "$<$<OR:$<COMPILE_LANGUAGE:C>,$<COMPILE_LANGUAGE:CXX>>:-Wall>"
    "$<$<OR:$<COMPILE_LANGUAGE:C>,$<COMPILE_LANGUAGE:CXX>>:-Wextra>"
    "$<$<OR:$<COMPILE_LANGUAGE:C>,$<COMPILE_LANGUAGE:CXX>>:-Wno-unused-parameter>"
    "$<$<AND:$<OR:$<COMPILE_LANGUAGE:C>,$<COMPILE_LANGUAGE:CXX>>,$<CONFIG:Debug>>:-O1>"
    "$<$<AND:$<OR:$<COMPILE_LANGUAGE:C>,$<COMPILE_LANGUAGE:CXX>>,$<CONFIG:Debug>>:-g0>"
    "$<$<AND:$<OR:$<COMPILE_LANGUAGE:C>,$<COMPILE_LANGUAGE:CXX>>,$<NOT:$<CONFIG:Debug>>>:-O2>"
    "$<$<OR:$<COMPILE_LANGUAGE:C>,$<COMPILE_LANGUAGE:CXX>>:-ffunction-sections>"
    "$<$<OR:$<COMPILE_LANGUAGE:C>,$<COMPILE_LANGUAGE:CXX>>:-fdata-sections>"
)
