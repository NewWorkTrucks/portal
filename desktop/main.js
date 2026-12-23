const { app, BrowserWindow, dialog, Menu, Notification } = require("electron");
const { readSettings, writeSettings } = require("./settings");

const PRODUCTION_PORTAL_URL = "https://portal.nwtos.com";
// The override is for development only; a packaged app always shows the live portal.
const PORTAL_URL = (!app.isPackaged && process.env.FFL_PORTAL_URL) || PRODUCTION_PORTAL_URL;

// Held at file level so they are not garbage-collected while still on screen.
let mainWindow = null;
let testNotification = null;

function createMainWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    webPreferences: {
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
      backgroundThrottling: false,
    },
  });
  mainWindow.on("closed", () => {
    mainWindow = null;
  });
  mainWindow.loadURL(PORTAL_URL);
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
      detail: `Move FFL Portal to Applications, quit it, open it from there and try again.\n\nTechnical details: ${error}`,
    });
  });
  testNotification.show();
}

function setApplicationMenu() {
  Menu.setApplicationMenu(
    Menu.buildFromTemplate([
      {
        label: app.name,
        submenu: [
          { role: "about" },
          { type: "separator" },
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
      { role: "editMenu" },
      { role: "viewMenu" },
      { role: "windowMenu" },
    ]),
  );
}

// Done once, so someone who turns it off in System Settings stays turned off.
function setLoginItemOnFirstLaunch() {
  if (!app.isPackaged || readSettings().hasSetLoginItem) return;
  app.setLoginItemSettings({ openAtLogin: true });
  writeSettings({ hasSetLoginItem: true });
}

app.whenReady().then(() => {
  setApplicationMenu();
  createMainWindow();
  setLoginItemOnFirstLaunch();
});
