import { NOTIFICATION_SOUND_CATEGORIES } from "@/constants/notification-sounds";
import type { CardNotification, PortalNotification } from "@/types/notification";
import type {
  NotificationSoundCategory,
  NotificationSoundChoices,
  NotificationSoundName,
} from "@/types/notification-sounds";

function getCardSoundCategory(notification: CardNotification): NotificationSoundCategory {
  switch (notification.reason) {
    case "leadership-alert":
      return "urgent";
    case "review-request":
      return "review";
    case "assigned":
      return "assigned";
    case "extra-update":
      return "other";
    case "mention":
      // A decision on your card reaches you as a mention, so the move tells which one it was.
      // Staying in Needs Review is an approval with more approvers to go.
      if (notification.fromStatus !== "needs-review" || notification.toStatus === null) {
        return "mention";
      }
      return notification.toStatus === "done" || notification.toStatus === "needs-review" ? "approved" : "returned";
  }
}

export function getSoundCategory(notification: PortalNotification): NotificationSoundCategory {
  if (notification.kind === "card") {
    return getCardSoundCategory(notification);
  }
  if (notification.kind === "proposal") {
    switch (notification.reason) {
      case "approval-needed":
        return "review";
      case "changes-requested":
      case "declined":
        return "returned";
      case "added-to-board":
      case "added-without-approval":
        return "approved";
      case "edited":
        return "other";
    }
  }
  switch (notification.reminderKind) {
    case "overdue":
      return "urgent";
    case "meeting":
      return "meeting";
    case "due-tomorrow":
      return "due-tomorrow";
    case "daily-update":
      return "daily-update";
    case "revisit":
      return "other";
  }
}

/** The one sound for a batch: the most urgent kind that isn't set to None. */
export function pickSoundToPlay(
  notifications: PortalNotification[],
  choices: NotificationSoundChoices,
): NotificationSoundName | null {
  const arrivedCategories = new Set(notifications.map(getSoundCategory));
  for (const { category } of NOTIFICATION_SOUND_CATEGORIES) {
    const choice = choices[category];
    if (arrivedCategories.has(category) && choice !== "none") {
      return choice;
    }
  }
  return null;
}

export function findNewNotifications(
  notifications: PortalNotification[],
  seenIds: ReadonlySet<string>,
): PortalNotification[] {
  return notifications.filter((notification) => !notification.isRead && !seenIds.has(notification.id));
}
