#include "../../Axolotl-VM.h"

static void output_callback(const char* text, size_t length, void* context) {
    (void)text;
    (void)length;
    (void)context;
}

static int input_callback(const char* prompt, char* answer, size_t capacity, void* context) {
    (void)prompt;
    (void)answer;
    (void)capacity;
    (void)context;
    return 0;
}

int main(void) {
    axolotlvm_input_callback callback = input_callback;
    axolotlvm_set_input_callback(callback, 0);
    axolotlvm_output_callback output = output_callback;
    axolotlvm_set_output_callback(output, 0);
    return 0;
}
