#!/usr/bin/env bash
set -eo pipefail
cd -- "$(dirname -- "$0")"
command -v cc >/dev/null 2>&1 || { echo "Missing required C compiler: cc" >&2; exit 1; }
mkdir -p build/axolotl-c-runtime

flags=(-std=c11 -O2 -Wall -Wextra -Wpedantic)
target_machine="$(cc -dumpmachine 2>/dev/null || true)"
case "$target_machine" in
  x86_64-*|i?86-*|aarch64-*|arm*-*)
    flags+=(-DAXOLOTL_HAVE_ASM=1)
    asm_source=axolotl-c/runtime/src/axolotl_fast_arch.S
    ;;
  *) asm_source= ;;
esac
if [[ "${AXOLOTL_SANITIZE:-0}" == "1" ]]; then
    flags+=(-g -O1 -fsanitize=address,undefined -fno-omit-frame-pointer)
fi

runtime_sources=(
  axolotl-c/runtime/src/axolotl_memory.c
  axolotl-c/runtime/src/axolotl_string.c
  axolotl-c/runtime/src/axolotl_value.c
  axolotl-c/runtime/src/axolotl_diagnostic.c
  axolotl-c/runtime/src/axolotl_platform.c
  axolotl-c/runtime/src/axolotl_lexer.c
  axolotl-c/runtime/src/axolotl_parser.c
  axolotl-c/runtime/src/axolotl_safety.c
  axolotl-c/runtime/src/axolotl_vm.c
  axolotl-c/runtime/src/axolotl_regex.c
  axolotl-c/runtime/src/axolotl_database.c
  axolotl-c/runtime/src/axolotl_network.c
  axolotl-c/runtime/src/axolotl_fast.c
)
if [[ -n "$asm_source" ]]; then runtime_sources+=("$asm_source"); fi

cc "${flags[@]}" -Iaxolotl-c/runtime/include "${runtime_sources[@]}" \
  axolotl-c/runtime/tests/runtime_smoke.c -lm -o build/axolotl-c-runtime/runtime-smoke
./build/axolotl-c-runtime/runtime-smoke

cc "${flags[@]}" -Iaxolotl-c/runtime/include axolotl-c/runtime/src/axolotl_fast.c ${asm_source:+"$asm_source"} axolotl-c/runtime/tests/fast_smoke.c -o build/axolotl-c-runtime/fast-smoke
./build/axolotl-c-runtime/fast-smoke

# Always test the portable C implementation, even on assembly-capable hosts.
cc -std=c11 -O2 -Wall -Wextra -Wpedantic -Iaxolotl-c/runtime/include axolotl-c/runtime/src/axolotl_fast.c axolotl-c/runtime/tests/fast_smoke.c -o build/axolotl-c-runtime/fast-fallback-smoke
./build/axolotl-c-runtime/fast-fallback-smoke

cc "${flags[@]}" -Iaxolotl-c/runtime/include "${runtime_sources[@]}" \
  axolotl-c/runtime/tests/lexer_smoke.c -lm -o build/axolotl-c-runtime/lexer-smoke
./build/axolotl-c-runtime/lexer-smoke

cc "${flags[@]}" -Iaxolotl-c/runtime/include "${runtime_sources[@]}" \
  axolotl-c/runtime/tests/parser_smoke.c -lm -o build/axolotl-c-runtime/parser-smoke
./build/axolotl-c-runtime/parser-smoke

cc "${flags[@]}" -Iaxolotl-c/runtime/include "${runtime_sources[@]}" \
  axolotl-c/runtime/tests/safety_smoke.c -lm -o build/axolotl-c-runtime/safety-smoke
./build/axolotl-c-runtime/safety-smoke

cc "${flags[@]}" -Iaxolotl-c/runtime/include "${runtime_sources[@]}" \
  axolotl-c/runtime/tests/vm_smoke.c -lm -o build/axolotl-c-runtime/vm-smoke
./build/axolotl-c-runtime/vm-smoke

cc "${flags[@]}" -Iaxolotl-c/runtime/include "${runtime_sources[@]}" \
  axolotl-c/runtime/src/axolotl_cli.c -lm -o build/axolotl-c-runtime/axolotl-c
./build/axolotl-c-runtime/axolotl-c --version
cli_output="$(./build/axolotl-c-runtime/axolotl-c run axolotl-c/runtime/tests/cli/smoke.trg)"
if [[ "$cli_output" != "23" ]]; then
    echo "CLI source smoke test failed: expected '23', received '$cli_output'" >&2
    exit 1
fi
./build/axolotl-c-runtime/axolotl-c compile axolotl-c/runtime/tests/cli/smoke.trg -o build/axolotl-c-runtime/cli-smoke.axolotlc
bytecode_output="$(./build/axolotl-c-runtime/axolotl-c run build/axolotl-c-runtime/cli-smoke.axolotlc)"
if [[ "$bytecode_output" != "23" ]]; then
    echo "CLI bytecode smoke test failed: expected '23', received '$bytecode_output'" >&2
    exit 1
fi
rm -f build/axolotl-c-runtime/cli-smoke.axolotlc

./build/axolotl-c-runtime/axolotl-c build axolotl-c/runtime/tests/cli/smoke.trg -o build/axolotl-c-runtime/standalone
standalone_output="$(./build/axolotl-c-runtime/standalone)"
if [[ "$standalone_output" != "23" ]]; then
    echo "Standalone executable smoke test failed: expected '23', received '$standalone_output'" >&2
    exit 1
fi
rm -f build/axolotl-c-runtime/standalone

cc -std=c89 -pedantic -Wall -Wextra -Iaxolotl-tiny axolotl-tiny/axolotl_tiny.c axolotl-tiny/tests/tiny_smoke.c -o build/axolotl-c-runtime/tiny-smoke
./build/axolotl-c-runtime/tiny-smoke

echo "Axolotl C runtime, fast primitives, tiny runtime, frontend, bytecode VM and CLI tests passed."
