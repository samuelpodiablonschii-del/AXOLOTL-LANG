#ifndef AXOLOTL_RUNTIME_H
#define AXOLOTL_RUNTIME_H
/*
 * Public Axolotl C runtime foundation API.
 *
 * The API is C11 and has C linkage when included from C++. Allocator
 * descriptors are copied by runtime objects; their callback context must
 * remain alive until every object using that allocator has been destroyed.
 */
#include <stdbool.h>
#include <stddef.h>
#include <stdint.h>
#ifdef __cplusplus
extern "C" {
    #endif
    typedef void *(*axolotl_alloc_fn)(void *context, size_t size);
    typedef void *(*axolotl_realloc_fn)(void *context, void *memory, size_t size);
    typedef void (*axolotl_free_fn)(void *context, void *memory);
    typedef struct axolotl_allocator {
        axolotl_alloc_fn allocate;
        axolotl_realloc_fn reallocate;
        /* Optional. NULL means allocate-copy-free. */
        axolotl_free_fn deallocate;
        void *context;
    }
    axolotl_allocator;
    const axolotl_allocator *axolotl_default_allocator(void);
    void *axolotl_alloc(const axolotl_allocator *allocator, size_t size);
    /* If reallocate is absent, a non-NULL memory pointer cannot be resized. */
    void *axolotl_realloc(const axolotl_allocator *allocator, void *memory, size_t size);
    void axolotl_free(const axolotl_allocator *allocator, void *memory);
    bool axolotl_size_add(size_t left, size_t right, size_t *result);
    bool axolotl_size_multiply(size_t left, size_t right, size_t *result);
    typedef struct axolotl_arena_block axolotl_arena_block;
    typedef struct axolotl_arena {
        axolotl_allocator allocator;
        axolotl_arena_block *first;
        size_t default_block_size;
        size_t bytes_reserved;
        size_t bytes_used;
    }
    axolotl_arena;
    /* Alignment must be zero (treated as one) or a power of two. */
    bool axolotl_arena_init(axolotl_arena *arena, size_t block_size,
    const axolotl_allocator *allocator);
    void *axolotl_arena_alloc(axolotl_arena *arena, size_t size, size_t alignment);
    /* Reset retains allocated blocks for reuse; destroy releases all blocks. */
    void axolotl_arena_reset(axolotl_arena *arena);
    void axolotl_arena_destroy(axolotl_arena *arena);
    typedef struct axolotl_string {
        char *data;
        size_t length;
        /* Byte count; embedded zero bytes are permitted. */
        size_t capacity;
        /* Excludes the trailing NUL byte. */
        axolotl_allocator allocator;
    }
    axolotl_string;
    bool axolotl_string_init(axolotl_string *string, const axolotl_allocator *allocator);
    bool axolotl_string_from_cstr(axolotl_string *string, const char *text,
    const axolotl_allocator *allocator);
    bool axolotl_string_clone(axolotl_string *destination, const axolotl_string *source);
    bool axolotl_string_reserve(axolotl_string *string, size_t capacity);
    /* Appending a slice of the same string is supported, including on growth. */
    bool axolotl_string_append_n(axolotl_string *string, const char *text, size_t length);
    bool axolotl_string_append(axolotl_string *string, const char *text);
    void axolotl_string_clear(axolotl_string *string);
    void axolotl_string_destroy(axolotl_string *string);
    bool axolotl_string_equals_cstr(const axolotl_string *string, const char *text);
    typedef enum axolotl_value_type {
        AXOLOTL_VALUE_NIL = 0,
        AXOLOTL_VALUE_BOOLEAN,
        AXOLOTL_VALUE_NUMBER,
        AXOLOTL_VALUE_STRING,
        AXOLOTL_VALUE_COLOR
    }
    axolotl_value_type;
    typedef struct axolotl_value {
        axolotl_value_type type;
        union {
            bool boolean;
            double number;
            axolotl_string string;
            uint32_t color;
            /* RGBA packed as 0xRRGGBBAA. */
        }
        as;
    }
    axolotl_value;
    axolotl_value axolotl_value_nil(void);
    axolotl_value axolotl_value_boolean(bool value);
    axolotl_value axolotl_value_number(double value);
    axolotl_value axolotl_value_color(uint32_t rgba);
    bool axolotl_value_make_string(axolotl_value *value, const char *text,
    const axolotl_allocator *allocator);
    /* Destination must be uninitialized or already destroyed before copying. */
    bool axolotl_value_copy(axolotl_value *destination, const axolotl_value *source);
    void axolotl_value_destroy(axolotl_value *value);
    const char *axolotl_value_type_name(axolotl_value_type type);
    typedef enum axolotl_error_code {
        AXOLOTL_ERROR_NONE = 0,
        AXOLOTL_ERROR_OUT_OF_MEMORY,
        AXOLOTL_ERROR_IO,
        AXOLOTL_ERROR_INVALID_ARGUMENT,
        AXOLOTL_ERROR_OVERFLOW,
        AXOLOTL_ERROR_SYNTAX,
        AXOLOTL_ERROR_TYPE,
        AXOLOTL_ERROR_RUNTIME,
        AXOLOTL_ERROR_UNSUPPORTED
    }
    axolotl_error_code;
    typedef struct axolotl_diagnostic {
        axolotl_error_code code;
        size_t line;
        size_t column;
        char source[256];
        char message[512];
    }
    axolotl_diagnostic;
    void axolotl_diagnostic_clear(axolotl_diagnostic *diagnostic);
    void axolotl_diagnostic_set(axolotl_diagnostic *diagnostic, axolotl_error_code code,
    const char *source, size_t line, size_t column,
    const char *message);
    const char *axolotl_error_code_name(axolotl_error_code code);
    /* File helpers operate on bytes; read_file initializes output on success. */
    bool axolotl_platform_read_file(const char *path, axolotl_string *output,
    const axolotl_allocator *allocator,
    axolotl_diagnostic *diagnostic);
    bool axolotl_platform_write_file(const char *path, const void *bytes, size_t length,
    axolotl_diagnostic *diagnostic);
    char axolotl_platform_path_separator(void);
    #ifdef __cplusplus
}
#endif
#endif
