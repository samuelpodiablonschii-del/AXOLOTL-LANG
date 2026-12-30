#!/usr/bin/env bash
set -euo pipefail
cd -- "$(dirname -- "${BASH_SOURCE[0]}")"
command -v g++ >/dev/null 2>&1 || { echo "Missing required tool: g++" >&2; exit 1; }
echo "Building portable Axolotl bytecode compiler and VM..."
g++ -std=c++17 -O2 -pipe -Wall -Wextra -pedantic Axolotl-VM.cpp -o axolotlvm
chmod +x axolotlvm
echo "Built ./axolotlvm"
echo "Compile: ./axolotlvm compile program.trg"
echo "Run:     ./axolotlvm run program.trgb"
