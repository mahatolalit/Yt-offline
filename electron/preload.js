const { contextBridge, ipcRenderer } = require('electron');

// Expose protected methods that allow the renderer process to use
// ipcRenderer without exposing the entire object
contextBridge.exposeInMainWorld('electronAPI', {
  // Open directory picker dialog
  openDirectoryDialog: () => ipcRenderer.invoke('dialog:openDirectory'),
  
  // Check if running in Electron
  isElectron: true,
  
  // Get platform info
  platform: process.platform,
});
