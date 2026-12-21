import { getTaskReviewerName, hasExtraApprovers } from "@/lib/kanban-permissions";
import type { KanbanAuditLogEntry } from "@/types/audit-log";
import type { KanbanStatus, KanbanTask } from "@/types/kanban";
import type { ApprovalStep } from "@/types/kanban-review";
import type { TeamMember } from "@/types/team";

/**
 * Who approves `task`, in order: the usual reviewer, then the card's own extra approvers, else the
 * business default. No owner, repeats or people outside the business. Mirrors kanban_private.review_steps.
 */
export function getReviewStepNames(
  task: KanbanTask,
  teamMembers: TeamMember[],
  defaultApproverNames: readonly string[],
): string[] {
  const businessMemberNames = new Set(
    teamMembers.filter((teamMember) => teamMember.businessIds.includes(task.businessId)).map((teamMember) => teamMember.name),
  );
  const candidateNames = [getTaskReviewerName(task, teamMembers), ...(task.reviewApproverNames ?? defaultApproverNames)];
  const stepNames = candidateNames.filter(
    (name): name is string => name !== null && name !== task.ownerName && businessMemberNames.has(name),
  );
  return [...new Set(stepNames)];
}

/** Who the card goes to after the current step, or null when this approval finishes it. */
export function getNextApproverName(task: KanbanTask, teamMembers: TeamMember[]): string | null {
  if (task.status !== "needs-review" || !hasExtraApprovers(task, teamMembers)) {
    return null;
  }
  const approvedNames = task.reviewApprovedNames ?? [];
  return (
    (task.reviewStepNames ?? []).find((name) => name !== task.reviewerName && !approvedNames.includes(name)) ?? null
  );
}

/** The approve button and menu label: it names the next approver when this isn't the last step. */
export function getApproveLabel(task: KanbanTask, teamMembers: TeamMember[]): string {
  const nextApproverName = getNextApproverName(task, teamMembers);
  return nextApproverName ? `Approve and send to ${nextApproverName}` : "Approve";
}

/** What a move from one stage to another means for the review, if anything. */
export function getReviewMove(
  fromStatus: KanbanStatus | null,
  toStatus: KanbanStatus | null,
): KanbanAuditLogEntry["reviewMove"] {
  if (toStatus === "needs-review") {
    return fromStatus === "needs-review" ? "approved-step" : "submitted";
  }
  if (fromStatus !== "needs-review") {
    return undefined;
  }
  return toStatus === "done" ? "approved" : "returned";
}

/** The entries of the latest review round. */
function getLatestRoundEntries(taskEntries: readonly KanbanAuditLogEntry[]): readonly KanbanAuditLogEntry[] {
  // Newest first, as the board keeps its history.
  const submittedIndex = taskEntries.findIndex((entry) => entry.reviewMove === "submitted");
  return submittedIndex === -1 ? taskEntries : taskEntries.slice(0, submittedIndex);
}

function getApprovedNames(roundEntries: readonly KanbanAuditLogEntry[]): string[] {
  const approverNames = roundEntries
    .filter((entry) => entry.reviewMove === "approved" || entry.reviewMove === "approved-step")
    .map((entry) => entry.approvedForName ?? entry.actorName)
    .reverse();
  return [...new Set(approverNames)];
}

/** Who approved the round that finished the card. Empty when it was closed without a review. */
function getFinishedRoundNames(taskEntries: readonly KanbanAuditLogEntry[]): string[] {
  const roundEntries = getLatestRoundEntries(taskEntries);
  return roundEntries.some((entry) => entry.reviewMove === "approved") ? getApprovedNames(roundEntries) : [];
}

/**
 * The card's chain as it stands. A card in review also shows a reviewer who isn't in the chain, and
 * a Done card shows who approved it, from its history.
 */
export function getApprovalSteps(task: KanbanTask, taskEntries: readonly KanbanAuditLogEntry[] = []): ApprovalStep[] {
  if (task.status === "done") {
    return getFinishedRoundNames(taskEntries).map((name) => ({ key: name, name, state: "approved" }));
  }
  const stepNames = [...(task.reviewStepNames ?? [])];
  const isInReview = task.status === "needs-review";
  // A returned card keeps its revision notes until it is submitted again.
  const isReturned = !isInReview && Boolean(task.revisionNotes);
  const approvedNames = isInReview
    ? (task.reviewApprovedNames ?? [])
    : isReturned
      ? getApprovedNames(getLatestRoundEntries(taskEntries))
      : [];
  const returnedName = isReturned ? stepNames.find((name) => !approvedNames.includes(name)) : undefined;
  if (isInReview && task.reviewerName && !stepNames.includes(task.reviewerName)) {
    stepNames.unshift(task.reviewerName);
  }
  return stepNames.map((name) => ({
    key: name,
    name,
    state: approvedNames.includes(name)
      ? "approved"
      : name === returnedName
        ? "returned"
        : isInReview && name === task.reviewerName
          ? "current"
          : "later",
  }));
}
