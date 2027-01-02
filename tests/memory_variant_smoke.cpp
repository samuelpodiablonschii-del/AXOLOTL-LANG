#include "../Axolotl-Memory-Variant.h"
#include <cassert>
#include <string>
#include <utility>
#include <vector>
int main() {
    std::string error, block;
    assert(axolotl::memory::allocate(128, block, error));
    axolotl::memory::VariantValue value;
    const std::vector<std::pair<std::string, std::string>> cases = {
        {
            "word", "hello Axolotl"
        }
        , {
            "num", "42.125"
        }
        , {
            "toggle", "true"
        }
        ,
        {
            "f32", "3.5"
        }
        , {
            "f64", "-0.125"
        }
        ,
        {
            "u1", "1"
        }
        , {
            "u2", "3"
        }
        , {
            "u4", "15"
        }
        , {
            "u8", "255"
        }
        ,
        {
            "u16", "65535"
        }
        , {
            "u32", "4294967295"
        }
        ,
        {
            "u64", "18446744073709551615"
        }
        ,
        {
            "u128", "340282366920938463463374607431768211455"
        }
        ,
        {
            "u256", "115792089237316195423570985008687907853269984665640564039457584007913129639935"
        }
        ,
        {
            "i1", "-1"
        }
        , {
            "i2", "-2"
        }
        , {
            "i4", "-8"
        }
        , {
            "i8", "-128"
        }
        ,
        {
            "i16", "-32768"
        }
        , {
            "i32", "-2147483648"
        }
        ,
        {
            "i64", "-9223372036854775808"
        }
        ,
        {
            "i128", "-170141183460469231731687303715884105728"
        }
        ,
        {
            "i256", "-57896044618658097711785492504343953926634992332820282019728792003956564819968"
        }
    }
    ;
    for (const auto& item : cases) {
        assert(axolotl::memory::variantWrite(block, item.first, item.second, error));
        assert(axolotl::memory::variantRead(block, value, error));
        assert(value.type == item.first);
        assert(value.value == item.second);
    }
    // Invalid writes must not damage the previously stored value.
    assert(axolotl::memory::variantWrite(block, "u8", "255", error));
    assert(!axolotl::memory::variantWrite(block, "u8", "256", error));
    assert(axolotl::memory::variantRead(block, value, error));
    assert(value.type == "u8" && value.value == "255");
    assert(!axolotl::memory::variantWrite(block, "toggle", "yes", error));
    assert(!axolotl::memory::variantWrite(block, "u8", "-1", error));
    assert(!axolotl::memory::variantWrite(block, "i8", "128", error));
    assert(!axolotl::memory::variantWrite(block, "i8", "-129", error));
    assert(!axolotl::memory::variantWrite(block, "u256", "-1", error));
    assert(!axolotl::memory::variantWrite(block, "num", "nan", error));
    assert(!axolotl::memory::variantWrite(block, "num", "inf", error));
    assert(!axolotl::memory::variantWrite(block, "pointer", "0", error));
    // A write that does not fit must fail without changing the existing tag.
    std::string tiny;
    assert(axolotl::memory::allocate(9, tiny, error));
    assert(!axolotl::memory::variantWrite(tiny, "word", "x", error));
    assert(!axolotl::memory::variantRead(tiny, value, error));
    assert(axolotl::memory::release(tiny, error));
    std::string type;
    assert(axolotl::memory::variantType(block, type, error));
    assert(type == "u8");
    // Unknown reserved header data must be rejected without changing output.
    std::uint64_t blockId = 0;
    std::size_t blockOffset = 0;
    assert(axolotl::memory::parse(block, blockId, blockOffset));
    auto stored = axolotl::memory::blocks.find(blockId);
    assert(stored != axolotl::memory::blocks.end());
    stored->second.bytes[blockOffset + 5] = 1;
    axolotl::memory::VariantValue unchanged = value;
    assert(!axolotl::memory::variantRead(block, value, error));
    assert(value.type == unchanged.type && value.value == unchanged.value);
    stored->second.bytes[blockOffset + 5] = 0;
    assert(axolotl::memory::variantRead(block, value, error));
    assert(axolotl::memory::release(block, error));
    assert(!axolotl::memory::variantRead(block, value, error));
    return 0;
}
