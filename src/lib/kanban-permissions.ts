import { KANBAN_ROLE_DEFINITIONS } from "@/constants/kanban-role-capabilities";
import { getColumnTitle } from "@/lib/kanban";
import type { KanbanStatus, KanbanTask } from "@/types/kanban";
import type { KanbanTaskPermissions } from "@/types/roles";
import type { TeamMember } from "@/types/team";

function isTaskOwner(user: TeamMember, task: KanbanTask): boolean {
  return task.ownerName === user.name;
}

function isOwnerInReportingLine(user: TeamMember, task: KanbanTask, everyone: TeamMember[]): boolean {
  const owner = everyone.find((teamMember) => teamMember.name === task.ownerName);
  return owner ? isInReportingLine(user, owner, everyone) : false;
}

/**
 * Who reviews `task` when it's submitted (US-4.2): whoever assigned it, unless they gave it to
 * themselves, then the person the owner reports to. Null at the top of the chain, where nobody is
 * above the owner and they close the card themselves. Mirrors kanban_private.task_reviewer.
 */
export function getTaskReviewerName(task: KanbanTask, teamMembers: TeamMember[]): string | null {
  const businessMembers = teamMembers.filter((teamMember) => teamMember.businessIds.includes(task.businessId));
  if (task.assignedByName && task.assignedByName !== task.ownerName) {
    const assigner = businessMembers.find((teamMember) => teamMember.name === task.assignedByName);
    if (assigner) {
      return assigner.name;
    }
  }
  const owner = teamMembers.find((teamMember) => teamMember.name === task.ownerName);
  const ownerManager = businessMembers.find((teamMember) => teamMember.id === owner?.reportsToId);
  return ownerManager?.name ?? null;
}

/**
 * Whether `task` is part of `user`'s own work (G13, US-3.6): they own it, gave it out or review it,
 * it is the parent of a subtask they own, or they were @mentioned on it. Mirrors
 * kanban_private.can_see_task. Used for the "My cards" filter; everyone can see every card in their business.
 */
export function isTaskPartOfUsersWork(
  task: KanbanTask,
  user: TeamMember,
  allTasks: readonly KanbanTask[],
  mentionedTaskIds: ReadonlySet<string>,
  teamMembers: TeamMember[],
): boolean {
  return (
    task.ownerName === user.name ||
    task.assignedByName === user.name ||
    task.reviewerName === user.name ||
    getTaskReviewerName(task, teamMembers) === user.name ||
    allTasks.some((otherTask) => otherTask.parentTaskId === task.id && otherTask.ownerName === user.name) ||
    mentionedTaskIds.has(task.id)
  );
}

/**
 * Whether `person` is `manager` or anyone below them in the reporting chain (G6, US-3.5).
 * Mirrors kanban_private.is_in_reporting_line. `everyone` is used to walk up the chain.
 */
export function isInReportingLine(manager: TeamMember, person: TeamMember, everyone: TeamMember[]): boolean {
  const visitedIds = new Set<string>();
  let currentPerson: TeamMember | undefined = person;
  while (currentPerson && !visitedIds.has(currentPerson.id)) {
    if (currentPerson.id === manager.id) {
      return true;
    }
    visitedIds.add(currentPerson.id);
    const managerId: string | undefined = currentPerson.reportsToId;
    currentPerson = everyone.find((teamMember) => teamMember.id === managerId);
  }
  return false;
}

/**
 * Whose Daily Tasks history `user` may open, themselves first (US-1.2): admins see everyone in a
 * shared business, department heads see their reporting line. Mirrors
 * kanban_private.can_view_daily_tasks_of.
 */
export function getDailyTaskHistoryPeople(user: TeamMember, everyone: TeamMember[]): TeamMember[] {
  const otherPeople = everyone.filter(
    (person) =>
      person.id !== user.id &&
      person.businessIds.some((businessId) => user.businessIds.includes(businessId)) &&
      (user.role === "admin" || (user.role === "department_head" && isInReportingLine(user, person, everyone))),
  );
  return [user, ...otherPeople.sort((firstPerson, secondPerson) => firstPerson.name.localeCompare(secondPerson.name))];
}

