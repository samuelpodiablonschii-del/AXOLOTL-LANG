# Axolotl Native AOT compiler

`axolotl_aot.cpp` is a host-side C++17 translator used by the Android Full Compile pipeline. It converts the supported Axolotl source subset directly into generated C++17. Android NDK Clang++ then compiles that C++ directly into ABI-specific shared libraries. No intermediate C file, bytecode, Axolotl VM, or runtime interpreter is included.

## Current language subset

- `num` declarations
- With `add (memory)`: `int` (32-bit), `i64`, `u64`, `long long`, `double`, and `float` declarations
- Numeric assignments and arithmetic expressions
- Comparisons, parentheses, unary minus, and `and`, `or`, `not`
- `say` with a string literal or numeric expression
- `if`, `else if`, `else`, `while`, and `loop` blocks using Axolotl's parenthesized block syntax

Unsupported syntax produces a source-line error. The compiler deliberately does not fall back to the VM. The AOT subset currently rejects `word` and `bool` declarations, function declarations/calls, imports, UI commands, and standard-library integrations. The new scalar declarations are supported by this AOT backend only; the C VM/interpreter still needs matching typed-value support before the feature is available consistently across every execution backend.

## Build and smoke test

```sh
g++ -std=c++17 -O2 -Wall -Wextra -Werror axolotl-c/aot/axolotl_aot.cpp -o axolotl-aot
./axolotl-aot axolotl-c/aot/tests/control-flow.trg generated.cpp
g++ -std=c++17 -O2 -Wall -Wextra -Werror generated.cpp -o aot-test
./aot-test
```

The `.github/workflows/axolotl-aot.yml` workflow runs this test on changes to the AOT backend.
