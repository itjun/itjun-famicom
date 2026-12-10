const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('gardenDesktop', {
  updateState: () => ipcRenderer.invoke('garden:update-state'),
  checkUpdate: () => ipcRenderer.invoke('garden:check-update'),
  updateSafe: safe => ipcRenderer.send('garden:update-safe', safe === true),
  onUpdate: callback => {
    const listener = (_event, state) => callback(state);
    ipcRenderer.on('garden:update-state', listener);
    return () => ipcRenderer.removeListener('garden:update-state', listener);
  },
  windowMode: () => ipcRenderer.invoke('garden:window-mode'),
  setWindowMode: mode => ipcRenderer.invoke('garden:set-window-mode'),
  onWindowMode: callback => {
    const listener = (_event, mode) => callback(mode);
    ipcRenderer.on('garden:window-mode', listener);
    return () => ipcRenderer.removeListener('garden:window-mode', listener);
  },
  quit: () => ipcRenderer.invoke('garden:quit'),
  restart: () => ipcRenderer.invoke('garden:restart'),
});
