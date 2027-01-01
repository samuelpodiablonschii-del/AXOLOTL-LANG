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

# Axolotl.cpp is currently included by native_bridge.cpp, creating a very large
# translation unit. Use -O0 for Android Debug builds to keep Clang's peak memory
# predictable on Termux devices. Release builds retain -O2 runtime optimization.
# LTO stays disabled to avoid excessive build RAM on Termux and low-memory PCs.
# Ninja compile pool prevents multiple native translation units from competing
# for memory when the Android Gradle plugin invokes the external native build.
set_property(GLOBAL APPEND PROPERTY JOB_POOLS axolotl_compile_pool=1)
set_property(TARGET axolotl PROPERTY JOB_POOL_COMPILE axolotl_compile_pool)
target_compile_options(axolotl PRIVATE
    "$<$<OR:$<COMPILE_LANGUAGE:C>,$<COMPILE_LANGUAGE:CXX>>:-Wall>"
    "$<$<OR:$<COMPILE_LANGUAGE:C>,$<COMPILE_LANGUAGE:CXX>>:-Wextra>"
    "$<$<OR:$<COMPILE_LANGUAGE:C>,$<COMPILE_LANGUAGE:CXX>>:-Wno-unused-parameter>"
    "$<$<AND:$<OR:$<COMPILE_LANGUAGE:C>,$<COMPILE_LANGUAGE:CXX>>,$<CONFIG:Debug>>:-O0>"
    "$<$<AND:$<OR:$<COMPILE_LANGUAGE:C>,$<COMPILE_LANGUAGE:CXX>>,$<CONFIG:Debug>>:-g0>"
    "$<$<AND:$<OR:$<COMPILE_LANGUAGE:C>,$<COMPILE_LANGUAGE:CXX>>,$<NOT:$<CONFIG:Debug>>>:-O2>"
    "$<$<OR:$<COMPILE_LANGUAGE:C>,$<COMPILE_LANGUAGE:CXX>>:-ffunction-sections>"
    "$<$<OR:$<COMPILE_LANGUAGE:C>,$<COMPILE_LANGUAGE:CXX>>:-fdata-sections>"
)
