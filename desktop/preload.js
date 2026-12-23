// The bridge the portal sees as `window.fflDesktop`. Sandboxed, so it can only require "electron".
const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("fflDesktop", {
  showNotification: (notification) => ipcRenderer.send("desktop:show-notification", notification),
  setUnreadCount: (unreadCount) => ipcRenderer.send("desktop:set-unread-count", unreadCount),
  onNotificationClick: (listener) => {
    // The page gets the id only, never the IPC event.
    const handleNotificationClick = (_event, notificationId) => listener(notificationId);
    ipcRenderer.on("desktop:notification-click", handleNotificationClick);
    return () => {
      ipcRenderer.removeListener("desktop:notification-click", handleNotificationClick);
    };
  },
});
