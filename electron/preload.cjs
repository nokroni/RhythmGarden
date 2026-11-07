const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('desktop', {
  setCompact: (value) => ipcRenderer.send('window-size', value),
  minimize: () => ipcRenderer.send('window-minimize'),
  close: () => ipcRenderer.send('window-close'),
  moveBy: (x, y) => ipcRenderer.send('window-move', x, y),
  isPinned: () => ipcRenderer.invoke('window-is-pinned'),
  setPinned: (value) => ipcRenderer.invoke('window-pin', value),
  showControls: (focus) => ipcRenderer.send('controls-show', !!focus),
  hideControlsSoon: () => ipcRenderer.send('controls-hide-soon'),
  controlsEnter: () => ipcRenderer.send('controls-enter'),
  controlsLeave: () => ipcRenderer.send('controls-leave'),
  controlsFocus: () => ipcRenderer.send('controls-focus'),
  controlsBlur: () => ipcRenderer.send('controls-blur'),
  publishControls: (state) => ipcRenderer.send('controls-state', state),
  requestControlsState: () => ipcRenderer.send('controls-request-state'),
  sendControlCommand: (command) => ipcRenderer.send('controls-command', command),
  onControlsState: (callback) => { const listener = (_event, value) => callback(value); ipcRenderer.on('controls-state', listener); return () => ipcRenderer.removeListener('controls-state', listener); },
  onControlCommand: (callback) => { const listener = (_event, value) => callback(value); ipcRenderer.on('controls-command', listener); return () => ipcRenderer.removeListener('controls-command', listener); },
  onSuspended: (callback) => { const listener = () => callback(); ipcRenderer.on('window-suspended', listener); return () => ipcRenderer.removeListener('window-suspended', listener); }
});
