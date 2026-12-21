"use client";

import { BellRing, X } from "lucide-react";
import { useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { usePushNotifications } from "@/hooks/use-push-notifications";

const DISMISSED_STORAGE_KEY = "portal.push.promptDismissedAt";
const DISMISS_CHANGE_EVENT = "portal-push-prompt-change";
const DISMISS_DURATION_MS = 30 * 24 * 60 * 60 * 1000;

function readIsDismissed(): boolean {
  try {
    return Date.now() - Number(window.localStorage.getItem(DISMISSED_STORAGE_KEY) ?? 0) < DISMISS_DURATION_MS;
  } catch {
    // Without storage "Not now" couldn't be remembered, so don't ask at all.
    return true;
  }
}

function subscribeToDismissal(onChange: () => void): () => void {
  window.addEventListener(DISMISS_CHANGE_EVENT, onChange);
  return () => window.removeEventListener(DISMISS_CHANGE_EVENT, onChange);
}

/**
 * Offers desktop notifications before the browser asks, so its one permission prompt only appears
 * for someone who wants them. It also runs the check that stops another person's notifications on a
 * shared computer.
 */
export default function PushPromptBanner() {
  const { pushStatus, isBusy, turnOn } = usePushNotifications();
  const isDismissed = useSyncExternalStore(subscribeToDismissal, readIsDismissed, () => true);

  function handleClickNotNow() {
    try {
      window.localStorage.setItem(DISMISSED_STORAGE_KEY, String(Date.now()));
    } catch {
      // Storage is blocked; the banner stays until the page reloads.
    }
    window.dispatchEvent(new Event(DISMISS_CHANGE_EVENT));
  }

  if (pushStatus !== "off" || isDismissed) {
    return null;
  }

  return (
    <div role="region" aria-label="Desktop notifications" className="flex flex-wrap items-center gap-3 border-b bg-muted/40 px-4 py-2 text-sm">
      <BellRing aria-hidden className="size-4 shrink-0" />
      <p className="min-w-0 flex-1">Get notified on this computer when the portal is closed.</p>
      <Button size="sm" disabled={isBusy} onClick={() => void turnOn()}>
        <BellRing aria-hidden />
        Turn on
      </Button>
      <Button size="sm" variant="ghost" onClick={handleClickNotNow}>
        <X aria-hidden />
        Not now
      </Button>
    </div>
  );
}
