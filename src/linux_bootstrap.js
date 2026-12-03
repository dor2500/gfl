/**
 * Linux compatibility bootstrap for the converted Gemini Windows desktop app (GL).
 * - Configures Wayland/X11 Ozone platform and AppImage sandbox fallback
 * - Stubs out Windows-only Named Pipe IPC (GeminiAppLauncher.exe) on Linux
 * - Adds native Linux System Tray and global shortcut support
 * - Loads Google's original src/main.js
 */
const fs = require('fs');
const net = require('net');
const path = require('path');
const {
  app,
  BrowserWindow,
  Tray,
  Menu,
  globalShortcut,
  nativeImage,
} = require('electron');

// 1. Universal Linux Wayland / X11 & AppImage compatibility
if (process.platform === 'linux') {
  app.commandLine.appendSwitch(
    'enable-features',
    'UseOzonePlatform,WaylandWindowDecorations,GlobalShortcutsPortal'
  );
  app.commandLine.appendSwitch('ozone-platform-hint', 'auto');

  // Ubuntu 24.04+ and hardened kernels restrict unprivileged user namespaces for AppImage
  if (process.env.APPIMAGE) {
    app.commandLine.appendSwitch('no-sandbox');
  }
}

// 2. Use distinct app name "GFL" so config/locks are clean
const origSetName = app.setName.bind(app);
app.setName = (name) => {
  origSetName(name === 'Gemini' ? 'GFL' : name);
};
origSetName('GFL');
app.setPath('userData', path.join(app.getPath('appData'), 'GFL'));

// 3. Gracefully stub Windows Named Pipe connections (\\.\pipe\...) on non-Windows
if (process.platform !== 'win32') {
  const origCreateConnection = net.createConnection;
  net.createConnection = function patchedCreateConnection(...args) {
    const first = args[0];
    const target =
      typeof first === 'string'
        ? first
        : first && typeof first === 'object'
          ? first.path
          : '';
    if (typeof target === 'string' && target.startsWith('\\\\.\\pipe\\')) {
      const dummy = new net.Socket();
      // Do not emit unhandled error; leave disconnected cleanly
      process.nextTick(() => dummy.destroy());
      return dummy;
    }
    return origCreateConnection.apply(this, args);
  };
  net.connect = net.createConnection;
}

// 4. Load the converted Gemini main process
require('./main.js');

// 5. Linux System Tray & Global Hotkey integration
let tray = null;

function surfaceMainWindow() {
  const windows = BrowserWindow.getAllWindows();
  const mainWin = windows.find((w) => !w.isDestroyed());
  if (mainWin) {
    if (mainWin.isMinimized()) mainWin.restore();
    mainWin.show();
    mainWin.focus();
  }
}

app.whenReady().then(() => {
  // Register global shortcut to summon GL
  try {
    globalShortcut.register('CommandOrControl+Shift+G', () => {
      const windows = BrowserWindow.getAllWindows();
      const mainWin = windows.find((w) => !w.isDestroyed());
      if (mainWin && mainWin.isVisible() && mainWin.isFocused()) {
        mainWin.hide();
      } else {
        surfaceMainWindow();
      }
    });
  } catch (err) {
    console.warn('[GFL] Could not register global shortcut:', err.message);
  }

  // Create System Tray (gracefully skipped on GNOME without AppIndicator)
  if (process.platform === 'linux') {
    try {
      const iconPath = path.join(__dirname, '..', 'assets', 'icon.png');
      if (fs.existsSync(iconPath)) {
        const icon = nativeImage.createFromPath(iconPath).resize({
          width: 22,
          height: 22,
        });
        tray = new Tray(icon);
        tray.setToolTip('GFL — Gemini for Linux');
        tray.setContextMenu(
          Menu.buildFromTemplate([
            { label: 'Open GFL', click: () => surfaceMainWindow() },
            {
              label: 'Mini Chat',
              click: () => app.emit('second-instance', {}, ['gfl', '--open-minichat'], process.cwd()),
            },
            { type: 'separator' },
            { label: 'Quit GFL', click: () => app.quit() },
          ])
        );
        tray.on('click', () => surfaceMainWindow());
      }
    } catch (err) {
      console.warn('[GFL] Tray unavailable on this desktop environment:', err.message);
    }
  }
});

app.on('will-quit', () => {
  globalShortcut.unregisterAll();
});
