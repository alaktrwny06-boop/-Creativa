// Narrow, safe bridge between the page and the desktop shell.
'use strict';
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('darbDesktop', {
  platform: process.platform,
  readBackup: () => ipcRenderer.sendSync('backup:read'),
  writeBackup: json => ipcRenderer.invoke('backup:write', json),
  getAutoStart: () => ipcRenderer.sendSync('autostart:get'),
  setAutoStart: on => ipcRenderer.invoke('autostart:set', !!on),
  focus: () => ipcRenderer.send('app:focus')
});
