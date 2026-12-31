#include "axolotl_tiny.h"
#include <assert.h>
#include <stdio.h>
#include <string.h>

static char output_buffer[64];
static void capture(void *context, const char *text) {
    char *out = (char *)context;
    if (out[0]) strcat(out, "|");
    strcat(out, text);
}

int main(void) {
    axotiny_state state;
    char output[64] = "";
    axotiny_init(&state);
    assert(axotiny_run(&state,
        "num lives\nlives = 3\nlives -= 1\nsay lives\nsay \"tiny runtime\"\nstop\n",
        capture, output));
    assert(strcmp(output, "2|tiny runtime") == 0);
    assert(state.stopped);
    puts("Axolotl tiny runtime tests passed.");
    return 0;
}
