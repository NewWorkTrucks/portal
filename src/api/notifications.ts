import { getSupabaseBrowserClient } from "@/lib/supabase/browser-client";
import type { KanbanStatus } from "@/types/kanban";
import type { KanbanNotificationRow, KanbanProposalNotificationRow } from "@/types/live/rows";
import type {
  CardNotification,
  PortalNotification,
  PortalNotificationsState,
  ProposalNotification,
} from "@/types/notification";

const NOTIFICATION_LIST_LIMIT = 30;

const NOTIFICATION_COLUMNS =
  "id, business_id, task_id, created_at, read_at, " +
  "activity:kanban_activity(note, from_status, to_status, actor:profiles(full_name)), task:kanban_tasks(title)";

// Links are named because proposals and people are connected in more than one way.
const PROPOSAL_NOTIFICATION_COLUMNS =
  "id, business_id, proposal_id, kind, created_at, read_at, " +
  "event:kanban_proposal_events!kanban_proposal_notifications_event_id_fkey(" +
  "note, actor:profiles!kanban_proposal_events_actor_id_fkey(full_name)), " +
  "proposal:kanban_proposals!kanban_proposal_notifications_proposal_id_fkey(" +
  "title, proposer:profiles!kanban_proposals_proposed_by_fkey(full_name), " +
  "task:kanban_tasks!kanban_proposals_task_id_fkey(id, archived_at))";

function toCardNotification(row: KanbanNotificationRow): CardNotification {
  return {
    kind: "card",
    id: row.id,
    businessId: row.business_id,
    taskId: row.task_id,
    taskTitle: row.task?.title ?? "a card",
    actorName: row.activity?.actor?.full_name ?? null,
    fromStatus: (row.activity?.from_status as KanbanStatus | null) ?? null,
    toStatus: (row.activity?.to_status as KanbanStatus | null) ?? null,
    note: row.activity?.note ?? "",
    createdAt: row.created_at,
    isRead: row.read_at !== null,
  };
}

function toProposalNotification(row: KanbanProposalNotificationRow): ProposalNotification {
  const isApprovalNeeded = row.kind === "approval-needed";
  const task = row.proposal?.task ?? null;
  return {
    kind: "proposal",
    reason: row.kind,
    id: row.id,
    businessId: row.business_id,
    proposalId: row.proposal_id,
    proposalTitle: row.proposal?.title ?? "a proposal",
    taskId: task && !task.archived_at ? task.id : null,
    // The step before may be another manager's approval, so name the proposer and leave its note out.
    actorName: (isApprovalNeeded ? row.proposal?.proposer?.full_name : row.event?.actor?.full_name) ?? null,
    note: isApprovalNeeded ? "" : (row.event?.note ?? ""),
    createdAt: row.created_at,
    isRead: row.read_at !== null,
  };
}

/** The signed-in person's latest notifications and unread count (live mode). RLS limits rows to their own. */
export async function listNotifications(): Promise<PortalNotificationsState> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    return { notifications: [], unreadCount: 0 };
  }

  const [cardResult, proposalResult, unreadCardResult, unreadProposalResult] = await Promise.all([
    supabase
      .from("kanban_notifications")
      .select(NOTIFICATION_COLUMNS)
      .order("created_at", { ascending: false })
      .limit(NOTIFICATION_LIST_LIMIT),
    supabase
      .from("kanban_proposal_notifications")
      .select(PROPOSAL_NOTIFICATION_COLUMNS)
      .order("created_at", { ascending: false })
      .limit(NOTIFICATION_LIST_LIMIT),
    supabase.from("kanban_notifications").select("id", { count: "exact", head: true }).is("read_at", null),
    supabase.from("kanban_proposal_notifications").select("id", { count: "exact", head: true }).is("read_at", null),
  ]);
  const failedResult = [cardResult, proposalResult, unreadCardResult, unreadProposalResult].find(
    (result) => result.error,
  );
  if (failedResult) {
    throw failedResult.error;
  }

  const notifications: PortalNotification[] = [
    ...(cardResult.data as unknown as KanbanNotificationRow[]).map(toCardNotification),
    ...(proposalResult.data as unknown as KanbanProposalNotificationRow[]).map(toProposalNotification),
  ];
  return {
    notifications: notifications
      .sort(
        (firstNotification, secondNotification) =>
          Date.parse(secondNotification.createdAt) - Date.parse(firstNotification.createdAt),
      )
      .slice(0, NOTIFICATION_LIST_LIMIT),
    unreadCount: (unreadCardResult.count ?? 0) + (unreadProposalResult.count ?? 0),
  };
}

/** Marks one notification read, or all of them when it's null (live mode). */
export async function markNotificationsRead(notification: PortalNotification | null): Promise<void> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    return;
  }
  const parameters = { p_notification_ids: notification ? [notification.id] : null };
  const results = await Promise.all([
    ...(notification?.kind !== "proposal" ? [supabase.rpc("kanban_mark_notifications_read", parameters)] : []),
    ...(notification?.kind !== "card" ? [supabase.rpc("kanban_mark_proposal_notifications_read", parameters)] : []),
  ]);
  const failedResult = results.find((result) => result.error);
  if (failedResult) {
    throw failedResult.error;
  }
}
