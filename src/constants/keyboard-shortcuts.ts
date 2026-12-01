import type { KeyboardShortcut, KeyboardShortcutId } from "@/types/keyboard-shortcut";

/** In the order the shortcut list shows them. */
export const KEYBOARD_SHORTCUTS: KeyboardShortcut[] = [
  { id: "command-palette", label: "Open the command palette", key: "k", hasModifier: true, worksWhileTyping: true },
  { id: "search", label: "Search cards", key: "/", hasModifier: false, worksWhileTyping: false },
  { id: "new-task", label: "New task", key: "n", hasModifier: false, worksWhileTyping: false },
  // ⌘B is bold in the text editor, so this one stops while typing.
  { id: "sidebar", label: "Collapse or expand navigation", key: "b", hasModifier: true, worksWhileTyping: false },
  { id: "shortcut-list", label: "Show keyboard shortcuts", key: "?", hasModifier: false, worksWhileTyping: false },
];

/** Keys that already work on a focused card. Shown in the shortcut list. */
export const KANBAN_CARD_KEYS = [
  { keyLabel: "Enter", label: "Open the focused card" },
  { keyLabel: "Space", label: "Pick up or drop the focused card" },
];

export function getKeyboardShortcut(shortcutId: KeyboardShortcutId): KeyboardShortcut {
  const keyboardShortcut = KEYBOARD_SHORTCUTS.find((shortcut) => shortcut.id === shortcutId);
  if (!keyboardShortcut) {
    throw new Error(`Unknown keyboard shortcut: ${shortcutId}`);
  }
  return keyboardShortcut;
}
