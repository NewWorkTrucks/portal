import { describeNotification } from "@/lib/notifications";
import type { FflDesktopBridge } from "@/types/desktop-app";
import type { PortalNotification } from "@/types/notification";

const DESKTOP_NOTIFICATION_TITLE = "FFL Portal";
// More than this at once, such as after a long sleep, becomes one summary.
const MAX_SEPARATE_NOTIFICATIONS = 3;

/** The Mac app's bridge, or null on the server and in browsers. */
export function getDesktopBridge(): FflDesktopBridge | null {
  return typeof window === "undefined" ? null : window.fflDesktop ?? null;
}

/** Shows Mac notifications for what just arrived. Does nothing outside the Mac app. */
export function showDesktopNotifications(arrived: PortalNotification[]): void {
  const desktopBridge = getDesktopBridge();
  if (!desktopBridge || arrived.length === 0) {
    return;
  }
  if (arrived.length > MAX_SEPARATE_NOTIFICATIONS) {
    desktopBridge.showNotification({
      id: "",
      title: DESKTOP_NOTIFICATION_TITLE,
      body: `${arrived.length} new notifications`,
    });
    return;
  }
  for (const notification of arrived) {
    // Same wording as browser push: never the note.
    desktopBridge.showNotification({
      id: notification.id,
      title: DESKTOP_NOTIFICATION_TITLE,
      body: describeNotification(notification),
    });
  }
}
