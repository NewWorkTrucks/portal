import type { LucideIcon } from "lucide-react";
import type { KanbanTask } from "@/types/kanban";
import type { PortalNavigationGroup } from "@/types/portal-navigation";
import type { KeyboardShortcutId } from "@/types/keyboard-shortcut";

/** One row in the command palette. */
export type KanbanCommand = {
  id: string;
  label: string;
  Icon: LucideIcon;
  /** Shown at the end of the row, such as a card's stage. */
  detail?: string;
  shortcutId?: KeyboardShortcutId;
  /** Other words that find it, such as a card's owner. */
  searchText?: string;
  onRun: () => void;
};

export type KanbanCommandGroup = {
  label: string;
  items: KanbanCommand[];
};

export type KanbanCommandPaletteProps = {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  /** The cards this person can see on the board, ignoring its filters. */
  tasks: KanbanTask[];
  canCreateTasks: boolean;
  activeFilterCount: number;
  onOpenTask: (task: KanbanTask) => void;
  onClickNewTask: () => void;
  onClearFilters: () => void;
  onShowShortcuts: () => void;
  /** The pages this person can open, listed under Go to. */
  navigationGroups: PortalNavigationGroup[];
};

export type KanbanCommandListProps = {
  groups: KanbanCommandGroup[];
  cardCommands: KanbanCommand[];
  /** Ticket labels of the cards above, so a typed number not among them can still be opened. */
  loadedTicketLabels: string[];
  /** Opens a ticket that isn't on this board, such as one in another business. */
  onOpenTicketLabel: (ticketLabel: string) => void;
  onClose: () => void;
};

export type KanbanBoardProps = {
  /** The pages this person can open, for the command palette. */
  navigationGroups: PortalNavigationGroup[];
};
