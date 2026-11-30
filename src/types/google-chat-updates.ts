/** The messages the portal posts to a business's Google Chat space. Matches google_chat_update_flags. */
export type GoogleChatUpdateKind = "stuck" | "cant-start" | "deferred" | "missed-update-summary" | "daily-digest";

/** Whether each update is on for one business. */
export type GoogleChatUpdateFlags = Record<GoogleChatUpdateKind, boolean>;

export type GoogleChatUpdateOption = {
  updateKind: GoogleChatUpdateKind;
  label: string;
  description: string;
};
