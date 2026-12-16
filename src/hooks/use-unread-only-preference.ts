"use client";

import { useCallback, useSyncExternalStore } from "react";

const UNREAD_ONLY_STORAGE_KEY = "portal.notifications.unreadOnly";
const UNREAD_ONLY_CHANGE_EVENT = "portal-unread-only-change";

type UnreadOnlyPreferenceValue = {
  isUnreadOnly: boolean;
  setUnreadOnly: (isUnreadOnly: boolean) => void;
};

// On by default: someone catching up wants what's still open first.
const UNREAD_ONLY_DEFAULT = true;

function readStoredUnreadOnly(): boolean {
  try {
    const storedValue = window.localStorage.getItem(UNREAD_ONLY_STORAGE_KEY);
    return storedValue === null ? UNREAD_ONLY_DEFAULT : storedValue === "true";
  } catch {
    // Storage can be blocked; the default then applies on every load.
    return UNREAD_ONLY_DEFAULT;
  }
}

function subscribeToUnreadOnly(onChange: () => void): () => void {
  window.addEventListener(UNREAD_ONLY_CHANGE_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(UNREAD_ONLY_CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

/**
 * The "Unread only" switch shared by the bell and the mentions dialog. Changing it in one place
 * changes it in the other, and it's remembered on this device.
 */
export function useUnreadOnlyPreference(): UnreadOnlyPreferenceValue {
  const isUnreadOnly = useSyncExternalStore(subscribeToUnreadOnly, readStoredUnreadOnly, () => UNREAD_ONLY_DEFAULT);

  const setUnreadOnly = useCallback((nextIsUnreadOnly: boolean) => {
    try {
      window.localStorage.setItem(UNREAD_ONLY_STORAGE_KEY, String(nextIsUnreadOnly));
    } catch {
      // Storage is blocked, so the choice lasts only until the page reloads.
    }
    window.dispatchEvent(new Event(UNREAD_ONLY_CHANGE_EVENT));
  }, []);

  return { isUnreadOnly, setUnreadOnly };
}
