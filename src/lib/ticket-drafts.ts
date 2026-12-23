import type { MountedTicketDraft } from "@/types/ticket-draft";

// Unsaved ticket text, kept in this browser per person, ticket and field. Storage can be full or
// blocked; every function then does nothing, so the forms still open and save.

const TICKET_DRAFT_KEY_PREFIX = "ffl-ticket-draft:";

const mountedTicketDrafts = new Set<MountedTicketDraft>();

export function getTicketDraftKey(userId: string, taskId: string, field: string): string {
  return `${TICKET_DRAFT_KEY_PREFIX}${userId}:${taskId}:${field}`;
}

export function readTicketDraft(draftKey: string): string | null {
  try {
    return window.localStorage.getItem(draftKey);
  } catch {
    return null;
  }
}

/** False when the browser refused to keep it. */
export function writeTicketDraft(draftKey: string, value: string): boolean {
  try {
    window.localStorage.setItem(draftKey, value);
    return true;
  } catch {
    return false;
  }
}

export function removeTicketDraft(draftKey: string): void {
  try {
    window.localStorage.removeItem(draftKey);
  } catch {
    // Blocked storage holds no drafts.
  }
}

function getListOfDraftKeys(keyPrefix: string): string[] {
  try {
    return Object.keys(window.localStorage).filter((storageKey) => storageKey.startsWith(keyPrefix));
  } catch {
    return [];
  }
}

export function getListOfTicketDraftFields(userId: string, taskId: string): string[] {
  const ticketPrefix = getTicketDraftKey(userId, taskId, "");
  return getListOfDraftKeys(ticketPrefix).map((draftKey) => draftKey.slice(ticketPrefix.length));
}

export function removeTicketDraftsForTask(userId: string, taskId: string): void {
  getListOfDraftKeys(getTicketDraftKey(userId, taskId, "")).forEach(removeTicketDraft);
}

/** For sign-out: a shared computer keeps nobody's drafts. */
export function removeAllTicketDrafts(): void {
  getListOfDraftKeys(TICKET_DRAFT_KEY_PREFIX).forEach(removeTicketDraft);
}

/** Returns the function that takes it off the list again. */
export function registerMountedTicketDraft(mountedDraft: MountedTicketDraft): () => void {
  mountedTicketDrafts.add(mountedDraft);
  return () => {
    mountedTicketDrafts.delete(mountedDraft);
  };
}

export function getListOfMountedTicketDrafts(taskId: string): MountedTicketDraft[] {
  return [...mountedTicketDrafts].filter((mountedDraft) => mountedDraft.taskId === taskId);
}
