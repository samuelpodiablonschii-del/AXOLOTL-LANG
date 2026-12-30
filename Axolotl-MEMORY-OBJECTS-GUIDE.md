# Axolotl Memory Library — C++-style data tools

Enable the Axolotl memory library in Axolotl source with `add (memory)`. Its existing Axolotl commands remain the bounded allocator API documented below. For native C++ projects, include `Axolotl-Memory-Objects.h` after `Axolotl-Memory.h` to get easier, strongly typed C++-style containers.

## Native C++ API

- `axolotl::memory::Vector<T>`: checked indexing, push/emplace, insert, erase, sort, iteration.
- `axolotl::memory::Map<K,V>`: set, get (nullable pointer), contains, erase, iteration.
- `axolotl::memory::Object`: named heterogeneous fields stored as `std::any`; `get<T>()` returns null for missing or mismatched types.
- `axolotl::memory::Optional<T>`: C++17 optional value.
- `axolotl::memory::Box<T>` and `Shared<T>`: unique and shared ownership aliases.
- `axolotl::memory::Result<T>`: explicit success/error result without exceptions for ordinary failure paths.
- `axolotl::memory::Allocation`: move-only RAII owner for the existing bounds-checked byte allocator; releases automatically.

Example:

```cpp
#include "Axolotl-Memory-Objects.h"

axolotl::memory::Vector<int> scores;
scores.push(10);
scores.push(20);
if (int* second = scores.get(1)) *second += 5;

axolotl::memory::Map<std::string, int> inventory;
inventory.set("coins", 100);
if (const int* coins = inventory.get("coins")) { /* use *coins */ }

axolotl::memory::Object player;
player.set("name", std::string("Player"));
player.set("health", 100);
if (int* health = player.get<int>("health")) *health -= 10;

axolotl::memory::Allocation bytes(32);
std::string error;
bytes.write("u64", "18446744073709551615", error);
```

This is a native C++ header API, not new Axolotl-language syntax. The interpreter/VM currently expose the allocator commands (`alloc`, `resize`, `free`, `pointer`, `offset`, `read`, `write`, `copy`, `memory_size`, `memory_address`). C++ classes, templates, and ownership wrappers are not yet parsed as Axolotl declarations.

## Existing Axolotl allocator

```axolotl
add (memory)
alloc 16 -> block
write block u32 305419896
read block u32 -> number
offset block 4 -> next_byte
write next_byte u8 255
free block
```

All handles are opaque and bounds-checked. Allocation limits are 64 MiB per block and 256 MiB total. Exact decimal strings preserve wide integer values through 256 bits; do not convert them through floating point.
