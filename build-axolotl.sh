#!/usr/bin/env bash
# Pull, build, and export the Axolotl Android app and current project references.
# Designed for Termux; no Python or separate Workspace checkout is used.
set -Eeuo pipefail

REPO_URL="https://github.com/samuelpodiablonschii-del/AXOLOTL-LANG.git"
BRANCH="main"
OUTPUT="${AXOLOTL_OUTPUT_DIR:-${HOME}/storage/shared/Download/Axolotl-code}"
SOURCE="${AXOLOTL_SOURCE_DIR:-}"
SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"

fail() { printf '\nERROR: %s\n' "$*" >&2; exit 1; }
need() { command -v "$1" >/dev/null 2>&1 || fail "Required command not found: $1"; }

printf '%s\n' '============================================'
printf '%s\n' '             AXOLOTL BUILDER'
printf '%s\n' '============================================'

need git
need java

# Prefer the repository containing this script. This also supports running a
# copied build script from Download/Axolotl-code with a separate source checkout.
if [[ -z "$SOURCE" ]]; then
    if [[ -d "$SCRIPT_DIR/.git" && -d "$SCRIPT_DIR/android-app" ]]; then
        SOURCE="$SCRIPT_DIR"
    elif [[ -d "${HOME}/AXOLOTL-LANG/.git" ]]; then
        SOURCE="${HOME}/AXOLOTL-LANG"
    elif [[ -d "${HOME}/Axolotl-code-source/Axolotl-code/.git" ]]; then
        SOURCE="${HOME}/Axolotl-code-source/Axolotl-code"
    else
        SOURCE="${HOME}/AXOLOTL-LANG"
    fi
fi

# Clone once when no source checkout exists; otherwise fast-forward main.
if [[ ! -d "$SOURCE/.git" ]]; then
    mkdir -p "$(dirname -- "$SOURCE")"
    [[ ! -e "$SOURCE" ]] || fail "Source path exists but is not a Git checkout: $SOURCE"
    printf '\nCloning Axolotl-LANG into %s...\n' "$SOURCE"
    git clone --branch "$BRANCH" --single-branch "$REPO_URL" "$SOURCE"
else
    printf '\nUpdating source checkout: %s\n' "$SOURCE"
    git -C "$SOURCE" fetch --prune origin "$BRANCH"
    git -C "$SOURCE" checkout "$BRANCH"
    git -C "$SOURCE" pull --ff-only origin "$BRANCH"
fi

STUDIO_PROJECT="${SOURCE}/android-app"
[[ -d "$STUDIO_PROJECT/app" ]] || fail "Android app module not found: $STUDIO_PROJECT/app"
[[ -f "$STUDIO_PROJECT/settings.gradle" ]] || fail "Android settings.gradle missing."
[[ -f "$SOURCE/Axolotl.cpp" ]] || fail "Axolotl.cpp missing from the source checkout."
[[ -s "$SOURCE/manual.txt" ]] || fail "manual.txt is missing or empty."
[[ -s "$SOURCE/dictionary.txt" ]] || fail "dictionary.txt is missing or empty."

mkdir -p "$OUTPUT" "$OUTPUT/Info"

# Remove obsolete ndk.dir settings. Current Android Gradle Plugin uses
# ndkVersion in each native module instead.
while IFS= read -r -d '' properties; do
    if grep -qE '^[[:space:]]*ndk\.dir[[:space:]]*=' "$properties"; then
        sed -i '/^[[:space:]]*ndk\.dir[[:space:]]*=/d' "$properties"
        printf 'Removed deprecated ndk.dir from %s\n' "$properties"
    fi
done < <(find "$SOURCE" -type f -name local.properties -print0)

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
    [[ -d "$ANDROID_SDK_ROOT/ndk/28.2.13676358" ]] || fail "Android NDK 28.2.13676358 is missing from $ANDROID_SDK_ROOT/ndk. Install it with the Android SDK package manager, then rerun this script."
fi

# Refresh the mobile editor dictionary BEFORE Gradle packages the app.
mkdir -p "$STUDIO_PROJECT/app/src/main/assets"
cp -f "$SOURCE/dictionary.txt" "$STUDIO_PROJECT/app/src/main/assets/dictionary.txt"

printf '\nSource commit: %s\n' "$(git -C "$SOURCE" rev-parse --short HEAD)"
printf 'Java: %s\n' "$(java -version 2>&1 | head -n 1)"
printf 'Building Axolotl Android debug APK...\n'
(cd "$STUDIO_PROJECT" && bash ./gradlew --no-daemon :app:assembleDebug)

APK="$(find "$STUDIO_PROJECT/app/build/outputs/apk" -type f -name '*debug*.apk' -print -quit 2>/dev/null || true)"
[[ -n "$APK" && -s "$APK" ]] || fail "Gradle finished without producing a non-empty debug APK."
cp -f "$APK" "$OUTPUT/Axolotl.apk"
[[ -s "$OUTPUT/Axolotl.apk" ]] || fail "Could not export Axolotl.apk."

