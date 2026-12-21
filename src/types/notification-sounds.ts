import type { LucideIcon } from "lucide-react";

export type NotificationSoundName =
  | "notify"
  | "message"
  | "question"
  | "success"
  | "cancel"
  | "plink"
  | "timer-done"
  | "warning"
  | "checkpoint"
  | "pop";

export type NotificationSoundChoice = NotificationSoundName | "none";

/** The kinds of notification that can each have their own sound. */
export type NotificationSoundCategory =
  | "urgent"
  | "review"
  | "returned"
  | "mention"
  | "assigned"
  | "meeting"
  | "due-tomorrow"
  | "approved"
  | "daily-update"
  | "other";

export type NotificationSoundChoices = Record<NotificationSoundCategory, NotificationSoundChoice>;

export type NotificationSoundPreferences = {
  isOn: boolean;
  choices: NotificationSoundChoices;
};

export type NotificationSoundCategoryOption = {
  category: NotificationSoundCategory;
  label: string;
  description: string;
};

export type NotificationSoundOption = {
  value: NotificationSoundChoice;
  label: string;
  Icon: LucideIcon;
};
