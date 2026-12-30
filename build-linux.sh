#!/usr/bin/env bash
set -euo pipefail
cd -- "$(dirname -- "${BASH_SOURCE[0]}")"

for tool in g++ gcc; do
    command -v "$tool" >/dev/null 2>&1 || { echo "Missing required tool: $tool" >&2; exit 1; }
done

echo "[1/3] Building dependency-free AXOLOTLVM console runtime"
g++ -std=c++17 -O2 -pipe -Wall -Wextra -Wpedantic Axolotl-VM.cpp -o axolotlvm
chmod +x axolotlvm

echo "[2/3] Running portable VM regression tests"
bash ./tests/vm/run-tests.sh

echo "[3/3] Checking optional Linux graphical dependencies"
if ! command -v pkg-config >/dev/null 2>&1 || ! pkg-config --exists sdl2 SDL2_ttf; then
    echo "SDL2 development packages are unavailable."
    echo "The portable console runtime is ready: ./axolotlvm compile file.axo -o file.axob"
    echo "Run bytecode with: ./axolotlvm run file.axob"
    echo "Install SDL2 + SDL2_ttf development packages to build the optional Linux Studio."
    exit 0
fi

[[ -f Axolotl-Linux-Studio.inc ]] || { echo "Missing Axolotl-Linux-Studio.inc" >&2; exit 1; }
[[ -f axolotl-game-engine/include/axolotl_game_engine.h && -f axolotl-game-engine/src/axolotl_game_engine.cpp ]] || { echo "Missing native Axolotl engine source files" >&2; exit 1; }

echo "[optional] Building libaxolotl.so and graphical Studio"
g++ -std=c++17 -O2 -pipe -fPIC -shared -pthread -DAXOLOTL_BUILD_SHARED Axolotl.cpp -o libaxolotl.so $(pkg-config --cflags --libs sdl2 SDL2_ttf)
g++ -std=c++17 -O2 -pipe -pthread axolotl-linux-launcher.cpp -L. -laxolotl -Wl,-rpath,'$ORIGIN' -o axolotl-linux
chmod +x axolotl-linux

echo "[optional] Building Axolotl source interpreter"
g++ -std=c++17 -O2 -pipe -pthread -ffunction-sections -fdata-sections Axolotl-interpreter.cpp -Wl,--gc-sections -o axolotl-interpreter $(pkg-config --cflags --libs sdl2 SDL2_ttf)

echo "Build complete: dependency-free axolotlvm plus optional SDL Studio/runtime."
echo "Run ./axolotl-linux for Studio, ./axolotl-interpreter file.axo for legacy source, or ./axolotlvm run file.axob for portable bytecode."
