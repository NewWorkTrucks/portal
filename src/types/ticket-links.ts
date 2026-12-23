import type { TicketLookup } from "@/api/tickets";
import type { KanbanTask, KanbanTasksByStatus } from "@/types/kanban";

export type KanbanOpenTaskFromUrlProps = {
  tasksByStatus: KanbanTasksByStatus;
  /** The cards are loaded and belong to the business now picked. */
  isBoardReady: boolean;
  /** The number of the card shown in the panel or pop-up; null when none is. */
  openTicketLabel: string | null;
  onOpenTask: (task: KanbanTask) => void;
  onCloseTask: () => void;
  /** The address names a ticket that can't be shown on any board this person has. */
  onTicketUnavailable: (ticketLabel: string) => void;
};

/** A ticket named in the address that isn't on the board yet. */
export type PendingTicket = {
  label: string;
  isLookingUp: boolean;
  lookup: TicketLookup | null;
  /** The business switched to so the ticket can load. */
  switchedToBusinessId: string | null;
};
