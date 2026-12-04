#!/usr/bin/env bash
set -euo pipefail

# Universal One-Line Installer for GFL (Gemini for Linux)
# Supports every Linux distribution (Ubuntu, Debian, Fedora, Arch, openSUSE, Mint, NixOS, etc.)
# No root/sudo required.

REPO="dor2500/gfl"
APP_NAME="GFL"
BIN_DIR="${HOME}/.local/bin"
OPT_DIR="${HOME}/.local/opt/gfl"
APPS_DIR="${HOME}/.local/share/applications"
ICON_DIR="${HOME}/.local/share/icons/hicolor/256x256/apps"

info()  { printf '\033[1;34m[GFL]\033[0m %s\n' "$*"; }
warn()  { printf '\033[1;33m[GFL]\033[0m %s\n' "$*"; }
error() { printf '\033[1;31m[GFL]\033[0m %s\n' "$*" >&2; exit 1; }

[ "$(uname -s)" = "Linux" ] || error "This installer is for Linux only."

ARCH="$(uname -m)"
case "$ARCH" in
  x86_64|amd64) ;;
  *) error "Unsupported architecture: $ARCH (currently x86_64/amd64 is supported)." ;;
esac

fetch() {
  local url="$1" dest="$2"
  if command -v curl >/dev/null 2>&1; then
    curl -fsSL "$url" -o "$dest"
  elif command -v wget >/dev/null 2>&1; then
    wget -qO "$dest" "$url"
  else
    error "Neither curl nor wget is installed. Please install one and retry."
  fi
}

fetch_text() {
  local url="$1"
  if command -v curl >/dev/null 2>&1; then
    curl -fsSL "$url"
  elif command -v wget >/dev/null 2>&1; then
    wget -qO- "$url"
  else
    error "Neither curl nor wget is installed."
  fi
}

mkdir -p "$BIN_DIR" "$APPS_DIR" "$ICON_DIR"
TMP_DIR="$(mktemp -d)"
trap 'rm -rf "$TMP_DIR"' EXIT

info "Checking latest release for ${REPO}..."
RELEASE_JSON="$(fetch_text "https://api.github.com/repos/${REPO}/releases/latest" 2>/dev/null || true)"

TAR_URL=""
APPIMAGE_URL=""
FLATPAK_URL=""
if [ -n "$RELEASE_JSON" ]; then
  FLATPAK_URL="$(printf '%s' "$RELEASE_JSON" | grep -Eo 'https://[^"]+\.flatpak' | head -n1 || true)"
  TAR_URL="$(printf '%s' "$RELEASE_JSON" | grep -Eo 'https://[^"]+\.tar\.gz' | head -n1 || true)"
  APPIMAGE_URL="$(printf '%s' "$RELEASE_JSON" | grep -Eo 'https://[^"]+\.AppImage' | head -n1 || true)"
fi

INSTALLED=0

# Prefer Flatpak when it is available: sandboxed, works the same on every distro
if [ -n "$FLATPAK_URL" ] && command -v flatpak >/dev/null 2>&1 && [ "${GFL_NO_FLATPAK:-0}" != "1" ]; then
  info "Flatpak detected; installing GFL as a Flatpak..."
  flatpak remote-add --user --if-not-exists flathub https://dl.flathub.org/repo/flathub.flatpakrepo
  fetch "$FLATPAK_URL" "$TMP_DIR/GFL.flatpak"
  flatpak install --user -y --noninteractive "$TMP_DIR/GFL.flatpak"
  # Remove leftovers of older non-Flatpak installs so the menu shows one working GFL
  rm -f "$APPS_DIR/gfl.desktop" "$ICON_DIR/gfl.png"
  rm -rf "$OPT_DIR" "${HOME}/.local/share/gfl"
  printf '#!/usr/bin/env bash
exec flatpak run com.dor2500.gfl "$@"
' > "$BIN_DIR/gfl"
  chmod +x "$BIN_DIR/gfl"
  info "GFL installed! Launch 'GFL' from your app menu, or run: flatpak run com.dor2500.gfl"
  exit 0
fi

