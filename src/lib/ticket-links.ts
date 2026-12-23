"use client";

import { showErrorToast, showSuccessToast } from "@/lib/toast";

/** The board's address parameter for the ticket that is open, such as /kanban?ticket=NWT-12. */
export const TICKET_PARAM = "ticket";

/** The address people share for a ticket, such as portal.nwtos.com/t/NWT-12. */
export function getTicketLink(ticketLabel: string): string {
  return `${window.location.origin}/t/${encodeURIComponent(ticketLabel)}`;
}

async function copyText(text: string, copiedTitle: string, copiedDescription: string) {
  try {
    await navigator.clipboard.writeText(text);
    showSuccessToast(copiedTitle, { description: copiedDescription });
  } catch (copyError) {
    showErrorToast("Couldn't copy it", {
      description: `Copy this by hand: ${text}`,
      technicalDetails: copyError instanceof Error ? copyError.message : String(copyError),
    });
  }
}

/** Copies the ticket's link. If the browser won't copy, the link is shown so it can be copied by hand. */
export function copyTicketLink(ticketLabel: string): Promise<void> {
  return copyText(getTicketLink(ticketLabel), "Link copied", ticketLabel);
}

/** Copies the number, such as NWT-12. */
export function copyTicketNumber(ticketLabel: string): Promise<void> {
  return copyText(ticketLabel, "Number copied", ticketLabel);
}
