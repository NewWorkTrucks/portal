export type DesktopNotification = { id: string; title: string; body: string };

/** What the Mac app adds to the page (desktop/preload.js). Browsers don't have it. */
export type FflDesktopBridge = {
  showNotification: (notification: DesktopNotification) => void;
  setUnreadCount: (unreadCount: number) => void;
  /** Returns the function that stops listening. */
  onNotificationClick: (listener: (notificationId: string) => void) => () => void;
};

declare global {
  interface Window {
    fflDesktop?: FflDesktopBridge;
  }
}
