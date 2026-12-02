"use client";

import { useCallback, useEffect, useRef } from "react";
import { recordActivityEvent } from "@/api/access-log";
import { useCurrentUser } from "@/components/current-user-provider";
import { useDataMode } from "@/components/data-mode-provider";
import { addMockActivityEvent } from "@/data/mock-access-log";
import type { ActivityEvent } from "@/types/access-log";

/** Adds something that saves nothing to the access log (US-9.3). Mock mode keeps it in this browser tab. */
export function useRecordActivity() {
  const { dataMode } = useDataMode();
  const { currentUser } = useCurrentUser();

  const { id: currentUserId, name: currentUserName } = currentUser;

  return useCallback(
    async (event: ActivityEvent, itemId?: string) => {
      if (dataMode === "mock") {
        addMockActivityEvent({ id: currentUserId, name: currentUserName }, event, itemId);
        return;
      }
      await recordActivityEvent(event, itemId);
    },
    [dataMode, currentUserId, currentUserName],
  );
}

/** Records each time an item is opened: once per opening, not on every redraw. Pass null while closed. */
export function useRecordOpened(event: ActivityEvent, openItemId: string | null) {
  const recordActivity = useRecordActivity();
  const recordedItemIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (openItemId === recordedItemIdRef.current) {
      return;
    }
    recordedItemIdRef.current = openItemId;
    if (openItemId) {
      void recordActivity(event, openItemId);
    }
  }, [event, openItemId, recordActivity]);
}
