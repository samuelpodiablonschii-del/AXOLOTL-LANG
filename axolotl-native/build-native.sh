#!/usr/bin/env sh
set -eu
cd "$(dirname "$0")"
CXX="${CXX:-g++}"
"$CXX" -std=c++17 -O2 -Wall -Wextra -pedantic axolotl_native.cpp -o axolotl-native
printf 'Built %s/axolotl-native\n' "$PWD"
printf 'Usage: ./axolotl-native tests/basic.trg output.elf\n'
