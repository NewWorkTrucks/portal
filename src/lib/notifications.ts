import { PROPOSAL_PARAM } from "@/constants/proposals";
import { getTaskBoardHref } from "@/lib/dashboard";
import { getColumnTitle } from "@/lib/kanban";
import type { CardNotification, PortalNotification, ProposalNotification } from "@/types/notification";

const MEETINGS_HREF = "/meetings";
const BOARD_HREF = "/kanban";

function describeCardNotification(notification: CardNotification, actorName: string): string {
  const taskTitle = `“${notification.taskTitle}”`;

  if (notification.reason === "assigned") {
    return `${actorName} assigned you ${taskTitle}`;
  }
  if (notification.reason === "extra-update" && notification.toStatus) {
    return `${actorName} moved ${taskTitle}, a card you gave out, to ${getColumnTitle(notification.toStatus)}`;
  }

  // One step of a longer approval chain: the next approver is asked, everyone else hears it happened.
  if (notification.fromStatus === "needs-review" && notification.toStatus === "needs-review") {
    return notification.reason === "review-request"
      ? `${actorName} asked you to review ${taskTitle}`
      : `${actorName} approved a step on ${taskTitle}`;
  }

  // A review being decided: the owner hears, and the assigned reviewer when someone else decided.
  if (notification.fromStatus === "needs-review") {
    if (notification.toStatus === "done") {
      return `${actorName} approved ${taskTitle}`;
    }
    if (notification.toStatus === "working-on-it") {
      return `${actorName} returned ${taskTitle}`;
    }
  }

  switch (notification.toStatus) {
    case "needs-review":
      return `${actorName} asked you to review ${taskTitle}`;
    case "stuck":
    case "deferred":
      return `${actorName} moved ${taskTitle} to ${getColumnTitle(notification.toStatus)}`;
    default:
      return `${actorName} mentioned you on ${taskTitle}`;
  }
}

function describeProposalNotification(notification: ProposalNotification, actorName: string): string {
  const proposalTitle = `“${notification.proposalTitle}”`;

  switch (notification.reason) {
    case "approval-needed":
      return `${actorName} needs your approval for ${proposalTitle}`;
    case "changes-requested":
      return `${actorName} asked for changes to ${proposalTitle}`;
    case "edited":
      return `${actorName} edited your proposal ${proposalTitle}`;
    case "declined":
      return `${actorName} declined ${proposalTitle}`;
    case "added-to-board":
      return `${actorName} added ${proposalTitle} to the board`;
    case "added-without-approval":
      return `${actorName} added ${proposalTitle} to the board without your approval`;
  }
}

/** One line saying what happened, e.g. "Sam asked you to review “Weekly report”". */
export function describeNotification(notification: PortalNotification): string {
  if (notification.kind === "reminder") {
    return notification.message;
  }
  const actorName = notification.actorName ?? "Someone";
  return notification.kind === "card"
    ? describeCardNotification(notification, actorName)
    : describeProposalNotification(notification, actorName);
}

/**
 * The card, proposal or meeting it's about. A proposal on the board opens its card, if this person can see it.
 * A daily update reminder about several cards opens the board.
 */
export function getNotificationHref(notification: PortalNotification): string {
  if (notification.kind === "reminder") {
    if (notification.taskId) {
      return getTaskBoardHref(notification.taskId);
    }
    return notification.meetingId ? MEETINGS_HREF : BOARD_HREF;
  }
  if (notification.kind === "card") {
    return getTaskBoardHref(notification.taskId);
  }
  const isOnBoard = notification.reason === "added-to-board" || notification.reason === "added-without-approval";
  if (isOnBoard && notification.taskId) {
    return getTaskBoardHref(notification.taskId);
  }
  return `/proposals?${PROPOSAL_PARAM}=${encodeURIComponent(notification.proposalId)}`;
}
