import type { TicketUnavailableReason } from "@/types/ticket-links";

/**
 * What a person reads when a ticket link can't be opened, on the board and on /t/. The board shows
 * "unavailable" as a toast, as it did before the other two messages.
 */
export const TICKET_UNAVAILABLE_MESSAGES: Record<TicketUnavailableReason, { title: string; description: string }> = {
  missing: {
    title: "This ticket doesn\u2019t exist",
    description: "Check the number in the link. If it looks right, ask the person who shared it for a new link.",
  },
  "no-access": {
    title: "You don\u2019t have access to this ticket",
    description: "It belongs to a business you aren\u2019t in. Ask an admin to add you, then open the link again.",
  },
  unavailable: {
    title: "This ticket isn\u2019t available to you.",
    description: "It may have been removed, or you may not have access to it. Ask the person who shared it.",
  },
};
