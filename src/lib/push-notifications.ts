import {
  listMyPushEndpoints,
  removePushSubscription,
  savePushSubscription,
  sendTestPush,
} from "@/api/push-subscriptions";
import { getDesktopBridge } from "@/lib/desktop-app";
import type { DataMode } from "@/types/data-mode";
import type { PushStatus } from "@/types/push-notifications";

const SERVICE_WORKER_PATH = "/sw.js";
// Sample data has no server to push from, so the choice is only remembered here.
const MOCK_PUSH_STORAGE_KEY = "portal.push.mockOn";
const VAPID_PUBLIC_KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
export const PUSH_CHANGE_EVENT = "portal-push-change";

// Desktop only. An iPad calls itself a Mac, so its touch screen gives it away.
function isTabletOrPhone(): boolean {
  return /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
}

function isPushSupported(): boolean {
  // The Mac app shows its own notifications, so browser push would double them.
  return !getDesktopBridge() && !isTabletOrPhone() && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
}

async function getCurrentSubscription(): Promise<PushSubscription | null> {
  const registration = await navigator.serviceWorker.getRegistration();
  return (await registration?.pushManager.getSubscription()) ?? null;
}

async function registerServiceWorker(): Promise<ServiceWorkerRegistration> {
  await navigator.serviceWorker.register(SERVICE_WORKER_PATH);
  return navigator.serviceWorker.ready;
}

function decodeVapidKey(key: string): Uint8Array<ArrayBuffer> {
  const base64 = key.replaceAll("-", "+").replaceAll("_", "/");
  return Uint8Array.from(window.atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, "=")), (character) =>
    character.charCodeAt(0),
  );
}

export async function getPushStatus(dataMode: DataMode): Promise<PushStatus> {
  if (!isPushSupported()) {
    return "unsupported";
  }
  if (dataMode === "mock") {
    if (Notification.permission === "denied") {
      return "blocked";
    }
    const isMockOn = window.localStorage.getItem(MOCK_PUSH_STORAGE_KEY) === "true";
    return isMockOn && Notification.permission === "granted" ? "on" : "off";
  }
  const myEndpoints = VAPID_PUBLIC_KEY ? await listMyPushEndpoints() : null;
  if (myEndpoints === null) {
    return "unavailable";
  }
  if (Notification.permission === "denied") {
    return "blocked";
  }
  const subscription = await getCurrentSubscription();
  if (!subscription) {
    return "off";
  }
  if (myEndpoints.includes(subscription.endpoint)) {
    return "on";
  }
  // Someone else registered this browser, or the registration was removed: stop it here.
  await subscription.unsubscribe();
  return "off";
}

/** Asks the browser for permission, so call it straight from a click. */
export async function turnOnPush(dataMode: DataMode): Promise<void> {
  if ((await Notification.requestPermission()) !== "granted") {
    window.dispatchEvent(new Event(PUSH_CHANGE_EVENT));
    return;
  }
  const registration = await registerServiceWorker();
  if (dataMode === "mock") {
    window.localStorage.setItem(MOCK_PUSH_STORAGE_KEY, "true");
  } else {
    const subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: decodeVapidKey(VAPID_PUBLIC_KEY ?? ""),
    });
    await savePushSubscription(subscription);
  }
  window.dispatchEvent(new Event(PUSH_CHANGE_EVENT));
}

export async function turnOffPush(dataMode: DataMode): Promise<void> {
  if (dataMode === "mock") {
    window.localStorage.removeItem(MOCK_PUSH_STORAGE_KEY);
  } else if (isPushSupported()) {
    const subscription = await getCurrentSubscription();
    if (subscription) {
      await removePushSubscription(subscription.endpoint);
      await subscription.unsubscribe();
    }
  }
  window.dispatchEvent(new Event(PUSH_CHANGE_EVENT));
}

export async function sendTestNotification(dataMode: DataMode): Promise<void> {
  if (dataMode === "mock") {
    const registration = await registerServiceWorker();
    await registration.showNotification("FFL Portal", { body: "Notifications are working on this computer." });
    return;
  }
  await sendTestPush();
}
