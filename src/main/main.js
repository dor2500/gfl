const fs = require('fs');
const os = require('os');
const path = require('path');
const {
  app,
  BrowserWindow,
  WebContentsView,
  Tray,
  Menu,
  globalShortcut,
  ipcMain,
  shell,
  screen,
  nativeImage,
  session,
  clipboard,
} = require('electron');
const store = require('./store');

// Universal Linux Wayland / X11 / AppImage compatibility
if (process.platform === 'linux') {
  app.commandLine.appendSwitch(
    'enable-features',
    'UseOzonePlatform,WaylandWindowDecorations,GlobalShortcutsPortal'
  );
  app.commandLine.appendSwitch('ozone-platform-hint', 'auto');
  // Prevent SUID/AppArmor userns sandbox failures when running as AppImage on Ubuntu 24.04+
  if (process.env.APPIMAGE) {
    app.commandLine.appendSwitch('no-sandbox');
  }
}

const TITLEBAR_HEIGHT = 44;
const GEMINI_PARTITION = 'persist:gemini';
const ALLOWED_AUTH_HOSTS = new Set([
  'accounts.google.com',
  'myaccount.google.com',
  'ogs.google.com',
  'gemini.google.com',
  'gds.google.com',
  'accounts.youtube.com',
]);

let mainWindow = null;
let titlebarView = null;
let geminiView = null;
let quickAskWindow = null;
let settingsWindow = null;
let tray = null;
let trayAvailable = false;
let isQuitting = false;
let activeHotkey = null;

// Enforce single instance
const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    showMainWindow();
  });
}

function getAssetPath(...segments) {
  return path.join(__dirname, '..', '..', 'assets', ...segments);
}

function getAppIcon() {
  const iconFile =
    process.platform === 'win32'
      ? getAssetPath('icon.ico')
      : getAssetPath('icons', '256x256.png');
  return nativeImage.createFromPath(iconFile);
}

function getTrayIcon() {
  const iconFile =
    process.platform === 'win32'
      ? getAssetPath('icon.ico')
      : getAssetPath('icons', '32x32.png');
  const img = nativeImage.createFromPath(iconFile);
  if (process.platform === 'linux') {
    return img.resize({ width: 22, height: 22 });
  }
  return img;
}

function layoutMainViews() {
  if (!mainWindow || !titlebarView || !geminiView) return;
  const [width, height] = mainWindow.getContentSize();
  titlebarView.setBounds({ x: 0, y: 0, width, height: TITLEBAR_HEIGHT });
  geminiView.setBounds({
    x: 0,
    y: TITLEBAR_HEIGHT,
    width,
    height: Math.max(0, height - TITLEBAR_HEIGHT),
  });
}

