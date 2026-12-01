"use client";

import { useSyncExternalStore } from "react";

const MINUTE_MS = 60 * 1000;

// One clock for the whole page, so a long list of dates doesn't start a timer each.
const clockListeners = new Set<() => void>();
let clockTimestamp: number | null = null;
let clockTimer: number | undefined;

function updateClock() {
  clockTimestamp = Date.now();
  clockListeners.forEach((notifyListener) => notifyListener());
}

// Browsers slow or pause timers in background tabs, so catch up when the person comes back.
function handleVisibilityChange() {
  if (document.visibilityState === "visible") {
    updateClock();
  }
}

function subscribeToClock(notifyListener: () => void) {
  clockListeners.add(notifyListener);
  if (clockListeners.size === 1) {
    updateClock();
    clockTimer = window.setInterval(updateClock, MINUTE_MS);
    document.addEventListener("visibilitychange", handleVisibilityChange);
  }
  return () => {
    clockListeners.delete(notifyListener);
    if (clockListeners.size === 0) {
      window.clearInterval(clockTimer);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    }
  };
}

function getClockTimestamp() {
  return clockTimestamp;
}

function getServerTimestamp() {
  return null;
}

/** The current time, updated every minute. Null on the server and until the page is ready. */
export function useCurrentMinute(): number | null {
  return useSyncExternalStore(subscribeToClock, getClockTimestamp, getServerTimestamp);
}
