#!/usr/bin/env bash
set -euo pipefail
cd -- "$(dirname -- "${BASH_SOURCE[0]}")"
for tool in g++ gcc; do
  command -v "$tool" >/dev/null 2>&1 || { echo "Missing required tool: $tool" >&2; exit 1; }
done
echo "Building dependency-free AXOLOTLVM console runtime..."
g++ -std=c++17 -O2 -Wall -Wextra -Wpedantic Axolotl-VM.cpp -o axolotlvm
chmod +x axolotlvm
echo "Running AXOLOTLVM regression tests..."
bash ./tests/vm/run-tests.sh
echo "Portable AXOLOTLVM build and tests passed."
echo "Usage: ./axolotlvm compile program.trg -o program.trgb"
echo "       ./axolotlvm run program.trgb"
