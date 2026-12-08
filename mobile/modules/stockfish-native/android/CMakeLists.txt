cmake_minimum_required(VERSION 3.13)
project(stockfishnative CXX)

set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)

# Stockfish's sources, minus its own main() (sf_jni.cpp starts the engine) and its multi-architecture
# launcher.
file(GLOB_RECURSE STOCKFISH_SOURCES "${STOCKFISH_SRC}/*.cpp")
list(FILTER STOCKFISH_SOURCES EXCLUDE REGEX ".*/main\\.cpp$")
list(FILTER STOCKFISH_SOURCES EXCLUDE REGEX ".*/universal/.*")

add_library(stockfishnative SHARED src/main/cpp/sf_jni.cpp ${STOCKFISH_SOURCES})
target_include_directories(stockfishnative PRIVATE "${STOCKFISH_SRC}")

# The engine is only usable optimised, so even debug builds compile it at -O3.
target_compile_options(stockfishnative PRIVATE -O3 -funroll-loops -fno-exceptions -w)
target_compile_definitions(stockfishnative PRIVATE NDEBUG NNUE_EMBEDDING_OFF)

# Same flags as Stockfish's own Makefile for each target: NEON on 64-bit ARM (no dot-product, so
# older phones work too), POPCNT on 64-bit Intel (emulators), plain code on 32-bit devices.
if(ANDROID_ABI STREQUAL "arm64-v8a")
  target_compile_definitions(stockfishnative PRIVATE IS_64BIT USE_POPCNT USE_NEON=8)
elseif(ANDROID_ABI STREQUAL "x86_64")
  target_compile_definitions(stockfishnative PRIVATE IS_64BIT USE_POPCNT USE_SSE2 USE_SSSE3 USE_SSE41)
  target_compile_options(stockfishnative PRIVATE -msse4.1 -mpopcnt)
endif()

target_link_libraries(stockfishnative PRIVATE log)
