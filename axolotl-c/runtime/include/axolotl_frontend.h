#ifndef AXOLOTL_FRONTEND_H
#define AXOLOTL_FRONTEND_H
#include "axolotl_runtime.h"
#ifdef __cplusplus
extern "C" {
    #endif
    typedef enum axolotl_token_kind {
        AXOLOTL_TOKEN_EOF = 0,
        AXOLOTL_TOKEN_NEWLINE,
        AXOLOTL_TOKEN_IDENTIFIER,
        AXOLOTL_TOKEN_NUMBER,
        AXOLOTL_TOKEN_STRING,
        AXOLOTL_TOKEN_LEFT_PAREN, AXOLOTL_TOKEN_RIGHT_PAREN,
        AXOLOTL_TOKEN_COMMA, AXOLOTL_TOKEN_DOT, AXOLOTL_TOKEN_COLON, AXOLOTL_TOKEN_SEMICOLON,
        AXOLOTL_TOKEN_PLUS, AXOLOTL_TOKEN_MINUS, AXOLOTL_TOKEN_STAR,
        AXOLOTL_TOKEN_SLASH, AXOLOTL_TOKEN_PERCENT, AXOLOTL_TOKEN_CARET,
        AXOLOTL_TOKEN_EQUAL, AXOLOTL_TOKEN_EQUAL_EQUAL, AXOLOTL_TOKEN_BANG,
        AXOLOTL_TOKEN_BANG_EQUAL, AXOLOTL_TOKEN_LESS, AXOLOTL_TOKEN_LESS_EQUAL,
        AXOLOTL_TOKEN_GREATER, AXOLOTL_TOKEN_GREATER_EQUAL,
        AXOLOTL_TOKEN_AND, AXOLOTL_TOKEN_OR, AXOLOTL_TOKEN_ARROW
    }
    axolotl_token_kind;
    typedef struct axolotl_token {
        axolotl_token_kind kind;
        size_t offset;
        size_t length;
        size_t line;
        size_t column;
    }
    axolotl_token;
    /*
 * Lexes a UTF-8 source buffer without copying token text. Tokens refer to
 * byte ranges in UTF-8 source (line/column positions count bytes). Newlines are retained; comments beginning with //
 * are skipped. The caller supplies token storage and capacity. On success,
 * token_count includes the final EOF token. On failure, diagnostic is set.
 */
    bool axolotl_lex(const char *source, size_t source_length,
    axolotl_token *tokens, size_t token_capacity, size_t *token_count,
    const char *source_name, axolotl_diagnostic *diagnostic);
    const char *axolotl_token_kind_name(axolotl_token_kind kind);
    bool axolotl_token_text_equals(const char *source, const axolotl_token *token,
    const char *text);
    #ifdef __cplusplus
}
#endif
#endif
