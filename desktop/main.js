const { app, BrowserWindow, dialog, ipcMain, Menu, Notification, screen, session, shell } = require("electron");
const path = require("node:path");
const { classifyUrl } = require("./navigation");
const { readSettings, writeSettings } = require("./settings");

const PRODUCTION_PORTAL_URL = "https://portal.nwtos.com";
// The override is for development only; a packaged app always shows the live portal.
const PORTAL_URL = (!app.isPackaged && process.env.FFL_PORTAL_URL) || PRODUCTION_PORTAL_URL;

const PORTAL_ORIGIN = new URL(PORTAL_URL).origin;
const DEFAULT_WINDOW_SIZE = { width: 1280, height: 800 };
const ALLOWED_PERMISSIONS = ["notifications", "clipboard-read", "clipboard-sanitized-write", "fullscreen"];
// Chromium's code for a load that was replaced by another one, which is not a failure.
const ABORTED_LOAD_ERROR_CODE = -3;

// Held at file level so they are not garbage-collected while still on screen.
let mainWindow = null;
let testNotification = null;
const shownNotifications = new Set();
let isQuitting = false;

// Saved bounds are dropped when their display is gone, so the window can't open off screen.
function getRestoredWindowBounds() {
  const { windowBounds } = readSettings();
  if (!windowBounds) return DEFAULT_WINDOW_SIZE;
  const isOnConnectedDisplay = screen.getAllDisplays().some(({ workArea }) => (
    windowBounds.x < workArea.x + workArea.width &&
    windowBounds.x + windowBounds.width > workArea.x &&
    windowBounds.y < workArea.y + workArea.height &&
    windowBounds.y + windowBounds.height > workArea.y
  ));
  return isOnConnectedDisplay ? windowBounds : DEFAULT_WINDOW_SIZE;
}

function loadPortalUrl(targetUrl) {
  // A failed load is shown by the did-fail-load handler.
  mainWindow.loadURL(targetUrl).catch(() => {});
}

function openInBrowser(targetUrl) {
  shell.openExternal(targetUrl).catch((error) => {
    dialog.showMessageBox({
      type: "error",
      message: "Couldn't open the link in your browser.",
      detail: `Check that a default web browser is set in System Settings, then click the link again.\n\nTechnical details: ${error.message}`,
    });
  });
}

// Where every link and new-window request ends up. A blocked link does nothing.
function openUrl(targetUrl) {
  const urlKind = classifyUrl(targetUrl, PORTAL_ORIGIN);
  if (urlKind === "portal") loadPortalUrl(targetUrl);
  if (urlKind === "download") mainWindow.webContents.downloadURL(targetUrl);
  if (urlKind === "external") openInBrowser(targetUrl);
}

function handleWillNavigate(event) {
  // Portal pages, including the offline page's retry, navigate as usual.
  if (classifyUrl(event.url, PORTAL_ORIGIN) === "portal") return;
  event.preventDefault();
  openUrl(event.url);
}

// A server redirect doesn't fire will-navigate. Frames inside the page are left alone.
function handleWillRedirect(event) {
  if (event.isMainFrame) handleWillNavigate(event);
}

function handleWindowOpenRequest({ url }) {
  openUrl(url);
  return { action: "deny" };
}

function handleDidFailLoad(_event, errorCode, errorDescription, failedUrl, isMainFrame) {
  // The file: check stops a broken offline page from loading itself forever.
  if (!isMainFrame || errorCode === ABORTED_LOAD_ERROR_CODE || failedUrl.startsWith("file:")) return;
  const retryUrl = classifyUrl(failedUrl, PORTAL_ORIGIN) === "portal" ? failedUrl : PORTAL_URL;
  mainWindow
    .loadFile(path.join(__dirname, "offline.html"), {
      query: { error: `${errorDescription} (${errorCode})`, retryUrl },
    })
    .catch(() => {});
}

function handleRenderProcessGone(_event, details) {
  if (isQuitting || details.reason === "clean-exit") return;
  mainWindow.webContents.reload();
}

// Closing only hides the window, so notifications keep arriving. Quitting closes it for real.
function handleCloseMainWindow(event) {
  writeSettings({ windowBounds: mainWindow.getNormalBounds() });
  if (isQuitting) return;
  event.preventDefault();
  if (mainWindow.isFullScreen()) {
    // Hiding a full screen window leaves a black screen behind.
    mainWindow.once("leave-full-screen", () => mainWindow.hide());
    mainWindow.setFullScreen(false);
    return;
  }
  mainWindow.hide();
}

// Only the portal's own pages may use the bridge. The offline page has it too, and is refused.
function isSentByPortal(event) {
  return event.senderFrame?.origin === PORTAL_ORIGIN;
}

function handleShowNotification(event, notification) {
  if (!isSentByPortal(event)) return;
  const { id, title, body } = notification ?? {};
  if (typeof id !== "string" || typeof title !== "string" || typeof body !== "string") return;
  if (!readSettings().isNotificationsEnabled) return;
  // The portal plays its own sound.
  const shownNotification = new Notification({ title, body, silent: true });
  shownNotifications.add(shownNotification);
  shownNotification.on("click", () => {
    shownNotifications.delete(shownNotification);
    showMainWindow();
    mainWindow?.webContents.send("desktop:notification-click", id);
  });
  shownNotification.on("close", () => shownNotifications.delete(shownNotification));
  shownNotification.on("failed", (_event, error) => {
    shownNotifications.delete(shownNotification);
    console.error("macOS refused a notification", error);
  });
  shownNotification.show();
}

