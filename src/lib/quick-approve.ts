import type { KanbanAuditLogEntry } from "@/types/audit-log";
import type { KanbanTask } from "@/types/kanban";
import type { KanbanCompletionSummary } from "@/types/kanban-stages";
import type { WaitingCard } from "@/types/quick-approve";

/** The cards in review that are yours to decide, the longest waiting first. History is newest first. */
export function getCardsWaitingOnUser(
  tasksInReview: KanbanTask[],
  userName: string,
  auditLogEntries: readonly KanbanAuditLogEntry[],
): WaitingCard[] {
  return tasksInReview
    .filter((task) => task.reviewerName === userName || task.reviewStandInName === userName)
    .map((task) => ({
      task,
      waitingSince:
        auditLogEntries.find(
          (entry) =>
            entry.taskId === task.id && (entry.reviewMove === "submitted" || entry.reviewMove === "approved-step"),
        )?.occurredAt ?? null,
    }))
    .sort((first, second) => (first.waitingSince ?? "").localeCompare(second.waitingSince ?? ""));
}

/**
 * The closing summary of a quick approval. The database refuses a Done card without one, so it says
 * how it was closed; the owner's submission stays in the card's history.
 */
export function getQuickApprovalSummary(note: string): KanbanCompletionSummary {
  return { completedWork: "Approved after review.", outcome: note.trim() || "Approved." };
}
