#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT"

echo "========================================"
echo "       Axolotl - STEAMOS / STEAM DECK"
echo "========================================"

if [[ "$(uname -m)" != "x86_64" ]]; then
    echo "ERROR: This build currently targets the x86_64 Steam Deck." >&2
    exit 1
fi

if [[ ! -r /etc/os-release ]] || ! grep -qiE 'steamos|steam deck' /etc/os-release; then
    echo "WARNING: SteamOS was not detected. Continuing with the compatible x86_64 Linux build."
fi

for tool in g++ gcc; do
    command -v "$tool" >/dev/null 2>&1 || {
        echo "ERROR: Missing $tool." >&2
        echo "Install the C and C++ build tools first. SDL2 is only needed for the optional graphical build." >&2
        echo "See STEAMOS.md for the safe setup instructions." >&2
        exit 1
    }
done

echo "[1/6] Building dependency-free AXOLOTLVM console runtime..."
g++ -std=c++17 -O2 -pipe -Wall -Wextra -Wpedantic Axolotl-VM.cpp -o axolotlvm
chmod 755 axolotlvm
echo "[2/6] Running portable VM regression tests..."
bash ./tests/vm/run-tests.sh

if ! command -v pkg-config >/dev/null 2>&1 || ! pkg-config --exists sdl2 SDL2_ttf; then
    echo "SDL2 development packages were not found; skipping optional graphical builds."
    echo "Portable console runtime is ready: ./axolotlvm compile file.trg -o file.trgb"
    echo "Run bytecode with: ./axolotlvm run file.trgb"
    exit 0
fi

for file in Axolotl.cpp Axolotl-interpreter.cpp EditorSources.h axolotl-linux-launcher.cpp Axolotl-Linux-UI.inc Axolotl-Linux-Studio.inc; do
    [[ -f "$file" ]] || { echo "ERROR: Missing graphical source file: $file" >&2; exit 1; }
done

echo "[3/6] Building Axolotl shared runtime (ELF libaxolotl.so)..."
g++ -std=c++17 -O2 -pipe -fPIC -shared -pthread -DAXOLOTL_BUILD_SHARED \
    Axolotl.cpp -o libaxolotl.so $(pkg-config --cflags --libs sdl2 SDL2_ttf)

echo "[4/6] Building Axolotl Studio (native ELF executable)..."
g++ -std=c++17 -O2 -pipe -pthread axolotl-linux-launcher.cpp -L. -laxolotl \
    -Wl,-rpath,'$ORIGIN' -o axolotl-linux
chmod 755 axolotl-linux

echo "[5/6] Building standalone Axolotl interpreter (legacy source runtime)..."
g++ -std=c++17 -O2 -pipe -pthread -ffunction-sections -fdata-sections Axolotl-interpreter.cpp -Wl,--gc-sections -o axolotl-interpreter $(pkg-config --cflags --libs sdl2 SDL2_ttf)

echo "[6/6] Verifying output formats..."
file libaxolotl.so axolotl-linux axolotl-interpreter axolotlvm
readelf -h axolotl-linux >/dev/null
readelf -h libaxolotl.so >/dev/null
readelf -h axolotl-interpreter >/dev/null

echo
echo "BUILD COMPLETE"
echo "  ./axolotl-linux              Launch Axolotl Studio"
echo "  ./axolotl-interpreter file.trg Run a legacy Axolotl source program"
echo "  ./axolotlvm compile file.trg  Compile bytecode"
echo "  ./axolotlvm run file.trgb    Run portable bytecode"
echo "  ./axolotl-linux edit file.trg Open a Axolotl source file"
echo
echo "Keep libaxolotl.so beside axolotl-linux. Run ./install-steamos.sh to add Axolotl"
echo "to the Steam Deck application menu and Desktop."