/** Who `user` may give a card to: themselves and the people who report to them (G6, US-3.5). */
export function getAssignableTeamMembers(
  user: TeamMember,
  candidates: TeamMember[],
  everyone: TeamMember[],
): TeamMember[] {
  return candidates.filter((candidate) => isInReportingLine(user, candidate, everyone));
}

export function getKanbanTaskPermissions(
  user: TeamMember,
  task: KanbanTask,
  everyone: TeamMember[],
): KanbanTaskPermissions {
  const capabilities = KANBAN_ROLE_DEFINITIONS[user.role].capabilities;
  const isOwner = isTaskOwner(user, task);
  // US-3.4: only department heads and admins edit cards; members work on the ones they're given.
  const canEdit = capabilities.canEditAnyTask;
  // The card's reviewer, its assigner, approves or returns it (US-4.7). So can any department head or
  // admin (changed 2026-12-03).
  const canReview =
    task.status === "needs-review" && (task.reviewerName === user.name || capabilities.canMoveAnyTask);

  return {
    canEdit,
    canRename: canEdit,
    // G6: only cards held by you or people who report to you can be handed on.
    canChangeOwner:
      capabilities.canReassignAnyTask && isOwnerInReportingLine(user, task, everyone),
    canArchive: capabilities.canArchiveTasks,
    canMove: isOwner || capabilities.canMoveAnyTask || canReview,
    canPostDailyUpdate: task.status === "working-on-it" && (isOwner || canEdit),
    canReview,
    // Department heads and admins finish their own cards without a review.
    canCloseOwnCard: isOwner && capabilities.canMoveAnyTask,
    canManageAttachments: isOwner || canEdit,
    // Updates don't change the card, so anyone who can see it may post one; the business
    // check in the board provider keeps it to the card's own business.
    canAddUpdate: true,
  };
}

/** Why `user` may not move `task` to `newStatus`, or null when the move is allowed. */
export function getTaskMoveDeniedReason(
  user: TeamMember,
  task: KanbanTask,
  newStatus: KanbanStatus,
  teamMembers: TeamMember[],
): string | null {
  const taskPermissions = getKanbanTaskPermissions(user, task, teamMembers);

  if (!taskPermissions.canMove) {
    return "You can only move your own cards.";
  }
  if (newStatus === "done" && taskPermissions.canCloseOwnCard) {
    return null;
  }
  // US-4.8: a card in review is only approved or returned.
  if (task.status === "needs-review") {
    if (!taskPermissions.canReview) {
      return "Only the reviewer, a department head or an admin can approve or return a card in Needs Review.";
    }
    return newStatus === "done" || newStatus === "working-on-it"
      ? null
      : `A card in ${getColumnTitle("needs-review")} is either approved (${getColumnTitle("done")}) or returned (${getColumnTitle("working-on-it")}).`;
  }
  if (newStatus === "needs-review" && task.status !== "working-on-it") {
    return `Only a card in ${getColumnTitle("working-on-it")} can be submitted for review.`;
  }
  if (newStatus === "done" && !taskPermissions.canReview) {
    // Top of the chain, on a card they gave themselves: nobody else can review it.
    if (isTaskOwner(user, task) && getTaskReviewerName(task, teamMembers) === null) {
      return null;
    }
    if (isTaskOwner(user, task)) {
      return `You can't mark your own work Done. Submit it through ${getColumnTitle("needs-review")}.`;
    }
    return `Submit this card through ${getColumnTitle("needs-review")} first. Then its reviewer, a department head or an admin can approve it.`;
  }

  return null;
}

export class KanbanPermissionError extends Error {}

/** Throws when an operation is not allowed. The board provider calls this before every change. */
export function assertKanbanPermission(isAllowed: boolean, deniedMessage: string): void {
  if (!isAllowed) {
    throw new KanbanPermissionError(deniedMessage);
  }
}
