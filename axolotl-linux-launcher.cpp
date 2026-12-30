// Linux command-line entry point for the Axolotl shared runtime.
int axolotl_embedded_main(int argc, char** argv);

int main(int argc, char** argv) {
    return axolotl_embedded_main(argc, argv);
}
