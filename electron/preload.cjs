const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('budgetAPI', {
  platform: process.platform,
  load: () => ipcRenderer.invoke('budget:load'),
  save: (data) => ipcRenderer.invoke('budget:save', data),
  exportCsv: (transactions) => ipcRenderer.invoke('budget:export', transactions)
});
