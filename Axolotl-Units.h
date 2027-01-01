#pragma once
#include <algorithm>
#include <cmath>
#include <cctype>
#include <cstdlib>
#include <string>
#include <unordered_map>
namespace axolotl_units{
    struct Definition{
        const char*dimension;
        double scale;
        double offset;
    }
    ;
    // Canonical base units: metre, second, kilogram, kelvin, byte, hertz,
    // radian, newton, joule, watt, pascal, volt, ampere, ohm, coulomb,
    // farad, mole, lumen, lux, candela, and bit/second as appropriate.
    inline const std::unordered_map<std::string,Definition>&registry(){
        static const std::unordered_map<std::string,Definition>units={
            // Length
            {
                "mm",{
                    "length",0.001,0
                }
            }
            ,{
                "cm",{
                    "length",0.01,0
                }
            }
            ,
            {
                "m",{
                    "length",1,0
                }
            }
            ,{
                "km",{
                    "length",1000,0
                }
            }
            ,
            {
                "um",{
                    "length",1e-6,0
                }
            }
            ,{
                "µm",{
                    "length",1e-6,0
                }
            }
            ,
            {
                "nm",{
                    "length",1e-9,0
                }
            }
            ,{
                "in",{
                    "length",0.0254,0
                }
            }
            ,
            {
                "ft",{
                    "length",0.3048,0
                }
            }
            ,{
                "yd",{
                    "length",0.9144,0
                }
            }
            ,
            {
                "mi",{
                    "length",1609.344,0
                }
            }
            ,{
                "px",{
                    "pixel",1,0
                }
            }
            ,
            {
                "dp",{
                    "density_pixel",1,0
                }
            }
            ,{
                "sp",{
                    "scaled_pixel",1,0
                }
            }
            ,
            // Time
            {
                "ns",{
                    "time",1e-9,0
                }
            }
            ,{
                "us",{
                    "time",1e-6,0
                }
            }
            ,
            {
                "µs",{
                    "time",1e-6,0
                }
            }
            ,{
                "ms",{
                    "time",0.001,0
                }
            }
            ,
            {
                "s",{
                    "time",1,0
                }
            }
            ,{
                "sec",{
                    "time",1,0
                }
            }
            ,
            {
                "min",{
                    "time",60,0
                }
            }
            ,{
                "h",{
                    "time",3600,0
                }
            }
            ,
            {
                "hr",{
                    "time",3600,0
                }
            }
            ,{
                "day",{
                    "time",86400,0
                }
            }
            ,
            {
                "week",{
                    "time",604800,0
                }
            }
            ,{
                "month",{
                    "time",2629800,0
                }
            }
            ,{
                "year",{
                    "time",31557600,0
                }
            }
            ,{
                "yr",{
                    "time",31557600,0
                }
            }
            ,
            // Mass
            {
                "ug",{
                    "mass",1e-9,0
                }
            }
            ,{
                "µg",{
                    "mass",1e-9,0
                }
            }
            ,
            {
                "mg",{
                    "mass",1e-6,0
                }
            }
            ,{
                "g",{
                    "mass",0.001,0
                }
            }
            ,
            {
                "kg",{
                    "mass",1,0
                }
            }
            ,{
                "t",{
                    "mass",1000,0
                }
            }
            ,
            {
                "lb",{
                    "mass",0.45359237,0
                }
            }
            ,{
                "oz",{
                    "mass",0.028349523125,0
                }
            }
            ,
            // Speed and acceleration
            {
                "mps",{
                    "speed",1,0
                }
            }
            ,{
                "kmh",{
                    "speed",1.0/3.6,0
                }
            }
            ,
            {
                "mph",{
                    "speed",0.44704,0
                }
            }
            ,{
                "knot",{
                    "speed",0.514444444444,0
                }
            }
            ,
            {
                "ftps",{
                    "speed",0.3048,0
                }
            }
            ,{
                "frame",{
                    "frame",1,0
                }
            }
            ,{
                "mps2",{
                    "acceleration",1,0
                }
            }
            ,
            {
                "gforce",{
                    "acceleration",9.80665,0
                }
            }
            ,
            // Temperature (Kelvin canonical)
            {
                "degC",{
                    "temperature",1,273.15
                }
            }
            ,{
                "degF",{
                    "temperature",5.0/9.0,459.67
                }
            }
            ,
            {
                "C",{
                    "temperature",1,273.15
                }
            }
            ,{
                "F",{
                    "temperature",5.0/9.0,459.67
                }
            }
            ,
            {
                "K",{
                    "temperature",1,0
                }
            }
            ,{
                "kelvin",{
                    "temperature",1,0
                }
            }
            ,
            {
                "celsius",{
                    "temperature",1,273.15
                }
            }
            ,{
                "fahrenheit",{
                    "temperature",5.0/9.0,459.67
                }
            }
            ,
            // Area
            {
                "mm2",{
                    "area",1e-6,0
                }
            }
            ,{
                "cm2",{
                    "area",1e-4,0
                }
            }
            ,
            {
                "m2",{
                    "area",1,0
                }
            }
            ,{
                "km2",{
                    "area",1e6,0
                }
            }
            ,
            {
                "ha",{
                    "area",10000,0
                }
            }
            ,{
                "acre",{
                    "area",4046.8564224,0
                }
            }
            ,
            // Volume
            {
                "ml",{
                    "volume",1e-6,0
                }
            }
            ,{
                "l",{
                    "volume",0.001,0
                }
            }
            ,
            {
                "m3",{
                    "volume",1,0
                }
            }
            ,{
                "cm3",{
                    "volume",1e-6,0
                }
            }
            ,
            {
                "gal",{
                    "volume",0.003785411784,0
                }
            }
            ,{
                "floz",{
                    "volume",2.95735295625e-5,0
                }
            }
            ,
            // Digital storage (decimal and binary)
            {
                "bit",{
                    "data",0.125,0
                }
            }
            ,{
                "b",{
                    "data",0.125,0
                }
            }
            ,
            {
                "B",{
                    "data",1,0
                }
            }
            ,{
                "byte",{
                    "data",1,0
                }
            }
            ,
            {
                "KB",{
                    "data",1000,0
                }
            }
            ,{
                "MB",{
                    "data",1e6,0
                }
            }
            ,
            {
                "GB",{
                    "data",1e9,0
                }
            }
            ,{
                "TB",{
                    "data",1e12,0
                }
            }
            ,
            {
                "KiB",{
                    "data",1024,0
                }
            }
            ,{
                "MiB",{
                    "data",1048576,0
                }
            }
            ,
            {
                "GiB",{
                    "data",1073741824,0
                }
            }
            ,{
                "TiB",{
                    "data",1099511627776.0,0
                }
            }
            ,
            // Frequency and angle
            {
                "Hz",{
                    "frequency",1,0
                }
            }
            ,{
                "kHz",{
                    "frequency",1e3,0
                }
            }
            ,
            {
                "MHz",{
                    "frequency",1e6,0
                }
            }
            ,{
                "GHz",{
                    "frequency",1e9,0
                }
            }
            ,
            {
                "THz",{
                    "frequency",1e12,0
                }
            }
            ,{
                "fps",{
                    "frame_rate",1,0
                }
            }
            ,{
                "deg",{
                    "angle",0.017453292519943295,0
                }
            }
            ,
            {
                "rad",{
                    "angle",1,0
                }
            }
            ,{
                "turn",{
                    "angle",6.283185307179586,0
                }
            }
            ,
            {
                "arcmin",{
                    "angle",0.0002908882086657216,0
                }
            }
            ,
            {
                "arcsec",{
                    "angle",4.84813681109536e-6,0
                }
            }
            ,
            // Mechanics, energy, electricity, pressure
            {
                "N",{
                    "force",1,0
                }
            }
            ,{
                "kN",{
                    "force",1000,0
                }
            }
            ,
            {
                "J",{
                    "energy",1,0
                }
            }
            ,{
                "kJ",{
                    "energy",1000,0
                }
            }
            ,
            {
                "W",{
                    "power",1,0
                }
            }
            ,{
                "kW",{
                    "power",1000,0
                }
            }
            ,{
                "MW",{
                    "power",1e6,0
                }
            }
            ,
            {
                "Pa",{
                    "pressure",1,0
                }
            }
            ,{
                "kPa",{
                    "pressure",1000,0
                }
            }
            ,
            {
                "bar",{
                    "pressure",100000,0
                }
            }
            ,{
                "atm",{
                    "pressure",101325,0
                }
            }
            ,
            {
                "V",{
                    "voltage",1,0
                }
            }
            ,{
                "A",{
                    "current",1,0
                }
            }
            ,
            {
                "ohm",{
                    "resistance",1,0
                }
            }
            ,{
                "Ω",{
                    "resistance",1,0
                }
            }
            ,
            {
                "Coulomb",{
                    "charge",1,0
                }
            }
            ,{
                "farad",{
                    "capacitance",1,0
                }
            }
            ,
            // Chemistry
            {
                "mol",{
                    "amount",1,0
                }
            }
            ,{
                "mmol",{
                    "amount",0.001,0
                }
            }
            ,
            {
                "M",{
                    "concentration",1000,0
                }
            }
            ,{
                "pH",{
                    "ph",1,0
                }
            }
            ,
            // Light
            {
                "lm",{
                    "luminous_flux",1,0
                }
            }
            ,{
                "lx",{
                    "illuminance",1,0
                }
            }
            ,
            {
                "cd",{
                    "luminous_intensity",1,0
                }
            }
            ,{
                "nit",{
                    "luminance",1,0
                }
            }
            ,
            // Transmission rate
            {
                "bps",{
                    "data_rate",1,0
                }
            }
            ,{
                "Kbps",{
                    "data_rate",1000,0
                }
            }
            ,
            {
                "Mbps",{
                    "data_rate",1e6,0
                }
            }
            ,{
                "Gbps",{
                    "data_rate",1e9,0
                }
            }
            ,
            {
                "Tbps",{
                    "data_rate",1e12,0
                }
            }
            ,
            // Ratios
            {
                "%",{
                    "ratio",0.01,0
                }
            }
            ,{
                "ppm",{
                    "ratio",1e-6,0
                }
            }
            ,
            {
                "ppb",{
                    "ratio",1e-9,0
                }
            }
            ,{
                "ppt",{
                    "ratio",1e-12,0
                }
            }
            ,
            // CSS / viewport units (kept as distinct dimensions)
            {
                "vw",{
                    "viewport_width",1,0
                }
            }
            ,{
                "vh",{
                    "viewport_height",1,0
                }
            }
            ,
            {
                "%",{
                    "ratio",0.01,0
                }
            }
            ,{
                "dpi",{
                    "resolution",1,0
                }
            }
        }
        ;
        return units;
    }
    inline bool parse(const std::string&raw,double&amount,std::string&suffix){
        std::string value=raw;
        const auto first=value.find_first_not_of(" \t\r\n");
        if(first==std::string::npos)return false;
        const auto last=value.find_last_not_of(" \t\r\n");
        value=value.substr(first,last-first+1);
        std::size_t split=value.size();
        while(split>0&&(std::isalpha(static_cast<unsigned char>(value[split-1]))||
        static_cast<unsigned char>(value[split-1])>=0x80||value[split-1]=='%'))--split;
        if(split==value.size()){
            char*end=nullptr;
            amount=std::strtod(value.c_str(),&end);
            suffix.clear();
            return end&&*end=='\0'&&end!=value.c_str()&&std::isfinite(amount);
        }
        const std::string number=value.substr(0,split);
        suffix=value.substr(split);
        char*end=nullptr;
        amount=std::strtod(number.c_str(),&end);
        return end&&*end=='\0'&&end!=number.c_str()&&std::isfinite(amount)&&
        registry().find(suffix)!=registry().end();
    }
    inline bool valid(const std::string&raw){
        double amount=0;
        std::string suffix;
        return parse(raw,amount,suffix);
    }
    inline bool convert(double value,const std::string&from,const std::string&to,double&result){
        const auto&units=registry();
        const auto a=units.find(from),b=units.find(to);
        if(a==units.end()||b==units.end()||
        std::string(a->second.dimension)!=b->second.dimension)return false;
        const double canonical=(value+a->second.offset)*a->second.scale;
        result=canonical/b->second.scale-b->second.offset;
        return std::isfinite(result);
    }
    // Resolve CSS-style layout measurements into Axolotl's 0..100 viewport
    // coordinate system. axis: 0=horizontal, 1=vertical, 2=short-axis text size.
    // The native renderer has one live viewport, so sv*/lv*/dv* currently use
    // that viewport. Container-query units follow the CSS small-viewport fallback
    // when no explicit query-container context is available.
    inline bool parse_layout_measurement(const std::string&source,int axis,
    double viewportWidth,double viewportHeight,
    double&result,double rootFontPixels=16.0){
        if(axis<0||axis>2||!std::isfinite(viewportWidth)||
        !std::isfinite(viewportHeight)||viewportWidth<=0||
        viewportHeight<=0||!std::isfinite(rootFontPixels)||
        rootFontPixels<=0)return false;
        std::string raw=source;
        const auto first=raw.find_first_not_of(" \t\r\n");
        if(first==std::string::npos)return false;
        const auto last=raw.find_last_not_of(" \t\r\n");
        raw=raw.substr(first,last-first+1);
        char*end=nullptr;
        const double amount=std::strtod(raw.c_str(),&end);
        if(end==raw.c_str()||!std::isfinite(amount))return false;
        std::string suffix(end);
        suffix.erase(0,suffix.find_first_not_of(" \t\r\n"));
        while(!suffix.empty()&&std::isspace(static_cast<unsigned char>(suffix.back())))
        suffix.pop_back();
        std::transform(suffix.begin(),suffix.end(),suffix.begin(),
        [](unsigned char ch){
            return static_cast<char>(std::tolower(ch));
        }
        );
        const double shortSide=std::min(viewportWidth,viewportHeight);
        const double longSide=std::max(viewportWidth,viewportHeight);
        const double axisPixels=axis==0?viewportWidth:
        axis==1?viewportHeight:shortSide;
        auto pixelsToAxisPercent=[&](double pixels){
            result=pixels*100.0/axisPixels;
            return std::isfinite(result);
        }
        ;
        if(suffix.empty()){
            result=amount;
            return true;
        }
        if(suffix=="%"){
            result=amount;
            return true;
        }
        // Legacy Axolotl screen-relative unit. Keep its original semantics.
        if(suffix=="s"){
            result=amount;
            if(axis==2)result*=viewportHeight/shortSide;
            return std::isfinite(result);
        }
        if(suffix=="px")return pixelsToAxisPercent(amount);
        // CSS absolute lengths use the CSS reference pixel (96 px per inch).
        if(suffix=="in")return pixelsToAxisPercent(amount*96.0);
        if(suffix=="cm")return pixelsToAxisPercent(amount*(96.0/2.54));
        if(suffix=="mm")return pixelsToAxisPercent(amount*(96.0/25.4));
        if(suffix=="q")return pixelsToAxisPercent(amount*(96.0/101.6));
        if(suffix=="pt")return pixelsToAxisPercent(amount*(96.0/72.0));
        if(suffix=="pc")return pixelsToAxisPercent(amount*16.0);
        // CSS viewport units are lengths derived from a viewport dimension.
        // Logical inline/block units use the default horizontal writing mode.
        double viewportBase=0.0;
        if(suffix=="vw"||suffix=="svw"||suffix=="lvw"||
        suffix=="dvw"||suffix=="vi"||suffix=="svi"||
        suffix=="lvi"||suffix=="dvi"||suffix=="cqw"||
        suffix=="cqi"){
            viewportBase=viewportWidth;
        }
        else if(suffix=="vh"||suffix=="svh"||suffix=="lvh"||
        suffix=="dvh"||suffix=="vb"||suffix=="svb"||
        suffix=="lvb"||suffix=="dvb"||suffix=="cqh"||
        suffix=="cqb"){
            viewportBase=viewportHeight;
        }
        else if(suffix=="vmin"||suffix=="svmin"||suffix=="lvmin"||
        suffix=="dvmin"||suffix=="cqmin"){
            viewportBase=shortSide;
        }
        else if(suffix=="vmax"||suffix=="svmax"||suffix=="lvmax"||
        suffix=="dvmax"||suffix=="cqmax"){
            viewportBase=longSide;
        }
        if(viewportBase>0.0)
        return pixelsToAxisPercent(amount*viewportBase/100.0);
        // Font-relative lengths use a 16 CSS-pixel root/default font in the
        // native renderer. Font-specific inheritance can override this later.
        double fontFactor=0.0;
        if(suffix=="em"||suffix=="rem"||suffix=="ic"||
        suffix=="ric")fontFactor=1.0;
        else if(suffix=="ex"||suffix=="rex"||suffix=="ch"||
        suffix=="rch")fontFactor=0.5;
        else if(suffix=="cap"||suffix=="rcap")fontFactor=0.7;
        else if(suffix=="lh"||suffix=="rlh")fontFactor=1.2;
        if(fontFactor>0.0)
        return pixelsToAxisPercent(amount*rootFontPixels*fontFactor);
        // fr and intrinsic sizing keywords (auto/min-content/max-content/
        // fit-content) are grid sizing values, not lengths, so they are not
        // accepted by x/y/w/h or the scalar unit type.
        return false;
    }
}
// namespace axolotl_units
