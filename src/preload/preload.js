const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('geminiApp', {
  // Window controls
  minimize: () => ipcRenderer.send('window:minimize'),
  maximize: () => ipcRenderer.send('window:maximize'),
  close: () => ipcRenderer.send('window:close'),
  isMaximized: () => ipcRenderer.invoke('window:is-maximized'),
  onMaximizeChange: (cb) => {
    ipcRenderer.on('window:maximized-state', (_e, state) => cb(state));
  },

  // Navigation & Gemini actions
  navBack: () => ipcRenderer.send('gemini:back'),
  navForward: () => ipcRenderer.send('gemini:forward'),
  reload: () => ipcRenderer.send('gemini:reload'),
  newChat: () => ipcRenderer.send('gemini:new-chat'),
  toggleAlwaysOnTop: () => ipcRenderer.invoke('window:toggle-always-on-top'),
  getAlwaysOnTop: () => ipcRenderer.invoke('window:get-always-on-top'),
  onAlwaysOnTopChange: (cb) => {
    ipcRenderer.on('window:always-on-top-state', (_e, state) => cb(state));
  },

  // Quick-Ask overlay
  openQuickAsk: () => ipcRenderer.send('quickask:open'),
  hideQuickAsk: () => ipcRenderer.send('quickask:hide'),
  setQuickAskHeight: (height) => ipcRenderer.send('quickask:set-height', height),
  sendPromptToWeb: (prompt) => ipcRenderer.send('quickask:send-to-web', prompt),
  askGeminiApi: (prompt) => ipcRenderer.invoke('quickask:api-query', prompt),
  onQuickAskFocus: (cb) => {
    ipcRenderer.on('quickask:focus', () => cb());
  },

  // Settings
  openSettings: () => ipcRenderer.send('settings:open'),
  closeSettings: () => ipcRenderer.send('settings:close'),
  getSettings: () => ipcRenderer.invoke('settings:get'),
  saveSettings: (settings) => ipcRenderer.invoke('settings:save', settings),
  clearSession: () => ipcRenderer.invoke('settings:clear-session'),
  getAppInfo: () => ipcRenderer.invoke('app:info'),
});
