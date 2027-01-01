// Build the Windows ICO and standalone SVG from the checked-in Axolotl PNG.
// No external image libraries are required; the PNG payload is embedded directly.
#include <cstdint>
#include <fstream>
#include <iostream>
#include <iterator>
#include <string>
#include <vector>
static std::vector<unsigned char> readBytes(const std::string& path) {
    std::ifstream in(path, std::ios::binary);
    if (!in) return {
    }
    ;
    return {
        std::istreambuf_iterator<char>(in), std::istreambuf_iterator<char>()
    }
    ;
}
static std::string base64(const std::vector<unsigned char>& data) {
    static constexpr char alphabet[] =
    "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    std::string out;
    out.reserve(((data.size() + 2) / 3) * 4);
    for (std::size_t i = 0; i < data.size(); i += 3) {
        const std::uint32_t a = data[i];
        const std::uint32_t b = i + 1 < data.size() ? data[i + 1] : 0;
        const std::uint32_t c = i + 2 < data.size() ? data[i + 2] : 0;
        const std::uint32_t n = (a << 16) | (b << 8) | c;
        out.push_back(alphabet[(n >> 18) & 63]);
        out.push_back(alphabet[(n >> 12) & 63]);
        out.push_back(i + 1 < data.size() ? alphabet[(n >> 6) & 63] : '=');
        out.push_back(i + 2 < data.size() ? alphabet[n & 63] : '=');
    }
    return out;
}
static void write16(std::ofstream& out, std::uint16_t v) {
    out.put(static_cast<char>(v));
    out.put(static_cast<char>(v >> 8));
}
static void write32(std::ofstream& out, std::uint32_t v) {
    for (int i = 0; i < 4; ++i) out.put(static_cast<char>(v >> (8 * i)));
}
int main(int argc, char** argv) {
    const std::string svgPath = argc > 1 ? argv[1] : "android-app/app/src/main/assets/axolotl-icon.svg";
    const std::string icoPath = argc > 2 ? argv[2] : "axolotl.ico";
    const std::string pngPath = argc > 3 ? argv[3] : "android-app/app/src/main/assets/axolotl-icon.png";
    const auto png = readBytes(pngPath);
    if (png.size() < 24 || png[0] != 0x89 || png[1] != 'P' || png[2] != 'N' || png[3] != 'G') {
        std::cerr << "Missing or invalid Axolotl PNG source: " << pngPath << '\n';
        return 1;
    }
    const std::uint32_t width = (std::uint32_t(png[16]) << 24) |
    (std::uint32_t(png[17]) << 16) | (std::uint32_t(png[18]) << 8) | png[19];
    const std::uint32_t height = (std::uint32_t(png[20]) << 24) |
    (std::uint32_t(png[21]) << 16) | (std::uint32_t(png[22]) << 8) | png[23];
    if (!width || !height || width > 256 || height > 256) {
        std::cerr << "Axolotl PNG must be between 1 and 256 pixels per side.\n";
        return 1;
    }
    {
        std::ofstream svg(svgPath, std::ios::binary);
        if (!svg) {
            std::cerr << "Could not write SVG: " << svgPath << '\n';
            return 1;
        }
        svg << "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"512\" height=\"512\" viewBox=\"0 0 "
        << width << ' ' << height << "\">\n"
        << "  <title>Axolotl</title>\n"
        << "  <desc>Axolotl mascot artwork used by the language and applications.</desc>\n"
        << "  <image width=\"" << width << "\" height=\"" << height
        << "\" href=\"data:image/png;base64," << base64(png) << "\"/>\n</svg>\n";
        if (!svg) {
            std::cerr << "Failed writing SVG artwork.\n";
            return 1;
        }
    }
    {
        std::ofstream ico(icoPath, std::ios::binary);
        if (!ico) {
            std::cerr << "Could not write ICO: " << icoPath << '\n';
            return 1;
        }
        write16(ico, 0);
        write16(ico, 1);
        write16(ico, 1);
        ico.put(width == 256 ? 0 : static_cast<char>(width));
        ico.put(height == 256 ? 0 : static_cast<char>(height));
        ico.put(0);
        ico.put(0);
        write16(ico, 1);
        write16(ico, 32);
        write32(ico, static_cast<std::uint32_t>(png.size()));
        write32(ico, 22);
        ico.write(reinterpret_cast<const char*>(png.data()), static_cast<std::streamsize>(png.size()));
        if (!ico) {
            std::cerr << "Failed writing ICO artwork.\n";
            return 1;
        }
    }
    std::cout << "Generated Axolotl SVG and Windows icon from " << pngPath << '\n';
    return 0;
}
