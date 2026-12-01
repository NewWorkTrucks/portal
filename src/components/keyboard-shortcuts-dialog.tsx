"use client";

import { useDevicePreferences } from "@/components/device-preferences-provider";
import ShortcutKeys from "@/components/shortcut-keys";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Kbd } from "@/components/ui/kbd";
import { KANBAN_CARD_KEYS, KEYBOARD_SHORTCUTS } from "@/constants/keyboard-shortcuts";
import type { KeyboardShortcutsDialogProps } from "@/types/keyboard-shortcut";

/** Every shortcut this person can use on the board right now. */
export default function KeyboardShortcutsDialog({
  isOpen,
  onOpenChange,
  canCreateTasks,
}: KeyboardShortcutsDialogProps) {
  const { areSingleKeyShortcutsOn } = useDevicePreferences();

  const activeShortcuts = KEYBOARD_SHORTCUTS.filter(
    (shortcut) =>
      (shortcut.hasModifier || areSingleKeyShortcutsOn) && (shortcut.id !== "new-task" || canCreateTasks),
  );

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Keyboard shortcuts</DialogTitle>
          <DialogDescription>
            {areSingleKeyShortcutsOn
              ? "To turn off single-key shortcuts, go to Settings, then Board."
              : "Single-key shortcuts are off. To turn them on, go to Settings, then Board."}
          </DialogDescription>
        </DialogHeader>
        <ul className="flex flex-col divide-y text-sm">
          {activeShortcuts.map((shortcut) => (
            <li key={shortcut.id} className="flex items-center justify-between gap-4 py-2">
              {shortcut.label}
              <ShortcutKeys shortcutId={shortcut.id} />
            </li>
          ))}
          {KANBAN_CARD_KEYS.map((cardKey) => (
            <li key={cardKey.keyLabel} className="flex items-center justify-between gap-4 py-2">
              {cardKey.label}
              <Kbd>{cardKey.keyLabel}</Kbd>
            </li>
          ))}
        </ul>
      </DialogContent>
    </Dialog>
  );
}
