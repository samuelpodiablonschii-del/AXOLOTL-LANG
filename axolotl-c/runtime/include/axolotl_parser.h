#ifndef AXOLOTL_PARSER_H
#define AXOLOTL_PARSER_H
#include "axolotl_frontend.h"
#ifdef __cplusplus
extern "C" {
    #endif
    typedef enum axolotl_expr_kind {
        AXOLOTL_EXPR_NUMBER, AXOLOTL_EXPR_STRING, AXOLOTL_EXPR_IDENTIFIER,
        AXOLOTL_EXPR_UNARY, AXOLOTL_EXPR_BINARY, AXOLOTL_EXPR_GROUP,
        AXOLOTL_EXPR_CALL, AXOLOTL_EXPR_MEMBER, AXOLOTL_EXPR_SEQUENCE
    }
    axolotl_expr_kind;
    typedef struct axolotl_expr axolotl_expr;
    struct axolotl_expr {
        axolotl_expr_kind kind;
        axolotl_token_kind operation;
        axolotl_token token;
        axolotl_expr *left;
        axolotl_expr *right;
        axolotl_expr **arguments;
        size_t argument_count;
    }
    ;
    typedef enum axolotl_stmt_kind {
        AXOLOTL_STMT_GENERIC, AXOLOTL_STMT_DECLARATION, AXOLOTL_STMT_ASSIGNMENT,
        AXOLOTL_STMT_COMMAND, AXOLOTL_STMT_IF, AXOLOTL_STMT_LOOP, AXOLOTL_STMT_FUNCTION,
        AXOLOTL_STMT_RETURN, AXOLOTL_STMT_IMPORT, AXOLOTL_STMT_TRY, AXOLOTL_STMT_CATCH,
        AXOLOTL_STMT_BLOCK
    }
    axolotl_stmt_kind;
    typedef struct axolotl_stmt axolotl_stmt;
    struct axolotl_stmt {
        axolotl_stmt_kind kind;
        size_t first_token;
        size_t token_count;
        axolotl_token keyword;
        axolotl_expr *expression;
        /* Parsed condition/value where the statement has one. */
        axolotl_stmt *body;
        axolotl_stmt *alternate;
        axolotl_stmt *next;
        bool has_body;
    }
    ;
    typedef struct axolotl_parser {
        const char *source;
        const axolotl_token *tokens;
        size_t token_count;
        size_t current;
        axolotl_arena *arena;
        const char *source_name;
        axolotl_diagnostic *diagnostic;
    }
    axolotl_parser;
    bool axolotl_parser_init(axolotl_parser *parser, const char *source,
    const axolotl_token *tokens, size_t token_count,
    axolotl_arena *arena, const char *source_name,
    axolotl_diagnostic *diagnostic);
    bool axolotl_parse_expression(axolotl_parser *parser, axolotl_expr **expression);
    /* Parses all statements into arena-owned nodes. Header token spans are retained
   verbatim for generic commands; recognized declarations, assignments, returns,
   and control conditions also receive expression ASTs. Parenthesized blocks may
   open on the header line or the following line. Else-if/else and catch clauses
   attach to the preceding if/try node. */
    bool axolotl_parse_program(axolotl_parser *parser, axolotl_stmt **statements);
    /* Error-tolerant parse. Returns true when input was scanned to EOF;
   diagnostics receives recoverable syntax errors up to its capacity. Nested
   blocks are skipped as balanced units after a syntax error. diagnostic_count
   reports the total number of errors, which may exceed diagnostic_capacity. */
    bool axolotl_parse_program_recover(axolotl_parser *parser, axolotl_stmt **statements,
    axolotl_diagnostic *diagnostics,
    size_t diagnostic_capacity,
    size_t *diagnostic_count);
    const char *axolotl_expr_kind_name(axolotl_expr_kind kind);
    const char *axolotl_stmt_kind_name(axolotl_stmt_kind kind);
    const char *axolotl_stmt_keyword(const axolotl_parser *parser, const axolotl_stmt *statement,
    char *buffer, size_t buffer_size);
    #ifdef __cplusplus
}
#endif
#endif
