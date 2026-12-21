import {
  Bell,
  BellOff,
  CircleCheck,
  CircleDot,
  CircleHelp,
  Droplet,
  Flag,
  MessageSquare,
  Timer,
  TriangleAlert,
  Undo2,
} from "lucide-react";
import type {
  NotificationSoundCategoryOption,
  NotificationSoundChoices,
  NotificationSoundOption,
} from "@/types/notification-sounds";

/** Most urgent first: when several notifications arrive together, the earliest row here is heard. */
export const NOTIFICATION_SOUND_CATEGORIES: NotificationSoundCategoryOption[] = [
  { category: "urgent", label: "Overdue and leadership alerts", description: "A card is overdue, stuck or can't start." },
  { category: "review", label: "Review and approval requests", description: "A card or proposal is waiting for you." },
  { category: "returned", label: "Returned or declined", description: "Your card or proposal is sent back." },
  { category: "mention", label: "Mentions", description: "Someone @mentions you or your group." },
  { category: "assigned", label: "Assigned to you", description: "A card is created for you or handed to you." },
  { category: "meeting", label: "Meetings", description: "A meeting is about to start." },
  { category: "due-tomorrow", label: "Due tomorrow", description: "A card is due the next workday." },
  { category: "approved", label: "Approved", description: "Your card or proposal is approved." },
  { category: "daily-update", label: "Daily update reminder", description: "A card still needs today's update." },
  { category: "other", label: "Other updates", description: "Extra updates, edited proposals and revisit dates." },
];

export const DEFAULT_NOTIFICATION_SOUND_CHOICES: NotificationSoundChoices = {
  urgent: "warning",
  review: "question",
  returned: "cancel",
  mention: "message",
  assigned: "notify",
  meeting: "checkpoint",
  "due-tomorrow": "timer-done",
  approved: "success",
  "daily-update": "pop",
  other: "plink",
};

/** The files are in public/sounds (CC0, from https://pixelfx.io/sfx/). */
export const NOTIFICATION_SOUND_OPTIONS: NotificationSoundOption[] = [
  { value: "notify", label: "Bell", Icon: Bell },
  { value: "message", label: "Message", Icon: MessageSquare },
  { value: "question", label: "Question", Icon: CircleHelp },
  { value: "success", label: "Success", Icon: CircleCheck },
  { value: "cancel", label: "Step back", Icon: Undo2 },
  { value: "plink", label: "Water drop", Icon: Droplet },
  { value: "timer-done", label: "Kitchen timer", Icon: Timer },
  { value: "warning", label: "Warning", Icon: TriangleAlert },
  { value: "checkpoint", label: "Mallet", Icon: Flag },
  { value: "pop", label: "Pop", Icon: CircleDot },
  { value: "none", label: "None", Icon: BellOff },
];
