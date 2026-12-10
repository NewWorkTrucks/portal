import type { NotificationPreferences } from "@/types/notification-preferences";

export const DEFAULT_NOTIFICATION_PREFERENCES: NotificationPreferences = {
  isMentionOn: true,
  isReviewRequestOn: true,
  isLeadershipAlertOn: true,
  isProposalOn: true,
  isWeeklyReportOn: true,
  isDailyReportOn: true,
};

export const NOTIFICATION_PREFERENCE_OPTIONS: {
  preferenceName: keyof NotificationPreferences;
  label: string;
  description: string;
}[] = [
  {
    preferenceName: "isMentionOn",
    label: "Mentions",
    description: "Someone @mentions you or a group you're in.",
  },
  {
    preferenceName: "isReviewRequestOn",
    label: "Review requests",
    description: "Someone picks you to review their card.",
  },
  {
    preferenceName: "isLeadershipAlertOn",
    label: "Leadership alerts",
    description: "A card moves to Stuck or can't start. Only sent to the Leadership group.",
  },
  {
    preferenceName: "isProposalOn",
    label: "Proposals",
    description:
      "One needs your approval, or yours is sent back, edited, declined or added to the board, or one is added without your approval. Bell only, no email.",
  },
  {
    preferenceName: "isDailyReportOn",
    label: "Daily report",
    description: "Your day at a glance, Monday to Thursday at 6:30 PM. Email only, and only when the business has daily reports on.",
  },
  {
    preferenceName: "isWeeklyReportOn",
    label: "Weekly reports",
    description: "Friday: what you finished. Monday: your priorities. Email only, and only when the business has weekly reports on.",
  },
];
