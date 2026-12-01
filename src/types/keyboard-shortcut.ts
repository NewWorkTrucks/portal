import type { ReactElement } from "react";

export type KeyboardShortcutId = "command-palette" | "search" | "new-task" | "sidebar" | "shortcut-list";

export type KeyboardShortcut = {
  id: KeyboardShortcutId;
  /** What it does, for the shortcut list. */
  label: string;
  /** Matches KeyboardEvent.key, lowercase. */
  key: string;
  /** Held with ⌘ on a Mac, or Ctrl elsewhere. The others are single keys, which people can turn off. */
  hasModifier: boolean;
  /** Runs even while someone is typing. */
  worksWhileTyping: boolean;
};

export type ShortcutKeysProps = {
  shortcutId: KeyboardShortcutId;
  className?: string;
};

export type HintTooltipProps = {
  /** Just the name. Anything people must know belongs on the screen. */
  label: string;
  shortcutId?: KeyboardShortcutId;
  side?: "top" | "right" | "bottom" | "left";
  isDisabled?: boolean;
  /** One element, which must accept a ref and pointer handlers. */
  children: ReactElement;
};

export type KeyboardShortcutsDialogProps = {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  /** Hides the new task shortcut from people who can't create tasks. */
  canCreateTasks: boolean;
};
