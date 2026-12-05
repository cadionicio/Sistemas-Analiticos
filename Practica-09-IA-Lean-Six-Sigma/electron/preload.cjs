const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('ialsNative', {
  cargarBD: () => ipcRenderer.invoke('bd:cargar'),
  guardarBD: (b) => ipcRenderer.invoke('bd:guardar', b),
  ruta: () => ipcRenderer.invoke('bd:ruta'),
  red: (url, ms) => ipcRenderer.invoke('red:json', url, ms),
  ia: (cuerpo, clave, ms) => ipcRenderer.invoke('ia:mensaje', cuerpo, clave, ms),
});
