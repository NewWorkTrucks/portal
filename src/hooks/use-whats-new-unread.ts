"use client";

import { useCallback, useSyncExternalStore } from "react";
import { WHATS_NEW_SEEN_STORAGE_KEY } from "@/constants/portal-navigation";
import { RELEASE_NOTES } from "@/data/release-notes";
import { readStoredValue, writeStoredValue } from "@/lib/browser-storage";

const subscribers = new Set<() => void>();

function subscribe(onChange: () => void) {
  subscribers.add(onChange);
  window.addEventListener("storage", onChange);
  return () => {
    subscribers.delete(onChange);
    window.removeEventListener("storage", onChange);
  };
}

/**
 * Whether the newest release's notes are still unread in this browser, and a way to mark them read.
 * Stays false on the server and during hydration, so the dot never flashes in and out.
 */
export function useWhatsNewUnread() {
  const latestVersion = RELEASE_NOTES[0]?.version ?? null;

  const seenVersion = useSyncExternalStore(
    subscribe,
    () => readStoredValue(WHATS_NEW_SEEN_STORAGE_KEY) ?? "",
    () => null,
  );

  const markAsRead = useCallback(() => {
    if (latestVersion) {
      writeStoredValue(WHATS_NEW_SEEN_STORAGE_KEY, latestVersion);
      subscribers.forEach((onChange) => onChange());
    }
  }, [latestVersion]);

  return { hasUnread: latestVersion !== null && seenVersion !== null && seenVersion !== latestVersion, markAsRead };
}
