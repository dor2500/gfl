# Gemini Desktop

A clean, fast, cross-platform desktop application for **Google Gemini** on **Windows** and **Linux**, featuring a native-feeling custom titlebar, **Quick-Ask** floating spotlight overlay, persistent Google login, and system tray integration.

## Features

- **Native Desktop Experience**: Custom frameless dark titlebar with navigation controls, New Chat button, Always-on-Top pin, and window controls.
- **Quick-Ask Floating Overlay (`Ctrl+Shift+G` / `Cmd+Shift+G`)**:
  - Press the global hotkey anywhere to summon a Spotlight-style prompt bar.
  - Press `Enter` to send your prompt straight into Gemini Web.
  - Press `Ctrl+Enter` for an **Instant API Answer** right inside the overlay (optional Gemini API key in Settings).
- **Persistent Session**: Stays signed in to your Google account across restarts using an isolated Electron session partition (`persist:gemini`).
- **System Tray Integration**: Minimize/close to tray with quick actions for Open Gemini, Quick Ask, New Chat, Always on Top, and Settings.
- **Linux & Windows Ready**:
  - **Windows**: NSIS Installer (`.exe`) and Portable `.exe`.
  - **Linux**: `.AppImage`, `.deb`, and `.tar.gz` with automatic Wayland/X11 Ozone platform detection.

## Keyboard Shortcuts

| Shortcut | Action |
|---|---|
| `Ctrl+Shift+G` (customizable) | Toggle Quick-Ask floating overlay |
| `Enter` (in Quick Ask) | Send prompt to Gemini Web |
| `Ctrl+Enter` (in Quick Ask) | Instant inline answer via Gemini API |
| `Esc` (in Quick Ask) | Hide Quick-Ask overlay |

## Development

```bash
git clone https://github.com/dor2500/gemini-desktop.git
cd gemini-desktop
npm install
npm start
```

> **Note**: If launching from an Electron-based IDE terminal (like VS Code), ensure `ELECTRON_RUN_AS_NODE` is unset.

## Building Packages

### Windows
```bash
npm run build:win
```
Outputs `.exe` installer and portable executable to `dist/`.

### Linux
```bash
npm run build:linux
```
Outputs `.AppImage`, `.deb`, and `.tar.gz` to `dist/`.

## CI/CD

GitHub Actions automatically builds both **Windows** and **Linux** artifacts on every push to `main` and publishes release binaries when pushing a version tag (e.g. `v1.0.0`).

## License

[MIT](LICENSE)
