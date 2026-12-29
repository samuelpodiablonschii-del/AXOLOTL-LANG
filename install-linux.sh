#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
BIN_DIR="${HOME}/.local/bin"
LIB_DIR="${HOME}/.local/lib/axolotl"
APP_DIR="${HOME}/.local/share/applications"
STUDIO_DESKTOP="${APP_DIR}/axolotl.desktop"
MIME_DIR="${HOME}/.local/share/mime/packages"

for file in trg-linux libtrg.so; do
    if [[ ! -f "${ROOT}/${file}" ]]; then
        echo "Missing ${file}. Run bash build-linux.sh or compile-linux.bat (WSL) first." >&2
        exit 1
    fi
done

install -d "${BIN_DIR}" "${LIB_DIR}" "${APP_DIR}" "${MIME_DIR}"
install -m 755 "${ROOT}/trg-linux" "${LIB_DIR}/axolotl.bin"
install -m 755 "${ROOT}/libtrg.so" "${LIB_DIR}/libaxolotl.so"

cat > "${BIN_DIR}/axolotl" <<'WRAPPER'
#!/usr/bin/env bash
HERE="${HOME}/.local/lib/axolotl"
export LD_LIBRARY_PATH="${HERE}${LD_LIBRARY_PATH:+:${LD_LIBRARY_PATH}}"
exec "${HERE}/axolotl.bin" "$@"
WRAPPER
chmod 755 "${BIN_DIR}/axolotl"

cat > "${MIME_DIR}/axolotl.xml" <<'MIME'
<?xml version="1.0" encoding="UTF-8"?>
<mime-info xmlns="http://www.freedesktop.org/standards/shared-mime-info">
  <mime-type type="text/x-axolotl">
    <comment>Axolotl source</comment>
    <glob pattern="*.axo"/>
    <glob pattern="*.trg"/>
  </mime-type>
</mime-info>
MIME

{
    printf '[Desktop Entry]\nType=Application\nName=Axolotl\nGenericName=Axolotl Program\nComment=Run an Axolotl program\n'
    printf 'Exec=%s/axolotl %%f\n' "${BIN_DIR}"
    printf 'Terminal=true\nCategories=Development;Education;\nMimeType=text/x-axolotl;\nStartupNotify=true\nActions=Edit;\n\n[Desktop Action Edit]\nName=Edit in Axolotl\nExec=%s/axolotl edit %%f\nTerminal=false\n' "${BIN_DIR}"
} > "${APP_DIR}/axolotl.desktop"

{
    printf '[Desktop Entry]\nType=Application\nName=Axolotl\nGenericName=Axolotl IDE\nComment=Edit and run Axolotl programs\n'
    printf 'Exec=%s/axolotl --studio\n' "${BIN_DIR}"
    printf 'Terminal=false\nCategories=Development;Education;\nStartupNotify=true\n'
} > "${STUDIO_DESKTOP}"

chmod 644 "${MIME_DIR}/axolotl.xml" "${APP_DIR}/axolotl.desktop" "${STUDIO_DESKTOP}"
if command -v update-mime-database >/dev/null 2>&1; then
    update-mime-database "${HOME}/.local/share/mime"
fi
if command -v update-desktop-database >/dev/null 2>&1; then
    update-desktop-database "${APP_DIR}"
fi
if command -v xdg-mime >/dev/null 2>&1; then
    xdg-mime default axolotl.desktop text/x-axolotl || true
fi

case ":${PATH}:" in
    *":${BIN_DIR}:"*) ;;
    *) echo "Add ${BIN_DIR} to PATH to use axolotl from a terminal." ;;
esac

echo "Axolotl installed for this Linux user."
echo "Double-click .axo files to run them. Legacy .trg files remain supported."
echo "Launch Axolotl from your applications menu or run: axolotl --studio"
