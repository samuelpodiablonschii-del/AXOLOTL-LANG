#include "../Axolotl-Units.h"
#include <cassert>
#include <cmath>
#include <iostream>
static bool near(double a, double b, double epsilon = 1e-8) {
    return std::fabs(a - b) <= epsilon * std::max(1.0, std::fabs(b));
}
int main() {
    double amount = 0, converted = 0;
    std::string suffix;
    assert(axolotl_units::parse("12.5km", amount, suffix));
    assert(near(amount, 12.5) && suffix == "km");
    assert(axolotl_units::parse("1.5e2ms", amount, suffix));
    assert(near(amount, 150) && suffix == "ms");
    assert(axolotl_units::parse("75%", amount, suffix));
    assert(near(amount, 75) && suffix == "%");
    assert(axolotl_units::parse("24px", amount, suffix));
    assert(!axolotl_units::parse("12parsecs", amount, suffix));
    assert(axolotl_units::convert(1, "km", "m", converted) && near(converted, 1000));
    assert(axolotl_units::convert(0, "C", "F", converted) && near(converted, 32));
    assert(axolotl_units::convert(1, "KiB", "B", converted) && near(converted, 1024));
    assert(axolotl_units::convert(1, "kmh", "mps", converted) && near(converted, 1.0 / 3.6));
    assert(axolotl_units::convert(180, "deg", "rad", converted) && near(converted, 3.141592653589793));
    assert(!axolotl_units::convert(1, "m", "s", converted));
    assert(!axolotl_units::convert(1, "kg", "K", converted));
    // CSS and Axolotl layout units resolve against a 1920x1080 viewport.
    auto layout = [](const char* text, int axis, double expected) {
        double value = 0;
        assert(axolotl_units::parse_layout_measurement(text, axis, 1920, 1080, value));
        assert(near(value, expected));
    }
    ;
    layout("50vw", 0, 50);
    layout("50vw", 1, 88.88888888888889);
    layout("50vh", 0, 28.125);
    layout("50vh", 1, 50);
    layout("50vmin", 0, 28.125);
    layout("50vmin", 1, 50);
    layout("50vmax", 0, 50);
    layout("50vmax", 1, 88.88888888888889);
    layout("50svw", 0, 50);
    layout("50svh", 1, 50);
    layout("50lvw", 0, 50);
    layout("50lvh", 1, 50);
    layout("50dvw", 0, 50);
    layout("50dvh", 1, 50);
    layout("50vi", 0, 50);
    layout("50vb", 1, 50);
    layout("50svi", 0, 50);
    layout("50svb", 1, 50);
    layout("50lvi", 0, 50);
    layout("50lvb", 1, 50);
    layout("50dvi", 0, 50);
    layout("50dvb", 1, 50);
    layout("50svmin", 1, 50);
    layout("50lvmax", 0, 50);
    layout("50dvmin", 1, 50);
    layout("50dvmax", 0, 50);
    layout("50cqw", 0, 50);
    layout("50cqh", 1, 50);
    layout("50cqi", 0, 50);
    layout("50cqb", 1, 50);
    layout("50cqmin", 1, 50);
    layout("50cqmax", 0, 50);
    layout("50%", 0, 50);
    layout("1in", 0, 5);
    layout("2.54cm", 0, 5);
    layout("25.4mm", 0, 5);
    layout("101.6Q", 0, 5);
    layout("72pt", 0, 5);
    layout("6pc", 0, 5);
    layout("1em", 0, 16.0 * 100.0 / 1920.0);
    layout("1rem", 0, 16.0 * 100.0 / 1920.0);
    layout("1ex", 0, 8.0 * 100.0 / 1920.0);
    layout("1rex", 0, 8.0 * 100.0 / 1920.0);
    layout("1ch", 0, 8.0 * 100.0 / 1920.0);
    layout("1rch", 0, 8.0 * 100.0 / 1920.0);
    layout("1cap", 0, 11.2 * 100.0 / 1920.0);
    layout("1rcap", 0, 11.2 * 100.0 / 1920.0);
    layout("1ic", 0, 16.0 * 100.0 / 1920.0);
    layout("1ric", 0, 16.0 * 100.0 / 1920.0);
    layout("1lh", 0, 19.2 * 100.0 / 1920.0);
    layout("1rlh", 0, 19.2 * 100.0 / 1920.0);
    layout("10s", 1, 10);
    layout("35", 0, 35);
    double invalidLayout = 0;
    assert(!axolotl_units::parse_layout_measurement("1fr", 0, 1920, 1080, invalidLayout));
    assert(!axolotl_units::parse_layout_measurement("auto", 0, 1920, 1080, invalidLayout));
    assert(!axolotl_units::parse_layout_measurement("min-content", 0, 1920, 1080, invalidLayout));
    std::cout << "Axolotl measurement unit tests passed\n";
    return 0;
}
