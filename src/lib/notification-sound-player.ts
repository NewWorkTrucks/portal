import { pickSoundToPlay } from "@/lib/notification-sounds";
import type { PortalNotification } from "@/types/notification";
import type { NotificationSoundName, NotificationSoundPreferences } from "@/types/notification-sounds";

const PLAYED_IDS_STORAGE_KEY = "portal.notifications.playedSoundIds";
const PLAYED_IDS_LIMIT = 100;
const SOUND_LOCK_NAME = "portal-notification-sound";

/** False when the browser blocks it, which it does until the page has been clicked once. */
export async function playNotificationSound(soundName: NotificationSoundName): Promise<boolean> {
  try {
    await new Audio(`/sounds/${soundName}.wav`).play();
    return true;
  } catch {
    return false;
  }
}

function readPlayedIds(): string[] {
  try {
    const storedValue: unknown = JSON.parse(window.localStorage.getItem(PLAYED_IDS_STORAGE_KEY) ?? "[]");
    return Array.isArray(storedValue) ? storedValue.filter((id): id is string => typeof id === "string") : [];
  } catch {
    return [];
  }
}

async function playIfNotPlayed(
  notifications: PortalNotification[],
  preferences: NotificationSoundPreferences,
) {
  const playedIds = readPlayedIds();
  const unplayed = notifications.filter((notification) => !playedIds.includes(notification.id));
  const soundName = pickSoundToPlay(unplayed, preferences.choices);
  // Recorded only once it was heard, so a tab the browser is blocking doesn't silence the others.
  if (!soundName || !(await playNotificationSound(soundName))) {
    return;
  }
  try {
    const nextPlayedIds = [...playedIds, ...unplayed.map((notification) => notification.id)];
    window.localStorage.setItem(PLAYED_IDS_STORAGE_KEY, JSON.stringify(nextPlayedIds.slice(-PLAYED_IDS_LIMIT)));
  } catch {
    // Storage is blocked, so each open tab plays its own sound.
  }
}

/** Plays one sound for notifications that just arrived, once across every open tab. */
export async function playSoundForNewNotifications(
  notifications: PortalNotification[],
  preferences: NotificationSoundPreferences,
) {
  if (!preferences.isOn || notifications.length === 0) {
    return;
  }
  if (!navigator.locks) {
    await playIfNotPlayed(notifications, preferences);
    return;
  }
  // One tab at a time, so the next one sees what has already been heard.
  await navigator.locks.request(SOUND_LOCK_NAME, () => playIfNotPlayed(notifications, preferences));
}
