cmake_minimum_required(VERSION 3.22.1)
project(trg_android LANGUAGES CXX)

add_library(trg SHARED native_bridge.cpp ../../../../../TRG-VM.cpp)
target_compile_features(trg PRIVATE cxx_std_17)
target_compile_definitions(trg PRIVATE TRGVM_EMBEDDED=1)

# The interpreter is a very large translation unit (native_bridge.cpp includes
# TRG.cpp). Use size optimization for both debug and release APKs.
target_compile_options(trg PRIVATE
    -Wall
    -Wextra
    -Wno-unused-parameter
    "$<$<CONFIG:Debug>:-Oz;-g0>"
    "$<$<NOT:$<CONFIG:Debug>>:-Oz>"
    -flto
    -ffunction-sections
    -fdata-sections
)
target_link_options(trg PRIVATE "-Wl,--gc-sections" "-Wl,--strip-all" "-flto")
target_link_libraries(trg PRIVATE log)
