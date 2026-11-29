// دَرْب ١٤٤٨ — desktop shell (Electron main process)
'use strict';
const { app, BrowserWindow, Menu, shell, ipcMain, screen } = require('electron');
const path = require('path');
const fs = require('fs');

const APP_ID = 'com.darb1448.app';
const ROOT = path.join(__dirname, '..');
const ICON = path.join(ROOT, 'build', 'icon.png');

app.setAppUserModelId(APP_ID); // Windows: proper notifications & taskbar grouping

// Only one copy of the journey at a time
if (!app.requestSingleInstanceLock()) { app.quit(); }

let win = null;
const userFile = name => path.join(app.getPath('userData'), name);
const BACKUP = () => userFile('darb1448-backup.json');
const STATE = () => userFile('window-state.json');

function readJSON(file) { try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { return null; } }
function writeAtomic(file, data) {
  const tmp = file + '.tmp';
  fs.writeFileSync(tmp, data, 'utf8');
  fs.renameSync(tmp, file);
}

function windowBounds() {
  const saved = readJSON(STATE());
  const def = { width: 1280, height: 860 };
  if (!saved) return def;
  // keep the window on a visible display
  const visible = screen.getAllDisplays().some(d => {
    const a = d.workArea;
    return saved.x >= a.x - 50 && saved.y >= a.y - 50 && saved.x < a.x + a.width && saved.y < a.y + a.height;
  });
  return visible ? saved : { width: saved.width || def.width, height: saved.height || def.height };
}

function createWindow() {
  const b = windowBounds();
  win = new BrowserWindow({
    ...b,
    minWidth: 380,
    minHeight: 600,
    title: 'دَرْب ١٤٤٨',
    icon: ICON,
    backgroundColor: '#EAF6FC',
    show: false,
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false
    }
  });
  if (b.maximized) win.maximize();
  win.loadFile(path.join(ROOT, 'index.html'));
  win.once('ready-to-show', () => win.show());

  // Links open in the real browser; the app never navigates away from itself
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/i.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (e, url) => {
    if (!url.startsWith('file://')) { e.preventDefault(); if (/^https?:/i.test(url)) shell.openExternal(url); }
  });

  const saveState = () => {
    if (!win || win.isDestroyed()) return;
    const n = win.getNormalBounds();
    try { writeAtomic(STATE(), JSON.stringify({ ...n, maximized: win.isMaximized() })); } catch (e) { /* non-fatal */ }
  };
  win.on('close', saveState);
  win.on('closed', () => { win = null; });
}

function buildMenu() {
  const isMac = process.platform === 'darwin';
  const template = [
    ...(isMac ? [{ label: 'دَرْب ١٤٤٨', submenu: [
      { role: 'about', label: 'عن دَرْب ١٤٤٨' }, { type: 'separator' },
      { role: 'hide', label: 'إخفاء' }, { role: 'hideOthers', label: 'إخفاء الأخرى' }, { role: 'unhide', label: 'إظهار الكل' },
      { type: 'separator' }, { role: 'quit', label: 'إنهاء' }] }] : []),
    { label: 'الرحلة', submenu: [
      { role: 'reload', label: 'إعادة تحميل' },
      { label: 'مجلد بيانات الرحلة', click: () => shell.openPath(app.getPath('userData')) },
      { type: 'separator' },
      isMac ? { role: 'close', label: 'إغلاق النافذة' } : { role: 'quit', label: 'خروج' }] },
    { label: 'تحرير', submenu: [
      { role: 'undo', label: 'تراجع' }, { role: 'redo', label: 'إعادة' }, { type: 'separator' },
      { role: 'cut', label: 'قص' }, { role: 'copy', label: 'نسخ' }, { role: 'paste', label: 'لصق' }, { role: 'selectAll', label: 'تحديد الكل' }] },
    { label: 'عرض', submenu: [
      { role: 'resetZoom', label: 'الحجم الأصلي' }, { role: 'zoomIn', label: 'تكبير' }, { role: 'zoomOut', label: 'تصغير' },
      { type: 'separator' }, { role: 'togglefullscreen', label: 'ملء الشاشة' }] }
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

/* ---------- IPC: durable backup file + desktop niceties ---------- */
ipcMain.on('backup:read', e => {
  try { e.returnValue = fs.existsSync(BACKUP()) ? fs.readFileSync(BACKUP(), 'utf8') : null; }
  catch (err) { e.returnValue = null; }
});
ipcMain.handle('backup:write', (_e, json) => {
  if (typeof json !== 'string' || json.length > 5e6) return false;
  try { JSON.parse(json); writeAtomic(BACKUP(), json); return true; } catch (err) { return false; }
});
ipcMain.on('autostart:get', e => {
  try { e.returnValue = process.platform === 'linux' ? null : app.getLoginItemSettings().openAtLogin; }
  catch (err) { e.returnValue = null; }
});
ipcMain.handle('autostart:set', (_e, on) => {
  if (process.platform === 'linux') return false;
  app.setLoginItemSettings({ openAtLogin: !!on });
  return true;
});
ipcMain.on('app:focus', () => { if (win) { if (win.isMinimized()) win.restore(); win.show(); win.focus(); } });

app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
app.whenReady().then(() => {
  buildMenu();
  createWindow();
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
