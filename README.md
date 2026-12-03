<p align="center">
  <img src="docs/images/banner.svg" alt="GL — Universal Google Gemini Desktop Client" width="100%" />
</p>

<p align="center">
  <a href="https://github.com/dor2500/gl-desktop/actions/workflows/build.yml"><img src="https://github.com/dor2500/gl-desktop/actions/workflows/build.yml/badge.svg" alt="Build Windows &amp; Linux" /></a>
  <img src="https://img.shields.io/badge/Platform-Windows%20%7C%20Linux%20(All%20Distros)-8ab4f8" alt="Platform" />
  <img src="https://img.shields.io/badge/License-MIT-4ade80" alt="License" />
</p>

**GL** is a fast, clean, cross-platform desktop client for **Google Gemini** built for **Windows** and **every Linux distribution** (Ubuntu, Debian, Fedora, Arch, openSUSE, Mint, Pop!_OS, Manjaro, NixOS, and more).

---

## Screenshots

### Custom Titlebar & Toolbar
![GL Custom Titlebar](docs/images/titlebar.png)

### Quick-Ask Spotlight Overlay
![GL Quick-Ask Overlay](docs/images/quick-ask.png)

### Settings & Preferences
![GL Settings](docs/images/settings.png)

---

## Features

- **Native Desktop Window**: Frameless dark titlebar with navigation (`Back`, `Forward`, `Reload`), **New Chat**, **Always on Top** pin, and window controls.
- **Quick-Ask Floating Overlay (`Ctrl+Shift+G`)**:
  - Summon a Spotlight-style prompt bar from anywhere.
  - `Enter` sends your prompt directly into Gemini Web.
  - `Ctrl+Enter` fetches an **Instant API Answer** right inside the overlay (using an optional Gemini API key in Settings).
- **Persistent Google Session**: Isolated `persist:gemini` partition keeps you signed in across restarts, with seamless Google OAuth popup support.
- **Universal Linux Compatibility**:
  - **All Distros**: Distributed as **AppImage**, **`.deb`**, **`.rpm`**, and **`.tar.gz`**.
  - **Wayland & X11**: Automatic Ozone platform detection (`UseOzonePlatform`, `WaylandWindowDecorations`, `GlobalShortcutsPortal`).
  - **Ubuntu 24.04+ / Hardened Kernels**: Automatic `--no-sandbox` handling for AppImage environments where unprivileged user namespaces are restricted.
  - **DE-Safe Tray & Autostart**: Graceful fallback when a desktop environment (e.g. GNOME without AppIndicator) lacks a system tray, plus standard XDG `~/.config/autostart` support.

---

## Installation

### Windows
Download from [Releases](https://github.com/dor2500/gl-desktop/releases):
- `GL-Setup-*.exe` (NSIS Installer)
- `GL-*.exe` (Portable — no installation required)

### Linux (Any Distribution)
Download the package matching your distro from [Releases](https://github.com/dor2500/gl-desktop/releases):

| Distro / Format | Package | Install / Run |
|---|---|---|
| **Any Linux** (Universal) | `.AppImage` | `chmod +x GL-*.AppImage && ./GL-*.AppImage` |
| **Ubuntu / Debian / Mint / Pop!_OS** | `.deb` | `sudo apt install ./gl-desktop_*.deb` |
| **Fedora / RHEL / openSUSE** | `.rpm` | `sudo dnf install ./gl-desktop-*.rpm` |
| **Arch / Manjaro / Portable** | `.tar.gz` | Extract and run `./scripts/install-linux.sh <dir>` |

You can also install the AppImage or extracted `.tar.gz` to your local user menu (`~/.local/bin` & `~/.local/share/applications`) without `sudo`:

```bash
./scripts/install-linux.sh path/to/GL-*.AppImage
```

---

## Keyboard Shortcuts

| Shortcut | Action |
|---|---|
| `Ctrl+Shift+G` (customizable) | Toggle Quick-Ask floating overlay |
| `Enter` (in Quick Ask) | Send prompt to Gemini Web |
| `Ctrl+Enter` (in Quick Ask) | Instant inline answer via Gemini API |
| `Esc` (in Quick Ask) | Hide Quick-Ask overlay |

---

## Development & Building

```bash
git clone https://github.com/dor2500/gl-desktop.git
cd gl-desktop
npm install
npm start
```

Build installers locally:

```bash
npm run build:win    # Windows .exe (NSIS + Portable)
npm run build:linux  # Linux AppImage, .deb, .rpm, .tar.gz
```

## License

[MIT](LICENSE)
