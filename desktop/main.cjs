// AR Shift desktop shell. It opens the AR Shift website in its own window, so
// sign-in, schedules, attendance and payroll stay exactly as they are online.
// No secrets, keys or data are stored in this program.
const { app, BrowserWindow, Menu, dialog, session, shell } = require("electron");
const path = require("node:path");

const APP_URL = "https://arcorporateshifts.com/";
const APP_ORIGINS = new Set(["https://arcorporateshifts.com", "https://www.arcorporateshifts.com"]);
// Only what Team Connect and the clock screens already ask for in a browser.
const ALLOWED_PERMISSIONS = new Set(["media", "geolocation", "notifications", "clipboard-sanitized-write", "fullscreen"]);
const UPDATE_CHECK_MS = 6 * 60 * 60 * 1000;

const originOf = (url) => {
  try {
    return new URL(url).origin;
  } catch {
    return "";
  }
};
const isApp = (url) => APP_ORIGINS.has(originOf(url));

let mainWindow;
let splash;

function createSplash() {
  splash = new BrowserWindow({
    width: 420,
    height: 320,
    frame: false,
    resizable: false,
    movable: true,
    show: true,
    alwaysOnTop: true,
    backgroundColor: "#031638",
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true },
  });
  splash.loadFile(path.join(__dirname, "splash.html"));
  splash.on("closed", () => (splash = undefined));
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 860,
    minWidth: 380,
    minHeight: 600,
    show: false,
    title: "AR Shift",
    backgroundColor: "#031638",
    autoHideMenuBar: true,
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true, webSecurity: true },
  });

  const reveal = () => {
    if (splash) splash.close();
    if (mainWindow && !mainWindow.isVisible()) mainWindow.show();
  };
  mainWindow.webContents.once("did-finish-load", reveal);
  mainWindow.webContents.on("did-fail-load", (_event, code, _text, _url, isMainFrame) => {
    // -3 is a cancelled load (a redirect), not a failure.
    if (!isMainFrame || code === -3) return;
    mainWindow.loadFile(path.join(__dirname, "offline.html")).then(reveal, reveal);
  });
  mainWindow.on("closed", () => (mainWindow = undefined));
  mainWindow.loadURL(APP_URL);
}

app.on("web-contents-created", (_event, contents) => {
  // The window only ever shows AR Shift; any other address opens in the browser.
  contents.on("will-navigate", (event, url) => {
    if (isApp(url)) return;
    event.preventDefault();
    if (/^https:/.test(url)) shell.openExternal(url);
  });
  contents.setWindowOpenHandler(({ url }) => {
    const own = originOf(contents.getURL());
    if (url === "about:blank" || (isApp(url) && isApp(contents.getURL())) || url.startsWith(`blob:${own}/`)) {
      return { action: "allow" };
    }
    if (/^https:/.test(url)) shell.openExternal(url);
    return { action: "deny" };
  });
  contents.on("will-attach-webview", (event) => event.preventDefault());
});

function lockPermissions() {
  const allowed = (contents, permission) => Boolean(contents) && isApp(contents.getURL()) && ALLOWED_PERMISSIONS.has(permission);
  session.defaultSession.setPermissionRequestHandler((contents, permission, done) => done(allowed(contents, permission)));
  session.defaultSession.setPermissionCheckHandler((contents, permission) => allowed(contents, permission));
}

function startUpdates() {
  // Updates come only from this app's own GitHub releases, over HTTPS, and each
  // download is checked against the release's SHA-512 (and the code signature
  // when the build is signed) before it can be installed.
  if (!app.isPackaged) return;
  const { autoUpdater } = require("electron-updater");
  autoUpdater.autoDownload = true;
  autoUpdater.allowDowngrade = false;
  autoUpdater.allowPrerelease = false;
  autoUpdater.on("error", (error) => console.error("Update check failed:", error?.message ?? error));
  autoUpdater.on("update-downloaded", async (info) => {
    const { response } = await dialog.showMessageBox({
      type: "info",
      title: "AR Shift",
      message: `AR Shift ${info.version} is ready to install.`,
      detail: "Restart now to finish updating, or it will install the next time you close AR Shift.",
      buttons: ["Restart now", "Later"],
      defaultId: 0,
      cancelId: 1,
    });
    if (response === 0) autoUpdater.quitAndInstall();
  });
  const check = () => autoUpdater.checkForUpdates().catch(() => {});
  check();
  setInterval(check, UPDATE_CHECK_MS);
}

if (!app.requestSingleInstanceLock()) app.exit(0);
app.on("second-instance", () => {
  if (!mainWindow) return;
  if (mainWindow.isMinimized()) mainWindow.restore();
  mainWindow.focus();
});
app.on("window-all-closed", () => app.quit());
app.whenReady().then(() => {
  if (process.platform !== "darwin") Menu.setApplicationMenu(null);
  lockPermissions();
  createSplash();
  createWindow();
  startUpdates();
});
