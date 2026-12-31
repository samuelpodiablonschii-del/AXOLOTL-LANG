#ifndef AXOLOTL_TINY_H
#define AXOLOTL_TINY_H

/* Small C89-compatible runtime: fixed memory, no heap, no OS dependencies. */
#define AXOTINY_MAX_VARIABLES 16
#define AXOTINY_NAME_CAPACITY 12
#define AXOTINY_LINE_CAPACITY 96

typedef void (*axotiny_output_fn)(void *context, const char *text);

typedef struct axotiny_variable {
    char name[AXOTINY_NAME_CAPACITY];
    long value;
} axotiny_variable;

typedef struct axotiny_state {
    axotiny_variable variables[AXOTINY_MAX_VARIABLES];
    unsigned int variable_count;
    int stopped;
} axotiny_state;

void axotiny_init(axotiny_state *state);
int axotiny_execute_line(axotiny_state *state, const char *line,
                         axotiny_output_fn output, void *context);
int axotiny_run(axotiny_state *state, const char *source,
                axotiny_output_fn output, void *context);

#endif
