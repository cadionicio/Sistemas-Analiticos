// Proceso principal: ventana segura + persistencia del archivo SQLite en %APPDATA%.
const { app, BrowserWindow, ipcMain, shell, net } = require('electron');
const path = require('path'); const fs = require('fs');
const rutaBD = () => path.join(app.getPath('userData'), 'ia_lean_six_sigma.sqlite');
function crear() {
  const w = new BrowserWindow({ width: 1366, height: 820, minWidth: 900, minHeight: 600, title: 'IA LEAN SIX SIGMA', show: false, backgroundColor: '#f4f6f9',
    webPreferences: { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, nodeIntegration: false, sandbox: true } });
  w.removeMenu(); w.once('ready-to-show', () => w.show());
  w.webContents.setWindowOpenHandler(({ url }) => { if (/^https:\/\//.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  w.webContents.on('will-navigate', e => e.preventDefault());
  w.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
}
ipcMain.handle('bd:cargar', () => { try { return fs.existsSync(rutaBD()) ? new Uint8Array(fs.readFileSync(rutaBD())) : null; } catch { return null; } });
ipcMain.handle('bd:guardar', (_e, bytes) => {
  if (!(bytes instanceof Uint8Array)) throw new Error('Contenido inválido');
  fs.mkdirSync(path.dirname(rutaBD()), { recursive: true });
  const tmp = rutaBD() + '.tmp'; fs.writeFileSync(tmp, Buffer.from(bytes)); fs.renameSync(tmp, rutaBD()); // escritura atómica
  return rutaBD();
});
ipcMain.handle('bd:ruta', () => rutaBD());
// Red: solo GET a hosts autorizados, con tiempo de espera y tamaño máximo.
const HOSTS = new Set(['estadisticas.bcrp.gob.pe', 'open.er-api.com']);
// Asistente de IA: solo POST a api.anthropic.com; la clave viaja en memoria y no se registra.
ipcMain.handle('ia:mensaje', async (_e, cuerpo, clave, ms) => {
  try {
    if (typeof cuerpo !== 'string' || cuerpo.length > 200_000 || typeof clave !== 'string' || !clave) return { error: 'Solicitud inválida' };
    const r = await net.fetch('https://api.anthropic.com/v1/messages', { method: 'POST', body: cuerpo, signal: AbortSignal.timeout(Math.min(Number(ms) || 45000, 60000)),
      headers: { 'content-type': 'application/json', 'x-api-key': clave, 'anthropic-version': '2023-06-01' } });
    return { status: r.status, cuerpo: await r.text() };
  } catch (e) { return { error: e.name === 'TimeoutError' ? 'Tiempo de espera agotado.' : 'Sin conexión con el servicio de IA.' }; }
});
ipcMain.handle('red:json', async (_e, url, ms) => {
  try {
    const u = new URL(url); if (u.protocol !== 'https:' || !HOSTS.has(u.hostname)) return { error: 'host no autorizado' };
    const r = await net.fetch(u.toString(), { signal: AbortSignal.timeout(Math.min(Number(ms) || 8000, 15000)) });
    const cuerpo = await r.text(); if (cuerpo.length > 2_000_000) return { error: 'respuesta demasiado grande' };
    return { status: r.status, cuerpo };
  } catch (e) { return { error: e.name === 'TimeoutError' ? 'tiempo de espera agotado' : 'sin conexión: ' + e.message }; }
});
if (!app.requestSingleInstanceLock()) app.quit();
app.whenReady().then(crear);
app.on('window-all-closed', () => app.quit());
