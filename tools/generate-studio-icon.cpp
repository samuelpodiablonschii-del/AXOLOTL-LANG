// Generate the Axolotl launcher artwork as a standalone SVG.
// Build: c++ -std=c++17 tools/generate-studio-icon.cpp -o generate-axolotl-icon
// Run:   ./generate-axolotl-icon [output.svg]
#include <fstream>
#include <iostream>

int main(int argc, char** argv) {
    const char* output = argc > 1 ? argv[1] : "android-app/app/src/main/assets/axolotl-icon.svg";
    std::ofstream file(output, std::ios::binary);
    if (!file) {
        std::cerr << "Cannot write " << output << '\\n';
        return 1;
    }
    file << R"SVG(<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <title>Axolotl</title>
  <desc>A stylized purple axolotl mascot on a deep violet background.</desc>
  <defs>
    <linearGradient id="background" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#24103B"/><stop offset="1" stop-color="#090510"/></linearGradient>
    <linearGradient id="mascot" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#D8B1FF"/><stop offset=".48" stop-color="#A64DFF"/><stop offset="1" stop-color="#7026C9"/></linearGradient>
  </defs>
  <rect x="8" y="8" width="496" height="496" rx="100" fill="url(#background)"/>
  <path d="M68 8H220L8 220V68C8 35 35 8 68 8Z" fill="#421078" opacity=".55"/>
  <path d="M504 340V444C504 477 477 504 444 504H340Z" fill="#32105C" opacity=".65"/>
  <g fill="none" stroke="url(#mascot)" stroke-width="24" stroke-linecap="round" stroke-linejoin="round">
    <path d="M178 178C142 158 120 128 116 91C149 101 173 123 185 153C160 111 159 78 177 51C202 79 207 112 196 151"/>
    <path d="M334 178C370 158 392 128 396 91C363 101 339 123 327 153C352 111 353 78 335 51"/>
  </g>
  <path d="M164 204C164 159 202 130 256 130C310 130 348 159 348 204V294C348 345 310 382 256 382C202 382 164 345 164 294Z" fill="url(#mascot)"/>
  <g fill="#160B22"><circle cx="221" cy="246" r="13"/><circle cx="291" cy="246" r="13"/></g>
  <path d="M232 294Q256 314 280 294" fill="none" stroke="#160B22" stroke-width="9" stroke-linecap="round"/>
  <rect x="8" y="8" width="496" height="496" rx="100" fill="none" stroke="#C78BFF" stroke-width="5"/>
</svg>
)SVG";
    if (!file) {
        std::cerr << "Failed writing " << output << '\\n';
        return 1;
    }
    std::cout << "Generated Axolotl icon: " << output << '\\n';
    return 0;
}
