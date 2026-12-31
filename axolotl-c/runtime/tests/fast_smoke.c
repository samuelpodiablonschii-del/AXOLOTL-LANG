#include "axolotl_fast.h"
#include <assert.h>
#include <limits.h>
#include <stdio.h>

int main(void) {
    assert(axolotl_fast_add_i32(20, 22) == 42);
    assert(axolotl_fast_sub_i32(50, 8) == 42);
    assert(axolotl_fast_mul_i32(6, 7) == 42);
    assert(axolotl_fast_add_i32(INT32_MAX, 1) == INT32_MIN);
    assert(axolotl_fast_sub_i32(INT32_MIN, 1) == INT32_MAX);
    assert(axolotl_fast_mul_i32(65536, 65536) == 0);
    puts("Axolotl fast integer primitive tests passed.");
    return 0;
}
