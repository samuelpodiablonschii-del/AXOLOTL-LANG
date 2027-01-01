#ifndef AXOLOTL_FAST_H
#define AXOLOTL_FAST_H

#include <stdint.h>

#ifdef __cplusplus
extern "C" {
#endif

/* 32-bit wrapping integer primitives. Signed overflow wraps by definition here. */
int32_t axolotl_fast_add_i32(int32_t left, int32_t right);
int32_t axolotl_fast_sub_i32(int32_t left, int32_t right);
int32_t axolotl_fast_mul_i32(int32_t left, int32_t right);

#ifdef __cplusplus
}
#endif
#endif
