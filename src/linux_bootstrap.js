/**
 * Linux compatibility bootstrap for GFL (Gemini for Linux).
 * Runs Google's original v1.21.1 src/main.js 1:1 with Linux-native support:
 * - Wayland/X11 Ozone platform and AppImage sandbox fallback
 * - Graceful stubbing of Windows-only Named Pipe IPC (GeminiAppLauncher.exe)
 * - Native Linux System Tray (hide-to-tray on close) and Mini Chat hotkey (Alt+Space / Ctrl+Shift+G)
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

// 2. Use distinct app name "GFL" for OS process/userData while keeping the 1:1 UI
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
      process.nextTick(() => dummy.destroy());
      return dummy;
    }
    return origCreateConnection.apply(this, args);
  };
  net.connect = net.createConnection;
}

// 4. Load the exact converted Gemini main process
require('./main.js');

// 5. Linux System Tray, Hide-to-Tray, and Mini Chat Global Shortcut (1:1 with Windows)
let tray = null;
let isQuitting = false;

app.on('before-quit', () => {
  isQuitting = true;
});

function getMainWindow() {
  return BrowserWindow.getAllWindows().find(
    (w) => !w.isDestroyed() && w.getTitle() !== 'MiniChat'
  );
}

function surfaceMainWindow() {
  const mainWin = getMainWindow() || BrowserWindow.getAllWindows().find((w) => !w.isDestroyed());
  if (mainWin) {
    if (mainWin.isMinimized()) mainWin.restore();
    mainWin.show();
    mainWin.focus();
  }
}

function openMiniChat() {
  app.emit('second-instance', {}, ['gfl', '--open-minichat'], process.cwd());
}

app.on('browser-window-created', (_event, win) => {
  if (process.platform !== 'linux') return;
  win.on('close', (e) => {
    if (tray && !isQuitting && win === getMainWindow()) {
      e.preventDefault();
      win.hide();
    }
  });
});

app.whenReady().then(() => {
  // Register Alt+Space (matching Windows) with Ctrl+Shift+G fallback to open Mini Chat
  const candidates = ['Alt+Space', 'CommandOrControl+Shift+G'];
  for (const shortcut of candidates) {
    try {
      if (globalShortcut.register(shortcut, () => openMiniChat())) {
        break;
      }
    } catch {
      // Try next fallback
    }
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
            { label: 'Mini Chat', click: () => openMiniChat() },
            { type: 'separator' },
            {
              label: 'Quit GFL',
              click: () => {
                isQuitting = true;
                app.quit();
              },
            },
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
