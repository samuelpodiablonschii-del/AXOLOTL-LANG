#include "axolotl_runtime.h"

#include <string.h>

axolotl_value axolotl_value_nil(void) {
    axolotl_value value;
    memset(&value, 0, sizeof(value));
    value.type = AXOLOTL_VALUE_NIL;
    return value;
}

axolotl_value axolotl_value_boolean(bool input) {
    axolotl_value value = axolotl_value_nil();
    value.type = AXOLOTL_VALUE_BOOLEAN;
    value.as.boolean = input;
    return value;
}

axolotl_value axolotl_value_number(double input) {
    axolotl_value value = axolotl_value_nil();
    value.type = AXOLOTL_VALUE_NUMBER;
    value.as.number = input;
    return value;
}

axolotl_value axolotl_value_color(uint32_t rgba) {
    axolotl_value value = axolotl_value_nil();
    value.type = AXOLOTL_VALUE_COLOR;
    value.as.color = rgba;
    return value;
}

bool axolotl_value_make_string(axolotl_value *value, const char *text,
                           const axolotl_allocator *allocator) {
    if (value == NULL || text == NULL) return false;
    *value = axolotl_value_nil();
    if (!axolotl_string_from_cstr(&value->as.string, text, allocator)) return false;
    value->type = AXOLOTL_VALUE_STRING;
    return true;
}

bool axolotl_value_copy(axolotl_value *destination, const axolotl_value *source) {
    if (destination == NULL || source == NULL) return false;
    if (destination == source) return true;
    *destination = axolotl_value_nil();
    if (source->type == AXOLOTL_VALUE_STRING) {
        if (!axolotl_string_clone(&destination->as.string, &source->as.string))
            return false;
    } else {
        destination->as = source->as;
    }
    destination->type = source->type;
    return true;
}

void axolotl_value_destroy(axolotl_value *value) {
    if (value == NULL) return;
    if (value->type == AXOLOTL_VALUE_STRING)
        axolotl_string_destroy(&value->as.string);
    *value = axolotl_value_nil();
}

const char *axolotl_value_type_name(axolotl_value_type type) {
    switch (type) {
        case AXOLOTL_VALUE_NIL: return "nil";
        case AXOLOTL_VALUE_BOOLEAN: return "boolean";
        case AXOLOTL_VALUE_NUMBER: return "number";
        case AXOLOTL_VALUE_STRING: return "word";
        case AXOLOTL_VALUE_COLOR: return "color";
        default: return "invalid";
    }
}
