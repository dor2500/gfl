const fs = require('fs');
const path = require('path');
const { app } = require('electron');

const DEFAULTS = {
  hotkey: 'CommandOrControl+Shift+G',
  alwaysOnTop: false,
  closeToTray: true,
  launchAtStartup: false,
  theme: 'dark',
  windowBounds: {
    width: 1220,
    height: 840,
  },
  geminiUrl: 'https://gemini.google.com/app',
  apiKey: '',
  apiModel: 'gemini-2.5-flash',
};

class ConfigStore {
  constructor() {
    this.filePath = path.join(app.getPath('userData'), 'config.json');
    this.data = this._load();
  }

  _load() {
    try {
      if (fs.existsSync(this.filePath)) {
        const raw = fs.readFileSync(this.filePath, 'utf-8');
        return { ...DEFAULTS, ...JSON.parse(raw) };
      }
    } catch (err) {
      console.error('Failed to read config.json, using defaults:', err);
    }
    return { ...DEFAULTS };
  }

  _save() {
    try {
      const dir = path.dirname(this.filePath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      const tmpPath = `${this.filePath}.tmp`;
      fs.writeFileSync(tmpPath, JSON.stringify(this.data, null, 2), 'utf-8');
      fs.renameSync(tmpPath, this.filePath);
    } catch (err) {
      console.error('Failed to save config.json:', err);
    }
  }

  get(key) {
    return key ? this.data[key] : { ...this.data };
  }

  set(key, value) {
    this.data[key] = value;
    this._save();
  }

  setAll(partial) {
    this.data = { ...this.data, ...partial };
    this._save();
    return { ...this.data };
  }
}

module.exports = new ConfigStore();
