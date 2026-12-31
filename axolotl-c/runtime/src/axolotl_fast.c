#include "axolotl_fast.h"
#include <string.h>

#ifndef AXOLOTL_HAVE_ASM
static int32_t axolotl_i32_from_bits(uint32_t bits) {
    int32_t value;
    memcpy(&value, &bits, sizeof(value));
    return value;
}

int32_t axolotl_fast_add_i32(int32_t left, int32_t right) {
    return axolotl_i32_from_bits((uint32_t)left + (uint32_t)right);
}
int32_t axolotl_fast_sub_i32(int32_t left, int32_t right) {
    return axolotl_i32_from_bits((uint32_t)left - (uint32_t)right);
}
int32_t axolotl_fast_mul_i32(int32_t left, int32_t right) {
    return axolotl_i32_from_bits((uint32_t)left * (uint32_t)right);
}
#endif