function createMainWindow() {
  const bounds = store.get('windowBounds') || { width: 1220, height: 840 };
  const alwaysOnTop = Boolean(store.get('alwaysOnTop'));

  mainWindow = new BrowserWindow({
    width: bounds.width,
    height: bounds.height,
    minWidth: 720,
    minHeight: 520,
    frame: false,
    backgroundColor: '#0e1117',
    icon: getAppIcon(),
    alwaysOnTop,
    show: false,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  // Top custom titlebar + toolbar
  titlebarView = new WebContentsView({
    webPreferences: {
      preload: path.join(__dirname, '..', 'preload', 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });
  mainWindow.contentView.addChildView(titlebarView);
  titlebarView.webContents.loadFile(
    path.join(__dirname, '..', 'renderer', 'titlebar.html')
  );

  // Embedded Gemini Web View
  geminiView = new WebContentsView({
    webPreferences: {
      partition: GEMINI_PARTITION,
      contextIsolation: true,
      nodeIntegration: false,
      spellcheck: true,
    },
  });
  mainWindow.contentView.addChildView(geminiView);

  // Handle Google OAuth / external links cleanly
  geminiView.webContents.setWindowOpenHandler(({ url }) => {
    try {
      const parsed = new URL(url);
      if (ALLOWED_AUTH_HOSTS.has(parsed.hostname)) {
        return {
          action: 'allow',
          overrideBrowserWindowOptions: {
            width: 540,
            height: 700,
            autoHideMenuBar: true,
            icon: getAppIcon(),
            webPreferences: {
              partition: GEMINI_PARTITION,
              contextIsolation: true,
              nodeIntegration: false,
            },
          },
        };
      }
    } catch {
      // Invalid URL, fall through to external
    }
    shell.openExternal(url);
    return { action: 'deny' };
  });

  geminiView.webContents.on('did-fail-load', (_event, errorCode, _desc, validatedURL) => {
    // Ignore aborted navigations (-3)
    if (errorCode === -3) return;
    console.warn(`Failed to load ${validatedURL}: ${errorCode}`);
  });

  const targetUrl = store.get('geminiUrl') || 'https://gemini.google.com/app';
  geminiView.webContents.loadURL(targetUrl);

  layoutMainViews();

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
    layoutMainViews();
  });

  mainWindow.on('resize', () => {
    layoutMainViews();
    if (!mainWindow.isMaximized() && !mainWindow.isMinimized()) {
      const [width, height] = mainWindow.getSize();
      store.set('windowBounds', { width, height });
    }
  });

  mainWindow.on('maximize', () => {
    layoutMainViews();
    titlebarView?.webContents.send('window:maximized-state', true);
  });

  mainWindow.on('unmaximize', () => {
    layoutMainViews();
    titlebarView?.webContents.send('window:maximized-state', false);
  });

  mainWindow.on('close', (event) => {
    if (!isQuitting && trayAvailable && store.get('closeToTray')) {
      event.preventDefault();
      mainWindow.hide();
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
    titlebarView = null;
    geminiView = null;
  });
}

function showMainWindow() {
  if (!mainWindow) {
    createMainWindow();
    return;
  }
  if (mainWindow.isMinimized()) mainWindow.restore();
  mainWindow.show();
  mainWindow.focus();
}

function createQuickAskWindow() {
  if (quickAskWindow && !quickAskWindow.isDestroyed()) {
    return quickAskWindow;
  }

  quickAskWindow = new BrowserWindow({
    width: 660,
    height: 150,
    frame: false,
    transparent: true,
    resizable: false,
    alwaysOnTop: true,
    skipTaskbar: true,
    show: false,
    icon: getAppIcon(),
    webPreferences: {
      preload: path.join(__dirname, '..', 'preload', 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  quickAskWindow.loadFile(
    path.join(__dirname, '..', 'renderer', 'quickask.html')
  );

  quickAskWindow.on('blur', () => {
    if (quickAskWindow && quickAskWindow.isVisible()) {
      quickAskWindow.hide();
    }
  });

  quickAskWindow.on('closed', () => {
    quickAskWindow = null;
  });

  return quickAskWindow;
}

function toggleQuickAsk() {
  const win = createQuickAskWindow();
  if (win.isVisible()) {
    win.hide();
    return;
  }

  // Position near upper-center of the display containing the cursor
  const cursor = screen.getCursorScreenPoint();
  const display = screen.getDisplayNearestPoint(cursor);
  const { x, y, width, height } = display.workArea;
  const winWidth = 660;
  const posX = Math.round(x + (width - winWidth) / 2);
  const posY = Math.round(y + height * 0.18);

  win.setPosition(posX, posY);
  win.show();
  win.focus();
  win.webContents.send('quickask:focus');
}

function createSettingsWindow() {
  if (settingsWindow && !settingsWindow.isDestroyed()) {
    settingsWindow.show();
    settingsWindow.focus();
    return;
  }

  settingsWindow = new BrowserWindow({
    width: 540,
    height: 620,
    resizable: false,
    frame: false,
    backgroundColor: '#0e1117',
    parent: mainWindow || undefined,
    icon: getAppIcon(),
    webPreferences: {
      preload: path.join(__dirname, '..', 'preload', 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  settingsWindow.loadFile(
    path.join(__dirname, '..', 'renderer', 'settings.html')
  );

  settingsWindow.on('closed', () => {
    settingsWindow = null;
  });
}

function registerHotkey(shortcut) {
  if (activeHotkey) {
    globalShortcut.unregister(activeHotkey);
    activeHotkey = null;
  }
  if (!shortcut) return true;

  try {
    const ok = globalShortcut.register(shortcut, () => {
      toggleQuickAsk();
    });
    if (ok) {
      activeHotkey = shortcut;
    } else {
      console.warn(`Could not register global shortcut: ${shortcut}`);
    }
    return ok;
  } catch (err) {
    console.error(`Error registering shortcut ${shortcut}:`, err);
    return false;
  }
}

function buildTrayMenu() {
  const hotkey = store.get('hotkey') || 'Alt+Space';
  const alwaysOnTop = Boolean(store.get('alwaysOnTop'));

  return Menu.buildFromTemplate([
    {
      label: 'Open GL',
      click: () => showMainWindow(),
    },
    {
      label: `Quick Ask (${hotkey})`,
      click: () => toggleQuickAsk(),
    },
    {
      label: 'New Chat',
      click: () => {
        showMainWindow();
        geminiView?.webContents.loadURL('https://gemini.google.com/app');
      },
    },
    { type: 'separator' },
    {
      label: 'Always on Top',
      type: 'checkbox',
      checked: alwaysOnTop,
      click: (item) => {
        const next = item.checked;
        store.set('alwaysOnTop', next);
        mainWindow?.setAlwaysOnTop(next);
        titlebarView?.webContents.send('window:always-on-top-state', next);
      },
    },
    {
      label: 'Settings',
      click: () => createSettingsWindow(),
    },
    { type: 'separator' },
    {
      label: 'Quit GL',
      click: () => {
        isQuitting = true;
        app.quit();
      },
    },
  ]);
}

function createTray() {
  try {
    tray = new Tray(getTrayIcon());
    tray.setToolTip('GL — Gemini Desktop');
    tray.setContextMenu(buildTrayMenu());
    trayAvailable = true;
    tray.on('click', () => {
      if (!mainWindow) {
        createMainWindow();
        return;
      }
      if (mainWindow.isVisible()) {
        mainWindow.hide();
      } else {
        showMainWindow();
      }
    });
  } catch (err) {
    trayAvailable = false;
    console.warn('Tray initialization failed (common on GNOME without AppIndicator):', err);
  }
}

function applyStartupSetting(enabled) {
  if (process.platform === 'win32' || process.platform === 'darwin') {
    app.setLoginItemSettings({
      openAtLogin: Boolean(enabled),
    });
    return;
  }

  if (process.platform === 'linux') {
    const autostartDir = path.join(os.homedir(), '.config', 'autostart');
    const desktopFile = path.join(autostartDir, 'gl-desktop.desktop');
    try {
      if (enabled) {
        fs.mkdirSync(autostartDir, { recursive: true });
        const execTarget = process.env.APPIMAGE || process.execPath;
        const content = [
          '[Desktop Entry]',
          'Type=Application',
          'Name=GL',
          'Comment=Google Gemini Desktop Client',
          `Exec="${execTarget}"`,
          'Terminal=false',
          'Categories=Utility;Network;',
          'X-GNOME-Autostart-enabled=true',
          '',
        ].join('\n');
        fs.writeFileSync(desktopFile, content, 'utf-8');
      } else if (fs.existsSync(desktopFile)) {
        fs.unlinkSync(desktopFile);
      }
    } catch (err) {
      console.warn('Failed to update Linux autostart entry:', err);
    }
  }
}

async function sendPromptToGeminiWeb(prompt) {
  if (!prompt || !prompt.trim()) return;
  showMainWindow();

  if (!geminiView) return;

  // Try focusing the Gemini input box and inserting the text
  const escaped = JSON.stringify(prompt.trim());
  const script = `
    (function() {
      const editor =
        document.querySelector('rich-textarea .ql-editor') ||
        document.querySelector('[contenteditable="true"][role="textbox"]') ||
        document.querySelector('textarea');
      if (!editor) return false;
      editor.focus();
      if (editor.tagName === 'TEXTAREA') {
        editor.value = ${escaped};
        editor.dispatchEvent(new Event('input', { bubbles: true }));
      } else {
        document.execCommand('selectAll', false, null);
        document.execCommand('insertText', false, ${escaped});
      }
      setTimeout(() => {
        const sendBtn =
          document.querySelector('button[aria-label*="Send"]') ||
          document.querySelector('button.send-button') ||
          document.querySelector('button[mattooltip*="Send"]');
        if (sendBtn && !sendBtn.disabled) {
          sendBtn.click();
        }
      }, 120);
      return true;
    })();
  `;

  try {
    const inserted = await geminiView.webContents.executeJavaScript(script);
    if (!inserted) {
      clipboard.writeText(prompt.trim());
    }
  } catch {
    clipboard.writeText(prompt.trim());
  }
}

async function queryGeminiApi(prompt) {
  const apiKey = store.get('apiKey');
  const model = store.get('apiModel') || 'gemini-2.5-flash';

  if (!apiKey) {
    return {
      ok: false,
      error: 'NO_API_KEY',
      message: 'No Gemini API key configured. Add one in Settings for instant inline answers, or press Enter to send to Gemini Web.',
    };
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
      }),
    });

    const data = await res.json();
    if (!res.ok) {
      return {
        ok: false,
        error: 'API_ERROR',
        message: data?.error?.message || `HTTP ${res.status}`,
      };
    }

    const text =
      data?.candidates?.[0]?.content?.parts
        ?.map((p) => p.text)
        .filter(Boolean)
        .join('\n') || 'No response returned.';

    return { ok: true, text };
  } catch (err) {
    return {
      ok: false,
      error: 'NETWORK_ERROR',
      message: err.message || 'Network request failed.',
    };
  }
}

function setupIpc() {
  ipcMain.on('window:minimize', () => mainWindow?.minimize());
  ipcMain.on('window:maximize', () => {
    if (!mainWindow) return;
    if (mainWindow.isMaximized()) {
      mainWindow.unmaximize();
    } else {
      mainWindow.maximize();
    }
  });
  ipcMain.on('window:close', () => mainWindow?.close());
  ipcMain.handle('window:is-maximized', () => Boolean(mainWindow?.isMaximized()));

  ipcMain.handle('window:toggle-always-on-top', () => {
    if (!mainWindow) return false;
    const next = !mainWindow.isAlwaysOnTop();
    mainWindow.setAlwaysOnTop(next);
    store.set('alwaysOnTop', next);
    if (tray) tray.setContextMenu(buildTrayMenu());
    return next;
  });
  ipcMain.handle('window:get-always-on-top', () =>
    Boolean(mainWindow?.isAlwaysOnTop())
  );

  ipcMain.on('gemini:back', () => {
    if (geminiView?.webContents.navigationHistory.canGoBack()) {
      geminiView.webContents.navigationHistory.goBack();
    }
  });
  ipcMain.on('gemini:forward', () => {
    if (geminiView?.webContents.navigationHistory.canGoForward()) {
      geminiView.webContents.navigationHistory.goForward();
    }
  });
  ipcMain.on('gemini:reload', () => geminiView?.webContents.reload());
  ipcMain.on('gemini:new-chat', () => {
    geminiView?.webContents.loadURL('https://gemini.google.com/app');
  });

  ipcMain.on('quickask:open', () => toggleQuickAsk());
  ipcMain.on('quickask:hide', () => quickAskWindow?.hide());
  ipcMain.on('quickask:set-height', (_e, height) => {
    if (!quickAskWindow || quickAskWindow.isDestroyed()) return;
    const clamped = Math.max(150, Math.min(440, Math.round(height)));
    const [w] = quickAskWindow.getSize();
    quickAskWindow.setSize(w, clamped);
  });
  ipcMain.on('quickask:send-to-web', (_e, prompt) => {
    quickAskWindow?.hide();
    sendPromptToGeminiWeb(prompt);
  });
  ipcMain.handle('quickask:api-query', (_e, prompt) => queryGeminiApi(prompt));

  ipcMain.on('settings:open', () => createSettingsWindow());
  ipcMain.on('settings:close', () => settingsWindow?.close());
  ipcMain.handle('settings:get', () => store.get());
  ipcMain.handle('settings:save', (_e, newSettings) => {
    const updated = store.setAll(newSettings);
    if (typeof newSettings.hotkey === 'string') {
      registerHotkey(newSettings.hotkey);
    }
    if (typeof newSettings.alwaysOnTop === 'boolean') {
      mainWindow?.setAlwaysOnTop(newSettings.alwaysOnTop);
      titlebarView?.webContents.send(
        'window:always-on-top-state',
        newSettings.alwaysOnTop
      );
    }
    if (typeof newSettings.launchAtStartup === 'boolean') {
      applyStartupSetting(newSettings.launchAtStartup);
    }
    if (tray) tray.setContextMenu(buildTrayMenu());
    return updated;
  });
  ipcMain.handle('settings:clear-session', async () => {
    const ses = session.fromPartition(GEMINI_PARTITION);
    await ses.clearStorageData();
    geminiView?.webContents.loadURL('https://gemini.google.com/app');
    return true;
  });
  ipcMain.handle('app:info', () => ({
    version: app.getVersion(),
    platform: process.platform,
    arch: process.arch,
    electron: process.versions.electron,
  }));
}

app.whenReady().then(() => {
  setupIpc();
  createMainWindow();
  createTray();
  registerHotkey(store.get('hotkey') || 'CommandOrControl+Shift+G');
  applyStartupSetting(store.get('launchAtStartup'));
});

app.on('will-quit', () => {
  globalShortcut.unregisterAll();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin' && (!trayAvailable || !store.get('closeToTray'))) {
    app.quit();
  }
});

app.on('activate', () => {
  showMainWindow();
});
