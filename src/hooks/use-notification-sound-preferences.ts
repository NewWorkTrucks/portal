"use client";

import { useCallback, useSyncExternalStore } from "react";
import { DEFAULT_NOTIFICATION_SOUND_CHOICES, NOTIFICATION_SOUND_OPTIONS } from "@/constants/notification-sounds";
import type { NotificationSoundPreferences } from "@/types/notification-sounds";

const SOUND_STORAGE_KEY = "portal.notifications.sounds";
const SOUND_CHANGE_EVENT = "portal-notification-sounds-change";
const DEFAULT_PREFERENCES: NotificationSoundPreferences = { isOn: true, choices: DEFAULT_NOTIFICATION_SOUND_CHOICES };

type NotificationSoundPreferencesValue = {
  soundPreferences: NotificationSoundPreferences;
  setSoundPreferences: (preferences: NotificationSoundPreferences) => void;
};

// useSyncExternalStore needs the same object back until the stored text changes.
let cachedStoredValue: string | null = null;
let cachedPreferences = DEFAULT_PREFERENCES;

function parsePreferences(storedValue: string | null): NotificationSoundPreferences {
  try {
    const parsed = JSON.parse(storedValue ?? "{}") as Partial<NotificationSoundPreferences>;
    const choices = { ...DEFAULT_NOTIFICATION_SOUND_CHOICES };
    for (const category of Object.keys(choices) as (keyof typeof choices)[]) {
      const storedChoice = parsed.choices?.[category];
      // Skips anything that isn't one of the sounds we ship.
      if (NOTIFICATION_SOUND_OPTIONS.some((option) => option.value === storedChoice)) {
        choices[category] = storedChoice!;
      }
    }
    return { isOn: parsed.isOn !== false, choices };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

export function readNotificationSoundPreferences(): NotificationSoundPreferences {
  let storedValue: string | null = null;
  try {
    storedValue = window.localStorage.getItem(SOUND_STORAGE_KEY);
  } catch {
    // Storage can be blocked; the defaults then apply.
    return cachedPreferences;
  }
  if (storedValue !== cachedStoredValue) {
    cachedStoredValue = storedValue;
    cachedPreferences = parsePreferences(storedValue);
  }
  return cachedPreferences;
}

function subscribeToSoundPreferences(onChange: () => void): () => void {
  window.addEventListener(SOUND_CHANGE_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(SOUND_CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

/** Whether notifications make a sound and which one, remembered on this device. */
export function useNotificationSoundPreferences(): NotificationSoundPreferencesValue {
  const soundPreferences = useSyncExternalStore(
    subscribeToSoundPreferences,
    readNotificationSoundPreferences,
    () => DEFAULT_PREFERENCES,
  );

  const setSoundPreferences = useCallback((preferences: NotificationSoundPreferences) => {
    try {
      window.localStorage.setItem(SOUND_STORAGE_KEY, JSON.stringify(preferences));
    } catch {
      // Storage is blocked: keep the choice until the page reloads.
      cachedPreferences = preferences;
    }
    window.dispatchEvent(new Event(SOUND_CHANGE_EVENT));
  }, []);

  return { soundPreferences, setSoundPreferences };
}
