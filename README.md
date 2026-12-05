<p align="center">
  <img src="docs/images/banner.svg" alt="GFL (Gemini for Linux)" width="100%" />
</p>

<p align="center">
  <a href="https://github.com/dor2500/gfl/actions/workflows/build.yml"><img src="https://github.com/dor2500/gfl/actions/workflows/build.yml/badge.svg" alt="Build Linux" /></a>
  <img src="https://img.shields.io/badge/Platform-Linux%20(All%20Distros)-8ab4f8" alt="Platform Linux" />
  <img src="https://img.shields.io/badge/Base-Gemini%20Desktop%20v1.21.1-c58af9" alt="Base v1.21.1" />
</p>

**GFL (Gemini for Linux)** is a **1:1 conversion** of the official **Google Gemini Windows Desktop App (`v1.21.1`)** built to run natively across **every Linux distribution** (Ubuntu, Debian, Fedora, Arch, openSUSE, Linux Mint, Pop!_OS, Manjaro, NixOS, and more).

---

## One-Line Install (Any Linux Distro)

Works on **every Linux distribution** — no `sudo` required:

```bash
curl -fsSL https://raw.githubusercontent.com/dor2500/gfl/main/install.sh | bash
```

Or with `wget`:

```bash
wget -qO- https://raw.githubusercontent.com/dor2500/gfl/main/install.sh | bash
```

If `flatpak` is installed, the script installs GFL as a **Flatpak** automatically (set `GFL_NO_FLATPAK=1` to skip that).

---

## APT (Debian / Ubuntu / Kubuntu / Mint / Pop!_OS)

Install once, then get updates with your normal `sudo apt upgrade`:

```bash
curl -fsSL https://dor2500.github.io/gfl/install-apt.sh | bash
```

Or set it up by hand:

```bash
sudo install -d -m 0755 /etc/apt/keyrings
curl -fsSL https://dor2500.github.io/gfl/gfl.gpg | sudo tee /etc/apt/keyrings/gfl.gpg > /dev/null
echo "deb [arch=amd64 signed-by=/etc/apt/keyrings/gfl.gpg] https://dor2500.github.io/gfl stable main"   | sudo tee /etc/apt/sources.list.d/gfl.list
sudo apt update && sudo apt install gfl
```

---

## Flatpak

Download `GFL.flatpak` from [Releases](https://github.com/dor2500/gfl/releases), then:

```bash
flatpak remote-add --user --if-not-exists flathub https://dl.flathub.org/repo/flathub.flatpakrepo
flatpak install --user -y ./GFL.flatpak
flatpak run com.dor2500.gfl
```

Build the Flatpak yourself:

```bash
flatpak install --user -y flathub org.flatpak.Builder
flatpak run org.flatpak.Builder --user --install-deps-from=flathub --force-clean   --repo=flatpak-repo build-dir flatpak/com.dor2500.gfl.yml
flatpak build-bundle flatpak-repo GFL.flatpak com.dor2500.gfl   --runtime-repo=https://dl.flathub.org/repo/flathub.flatpakrepo
```

---

## Troubleshooting

Run GFL from a terminal to see why it does not open:

```bash
flatpak run com.dor2500.gfl     # Flatpak install
~/.local/bin/gfl                # script install
```

---

## Screenshots

### Main Window
![GFL Main Window](docs/images/app-window.png)

### Top Bar
![GFL Top Bar](docs/images/titlebar.png)

### Mini Chat Overlay
![GFL Mini Chat](docs/images/quick-ask.png)

---

## What Was Converted for Linux

- **1:1 Official App Core**: Uses the exact extracted Google Gemini Desktop UI, localization (`_locales`), Google Sans fonts, Mini Chat, Share-to-Content (`stc`), Sign-In, Settings, and Find Bar from `v1.21.1`.
- **Linux Bootstrap (`src/linux_bootstrap.js`)**:
  - Configures Wayland & X11 Ozone flags (`UseOzonePlatform`, `WaylandWindowDecorations`, `GlobalShortcutsPortal`, `ozone-platform-hint=auto`).
  - Automatically applies `--no-sandbox` inside AppImage on Ubuntu 24.04+ / hardened kernels where unprivileged user namespaces are restricted.
  - Safely stubs Windows-only Named Pipe IPC (`\\.\pipe\Google.Gemini.AppLauncher`) so the app runs cleanly without `GeminiAppLauncher.exe` or `gemini_native.node`.
  - Adds native Linux **System Tray** integration (`assets/icon.png`) and a global `Ctrl+Shift+G` toggle shortcut.
- **Universal Linux Packaging**:
  - Packaged as **AppImage**, **`.deb`**, **`.rpm`**, and **`.tar.gz`** via `electron-builder` and GitHub Actions.

---

## Manual Packages (Any Linux Distro)

Download the package matching your distro from [Releases](https://github.com/dor2500/gfl/releases):

| Distro / Format | Package | Install / Run |
|---|---|---|
| **Any Linux** (Sandboxed) | `.flatpak` | `flatpak install --user ./GFL.flatpak` |
| **Any Linux** (Universal) | `.AppImage` | `chmod +x GFL-*.AppImage && ./GFL-*.AppImage` |
| **Ubuntu / Debian / Mint / Pop!_OS** | `.deb` | `sudo apt install ./gfl_*.deb` |
| **Fedora / RHEL / openSUSE** | `.rpm` | `sudo dnf install ./gfl-*.rpm` |
| **Arch / Manjaro / Portable** | `.tar.gz` | Extract and run `./scripts/install-linux.sh <dir>` |

---

## Development & Building

```bash
git clone https://github.com/dor2500/gfl.git
cd gfl
npm install
npm start
```

Build Linux packages locally:

```bash
npm run build
```

This outputs `.AppImage`, `.deb`, `.rpm`, and `.tar.gz` to `dist/`.
