#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
CXX="${CXX:-g++}"
OUT="${TMPDIR:-/tmp}/axolotl-measurement-units-test"
"$CXX" -std=c++17 -Wall -Wextra -Werror "$ROOT/tests/measurement-units.cpp" -o "$OUT"
"$OUT"
rm -f "$OUT"
