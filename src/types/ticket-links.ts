import type { TicketLookup } from "@/types/ticket-lookup";
import type { KanbanTask, KanbanTasksByStatus } from "@/types/kanban";

/** "unavailable" is for when it can't be told whether the ticket is missing or off limits. */
export type TicketUnavailableReason = "missing" | "no-access" | "unavailable";

export type UnavailableTicket = {
  label: string;
  reason: TicketUnavailableReason;
};

export type KanbanTicketUnavailableProps = {
  /** The last ticket that couldn't be opened; kept after closing so the dialog can animate out. */
  ticket: UnavailableTicket | null;
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
};

export type KanbanOpenTaskFromUrlProps = {
  tasksByStatus: KanbanTasksByStatus;
  /** The cards are loaded and belong to the business now picked. */
  isBoardReady: boolean;
  /** The number of the card shown in the panel or pop-up; null when none is. */
  openTicketLabel: string | null;
  onOpenTask: (task: KanbanTask) => void;
  onCloseTask: () => void;
  /** The address names a ticket that can't be shown on any board this person has. */
  onTicketUnavailable: (ticketLabel: string, reason: TicketUnavailableReason) => void;
};

/** A ticket named in the address that isn't on the board yet. */
export type PendingTicket = {
  label: string;
  isLookingUp: boolean;
  lookup: TicketLookup | null;
  /** The business switched to so the ticket can load. */
  switchedToBusinessId: string | null;
};
