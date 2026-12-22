import type { AccessLogEntry, AccessLogTicketLabels } from "@/types/access-log";

const UNKNOWN_SENTENCE = "Did something in the portal.";

const PAGE_NAMES: Record<string, string> = {
  "": "the home page",
  "access-log": "the Access log page",
  dashboard: "the Dashboard page",
  kanban: "the Kanban board",
  meetings: "the Meetings page",
  proposals: "the Proposals page",
  settings: "the Settings page",
  "sign-in": "the sign-in page",
  t: "a shared card link",
};

/** What a card sentence says, before and after the card's name. */
const CARD_PHRASES: Record<string, [string, string?]> = {
  "kanban/created": ["Created"],
  "kanban/edited": ["Changed the details of"],
  "kanban/renamed": ["Renamed"],
  "kanban/moved": ["Moved", "to another stage"],
  "kanban/owner-changed": ["Changed who is responsible for"],
  "kanban/archived": ["Archived"],
  "kanban/daily-update": ["Posted a daily update on"],
  "kanban/update": ["Posted an update on"],
  "kanban/comment": ["Wrote a comment on"],
  "kanban/attached": ["Added a file to"],
  "kanban/attachment-removed": ["Removed a file from"],
  "opened/card": ["Opened"],
  "opened/file": ["Opened a file on"],
  "downloaded/file": ["Downloaded a file from"],
};

const PROPOSAL_PHRASES: Record<string, [string, string?]> = {
  "proposals/proposed": ["Sent in"],
  "proposals/edited": ["Changed"],
  "proposals/changes-requested": ["Asked for changes to"],
  "proposals/approved": ["Approved"],
  "proposals/added-to-board": ["Added", "to the board"],
  "proposals/added-early": ["Added", "to the board before everyone had approved it"],
  "proposals/declined": ["Declined"],
  "proposals/withdrawn": ["Withdrew"],
  "proposals/approvers-changed": ["Changed who approves"],
  "opened/proposal": ["Opened"],
};

const OTHER_SENTENCES: Record<string, string> = {
  "settings/review-approvers-changed": "Changed who approves cards.",
  "auth/signed-in": "Signed in to the portal.",
  "auth/signed-out": "Signed out of the portal.",
  "exported/access-log": "Downloaded the access log.",
  "meetings/added": "Set up a meeting.",
  "meetings/changed": "Changed a meeting.",
  "meetings/canceled": "Canceled a meeting.",
  "meetings/date-skipped": "Skipped one date of a repeating meeting.",
  "meetings/attended": "Marked that they attended a meeting.",
  "mention-groups/added": "Created a mention group.",
  "mention-groups/changed": "Changed a mention group.",
  "mention-groups/removed": "Deleted a mention group.",
  "mention-groups/member-added": "Added someone to a mention group.",
  "mention-groups/member-changed": "Changed someone in a mention group.",
  "mention-groups/member-removed": "Removed someone from a mention group.",
  "mention-rules/added": "Added a mention rule.",
  "mention-rules/changed": "Changed a mention rule.",
  "mention-rules/removed": "Removed a mention rule.",
  "team/membership-added": "Added someone to a business.",
  "team/membership-changed": "Changed someone's role in a business.",
  "team/membership-removed": "Removed someone from a business.",
  "profile/changed": "Changed a profile.",
  "profile/photo-changed": "Changed a profile photo.",
  "settings/google-chat-added": "Changed the Google Chat settings.",
  "settings/google-chat-changed": "Changed the Google Chat settings.",
  "settings/google-chat-removed": "Changed the Google Chat settings.",
  "settings/notifications-changed": "Changed notification settings.",
  "daily-tasks/day-off-set": "Marked a day off.",
  "daily-tasks/day-off-removed": "Removed a day off.",
  "board/saved-view-added": "Saved a board view.",
  "board/saved-view-changed": "Changed a saved board view.",
  "board/saved-view-removed": "Deleted a saved board view.",
  "board/template-added": "Created a card template.",
  "board/template-changed": "Changed a card template.",
  "board/template-removed": "Deleted a card template.",
};

function getPageName(path: string): string {
  if (path.startsWith("/kanban/audit-log")) {
    return "the board's activity history";
  }
  const firstSegment = path.split(/[?#]/)[0].split("/")[1] ?? "";
  return PAGE_NAMES[firstSegment] ?? "a page in the portal";
}

function buildItemSentence(
  [beforeName, afterName]: [string, string?],
  itemKind: "card" | "proposal",
  itemId: unknown,
  ticketLabels: AccessLogTicketLabels,
): string {
  const ticketLabel = typeof itemId === "string" ? ticketLabels[itemId] : undefined;
  const itemName = ticketLabel ? `${itemKind} ${ticketLabel}` : `a ${itemKind}`;
  return `${[beforeName, itemName, afterName].filter(Boolean).join(" ")}.`;
}

/**
 * One log entry in everyday words, such as "Opened card NWT-12." A card or proposal whose ticket
 * number isn't in ticketLabels (the viewer may not see it) reads "a card" or "a proposal".
 */
export function describeAccessLogEntry(entry: AccessLogEntry, ticketLabels: AccessLogTicketLabels): string {
  if (entry.source === "page") {
    const pageName = getPageName(entry.path);
    return entry.outcome === "blocked-phone"
      ? `Tried to open ${pageName} on a phone and was blocked.`
      : `Visited ${pageName}.`;
  }
  const { task_id: taskId, proposal_id: proposalId, feature, is_enabled: isEnabled } = entry.details;
  if (entry.path in CARD_PHRASES) {
    return buildItemSentence(CARD_PHRASES[entry.path], "card", taskId, ticketLabels);
  }
  if (entry.path in PROPOSAL_PHRASES) {
    return buildItemSentence(PROPOSAL_PHRASES[entry.path], "proposal", proposalId, ticketLabels);
  }
  if (entry.path === "settings/feature-changed" && typeof feature === "string" && typeof isEnabled === "boolean") {
    const featureName = feature.replace(/[-_]/g, " ");
    return `Turned the ${featureName.charAt(0).toUpperCase()}${featureName.slice(1)} feature ${isEnabled ? "on" : "off"}.`;
  }
  if (entry.path === "settings/2fa-reset" && typeof entry.details.target_name === "string") {
    return `Reset two-factor sign-in for ${entry.details.target_name}.`;
  }
  return OTHER_SENTENCES[entry.path] ?? UNKNOWN_SENTENCE;
}

/** The card and proposal ids that sentences for these entries would name. */
export function getAccessLogItemIds(entries: AccessLogEntry[]): { taskIds: string[]; proposalIds: string[] } {
  const taskIds = new Set<string>();
  const proposalIds = new Set<string>();
  for (const entry of entries) {
    const { task_id: taskId, proposal_id: proposalId } = entry.details;
    if (entry.path in CARD_PHRASES && typeof taskId === "string") {
      taskIds.add(taskId);
    } else if (entry.path in PROPOSAL_PHRASES && typeof proposalId === "string") {
      proposalIds.add(proposalId);
    }
  }
  return { taskIds: [...taskIds], proposalIds: [...proposalIds] };
}
