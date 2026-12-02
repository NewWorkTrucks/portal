import type { KanbanStatus } from "@/types/kanban";

type PortalNotificationBase = {
  id: string;
  businessId: string;
  /** Who caused it; null when their account was removed. */
  actorName: string | null;
  note: string;
  createdAt: string;
  isRead: boolean;
};

/** About a card (E3-3). */
export type CardNotification = PortalNotificationBase & {
  kind: "card";
  taskId: string;
  taskTitle: string;
  /** The stages the card moved between, when the notification is about a move. */
  fromStatus: KanbanStatus | null;
  toStatus: KanbanStatus | null;
};

/** Why someone hears about a proposal: it's their turn to approve, or something happened to their own. */
export type ProposalNotificationReason =
  | "approval-needed"
  | "changes-requested"
  | "edited"
  | "declined"
  | "added-to-board"
  /** Added to the board by someone below you, before your turn. */
  | "added-without-approval";

/** About a proposal (US-3.9). For "approval-needed", actorName is the person who proposed it. */
export type ProposalNotification = PortalNotificationBase & {
  kind: "proposal";
  reason: ProposalNotificationReason;
  proposalId: string;
  proposalTitle: string;
  /** The card it became, if this person can see it and it isn't archived. */
  taskId: string | null;
};

/** One in-app notification for the signed-in person. */
export type PortalNotification = CardNotification | ProposalNotification;

export type PortalNotificationsState = {
  /** Most recent first. */
  notifications: PortalNotification[];
  /** All unread notifications, including any older than the loaded list. */
  unreadCount: number;
};
