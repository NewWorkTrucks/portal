import type { GoogleChatUpdateFlags, GoogleChatUpdateOption } from "@/types/google-chat-updates";

/** An update with no saved flag is on. */
export const DEFAULT_GOOGLE_CHAT_UPDATE_FLAGS: GoogleChatUpdateFlags = {
  stuck: true,
  "cant-start": true,
  deferred: true,
  "missed-update-summary": true,
  "daily-digest": true,
};

export const GOOGLE_CHAT_UPDATE_OPTIONS: GoogleChatUpdateOption[] = [
  { updateKind: "stuck", label: "Card is stuck", description: "Posts when a card moves to Stuck." },
  {
    updateKind: "cant-start",
    label: "Card can't start",
    description: "Posts when a card moves from Not Started to Deferred.",
  },
  {
    updateKind: "deferred",
    label: "Card deferred",
    description: "Posts when a card moves to Deferred from any other stage.",
  },
  {
    updateKind: "missed-update-summary",
    label: "6 PM summary",
    description: "Lists Working on It cards that missed today's update. Weekdays, US Central.",
  },
  {
    updateKind: "daily-digest",
    label: "Morning digest",
    description: "Lists stuck, missed and overdue cards. Weekdays at 7:50 AM, US Central.",
  },
];
