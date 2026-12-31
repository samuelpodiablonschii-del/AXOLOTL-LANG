# Axolotl Tiny Runtime

A separate, deliberately restricted runtime for very small targets, including 16-bit DOS-class environments and smaller embedded systems where the full C11 runtime is unsuitable.

## Constraints

- C89 source; no heap allocation, OS calls, floating point, threads, or 64-bit integer dependency.
- Fixed storage: 16 numeric variables, 11-character variable names, and 95-character source lines.
- Uses `long` for arithmetic (normally 32 bits on 16-bit x86 C compilers).
- Supports `num name` (defaults to zero), integer assignment, `+=`, `-=`, `say`, quoted output, and `stop`/`exit`.
- Does not support the full Axolotl grammar, lists, UI, networking, graphics, or the full standard library.

## Build and test on a modern host

```sh
cc -std=c89 -pedantic -Wall -Wextra -Iaxolotl-tiny \
  axolotl-tiny/axolotl_tiny.c axolotl-tiny/tests/tiny_smoke.c \
  -o axolotl-tiny-smoke
./axolotl-tiny-smoke
```

For 16-bit DOS targets, run `build-16bit.bat` from an Open Watcom-configured command prompt. It emits `build/axolotl_tiny.obj` using the 16-bit DOS small memory model. The same source can be built with other C89 compilers for byte-addressable 8-bit MCUs. No assembly is required by this reduced runtime; the main runtime's architecture-specific assembly is separate. A 1-bit machine cannot execute a conventional software runtime; this tiny profile targets byte-addressable 8/16-bit CPUs and similarly constrained microcontrollers.