# Prefer tar.gz for universal compatibility (works even without FUSE on any distro/kernel)
if [ -n "$TAR_URL" ]; then
  info "Downloading universal Linux package..."
  fetch "$TAR_URL" "$TMP_DIR/gfl.tar.gz"
  rm -rf "$OPT_DIR"
  mkdir -p "$OPT_DIR"
  tar -xzf "$TMP_DIR/gfl.tar.gz" -C "$OPT_DIR" --strip-components=1

  cat > "$BIN_DIR/gfl" <<EOF
#!/usr/bin/env bash
exec "${OPT_DIR}/gfl" --no-sandbox "\$@"
EOF
  chmod +x "$BIN_DIR/gfl"
  INSTALLED=1

elif [ -n "$APPIMAGE_URL" ]; then
  info "Downloading universal AppImage..."
  fetch "$APPIMAGE_URL" "$TMP_DIR/GFL.AppImage"
  chmod +x "$TMP_DIR/GFL.AppImage"

  # Test if FUSE works; if not, extract AppImage so it runs without FUSE
  if "$TMP_DIR/GFL.AppImage" --appimage-version >/dev/null 2>&1; then
    cp "$TMP_DIR/GFL.AppImage" "$BIN_DIR/gfl"
    chmod +x "$BIN_DIR/gfl"
  else
    warn "FUSE unavailable; extracting AppImage to ${OPT_DIR}..."
    (cd "$TMP_DIR" && ./GFL.AppImage --appimage-extract >/dev/null)
    rm -rf "$OPT_DIR"
    mv "$TMP_DIR/squashfs-root" "$OPT_DIR"
    cat > "$BIN_DIR/gfl" <<EOF
#!/usr/bin/env bash
exec "${OPT_DIR}/AppRun" --no-sandbox "\$@"
EOF
    chmod +x "$BIN_DIR/gfl"
  fi
  INSTALLED=1
fi

# Fallback: install from source if no release binary is published yet
if [ "$INSTALLED" -eq 0 ]; then
  warn "No prebuilt release found yet; installing from source..."
  command -v node >/dev/null 2>&1 || error "Node.js (>=18) is required to build from source when no release is published."
  command -v npm >/dev/null 2>&1 || error "npm is required to build from source."

  SRC_DIR="${HOME}/.local/share/gfl"
  rm -rf "$SRC_DIR"
  if command -v git >/dev/null 2>&1; then
    git clone --depth 1 "https://github.com/${REPO}.git" "$SRC_DIR"
  else
    fetch "https://github.com/${REPO}/archive/refs/heads/main.tar.gz" "$TMP_DIR/src.tar.gz"
    mkdir -p "$SRC_DIR"
    tar -xzf "$TMP_DIR/src.tar.gz" -C "$SRC_DIR" --strip-components=1
  fi

  # Electron is a devDependency, so dev dependencies must be installed to run from source
  (cd "$SRC_DIR" && npm install --no-audit --no-fund)
  [ -x "$SRC_DIR/node_modules/.bin/electron" ] || error "Electron failed to install (npm install did not produce node_modules/.bin/electron)."
  cat > "$BIN_DIR/gfl" <<EOF
#!/usr/bin/env bash
exec "${SRC_DIR}/node_modules/.bin/electron" "${SRC_DIR}" --no-sandbox "\$@"
EOF
  chmod +x "$BIN_DIR/gfl"
fi

# Download icon & register desktop entry for all Linux desktop environments
fetch "https://raw.githubusercontent.com/${REPO}/main/assets/icon.png" "$ICON_DIR/gfl.png" 2>/dev/null || true

cat > "$APPS_DIR/gfl.desktop" <<EOF
[Desktop Entry]
Type=Application
Name=${APP_NAME}
GenericName=Gemini for Linux
Comment=GFL (Gemini for Linux)
Exec=${BIN_DIR}/gfl %U
Icon=gfl
Terminal=false
Categories=Utility;Network;
StartupWMClass=GFL
EOF

command -v update-desktop-database >/dev/null 2>&1 && update-desktop-database "$APPS_DIR" >/dev/null 2>&1 || true

info "GFL (Gemini for Linux) installed successfully!"
info "Run 'gfl' from your terminal or launch 'GFL' from your application menu."

case ":${PATH}:" in
  *":${BIN_DIR}:"*) ;;
  *) warn "Note: Add '${BIN_DIR}' to your PATH if 'gfl' is not found: export PATH=\"\$HOME/.local/bin:\$PATH\"" ;;
esac
