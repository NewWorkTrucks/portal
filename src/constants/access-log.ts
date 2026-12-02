import type { AccessLogSource, AccessLogType, ActivityEvent } from "@/types/access-log";

export const ACCESS_LOG_SOURCE_LABELS: Record<AccessLogSource, string> = {
  page: "Page",
  "card-write": "Card change",
  "proposal-write": "Proposal change",
  change: "Change",
  opened: "Opened",
  "sign-in": "Sign-in",
};

export const ACCESS_LOG_SOURCE_TYPES: Record<AccessLogSource, AccessLogType> = {
  page: "pages",
  "card-write": "changes",
  "proposal-write": "changes",
  change: "changes",
  opened: "opened",
  "sign-in": "sign-ins",
};

export const ACCESS_LOG_TYPE_OPTIONS: { value: AccessLogType; label: string }[] = [
  { value: "pages", label: "Pages" },
  { value: "changes", label: "Changes" },
  { value: "opened", label: "Opened" },
  { value: "sign-ins", label: "Sign-ins" },
];

/** How each reported activity appears in the log, matching access_log_record_event. */
export const ACTIVITY_EVENT_ENTRIES: Record<ActivityEvent, { source: AccessLogSource; path: string; itemKey?: string }> = {
  "sign-in": { source: "sign-in", path: "auth/signed-in" },
  "sign-out": { source: "sign-in", path: "auth/signed-out" },
  "open-card": { source: "opened", path: "opened/card", itemKey: "task_id" },
  "open-proposal": { source: "opened", path: "opened/proposal", itemKey: "proposal_id" },
  "open-file": { source: "opened", path: "opened/file", itemKey: "attachment_id" },
  "download-file": { source: "opened", path: "downloaded/file", itemKey: "attachment_id" },
  "export-access-log": { source: "opened", path: "exported/access-log" },
};

export const ACCESS_LOG_SESSIONS_PER_PAGE = 100;
export const ACCESS_LOG_ENTRIES_PER_SESSION_STEP = 50;
/** The most entries one request returns; the CSV export asks again until it has them all. */
export const ACCESS_LOG_EXPORT_BATCH_SIZE = 1000;
export const ACCESS_LOG_SESSION_GAP_MINUTES = 30;
