#include "axolotl_runtime.h"

#include <stdio.h>

char axolotl_platform_path_separator(void) {
#ifdef _WIN32
    return '\\';
#else
    return '/';
#endif
}

bool axolotl_platform_read_file(const char *path, axolotl_string *output,
                            const axolotl_allocator *allocator,
                            axolotl_diagnostic *diagnostic) {
    if (path == NULL || output == NULL) {
        axolotl_diagnostic_set(diagnostic, AXOLOTL_ERROR_INVALID_ARGUMENT, path, 0, 0,
                           "path and output are required");
        return false;
    }

    FILE *file = fopen(path, "rb");
    if (file == NULL) {
        axolotl_diagnostic_set(diagnostic, AXOLOTL_ERROR_IO, path, 0, 0,
                           "could not open file for reading");
        return false;
    }

    if (!axolotl_string_init(output, allocator)) {
        fclose(file);
        axolotl_diagnostic_set(diagnostic, AXOLOTL_ERROR_OUT_OF_MEMORY, path, 0, 0,
                           "could not initialize file buffer");
        return false;
    }

    unsigned char buffer[8192];
    bool success = true;
    for (;;) {
        size_t count = fread(buffer, 1, sizeof(buffer), file);
        if (count != 0 &&
            !axolotl_string_append_n(output, (const char *)buffer, count)) {
            success = false;
            break;
        }
        if (count < sizeof(buffer)) {
            if (ferror(file)) success = false;
            break;
        }
    }

    if (fclose(file) != 0) success = false;
    if (!success) {
        axolotl_string_destroy(output);
        axolotl_diagnostic_set(diagnostic, AXOLOTL_ERROR_IO, path, 0, 0,
                           "failed while reading file");
        return false;
    }

    axolotl_diagnostic_clear(diagnostic);
    return true;
}

bool axolotl_platform_write_file(const char *path, const void *bytes, size_t length,
                             axolotl_diagnostic *diagnostic) {
    if (path == NULL || (bytes == NULL && length != 0)) {
        axolotl_diagnostic_set(diagnostic, AXOLOTL_ERROR_INVALID_ARGUMENT, path, 0, 0,
                           "path and byte buffer are required");
        return false;
    }

    FILE *file = fopen(path, "wb");
    if (file == NULL) {
        axolotl_diagnostic_set(diagnostic, AXOLOTL_ERROR_IO, path, 0, 0,
                           "could not open file for writing");
        return false;
    }

    bool success = length == 0 || fwrite(bytes, 1, length, file) == length;
    if (fclose(file) != 0) success = false;
    if (!success) {
        axolotl_diagnostic_set(diagnostic, AXOLOTL_ERROR_IO, path, 0, 0,
                           "failed while writing file");
        return false;
    }

    axolotl_diagnostic_clear(diagnostic);
    return true;
}
