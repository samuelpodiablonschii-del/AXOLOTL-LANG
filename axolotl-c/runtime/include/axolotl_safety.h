#ifndef AXOLOTL_SAFETY_H
#define AXOLOTL_SAFETY_H
#include "axolotl_frontend.h"
#ifdef __cplusplus
extern "C" {
#endif
/* Opt-in strict-profile primitive type analysis. Does not claim ownership/borrow safety. */
bool axolotl_safety_check(const char *source, const axolotl_token *tokens, size_t token_count,
                      const char *source_name, axolotl_diagnostic *diagnostic);
#ifdef __cplusplus
}
#endif
#endif
