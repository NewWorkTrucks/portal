import { getTaskReviewerName, hasExtraApprovers } from "@/lib/kanban-permissions";
import type { KanbanTask } from "@/types/kanban";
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

/** The card's chain as it stands. A card in review also shows a reviewer who isn't in the chain. */
export function getApprovalSteps(task: KanbanTask): ApprovalStep[] {
  const stepNames = [...(task.reviewStepNames ?? [])];
  const isInReview = task.status === "needs-review";
  const approvedNames = isInReview ? (task.reviewApprovedNames ?? []) : [];
  if (isInReview && task.reviewerName && !stepNames.includes(task.reviewerName)) {
    stepNames.unshift(task.reviewerName);
  }
  return stepNames.map((name) => ({
    key: name,
    name,
    state: approvedNames.includes(name) ? "approved" : isInReview && name === task.reviewerName ? "current" : "later",
  }));
}
