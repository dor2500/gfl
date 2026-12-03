#!/usr/bin/env bash
set -euo pipefail

# Universal user-local installer for GL (AppImage or extracted tar.gz)
# Works on any Linux distribution without root privileges.

APP_NAME="GL"
BIN_DIR="${HOME}/.local/bin"
APPS_DIR="${HOME}/.local/share/applications"
ICON_DIR="${HOME}/.local/share/icons/hicolor/256x256/apps"

mkdir -p "$BIN_DIR" "$APPS_DIR" "$ICON_DIR"

if [ $# -lt 1 ]; then
  echo "Usage: $0 <path-to-GL.AppImage | path-to-extracted-gl-dir>"
  exit 1
fi

TARGET="$1"

if [ -f "$TARGET" ]; then
  cp "$TARGET" "$BIN_DIR/gl"
  chmod +x "$BIN_DIR/gl"
  EXEC_PATH="$BIN_DIR/gl"
elif [ -d "$TARGET" ] && [ -x "$TARGET/gl" ]; then
  INSTALL_DIR="${HOME}/.local/opt/gl"
  rm -rf "$INSTALL_DIR"
  mkdir -p "$INSTALL_DIR"
  cp -a "$TARGET/." "$INSTALL_DIR/"
  ln -sf "$INSTALL_DIR/gl" "$BIN_DIR/gl"
  EXEC_PATH="$BIN_DIR/gl"
else
  echo "Error: '$TARGET' is neither an AppImage file nor an extracted GL directory."
  exit 1
fi

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ICON="$SCRIPT_DIR/../assets/icons/256x256.png"
if [ -f "$REPO_ICON" ]; then
  cp "$REPO_ICON" "$ICON_DIR/gl-desktop.png"
fi

cat > "$APPS_DIR/gl-desktop.desktop" <<EOF
[Desktop Entry]
Type=Application
Name=${APP_NAME}
Comment=Google Gemini Desktop Client
Exec="${EXEC_PATH}" --no-sandbox %U
Icon=gl-desktop
Terminal=false
Categories=Utility;Network;
StartupWMClass=GL
EOF

command -v update-desktop-database >/dev/null 2>&1 && update-desktop-database "$APPS_DIR" || true

echo "Installed ${APP_NAME} to ${EXEC_PATH}"
echo "Desktop shortcut created at ${APPS_DIR}/gl-desktop.desktop"
