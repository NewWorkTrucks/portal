import type { GoogleChatUpdateKind } from "@/types/google-chat-updates";
import type { KanbanTaskPriority, KanbanTurnaroundUnit } from "@/types/kanban";
import type { KanbanRecurrenceRule } from "@/types/kanban-recurrence";
import type { MeetingAudience } from "@/types/meeting";
import type { ProposalNotificationReason } from "@/types/notification";
import type { PermissionKey } from "@/types/permissions";
import type { PortalFeature } from "@/types/portal-features";
import type { ProposalEventAction, ProposalEventDetails, ProposalStatus } from "@/types/proposal";
import type { PortalRole } from "@/types/roles";

// Row shapes returned by Supabase (snake_case, as stored). Mapped to app types in src/lib/live.

export type ProfileRow = {
  id: string;
  full_name: string;
  mention_handle: string;
  username: string | null;
  job_title: string;
  email: string | null;
  avatar_path: string | null;
  reports_to: string | null;
};

export type BusinessRow = {
  id: string;
  slug: string;
  name: string;
  short_name: string;
};

export type BusinessMembershipRow = {
  business_id: string;
  user_id: string;
  role: PortalRole;
};

export type PermissionGrantRow = {
  business_id: string;
  user_id: string;
  permission: PermissionKey;
};

export type PortalFeatureFlagRow = {
  business_id: string;
  feature: PortalFeature;
};

export type MeetingRow = {
  id: string;
  organizer_id: string;
  title: string;
  starts_at: string;
  ends_at: string;
  guest_ids: string[];
  audience: MeetingAudience;
  audience_business_id: string | null;
  join_url: string | null;
  event_url: string | null;
  recurrence: KanbanRecurrenceRule | null;
  skipped_dates: string[];
  google_event_id: string | null;
  external_guest_emails: string[];
};

export type MeetingAttendanceRow = {
  meeting_id: string;
  user_id: string;
  meeting_date: string;
};

/** One person on a card's helper list (kanban_task_helpers). */
export type KanbanTaskHelperRow = {
  task_id: string;
  user_id: string;
};

export type KanbanTaskRow = {
  id: string;
  business_id: string;
  ticket_label: string;
  title: string;
  description: string;
  status: string;
  owner_id: string;
  assigned_by: string | null;
  /** Both missing until the approver chain migration is applied. */
  review_approver_ids?: string[] | null;
  review_approved_ids?: string[];
  parent_task_id: string | null;
  priority: string;
  due_date: string | null;
  estimated_turnaround_amount: number | null;
  estimated_turnaround_unit: string | null;
  latest_note: string;
  position: number;
  deferral_count: number;
  last_daily_update_at: string | null;
  daily_update_missed_on: string | null;
  reviewer_id: string | null;
  helper_operations: string[];
  revision_notes: string | null;
  waiting_on_what: string | null;
  waiting_on_who: string | null;
  contacted_date: string | null;
  follow_up_date: string | null;
  blocker: string | null;
  blocker_attempts: string | null;
  help_needed: string | null;
  revisit_date: string | null;
  completed_work: string | null;
  outcome: string | null;
  archived_at: string | null;
  recurrence: KanbanRecurrenceRule | null;
  /** HH:MM:SS, US Central. */
  recurrence_time: string | null;
  next_occurrence_at: string | null;
};

export type KanbanAttachmentRow = {
  id: string;
  task_id: string;
  file_name: string;
  size_bytes: number;
  mime_type: string;
  storage_path: string;
  uploaded_by: string | null;
  uploaded_at: string;
  /** The update it was posted with; null for files added from the Attachments section. */
  activity_id: string | null;
};

export type KanbanActivityRow = {
  id: string;
  business_id: string;
  task_id: string;
  action: string;
  actor_id: string | null;
  summary: string;
  note: string;
  mentioned_user_ids: string[];
  from_status: string | null;
  to_status: string | null;
  occurred_at: string;
  parent_activity_id: string | null;
  details?: { approvedFor?: string; reviewStep?: number; reviewStepCount?: number };
};

export type MentionGroupRow = {
  id: string;
  handle: string;
  label: string;
};

export type MentionGroupMemberRow = {
  mention_group_id: string;
  user_id: string;
};

/** kanban_notifications with its activity entry, actor and card embedded. */
export type KanbanNotificationRow = {
  id: string;
  business_id: string;
  task_id: string;
  reason: string;
  created_at: string;
  read_at: string | null;
  activity: {
    note: string;
    from_status: string | null;
    to_status: string | null;
    actor: { full_name: string } | null;
  } | null;
  task: { title: string } | null;
};

/** kanban_proposal_notifications, with the proposal and the step it's about. */
export type KanbanProposalNotificationRow = {
  id: string;
  business_id: string;
  proposal_id: string;
  kind: ProposalNotificationReason;
  created_at: string;
  read_at: string | null;
  event: { note: string; actor: { full_name: string } | null } | null;
  proposal: {
    title: string;
    proposer: { full_name: string } | null;
    /** Null until it's on the board, or when this person can't see the card. */
    task: { id: string; archived_at: string | null } | null;
  } | null;
};

export type NotificationPreferencesRow = {
  notify_on_mention: boolean;
  notify_on_review_request: boolean;
  notify_on_leadership_alert: boolean;
  notify_on_proposal: boolean;
  notify_on_weekly_report: boolean;
  notify_on_daily_report: boolean;
  notify_on_assigned: boolean;
  notify_on_reminders: boolean;
  notify_on_extra_updates: boolean;
};

/** portal_reminders: a scheduled reminder in the bell. */
export type PortalReminderRow = {
  id: string;
  kind: string;
  business_id: string | null;
  task_id: string | null;
  meeting_id: string | null;
  title: string;
  message: string;
  created_at: string;
  read_at: string | null;
};

export type GoogleChatUpdateFlagRow = {
  update_kind: GoogleChatUpdateKind;
  is_enabled: boolean;
};

/** kanban_proposals (US-3.9). */
export type KanbanProposalRow = {
  id: string;
  business_id: string;
  proposed_by: string;
  title: string;
  description: string;
  priority: KanbanTaskPriority;
  due_date: string | null;
  /** numeric comes back as a number or a string, depending on size. */
  estimated_turnaround_amount: number | string | null;
  estimated_turnaround_unit: KanbanTurnaroundUnit | null;
  status: ProposalStatus;
  approver_ids: string[];
  approvers_assigned_by: string | null;
  current_step: number;
  version: number;
  task_id: string | null;
  ticket_label: string;
  created_at: string;
};

/** kanban_proposal_events: a proposal's append-only audit log. */
export type KanbanProposalEventRow = {
  id: string;
  proposal_id: string;
  sequence_number: number;
  action: ProposalEventAction;
  actor_id: string | null;
  note: string;
  version: number;
  details: ProposalEventDetails;
  occurred_at: string;
};

export type SavedBoardViewRow = {
  id: string;
  name: string;
  /** The board's filters as the portal saved them; read with readKanbanTaskFilters. */
  filters: unknown;
};

export type CardTemplateRow = {
  id: string;
  name: string;
  /** The template's fields as saved; read with readCardTemplateFields. */
  fields: unknown;
};
