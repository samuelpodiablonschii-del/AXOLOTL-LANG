// Generate the Axolotl launcher artwork as SVG and a Windows ICO.
// Build: c++ -std=c++17 -O2 tools/generate-studio-icon.cpp -o generate-studio-icon
// Run:   ./generate-studio-icon [output.svg] [output.ico]
#include <algorithm>
#include <cmath>
#include <cstdint>
#include <fstream>
#include <iostream>
#include <string>
#include <vector>

namespace {
constexpr int kIconSize = 256;
constexpr int kScale = 2;
constexpr int kRasterSize = kIconSize * kScale;
struct Pixel { std::uint8_t r, g, b, a; };
struct Point { float x, y; };
using Image = std::vector<Pixel>;

Pixel rgba(int r, int g, int b, int a = 255) {
    return {static_cast<std::uint8_t>(r), static_cast<std::uint8_t>(g),
            static_cast<std::uint8_t>(b), static_cast<std::uint8_t>(a)};
}
Pixel mix(Pixel a, Pixel b, float t) {
    t = std::clamp(t, 0.0f, 1.0f);
    return rgba(static_cast<int>(a.r + (b.r - a.r) * t),
                static_cast<int>(a.g + (b.g - a.g) * t),
                static_cast<int>(a.b + (b.b - a.b) * t),
                static_cast<int>(a.a + (b.a - a.a) * t));
}
void blend(Image& image, int x, int y, Pixel source) {
    if (x < 0 || y < 0 || x >= kRasterSize || y >= kRasterSize || source.a == 0) return;
    Pixel& target = image[static_cast<std::size_t>(y) * kRasterSize + x];
    const unsigned sa = source.a, da = target.a;
    const unsigned outA = sa + (da * (255 - sa) + 127) / 255;
    if (!outA) { target = rgba(0, 0, 0, 0); return; }
    const auto channel = [&](unsigned s, unsigned d) {
        const unsigned premultiplied = s * sa + (d * da * (255 - sa) + 127) / 255;
        return static_cast<std::uint8_t>((premultiplied + outA / 2) / outA);
    };
    target = {channel(source.r, target.r), channel(source.g, target.g),
              channel(source.b, target.b), static_cast<std::uint8_t>(outA)};
}
bool insideRoundRect(float px, float py, float x, float y, float w, float h, float radius) {
    const float qx = std::fabs(px - (x + w * .5f)) - (w * .5f - radius);
    const float qy = std::fabs(py - (y + h * .5f)) - (h * .5f - radius);
    const float outside = std::hypot((std::max)(qx, 0.0f), (std::max)(qy, 0.0f));
    const float inside = (std::min)((std::max)(qx, qy), 0.0f);
    return outside + inside <= radius;
}
void roundedRect(Image& image, float x, float y, float w, float h, float radius,
                 Pixel top, Pixel bottom, Pixel border = rgba(0, 0, 0, 0), float borderWidth = 0) {
    const int left = (std::max)(0, static_cast<int>(std::floor(x * kScale)));
    const int topY = (std::max)(0, static_cast<int>(std::floor(y * kScale)));
    const int right = (std::min)(kRasterSize, static_cast<int>(std::ceil((x + w) * kScale)));
    const int bottomY = (std::min)(kRasterSize, static_cast<int>(std::ceil((y + h) * kScale)));
    for (int iy = topY; iy < bottomY; ++iy) for (int ix = left; ix < right; ++ix) {
        const float px = (ix + .5f) / kScale, py = (iy + .5f) / kScale;
        if (!insideRoundRect(px, py, x, y, w, h, radius)) continue;
        const float t = (py - y) / (std::max)(h, 1.0f);
        Pixel color = mix(top, bottom, t);
        if (borderWidth > 0 &&
            !insideRoundRect(px, py, x + borderWidth, y + borderWidth,
                             w - borderWidth * 2, h - borderWidth * 2,
                             (std::max)(0.0f, radius - borderWidth)))
            color = border;
        blend(image, ix, iy, color);
    }
}
void ellipse(Image& image, float x, float y, float w, float h, Pixel top, Pixel bottom) {
    const int left = (std::max)(0, static_cast<int>(std::floor(x * kScale)));
    const int topY = (std::max)(0, static_cast<int>(std::floor(y * kScale)));
    const int right = (std::min)(kRasterSize, static_cast<int>(std::ceil((x + w) * kScale)));
    const int bottomY = (std::min)(kRasterSize, static_cast<int>(std::ceil((y + h) * kScale)));
    const float cx = x + w * .5f, cy = y + h * .5f;
    const float rx = (std::max)(w * .5f, .01f), ry = (std::max)(h * .5f, .01f);
    for (int iy = topY; iy < bottomY; ++iy) for (int ix = left; ix < right; ++ix) {
        const float px = (ix + .5f) / kScale, py = (iy + .5f) / kScale;
        const float dx = (px - cx) / rx, dy = (py - cy) / ry;
        if (dx * dx + dy * dy > 1.0f) continue;
        blend(image, ix, iy, mix(top, bottom, (py - y) / (std::max)(h, 1.0f)));
    }
}
void capsule(Image& image, Point a, Point b, float radius, Pixel color) {
    const float minX = (std::min)(a.x, b.x) - radius, maxX = (std::max)(a.x, b.x) + radius;
    const float minY = (std::min)(a.y, b.y) - radius, maxY = (std::max)(a.y, b.y) + radius;
    const int left = (std::max)(0, static_cast<int>(std::floor(minX * kScale)));
    const int topY = (std::max)(0, static_cast<int>(std::floor(minY * kScale)));
    const int right = (std::min)(kRasterSize, static_cast<int>(std::ceil(maxX * kScale)));
    const int bottomY = (std::min)(kRasterSize, static_cast<int>(std::ceil(maxY * kScale)));
    const float dx = b.x - a.x, dy = b.y - a.y;
    const float length2 = dx * dx + dy * dy;
    for (int iy = topY; iy < bottomY; ++iy) for (int ix = left; ix < right; ++ix) {
        const float px = (ix + .5f) / kScale, py = (iy + .5f) / kScale;
        const float t = length2 > 0 ? std::clamp(((px-a.x)*dx+(py-a.y)*dy)/length2,0.0f,1.0f) : 0.0f;
        const float ex = px - (a.x + t * dx), ey = py - (a.y + t * dy);
        if (ex * ex + ey * ey <= radius * radius) blend(image, ix, iy, color);
    }
}
void polyline(Image& image, const std::vector<Point>& points, float radius, Pixel color) {
    for (std::size_t i = 1; i < points.size(); ++i)
        capsule(image, points[i-1], points[i], radius, color);
}
void write16(std::ofstream& out, std::uint16_t value) {
    const char bytes[2] = {static_cast<char>(value), static_cast<char>(value >> 8)};
    out.write(bytes, sizeof(bytes));
}
void write32(std::ofstream& out, std::uint32_t value) {
    const char bytes[4] = {static_cast<char>(value), static_cast<char>(value >> 8),
                           static_cast<char>(value >> 16), static_cast<char>(value >> 24)};
    out.write(bytes, sizeof(bytes));
}
Image makeIcon() {
    Image high(static_cast<std::size_t>(kRasterSize) * kRasterSize, rgba(0, 0, 0, 0));
    roundedRect(high, 8, 8, 240, 240, 48, rgba(196, 132, 255), rgba(91, 39, 151));
    roundedRect(high, 13, 13, 230, 230, 43, rgba(39, 18, 60), rgba(9, 5, 17));
    ellipse(high, 63, 54, 130, 145, rgba(143, 73, 206, 45), rgba(143, 73, 206, 0));
    const Pixel gill = rgba(177, 105, 255), gillLight = rgba(224, 190, 255);
    const std::vector<std::vector<Point>> frills = {
        {{94,111},{80,94},{72,70}}, {{91,110},{68,108},{53,93}},
        {{94,115},{75,126},{61,124}}, {{162,111},{176,94},{184,70}},
        {{165,110},{188,108},{203,93}}, {{162,115},{181,126},{195,124}}
    };
    for (const auto& branch : frills) {
        polyline(high, branch, 5.2f, gill);
        std::vector<Point> highlight;
        for (const auto& p : branch) highlight.push_back({p.x - .7f, p.y - .8f});
        polyline(high, highlight, 1.25f, gillLight);
    }
    ellipse(high, 77, 71, 102, 126, rgba(220, 184, 255), rgba(116, 43, 202));
    ellipse(high, 86, 80, 84, 105, rgba(229, 200, 255, 65), rgba(229, 200, 255, 0));
    ellipse(high, 105, 128, 13, 15, rgba(24, 10, 36), rgba(24, 10, 36));
    ellipse(high, 139, 128, 13, 15, rgba(24, 10, 36), rgba(24, 10, 36));
    ellipse(high, 109, 131, 3.2f, 3.2f, rgba(255, 255, 255), rgba(255, 255, 255));
    ellipse(high, 143, 131, 3.2f, 3.2f, rgba(255, 255, 255), rgba(255, 255, 255));
    polyline(high, {{117,157},{123,162},{129,163},{135,160},{139,156}}, 2.2f, rgba(39, 13, 53));
    polyline(high, {{126,191},{132,202},{145,207}}, 4.2f, rgba(175, 91, 245));
    capsule(high, {91,151}, {96,154}, 1.8f, rgba(255, 220, 255, 200));
    capsule(high, {160,151}, {165,154}, 1.8f, rgba(255, 220, 255, 200));
    Image result(static_cast<std::size_t>(kIconSize) * kIconSize, rgba(0, 0, 0, 0));
    for (int y = 0; y < kIconSize; ++y) for (int x = 0; x < kIconSize; ++x) {
        unsigned r=0,g=0,b=0,a=0;
        for (int sy=0; sy<kScale; ++sy) for (int sx=0; sx<kScale; ++sx) {
            const Pixel p=high[static_cast<std::size_t>(y*kScale+sy)*kRasterSize+x*kScale+sx];
            r+=p.r; g+=p.g; b+=p.b; a+=p.a;
        }
        result[static_cast<std::size_t>(y)*kIconSize+x] =
            rgba(static_cast<int>(r/4),static_cast<int>(g/4),static_cast<int>(b/4),static_cast<int>(a/4));
    }
    return result;
}
bool writeIco(const std::string& path, const Image& image) {
    const std::uint32_t xorBytes = kIconSize * kIconSize * 4;
    const std::uint32_t maskRowBytes = ((kIconSize + 31) / 32) * 4;
    const std::uint32_t maskBytes = maskRowBytes * kIconSize;
    const std::uint32_t dibBytes = 40 + xorBytes + maskBytes;
    std::ofstream out(path, std::ios::binary);
    if (!out) return false;
    write16(out, 0); write16(out, 1); write16(out, 1);
    out.put(0); out.put(0); out.put(0); out.put(0);
    write16(out, 1); write16(out, 32); write32(out, dibBytes); write32(out, 22);
    write32(out, 40); write32(out, kIconSize); write32(out, kIconSize * 2);
    write16(out, 1); write16(out, 32); write32(out, 0); write32(out, xorBytes + maskBytes);
    write32(out, 0); write32(out, 0); write32(out, 0); write32(out, 0);
    for (int y = kIconSize - 1; y >= 0; --y) for (int x = 0; x < kIconSize; ++x) {
        const Pixel p=image[static_cast<std::size_t>(y)*kIconSize+x];
        out.put(static_cast<char>(p.b)); out.put(static_cast<char>(p.g));
        out.put(static_cast<char>(p.r)); out.put(static_cast<char>(p.a));
    }
    std::vector<std::uint8_t> row(maskRowBytes,0);
    for (int y = kIconSize - 1; y >= 0; --y) {
        std::fill(row.begin(),row.end(),0);
        for (int x=0;x<kIconSize;++x)
            if(image[static_cast<std::size_t>(y)*kIconSize+x].a < 128)
                row[static_cast<std::size_t>(x/8)] |= static_cast<std::uint8_t>(0x80u>>(x%8));
        out.write(reinterpret_cast<const char*>(row.data()),static_cast<std::streamsize>(row.size()));
    }
    return static_cast<bool>(out);
}
bool writeSvg(const std::string& path) {
    std::ofstream file(path, std::ios::binary);
    if (!file) return false;
    file << R"SVG(<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <title>Axolotl</title>
  <desc>A stylized purple axolotl mascot on a deep violet background.</desc>
  <defs>
    <linearGradient id="background" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#27133F"/><stop offset="1" stop-color="#090510"/></linearGradient>
    <linearGradient id="mascot" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#E0C2FF"/><stop offset=".48" stop-color="#AD62F5"/><stop offset="1" stop-color="#7429C8"/></linearGradient>
  </defs>
  <rect x="8" y="8" width="496" height="496" rx="100" fill="url(#background)" stroke="#C78BFF" stroke-width="5"/>
  <g fill="none" stroke="url(#mascot)" stroke-width="24" stroke-linecap="round" stroke-linejoin="round">
    <path d="M178 178C142 158 120 128 116 91C149 101 173 123 185 153C160 111 159 78 177 51C202 79 207 112 196 151"/>
    <path d="M334 178C370 158 392 128 396 91C363 101 339 123 327 153C352 111 353 78 335 51"/>
  </g>
  <path d="M164 204C164 159 202 130 256 130C310 130 348 159 348 204V294C348 345 310 382 256 382C202 382 164 345 164 294Z" fill="url(#mascot)"/>
  <g fill="#160B22"><circle cx="221" cy="246" r="13"/><circle cx="291" cy="246" r="13"/></g>
  <path d="M232 294Q256 314 280 294" fill="none" stroke="#160B22" stroke-width="9" stroke-linecap="round"/>
</svg>
)SVG";
    return static_cast<bool>(file);
}
} // namespace

int main(int argc, char** argv) {
    const std::string svgPath = argc > 1 ? argv[1] : "android-app/app/src/main/assets/axolotl-icon.svg";
    const std::string icoPath = argc > 2 ? argv[2] : "axolotl.ico";
    if (!writeSvg(svgPath)) { std::cerr << "Could not write Axolotl SVG: " << svgPath << '\n'; return 1; }
    if (!writeIco(icoPath, makeIcon())) { std::cerr << "Could not write Axolotl ICO: " << icoPath << '\n'; return 1; }
    std::cout << "Generated Axolotl logo: " << svgPath << " and " << icoPath << '\n';
    return 0;
}
