"use client";

import { useDevicePreferences } from "@/components/device-preferences-provider";
import { Kbd } from "@/components/ui/kbd";
import { getKeyboardShortcut } from "@/constants/keyboard-shortcuts";
import { useIsMac } from "@/hooks/use-is-mac";
import type { ShortcutKeysProps } from "@/types/keyboard-shortcut";

/** A shortcut's keys, such as ⌘K or Ctrl+K. Hidden when the person has turned that shortcut off. */
export default function ShortcutKeys({ shortcutId, className }: ShortcutKeysProps) {
  const { areSingleKeyShortcutsOn } = useDevicePreferences();
  const isMac = useIsMac();

  const { key, hasModifier } = getKeyboardShortcut(shortcutId);
  if (!hasModifier && !areSingleKeyShortcutsOn) {
    return null;
  }

  const modifierLabel = hasModifier ? (isMac ? "⌘" : "Ctrl+") : "";
  return <Kbd className={className}>{`${modifierLabel}${key.toUpperCase()}`}</Kbd>;
}
