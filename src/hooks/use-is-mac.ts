"use client";

import { useSyncExternalStore } from "react";
import { isMacPlatform } from "@/lib/keyboard-shortcuts";

/** Whether to show ⌘ instead of Ctrl. Starts as Mac on the server, like most of the team. */
export function useIsMac(): boolean {
  return useSyncExternalStore(
    () => () => undefined,
    isMacPlatform,
    () => true,
  );
}
