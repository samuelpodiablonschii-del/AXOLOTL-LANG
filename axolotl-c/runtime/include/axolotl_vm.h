#ifndef AXOLOTL_VM_H
#define AXOLOTL_VM_H
#include "axolotl_frontend.h"
#include <stdint.h>
#ifdef __cplusplus
extern "C" {
    #endif
    typedef struct axolotl_vm_program axolotl_vm_program;
    typedef struct axolotl_vm_database axolotl_vm_database;
    typedef struct axolotl_vm_network_state axolotl_vm_network_state;
    typedef void (*axolotl_vm_output_fn)(void *context, const char *text, size_t length);
    typedef bool (*axolotl_vm_input_fn)(void *context, const char *prompt, size_t prompt_length,
    char *buffer, size_t buffer_capacity, size_t *written);
    typedef bool (*axolotl_vm_module_fn)(void *context, const char *module_name, size_t name_length);
    typedef enum axolotl_vm_host_value_kind {
        AXOLOTL_VM_HOST_NIL, AXOLOTL_VM_HOST_NUMBER, AXOLOTL_VM_HOST_WORD, AXOLOTL_VM_HOST_BOOL
    }
    axolotl_vm_host_value_kind;
    /* A WORD value's text pointer is borrowed from the VM and valid only during the callback. */
    typedef struct axolotl_vm_host_value {
        axolotl_vm_host_value_kind kind;
        double number;
        const char *text;
        size_t text_length;
        bool boolean;
    }
    axolotl_vm_host_value;
    typedef bool (*axolotl_vm_host_get_fn)(void *context, const char *name, size_t name_length, axolotl_vm_host_value *value);
    typedef bool (*axolotl_vm_host_set_fn)(void *context, const char *name, size_t name_length, const axolotl_vm_host_value *value);
    /* Host variable access is synchronous and scoped to the currently executing function plus globals. */
    typedef struct axolotl_vm_host_api {
        void *context;
        axolotl_vm_host_get_fn get;
        axolotl_vm_host_set_fn set;
    }
    axolotl_vm_host_api;
    typedef bool (*axolotl_vm_command_fn)(void *context, const char *source, size_t source_length, const axolotl_vm_host_api *host);
    /* Optional renderer callback for the portable pixel-buffer UI core. Pixel memory is borrowed for the callback only. */
    typedef void (*axolotl_vm_pixel_present_fn)(void *context, const char *name, size_t width, size_t height, const uint32_t *pixels, bool visible);
    typedef struct axolotl_vm_io {
        axolotl_vm_output_fn output;
        axolotl_vm_input_fn input;
        void *context;
        /* Optional host integration for add(...) imports and extension commands. */
        axolotl_vm_module_fn load_module;
        axolotl_vm_command_fn execute_command;
        axolotl_vm_pixel_present_fn present_pixel_buffer;
        /* Zero keeps the safe 10-million-instruction default; UINT64_MAX disables the cap for host-managed game loops. */
        uint64_t instruction_budget;
        bool (*should_stop)(void *context);
    }
    axolotl_vm_io;
    /* Compiles the portable core subset of Axolotl to architecture-neutral bytecode.
   Unsupported statements fail explicitly; they are never silently ignored. */
    bool axolotl_vm_compile(const char *source, size_t source_length, const char *source_name,
    axolotl_vm_program **program, axolotl_diagnostic *diagnostic);
    void axolotl_vm_program_destroy(axolotl_vm_program *program);
    bool axolotl_vm_program_write(const axolotl_vm_program *program, const char *path, axolotl_diagnostic *diagnostic);
    bool axolotl_vm_program_read(const char *path, axolotl_vm_program **program, axolotl_diagnostic *diagnostic);
    bool axolotl_vm_run(const axolotl_vm_program *program, const axolotl_vm_io *io,
    axolotl_diagnostic *diagnostic);
    size_t axolotl_vm_instruction_count(const axolotl_vm_program *program);
    /* Built-in portable regular-expression command handler used by the VM. */
    bool axolotl_vm_regex_command(const char *source, const axolotl_vm_host_api *host);
    char *axolotl_vm_resolve_project_path(const char *path);
    bool axolotl_vm_database_command(axolotl_vm_database **state, const char *source, const axolotl_vm_host_api *host);
    void axolotl_vm_database_destroy(axolotl_vm_database **state);
    int axolotl_vm_network_command(axolotl_vm_network_state **state, const char *source, const axolotl_vm_host_api *host);
    void axolotl_vm_network_destroy(axolotl_vm_network_state **state);
    #ifdef __cplusplus
}
#endif
#endif
