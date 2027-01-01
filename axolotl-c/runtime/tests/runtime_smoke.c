#include "axolotl_runtime.h"
#include <assert.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
static void *plain_alloc(void *context, size_t size) {
    (void)context;
    return malloc(size);
}
static void plain_free(void *context, void *memory) {
    (void)context;
    free(memory);
}
typedef struct failing_allocator_state {
    size_t calls;
    size_t fail_on_call;
}
failing_allocator_state;
static void *controlled_alloc(void *context, size_t size) {
    failing_allocator_state *state = (failing_allocator_state *)context;
    state->calls++;
    if (state->fail_on_call != 0 && state->calls == state->fail_on_call)
    return NULL;
    return malloc(size);
}
static void controlled_free(void *context, void *memory) {
    (void)context;
    free(memory);
}
int main(void) {
    size_t n = 0;
    assert(axolotl_size_add(12, 30, &n) && n == 42);
    assert(!axolotl_size_add(SIZE_MAX, 1, &n));
    assert(axolotl_size_multiply(7, 6, &n) && n == 42);
    assert(!axolotl_size_multiply(SIZE_MAX, 2, &n));
    axolotl_arena arena;
    assert(axolotl_arena_init(&arena, 1024, NULL));
    void *a = axolotl_arena_alloc(&arena, 17, 16);
    void *b = axolotl_arena_alloc(&arena, 64, 64);
    assert(a != NULL && b != NULL);
    assert(((uintptr_t)a % 16) == 0 && ((uintptr_t)b % 64) == 0);
    assert(arena.bytes_used >= 81);
    assert(axolotl_arena_alloc(&arena, 8, 3) == NULL);
    axolotl_arena_reset(&arena);
    assert(arena.bytes_used == 0);
    axolotl_arena_destroy(&arena);
    axolotl_string string;
    assert(axolotl_string_from_cstr(&string, "TRG", NULL));
    assert(axolotl_string_append(&string, " runtime"));
    assert(axolotl_string_append_n(&string, "!", 1));
    assert(axolotl_string_equals_cstr(&string, "Axolotl runtime!"));
    /* Appending from the string's own storage must survive a buffer move. */
    axolotl_string self;
    assert(axolotl_string_from_cstr(&self, "0123456789abcdef", NULL));
    assert(axolotl_string_append(&self, self.data));
    assert(axolotl_string_equals_cstr(&self, "0123456789abcdef0123456789abcdef"));
    assert(axolotl_string_append_n(&self, self.data + 4, 4));
    assert(axolotl_string_equals_cstr(&self, "0123456789abcdef0123456789abcdef4567"));
    assert(!axolotl_string_append_n(&self, self.data + 2, self.length));
    axolotl_string_destroy(&self);
    axolotl_string clone;
    assert(axolotl_string_clone(&clone, &string));
    axolotl_string_clear(&string);
    assert(axolotl_string_equals_cstr(&clone, "Axolotl runtime!"));
    axolotl_allocator no_realloc = {
        plain_alloc, NULL, plain_free, NULL
    }
    ;
    axolotl_string custom;
    assert(axolotl_string_init(&custom, &no_realloc));
    assert(axolotl_string_append(&custom, "custom allocator remains supported without realloc callbacks"));
    assert(axolotl_string_append(&custom, "; growth uses allocate-copy-free"));
    assert(custom.length > 16);
    axolotl_string_destroy(&custom);
    /* Allocation failure must leave the existing string valid and unchanged. */
    {
        failing_allocator_state state = {
            0, 2
        }
        ;
        axolotl_allocator failing = {
            controlled_alloc, NULL, controlled_free, &state
        }
        ;
        axolotl_string guarded;
        assert(axolotl_string_init(&guarded, &failing));
        assert(axolotl_string_append(&guarded, "kept"));
        assert(!axolotl_string_append(&guarded,
        " this append must fail while growing the allocation"));
        assert(axolotl_string_equals_cstr(&guarded, "kept"));
        axolotl_string_destroy(&guarded);
    }
    /* Arena allocation failure must return NULL without corrupting the arena. */
    {
        failing_allocator_state state = {
            0, 1
        }
        ;
        axolotl_allocator failing = {
            controlled_alloc, NULL, controlled_free, &state
        }
        ;
        axolotl_arena failing_arena;
        assert(axolotl_arena_init(&failing_arena, 1024, &failing));
        assert(axolotl_arena_alloc(&failing_arena, 32, 8) == NULL);
        assert(failing_arena.first == NULL);
        assert(failing_arena.bytes_reserved == 0);
        axolotl_arena_destroy(&failing_arena);
    }
    axolotl_value value;
    assert(axolotl_value_make_string(&value, "owned word", NULL));
    axolotl_value duplicate;
    assert(axolotl_value_copy(&duplicate, &value));
    axolotl_value_destroy(&value);
    assert(duplicate.type == AXOLOTL_VALUE_STRING);
    assert(axolotl_string_equals_cstr(&duplicate.as.string, "owned word"));
    assert(strcmp(axolotl_value_type_name(duplicate.type), "word") == 0);
    axolotl_value_destroy(&duplicate);
    axolotl_string_destroy(&clone);
    axolotl_string_destroy(&string);
    axolotl_diagnostic diagnostic;
    axolotl_diagnostic_set(&diagnostic, AXOLOTL_ERROR_SYNTAX, "example.trg", 8, 3,
    "unexpected token");
    assert(diagnostic.code == AXOLOTL_ERROR_SYNTAX);
    assert(diagnostic.line == 8 && diagnostic.column == 3);
    assert(strcmp(diagnostic.source, "example.trg") == 0);
    assert(strcmp(axolotl_error_code_name(diagnostic.code), "syntax") == 0);
    axolotl_diagnostic_clear(&diagnostic);
    assert(diagnostic.code == AXOLOTL_ERROR_NONE);
    /* Exercise binary file helpers, including embedded zero bytes. */
    {
        static const char path[] = "axolotl-runtime-smoke.tmp";
        static const unsigned char expected[] = {
            'T', 'R', 'G', 0, 'C', 0xff
        }
        ;
        axolotl_string file_data;
        assert(axolotl_platform_write_file(path, expected, sizeof(expected), &diagnostic));
        assert(axolotl_platform_read_file(path, &file_data, NULL, &diagnostic));
        assert(file_data.length == sizeof(expected));
        assert(memcmp(file_data.data, expected, sizeof(expected)) == 0);
        axolotl_string_destroy(&file_data);
        assert(remove(path) == 0);
        assert(!axolotl_platform_read_file("axolotl-runtime-file-that-does-not-exist.tmp",
        &file_data, NULL, &diagnostic));
        assert(diagnostic.code == AXOLOTL_ERROR_IO);
    }
    assert(axolotl_platform_path_separator() == '/' ||
    axolotl_platform_path_separator() == '\\');
    puts("Axolotl C runtime foundation tests passed.");
    return 0;
}
