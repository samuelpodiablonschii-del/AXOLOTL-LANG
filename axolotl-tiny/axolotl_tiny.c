#include "axolotl_tiny.h"
#include <ctype.h>
#include <errno.h>
#include <stdio.h>
#include <limits.h>
#include <stdlib.h>
#include <string.h>

static char *skip_space(char *p) {
    while (*p && isspace((unsigned char)*p)) ++p;
    return p;
}

static int valid_name(const char *name) {
    const char *p;
    if (!name || !(*name) || (!isalpha((unsigned char)*name) && *name != '_'))
        return 0;
    for (p = name; *p; ++p)
        if (!isalnum((unsigned char)*p) && *p != '_') return 0;
    return strlen(name) < AXOTINY_NAME_CAPACITY;
}

static int find_variable(axotiny_state *state, const char *name) {
    unsigned int i;
    for (i = 0; i < state->variable_count; ++i)
        if (strcmp(state->variables[i].name, name) == 0) return (int)i;
    return -1;
}

void axotiny_init(axotiny_state *state) {
    if (state) memset(state, 0, sizeof(*state));
}

int axotiny_execute_line(axotiny_state *state, const char *line,
                         axotiny_output_fn output, void *context) {
    char buffer[AXOTINY_LINE_CAPACITY];
    char *p;
    char *end;
    char name[AXOTINY_NAME_CAPACITY];
    long value;
    int index;
    if (!state || !line) return 0;
    if (strlen(line) >= sizeof(buffer)) return 0;
    strcpy(buffer, line);
    p = skip_space(buffer);
    if (!*p || *p == '#') return 1;

    if (strncmp(p, "stop", 4) == 0 || strncmp(p, "exit", 4) == 0) {
        p = skip_space(p + 4);
        if (*p) return 0;
        state->stopped = 1;
        return 1;
    }

    if (strncmp(p, "say", 3) == 0 && isspace((unsigned char)p[3])) {
        p = skip_space(p + 3);
        if (*p == '"' || *p == '\'') {
            char quote = *p++;
            end = strchr(p, quote);
            if (!end || end[1] != '\0') return 0;
            *end = '\0';
            if (output) output(context, p);
            return 1;
        }
        if (valid_name(p) && (index = find_variable(state, p)) >= 0) {
            char number[24];
            sprintf(number, "%ld", state->variables[index].value);
            if (output) output(context, number);
            return 1;
        }
        if (output) output(context, p);
        return 1;
    }

    if (strncmp(p, "num", 3) == 0 && isspace((unsigned char)p[3])) {
        p = skip_space(p + 3);
        end = p;
        while (*end && (isalnum((unsigned char)*end) || *end == '_')) ++end;
        if ((size_t)(end - p) >= sizeof(name) || end == p) return 0;
        memcpy(name, p, (size_t)(end - p));
        name[end - p] = '\0';
        if (!valid_name(name) || *skip_space(end) != '\0' ||
            find_variable(state, name) >= 0 ||
            state->variable_count >= AXOTINY_MAX_VARIABLES) return 0;
        strcpy(state->variables[state->variable_count].name, name);
        state->variables[state->variable_count].value = 0L;
        ++state->variable_count;
        return 1;
    }

    end = p;
    while (*end && (isalnum((unsigned char)*end) || *end == '_')) ++end;
    if ((size_t)(end - p) >= sizeof(name) || end == p) return 0;
    memcpy(name, p, (size_t)(end - p));
    name[end - p] = '\0';
    if (!valid_name(name)) return 0;
    index = find_variable(state, name);
    if (index < 0) return 0;
    p = skip_space(end);

    if (strncmp(p, "+=", 2) == 0) {
        p = skip_space(p + 2);
        errno = 0;
        value = strtol(p, &end, 10);
        if (end == p || errno == ERANGE || *skip_space(end)) return 0;
        if ((value > 0L && state->variables[index].value > LONG_MAX - value) ||
            (value < 0L && state->variables[index].value < LONG_MIN - value)) return 0;
        state->variables[index].value += value;
        return 1;
    }
    if (strncmp(p, "-=", 2) == 0) {
        p = skip_space(p + 2);
        errno = 0;
        value = strtol(p, &end, 10);
        if (end == p || errno == ERANGE || *skip_space(end)) return 0;
        if ((value < 0L && state->variables[index].value > LONG_MAX + value) ||
            (value > 0L && state->variables[index].value < LONG_MIN + value)) return 0;
        state->variables[index].value -= value;
        return 1;
    }
    if (*p == '=') {
        p = skip_space(p + 1);
        errno = 0;
        value = strtol(p, &end, 10);
        if (end == p || errno == ERANGE || *skip_space(end)) return 0;
        state->variables[index].value = value;
        return 1;
    }
    return 0;
}

int axotiny_run(axotiny_state *state, const char *source,
                axotiny_output_fn output, void *context) {
    char line[AXOTINY_LINE_CAPACITY];
    size_t used;
    if (!state || !source) return 0;
    while (*source && !state->stopped) {
        used = 0;
        while (*source && *source != '\n') {
            if (used + 1 >= sizeof(line)) return 0;
            line[used++] = *source++;
        }
        if (*source == '\n') ++source;
        if (used && line[used - 1] == '\r') --used;
        line[used] = '\0';
        if (!axotiny_execute_line(state, line, output, context)) return 0;
    }
    return 1;
}
