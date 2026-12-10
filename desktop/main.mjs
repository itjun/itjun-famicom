import { app, BrowserWindow, dialog, ipcMain, Menu, Tray, nativeImage, protocol, session, screen } from 'electron';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { once } from 'node:events';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { UpdateManager } from './updates.mjs';
import { APP_ORIGIN, createAppHandler, isAppUrl } from './protocol.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
app.setName('红白机乐园');
if (process.env.GARDEN_DESKTOP_PROFILE) app.setPath('userData', resolve(process.env.GARDEN_DESKTOP_PROFILE));
protocol.registerSchemesAsPrivileged([{ scheme: 'garden', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true } }]);
let win, updater, installing = false, mayExit = false;
let tray, trayMenu, isRestarting = false;
const windowModes = ['windowed', 'maximized', 'fullscreen'];
const windowModePath = join(app.getPath('userData'), 'window-mode');
let windowedMode = 'windowed', windowModeChange = Promise.resolve();
const hasLock = app.requestSingleInstanceLock();
if (!hasLock) app.quit();

function trusted(event) { return win && event.sender === win.webContents && event.senderFrame === win.webContents.mainFrame && isAppUrl(event.senderFrame.url); }
function currentMode() { return win.isFullScreen() ? 'fullscreen' : win.isMaximized() ? 'maximized' : 'windowed'; }
async function finishExit() {
  if (mayExit) return;
  if (installing) {
    try { await updater.apply(); }
    catch (error) { installing = false; dialog.showErrorBox('更新未完成，游戏已保留', error.message); return; }
  }
  session.defaultSession.flushStorageData();
  if (isRestarting) {
    try { app.relaunch(); }
    catch { isRestarting = false; }
  }
  mayExit = true;
  app.quit();
}
async function readWindowMode() {
  try {
    const mode = await readFile(windowModePath, 'utf8');
    if (windowModes.includes(mode)) return mode;
  } catch (error) { if (error.code !== 'ENOENT') console.error('无法读取窗口模式', error); }
  return 'fullscreen';
}
function getWindowMode() { return currentMode(); }
async function applyWindowMode(mode) {
  const fullscreen = mode === 'fullscreen';
  if (win.isFullScreen() !== fullscreen) {
    const transition = process.platform === 'darwin'
      ? once(win, fullscreen ? 'enter-full-screen' : 'leave-full-screen', { signal: AbortSignal.timeout(5000) }).catch(() => {})
      : null;
    win.setFullScreen(fullscreen);
    if (transition) await transition;
  }
  if (mode === 'maximized' && !win.isMaximized()) win.maximize();
  if (mode === 'windowed' && win.isMaximized()) win.unmaximize();
}
function changeWindowMode(chooseMode) {
  if (!win || win.isDestroyed() || mayExit) return;
  const change = windowModeChange.then(async () => {
    const before = currentMode();
    const mode = chooseMode(before);
    if (mode === 'fullscreen' && before !== 'fullscreen') windowedMode = before;
    await applyWindowMode(mode);
    const pending = join(app.getPath('userData'), 'window-mode.tmp');
    await writeFile(pending, mode);
    await rename(pending, windowModePath);
  });
  windowModeChange = change.catch(error => console.error('窗口模式设置未完成', error));
  return change;
}
function toggleFullscreen() {
  if (!win) return;
  if (win.isMinimized()) win.restore();
  win.show(); win.focus();
  void changeWindowMode(mode => mode === 'fullscreen' ? windowedMode : 'fullscreen');
}
function toggleMaximize() { void changeWindowMode(mode => mode === 'maximized' ? 'windowed' : 'maximized'); }
function requestClose() { if (!mayExit) void finishExit(); }
function requestRestart() { if (mayExit || isRestarting) return; isRestarting = true; requestClose(); }
function createTray() {
  const image = nativeImage.createFromPath(join(root, 'build/icon.png')).resize({ width: 18, height: 18 });
  tray = new Tray(image);
  tray.setToolTip('红白机乐园');
  trayMenu = Menu.buildFromTemplate([
    { id: 'garden-fullscreen', label: '全屏游玩', type: 'checkbox', checked: win.isFullScreen(), click: toggleFullscreen },
    { id: 'garden-restart', label: '重新启动', click: requestRestart },
    { type: 'separator' },
    { id: 'garden-quit', label: '退出游戏', click: requestClose },
  ]);
  tray.setContextMenu(trayMenu);
}
async function createWindow() {
  const area = screen.getPrimaryDisplay().workAreaSize;
  const mode = await readWindowMode();
  const deferMacFullscreen = process.platform === 'darwin' && mode === 'fullscreen';
  win = new BrowserWindow({ width: Math.min(1280, area.width - 48), height: Math.min(800, area.height - 48), minWidth: Math.min(720, area.width - 48), minHeight: Math.min(540, area.height - 48), show: false, frame: false, fullscreen: mode === 'fullscreen' && !deferMacFullscreen, fullscreenable: true, backgroundColor: '#faf8f1', title: '红白机乐园', icon: join(root, 'build/icon.png'), autoHideMenuBar: true,
    webPreferences: { preload: join(root, 'desktop/preload.cjs'), contextIsolation: true, nodeIntegration: false, sandbox: true, webSecurity: true, autoplayPolicy: 'no-user-gesture-required', spellcheck: false } });
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', (event, url) => { if (!isAppUrl(url)) event.preventDefault(); });
  win.on('close', event => { if (!mayExit) { event.preventDefault(); requestClose(); } });
  const initialReady = new Promise(resolve => {
    win.once('closed', resolve);
    win.once('ready-to-show', () => {
      if (mode === 'maximized') win.maximize();
      win.show(); win.focus(); win.webContents.focus();
      if (deferMacFullscreen) {
        const entered = once(win, 'enter-full-screen', { signal: AbortSignal.timeout(5000) }).catch(() => {});
        win.setFullScreen(true);
        windowModeChange = windowModeChange.then(() => entered).then(() => { if (win && !win.isDestroyed()) win.webContents.focus(); });
        windowModeChange.finally(resolve);
      } else resolve();
    });
  });
  for (const event of ['enter-full-screen', 'leave-full-screen', 'maximize', 'unmaximize']) {
    win.on(event, () => { if (win && !win.isDestroyed()) win.webContents.send('garden:window-mode', getWindowMode()); });
  }
  createTray();
  await win.loadURL(APP_ORIGIN + '/');
  await initialReady;
}