# Regenerate code.txt from tracked project source, so it cannot remain an old
# snapshot after a pull. Include C/C++ sources and headers plus the web runtime
# and Connect worker/server sources. Git's tracked-file list keeps build output,
# .git data, and untracked local files out of the bundle.
CODE_TMP="$(mktemp)"
trap 'rm -f "$CODE_TMP"' EXIT
{
    printf '%s\n' 'AXOLOTL — CURRENT SOURCE BUNDLE'
    printf '%s\n' "Generated from branch $BRANCH at commit $(git -C "$SOURCE" rev-parse HEAD)."
    printf '%s\n' 'Contains tracked C/C++ source and headers plus Axolotl web/Connect runtime source.'
    printf '%s\n' 'System and Android SDK headers are external toolchain dependencies.'
    printf '\n'
    while IFS= read -r file; do
        [[ -f "$SOURCE/$file" ]] || continue
        case "$file" in
            *.cpp|*.cc|*.cxx|*.c|*.h|*.hpp|*.hh|*.hxx|*.inc|*.worker.js|*.toml)
                ;;
            web-runtime/*|workers/*|connect-worker/*|cloudflare-worker/*)
                ;;
            *)
                continue
                ;;
        esac
        case "$file" in
            */build/*|*/.gradle/*|*/node_modules/*|*/third_party/*|*/vendor/*)
                continue
                ;;
        esac
        printf '\n\n// ============================================================================\n'
        printf '// FILE: %s\n' "$file"
        printf '// ============================================================================\n'
        cat "$SOURCE/$file"
    done < <(git -C "$SOURCE" ls-files)
} > "$CODE_TMP"

[[ -s "$CODE_TMP" ]] || fail "Generated code.txt is empty."
cp -f "$CODE_TMP" "$OUTPUT/code.txt"
cp -f "$CODE_TMP" "$OUTPUT/Info/code.txt"

# Export the canonical docs and project overview to both the download root
# and Info/, preserving the familiar files in the user's Download/Axolotl-code folder.
cp -f "$SOURCE/manual.txt" "$OUTPUT/manual.txt"
cp -f "$SOURCE/dictionary.txt" "$OUTPUT/dictionary.txt"
cp -f "$SOURCE/manual.txt" "$OUTPUT/Info/manual.txt"
cp -f "$SOURCE/dictionary.txt" "$OUTPUT/Info/dictionary.txt"
[[ -s "$SOURCE/README.md" ]] && cp -f "$SOURCE/README.md" "$OUTPUT/README.md" && cp -f "$SOURCE/README.md" "$OUTPUT/Info/README.md"

for doc in Axolotl-SAFETY.md Axolotl-PLATFORM-ROADMAP.md CHANGELOG.md; do
    [[ -s "$SOURCE/$doc" ]] && cp -f "$SOURCE/$doc" "$OUTPUT/Info/$doc"
done

# Keep a direct copy of the exact icon source alongside the exported references.
[[ ! -s "$STUDIO_PROJECT/app/src/main/assets/axolotl-icon.svg" ]] ||
    cp -f "$STUDIO_PROJECT/app/src/main/assets/axolotl-icon.svg" "$OUTPUT/Info/axolotl-icon.svg"

# Final integrity checks: the APK, code bundle, manual and dictionaries must exist.
for file in \
    "$OUTPUT/Axolotl.apk" \
    "$OUTPUT/Info/code.txt" \
    "$OUTPUT/Info/manual.txt" \
    "$OUTPUT/Info/dictionary.txt" \
    "$OUTPUT/Info/README.md" \
    "$STUDIO_PROJECT/app/src/main/assets/dictionary.txt"; do
    [[ -s "$file" ]] || fail "Required output missing or empty: $file"
done

printf '\n============================================\n'
printf '%s\n' '           AXOLOTL BUILD COMPLETE'
printf '%s\n' '============================================'
printf 'Source: %s\n' "$SOURCE"
printf 'Commit: %s\n' "$(git -C "$SOURCE" rev-parse --short HEAD)"
printf 'APK: %s\n' "$OUTPUT/Axolotl.apk"
printf 'Info folder: %s\n' "$OUTPUT/Info"
printf '\nExported files:\n'
for item in "$OUTPUT"/Info/*; do
    [[ -f "$item" ]] || continue
    printf '  %s (' "$(basename "$item")"
    du -h "$item" | awk '{print $1}'
    printf ')\\n'
done
printf '\nAPK size: '
du -h "$OUTPUT/Axolotl.apk" | awk '{print $1}'
printf 'Source bundle size: '
du -h "$OUTPUT/Info/code.txt" | awk '{print $1}'
