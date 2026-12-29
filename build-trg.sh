#!/usr/bin/env bash
# Build Axolotl Studio from the Axolotl-LANG Termux checkout.
# No Workspace clone, pull, or build. Only the Axolotl APK and docs are exported.
set -Eeuo pipefail

OUTPUT="${HOME}/storage/shared/Download/TRG-code"
SOURCE="${AXOLOTL_SOURCE_DIR:-${HOME}/AXOLOTL-LANG}"
if [[ ! -d "$SOURCE/android-app" ]]; then
    SOURCE="${HOME}/TRG-code-source/TRG-code"
fi
STUDIO_PROJECT="${SOURCE}/android-app"
INFO="${OUTPUT}/Info"

fail() { printf '\nERROR: %s\n' "$*" >&2; exit 1; }
need() { command -v "$1" >/dev/null 2>&1 || fail "Required command not found: $1"; }

printf '%s\n' '============================================'
printf '%s\n' '         AXOLOTL STUDIO BUILDER'
printf '%s\n' '============================================'

need studio
need java
[[ -d "$STUDIO_PROJECT" ]] || fail "Axolotl-LANG source missing: $STUDIO_PROJECT. Clone/update it in Termux private storage first."
[[ -f "$STUDIO_PROJECT/settings.gradle" ]] || fail "Axolotl Studio settings.gradle missing."

mkdir -p "$OUTPUT" "$INFO"

# Android Studio no longer supports ndk.dir. Remove stale local overrides
# from the entire checkout, including root and included-project properties.
while IFS= read -r -d '' properties; do
    if grep -qE '^[[:space:]]*ndk\.dir[[:space:]]*=' "$properties"; then
        sed -i '/^[[:space:]]*ndk\.dir[[:space:]]*=/d' "$properties"
        printf 'Removed deprecated ndk.dir from %s\n' "$properties"
    fi
done < <(find "$SOURCE" -type f -name local.properties -print0)

# Every included Android module that builds native code must pin the same NDK.
for module in \
    "$STUDIO_PROJECT/app/build.gradle" \
    "$SOURCE/prank-app/build.gradle" \
    "$SOURCE/apps/photo-editor/android/build.gradle" \
    "$SOURCE/apps/font-maker/android/build.gradle"; do
    [[ -f "$module" ]] || continue
    grep -Eq 'ndkVersion[[:space:]]+"28\.2\.13676358"' "$module" ||
        fail "Native module is missing ndkVersion 28.2.13676358: $module"
done

if [[ -z "${ANDROID_SDK_ROOT:-}" && -d "$HOME/android-sdk/platforms" ]]; then
    export ANDROID_SDK_ROOT="$HOME/android-sdk"
fi
if [[ -n "${ANDROID_SDK_ROOT:-}" ]]; then
    export ANDROID_HOME="$ANDROID_SDK_ROOT"
    [[ -d "$ANDROID_SDK_ROOT/ndk/28.2.13676358" ]] || studio ndk install 28.2.13676358
fi

printf '\nBuilding Axolotl Studio from: %s\n' "$SOURCE"
printf 'Java: %s\n' "$(java -version 2>&1 | head -n 1)"
studio build "$STUDIO_PROJECT" :app:assembleDebug

APK="$(find "$STUDIO_PROJECT/app/build/outputs/apk" -type f -name '*debug*.apk' -print -quit 2>/dev/null || true)"
[[ -n "$APK" && -s "$APK" ]] || fail "Axolotl Studio APK was not generated."
cp -f "$APK" "$OUTPUT/Axolotl-Studio.apk"

for file in manual.txt code.txt dictionary.txt; do
    [[ -s "$SOURCE/$file" ]] || fail "Missing documentation: $SOURCE/$file"
    cp -f "$SOURCE/$file" "$INFO/$file"
done
[[ -s "$SOURCE/README.md" ]] || fail "Missing README.md"
cp -f "$SOURCE/README.md" "$INFO/README.txt"

printf '\n============================================\n'
printf '%s\n' '          AXOLOTL STUDIO BUILD COMPLETE'
printf '%s\n' '============================================'
printf 'APK: %s\n' "$OUTPUT/Axolotl-Studio.apk"
printf 'Documentation: %s\n' "$INFO"
du -h "$OUTPUT/Axolotl-Studio.apk"