if (hasLock) {
  app.on('second-instance', () => { if (win?.isMinimized()) win.restore(); win?.show(); win?.focus(); });
  app.on('before-quit', event => { if (!mayExit && win && !win.isDestroyed()) { event.preventDefault(); requestClose(); } });
  app.on('will-quit', () => { tray?.destroy(); updater?.stop(); });
  process.on('SIGTERM', () => { if (win) requestClose(); else app.quit(); });
  app.on('activate', () => { win?.show(); win?.focus(); });
  app.whenReady().then(async () => {
    await mkdir(app.getPath('userData'), { recursive: true });
    protocol.handle('garden', createAppHandler({ clientPath: join(root, 'dist/client') }));
    session.defaultSession.setPermissionRequestHandler((_contents, _permission, callback) => callback(false));
    session.defaultSession.setPermissionCheckHandler(() => false);
    session.defaultSession.webRequest.onBeforeRequest({ urls: ['http://*/*', 'https://*/*', 'ws://*/*', 'wss://*/*'] }, (_details, callback) => callback({ cancel: true }));
    ipcMain.handle('garden:window-mode', event => trusted(event) ? getWindowMode() : null);
    ipcMain.handle('garden:set-window-mode', (event, mode) => { if (trusted(event) && windowModes.includes(mode)) return changeWindowMode(() => mode); });
    ipcMain.handle('garden:update-state', event => trusted(event) ? updater.state : null);
    ipcMain.handle('garden:check-update', event => trusted(event) ? updater.check() : null);
    ipcMain.on('garden:update-safe', (event, safe) => { if (trusted(event)) updater.setSafe(safe === true); });
    ipcMain.handle('garden:quit', event => { if (trusted(event)) requestClose(); });
    ipcMain.handle('garden:restart', event => { if (trusted(event)) requestRestart(); });
    updater = new UpdateManager({ app, notify: state => { if (win && !win.isDestroyed()) win.webContents.send('garden:update-state', state); }, requestInstall: () => { if (mayExit) { updater.cancelInstall(); return; } installing = true; requestClose(); } });
    Menu.setApplicationMenu(Menu.buildFromTemplate([
      ...(process.platform === 'darwin' ? [{ label: '红白机乐园', submenu: [{ role: 'about' }, { type: 'separator' }, { role: 'hide' }, { role: 'hideOthers' }, { role: 'unhide' }, { type: 'separator' }, { label: '退出游戏', accelerator: 'Cmd+Q', click: requestClose }] }] : []),
      { label: '游戏', submenu: [{ label: '全屏游玩', accelerator: process.platform === 'darwin' ? 'Ctrl+Cmd+F' : 'F11', click: toggleFullscreen }, { label: '放大 / 还原窗口', click: toggleMaximize }, { label: '重新启动', click: requestRestart }, { label: '退出游戏', accelerator: process.platform === 'darwin' ? undefined : 'Alt+F4', click: requestClose }] },
      { role: 'editMenu', label: '编辑' },
      { label: '更新', submenu: [{ label: '检查新版本', click: () => void updater.check() }] },
    ]));
    await createWindow();
    if (app.isPackaged) updater.start();
  }).catch(error => { console.error(error); dialog.showErrorBox('红白机乐园暂时无法打开', error.message); app.exit(1); });
}
