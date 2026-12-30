#!/usr/bin/env bash
set -euo pipefail
cd -- "$(dirname -- "${BASH_SOURCE[0]}")"
command -v cmake >/dev/null 2>&1 || { echo "ERROR: CMake was not found on PATH." >&2; exit 1; }
echo "Configuring Axolotl Game Engine with Jolt Physics and raylib..."
cmake -S axolotl-game-engine -B build/game-engine -DCMAKE_BUILD_TYPE=Release \
  -DAXOLOTL_GAME_ENGINE_WITH_JOLT=ON \
  -DAXOLOTL_GAME_ENGINE_WITH_RAYLIB=ON \
  -DAXOLOTL_GAME_ENGINE_BUILD_TESTS=ON
cmake --build build/game-engine --config Release --parallel
ctest --test-dir build/game-engine -C Release --output-on-failure
echo "Axolotl Game Engine build and tests completed."