function handleSetUnreadCount(event, unreadCount) {
  if (!isSentByPortal(event)) return;
  if (!Number.isInteger(unreadCount) || unreadCount < 0) return;
  app.setBadgeCount(unreadCount);
}

// A full load or the offline page drops the old count; a signed-in page sets it again.
function handleDidNavigate() {
  app.setBadgeCount(0);
}

function setIpcHandlers() {
  ipcMain.on("desktop:show-notification", handleShowNotification);
  ipcMain.on("desktop:set-unread-count", handleSetUnreadCount);
}

function createMainWindow() {
  mainWindow = new BrowserWindow({
    ...getRestoredWindowBounds(),
    webPreferences: {
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
      backgroundThrottling: false,
      preload: path.join(__dirname, "preload.js"),
    },
  });
  mainWindow.on("close", handleCloseMainWindow);
  mainWindow.on("closed", () => {
    mainWindow = null;
  });
  mainWindow.webContents.on("did-navigate", handleDidNavigate);
  mainWindow.webContents.on("will-navigate", handleWillNavigate);
  mainWindow.webContents.on("will-redirect", handleWillRedirect);
  mainWindow.webContents.setWindowOpenHandler(handleWindowOpenRequest);
  mainWindow.webContents.on("did-fail-load", handleDidFailLoad);
  mainWindow.webContents.on("render-process-gone", handleRenderProcessGone);
  loadPortalUrl(PORTAL_URL);
}

function showMainWindow() {
  if (!app.isReady()) return;
  if (!mainWindow) {
    createMainWindow();
    return;
  }
  if (mainWindow.isMinimized()) mainWindow.restore();
  mainWindow.show();
  mainWindow.focus();
}

function isAllowedPermission(permission, requestingUrl) {
  return ALLOWED_PERMISSIONS.includes(permission) && classifyUrl(requestingUrl, PORTAL_ORIGIN) === "portal";
}

function setSessionHandlers() {
  session.defaultSession.setPermissionRequestHandler((_webContents, permission, respond, details) => {
    respond(isAllowedPermission(permission, details.requestingUrl));
  });
  session.defaultSession.setPermissionCheckHandler((_webContents, permission, requestingOrigin) => (
    isAllowedPermission(permission, requestingOrigin)
  ));
  session.defaultSession.on("will-download", (_event, downloadItem) => {
    downloadItem.setSaveDialogOptions({
      defaultPath: path.join(app.getPath("downloads"), downloadItem.getFilename()),
    });
  });
}

function handleClickSendTestNotification() {
  testNotification = new Notification({
    title: "FFL Portal",
    body: "Notifications are working on this Mac.",
  });
  testNotification.on("show", () => {
    dialog.showMessageBox({
      message: "macOS accepted the test notification.",
      detail: "If no banner appeared, check System Settings, Notifications, FFL Portal, and turn off any Focus such as Do Not Disturb.",
    });
  });
  testNotification.on("failed", (_event, error) => {
    dialog.showMessageBox({
      type: "error",
      message: "macOS refused the notification.",
      detail: `Allow FFL Portal under System Settings, Notifications. Also move it to Applications, quit it, open it from there and try again.\n\nTechnical details: ${error}`,
    });
  });
  testNotification.show();
}

function handleClickNotificationsCheckbox(menuItem) {
  writeSettings({ isNotificationsEnabled: menuItem.checked });
}

function handleClickStartAtLoginCheckbox(menuItem) {
  app.setLoginItemSettings({ openAtLogin: menuItem.checked });
  setApplicationMenu();
}

function setApplicationMenu() {
  Menu.setApplicationMenu(
    Menu.buildFromTemplate([
      {
        label: app.name,
        submenu: [
          { role: "about" },
          { type: "separator" },
          {
            label: "Notifications",
            type: "checkbox",
            checked: readSettings().isNotificationsEnabled,
            click: handleClickNotificationsCheckbox,
          },
          {
            label: "Start at Login",
            type: "checkbox",
            checked: app.getLoginItemSettings().openAtLogin,
            enabled: canSetLoginItem(),
            click: handleClickStartAtLoginCheckbox,
          },
          { label: "Send Test Notification", click: handleClickSendTestNotification },
          { type: "separator" },
          { role: "services" },
          { type: "separator" },
          { role: "hide" },
          { role: "hideOthers" },
          { role: "unhide" },
          { type: "separator" },
          { role: "quit" },
        ],
      },
      { role: "fileMenu" },
      { role: "editMenu" },
      { role: "viewMenu" },
      { role: "windowMenu" },
    ]),
  );
}

// A copy run from the .dmg or Downloads must not register itself: that path soon goes away.
function canSetLoginItem() {
  return app.isPackaged && app.isInApplicationsFolder();
}

// Done once, so someone who turns it off in System Settings stays turned off.
function setLoginItemOnFirstLaunch() {
  if (!canSetLoginItem() || readSettings().hasSetLoginItem) return;
  app.setLoginItemSettings({ openAtLogin: true });
  writeSettings({ hasSetLoginItem: true });
}

function startApp() {
  app.on("second-instance", showMainWindow);
  app.on("activate", showMainWindow);
  app.on("before-quit", () => {
    isQuitting = true;
  });
  app.whenReady().then(() => {
    setSessionHandlers();
    setIpcHandlers();
    setLoginItemOnFirstLaunch();
    setApplicationMenu();
    createMainWindow();
    // Start at Login can be changed in System Settings while the app is in the background.
    app.on("did-become-active", setApplicationMenu);
  });
}

if (app.requestSingleInstanceLock()) {
  startApp();
} else {
  app.quit();
}
