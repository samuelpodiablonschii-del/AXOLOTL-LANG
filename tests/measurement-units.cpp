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
    std::cout << "Axolotl measurement unit tests passed\n";
    return 0;
}
