<p align="center">
  <img src="docs/images/banner.svg" alt="GL — Google Gemini Desktop App Converted for Linux" width="100%" />
</p>

<p align="center">
  <a href="https://github.com/dor2500/gl-desktop/actions/workflows/build.yml"><img src="https://github.com/dor2500/gl-desktop/actions/workflows/build.yml/badge.svg" alt="Build Linux" /></a>
  <img src="https://img.shields.io/badge/Platform-Linux%20(All%20Distros)-8ab4f8" alt="Platform Linux" />
  <img src="https://img.shields.io/badge/Base-Gemini%20Desktop%20v1.21.1-c58af9" alt="Base v1.21.1" />
</p>

**GL (Gemini for Linux)** is the **Google Gemini Windows Desktop Client (`v1.21.1`)** converted to run natively across **every Linux distribution** (Ubuntu, Debian, Fedora, Arch, openSUSE, Linux Mint, Pop!_OS, Manjaro, NixOS, and more).

---

## Screenshots

### Top Bar
![GL Top Bar](docs/images/titlebar.png)

### Mini Chat Overlay
![GL Mini Chat](docs/images/quick-ask.png)

### Settings
![GL Settings](docs/images/settings.png)

---

## What Was Converted for Linux

- **Linux Bootstrap (`src/linux_bootstrap.js`)**:
  - Configures Wayland & X11 Ozone flags (`UseOzonePlatform`, `WaylandWindowDecorations`, `GlobalShortcutsPortal`, `ozone-platform-hint=auto`).
  - Automatically applies `--no-sandbox` inside AppImage on Ubuntu 24.04+ / hardened kernels where unprivileged user namespaces are restricted.
  - Safely stubs Windows-only Named Pipe IPC (`\\.\pipe\Google.Gemini.AppLauncher`) so the app runs cleanly without `GeminiAppLauncher.exe` or `gemini_native.node`.
  - Adds native Linux **System Tray** integration (`assets/icon.png`) and a global `Ctrl+Shift+G` toggle shortcut.
- **Universal Linux Packaging**:
  - Packaged as **AppImage**, **`.deb`**, **`.rpm`**, and **`.tar.gz`** via `electron-builder` and GitHub Actions.

---

## One-Line Install (Any Linux Distro)

Works on **every Linux distribution** (Ubuntu, Debian, Fedora, Arch, openSUSE, Mint, Pop!_OS, Manjaro, NixOS, etc.) — no `sudo` required:

```bash
curl -fsSL https://raw.githubusercontent.com/dor2500/gl-desktop/main/install.sh | bash
```

Or with `wget`:

```bash
wget -qO- https://raw.githubusercontent.com/dor2500/gl-desktop/main/install.sh | bash
```

---

## Manual Packages (Any Linux Distro)

Download the package matching your distro from [Releases](https://github.com/dor2500/gl-desktop/releases):

| Distro / Format | Package | Install / Run |
|---|---|---|
| **Any Linux** (Universal) | `.AppImage` | `chmod +x GL-*.AppImage && ./GL-*.AppImage` |
| **Ubuntu / Debian / Mint / Pop!_OS** | `.deb` | `sudo apt install ./gl-desktop_*.deb` |
| **Fedora / RHEL / openSUSE** | `.rpm` | `sudo dnf install ./gl-desktop-*.rpm` |
| **Arch / Manjaro / Portable** | `.tar.gz` | Extract and run `./scripts/install-linux.sh <dir>` |

To install the AppImage or extracted `.tar.gz` into your user application menu (`~/.local/bin` & `~/.local/share/applications`) without `sudo`:

```bash
./scripts/install-linux.sh path/to/GL-*.AppImage
```

---

## Development & Building

```bash
git clone https://github.com/dor2500/gl-desktop.git
cd gl-desktop
npm install
npm start
```

Build Linux packages locally:

```bash
npm run build
```

This outputs `.AppImage`, `.deb`, `.rpm`, and `.tar.gz` to `dist/`.
