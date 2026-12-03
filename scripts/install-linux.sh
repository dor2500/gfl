#!/usr/bin/env bash
set -euo pipefail

# Universal user-local installer for GFL (AppImage or extracted tar.gz)
# Works on any Linux distribution without root privileges.

APP_NAME="GFL"
BIN_DIR="${HOME}/.local/bin"
APPS_DIR="${HOME}/.local/share/applications"
ICON_DIR="${HOME}/.local/share/icons/hicolor/256x256/apps"

mkdir -p "$BIN_DIR" "$APPS_DIR" "$ICON_DIR"

if [ $# -lt 1 ]; then
  echo "Usage: $0 <path-to-GFL.AppImage | path-to-extracted-gfl-dir>"
  exit 1
fi

TARGET="$1"

if [ -f "$TARGET" ]; then
  cp "$TARGET" "$BIN_DIR/gfl"
  chmod +x "$BIN_DIR/gfl"
  EXEC_PATH="$BIN_DIR/gfl"
elif [ -d "$TARGET" ] && [ -x "$TARGET/gfl" ]; then
  INSTALL_DIR="${HOME}/.local/opt/gfl"
  rm -rf "$INSTALL_DIR"
  mkdir -p "$INSTALL_DIR"
  cp -a "$TARGET/." "$INSTALL_DIR/"
  ln -sf "$INSTALL_DIR/gfl" "$BIN_DIR/gfl"
  EXEC_PATH="$BIN_DIR/gfl"
else
  echo "Error: '$TARGET' is neither an AppImage file nor an extracted GFL directory."
  exit 1
fi

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ICON="$SCRIPT_DIR/../assets/icon.png"
if [ -f "$REPO_ICON" ]; then
  cp "$REPO_ICON" "$ICON_DIR/gfl.png"
fi

cat > "$APPS_DIR/gfl.desktop" <<EOF
[Desktop Entry]
Type=Application
Name=${APP_NAME}
Comment=GFL (Gemini for Linux)
Exec="${EXEC_PATH}" --no-sandbox %U
Icon=gfl
Terminal=false
Categories=Utility;Network;
StartupWMClass=GFL
EOF

command -v update-desktop-database >/dev/null 2>&1 && update-desktop-database "$APPS_DIR" || true

echo "Installed ${APP_NAME} to ${EXEC_PATH}"
echo "Desktop shortcut created at ${APPS_DIR}/gfl.desktop"
