import type { AccessLogSource } from "@/types/access-log";

export const ACCESS_LOG_SOURCE_LABELS: Record<AccessLogSource, string> = {
  page: "Page",
  "card-write": "Card change",
  "proposal-write": "Proposal change",
};
