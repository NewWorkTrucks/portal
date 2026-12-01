"use client";

import { useEffect, useRef } from "react";
import { useDevicePreferences } from "@/components/device-preferences-provider";
import { getKeyboardShortcut } from "@/constants/keyboard-shortcuts";
import { shouldRunShortcut } from "@/lib/keyboard-shortcuts";
import type { KeyboardShortcutId } from "@/types/keyboard-shortcut";

/** Runs `onShortcut` for a shortcut while this component is on the page. Single keys follow the person's setting. */
export function useKeyboardShortcut(shortcutId: KeyboardShortcutId, onShortcut: () => void, isEnabled = true) {
  const { areSingleKeyShortcutsOn } = useDevicePreferences();

  const onShortcutRef = useRef(onShortcut);

  const shortcut = getKeyboardShortcut(shortcutId);
  const isActive = isEnabled && (shortcut.hasModifier || areSingleKeyShortcutsOn);

  useEffect(() => {
    onShortcutRef.current = onShortcut;
  }, [onShortcut]);

  useEffect(() => {
    if (!isActive) {
      return;
    }
    function handleKeyDownWindow(event: KeyboardEvent) {
      if (shouldRunShortcut(event, shortcut)) {
        event.preventDefault();
        onShortcutRef.current();
      }
    }
    window.addEventListener("keydown", handleKeyDownWindow);
    return () => window.removeEventListener("keydown", handleKeyDownWindow);
  }, [isActive, shortcut]);
}
