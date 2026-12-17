import type { KanbanStatus } from "@/types/kanban";

type PortalNotificationBase = {
  id: string;
  /** Null for a meeting reminder, which isn't tied to one business. */
  businessId: string | null;
  /** Who caused it; null when their account was removed. */
  actorName: string | null;
  note: string;
  createdAt: string;
  isRead: boolean;
};

/** Why someone heard about a card; mirrors kanban_notification_reason. */
export type CardNotificationReason = "mention" | "review-request" | "leadership-alert" | "assigned" | "extra-update";

/** About a card (E3-3). */
export type CardNotification = PortalNotificationBase & {
  kind: "card";
  businessId: string;
  reason: CardNotificationReason;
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
  businessId: string;
  reason: ProposalNotificationReason;
  proposalId: string;
  proposalTitle: string;
  /** The card it became, if this person can see it and it isn't archived. */
  taskId: string | null;
};

export type ReminderKind = "daily-update" | "revisit" | "due-tomorrow" | "overdue" | "meeting";

/** A scheduled reminder (portal_reminders): shown in the bell only, never in card history. */
export type ReminderNotification = PortalNotificationBase & {
  kind: "reminder";
  reminderKind: ReminderKind;
  /** The card or meeting title, or "3 cards" for a daily update reminder about several. */
  title: string;
  /** Plain sentence saying what to do, e.g. "Post today's update on “Q1 pricing” before 6:00 PM." */
  message: string;
  taskId: string | null;
  meetingId: string | null;
};

/** One in-app notification for the signed-in person. */
export type PortalNotification = CardNotification | ProposalNotification | ReminderNotification;

export type PortalNotificationsState = {
  /** Most recent first. */
  notifications: PortalNotification[];
  /** All unread notifications, including any older than the loaded list. */
  unreadCount: number;
};

export type MentionsCatchUpDialogProps = {
  open: boolean;
  onOpenChange: (isOpen: boolean) => void;
};
