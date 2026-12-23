import type { LucideIcon } from "lucide-react";
import type { Dispatch, SetStateAction } from "react";
import type { KanbanAttachment } from "@/types/attachment";
import type { KanbanAuditLogEntry } from "@/types/audit-log";
import type { KanbanRecurrence, KanbanRecurrenceFormValues } from "@/types/kanban-recurrence";
import type {
  KanbanBlockerDetails,
  KanbanCompletionSummary,
  KanbanDailyUpdate,
  KanbanStageTransition,
  KanbanWaitingDetails,
} from "@/types/kanban-stages";
import type { Mentionable } from "@/types/mention";
import type { CardHelpersFormValues, KanbanHelperOperation } from "@/types/kanban-helpers";
import type { KanbanTaskPermissions } from "@/types/roles";
import type { RequestErrorDescription } from "@/types/request-error";
import type { TeamMember } from "@/types/team";

export type KanbanStatus =
  | "not-started"
  | "working-on-it"
  | "needs-review"
  | "waiting"
  | "stuck"
  | "deferred"
  | "done";

export type KanbanTaskPriority = "low" | "medium" | "high";

export type KanbanTurnaroundUnit = "hours" | "days";

/** How long the owner expects the work to take, set when the task is assigned (E2-1). */
export type KanbanEstimatedTurnaround = {
  amount: number;
  unit: KanbanTurnaroundUnit;
};

export type KanbanColumnDefinition = {
  status: KanbanStatus;
  title: string;
  description: string;
  accentClassName: string;
};

export type KanbanTask = {
  id: string;
  /** The number people say and share, such as NWT-12 (decided 2026-12-03). */
  ticketLabel: string;
  /** The business this card belongs to; never shown outside it (E4-2). */
  businessId: string;
  title: string;
  description: string;
  status: KanbanStatus;
  ownerName: string;
  /** Who gave the card to its owner: whoever created it or last changed its owner. */
  assignedByName?: string;
  /** The card this one is a subtask of. Only one level deep. */
  parentTaskId?: string;
  priority: KanbanTaskPriority;
  /** Optional when the card is created; null until someone sets it. */
  dueDate: string | null;
  /** Optional when the card is created; null until someone sets it (E2-1). */
  estimatedTurnaround: KanbanEstimatedTurnaround | null;
  latestNote: string;
  /** Order within the column (live mode); mock mode uses array order. */
  position?: number;
  attachments: KanbanAttachment[];
  /** How many times the card has been deferred (E2-8). */
  deferralCount: number;
  /** When the last daily update was posted (E2-3). Used for staleness checks later (E3-4). */
  lastDailyUpdateAt?: string;
  /** The workday this card missed its 6 PM Central update; cleared by the next update. */
  dailyUpdateMissedOn?: string;
  /** Needs Review: who was asked to review (E2-4). */
  reviewerName?: string;
  /** Who approves this card, in order: the usual reviewer, then any extra approvers. */
  reviewStepNames?: string[];
  /** Who has approved in the current review round. */
  reviewApprovedNames?: string[];
  /** This card's own extra approvers; undefined uses the business default. */
  reviewApproverNames?: string[];
  /** Working on It after a return: what the reviewer asked to change, until it is submitted again (US-4.5). */
  revisionNotes?: string;
  /** Waiting: what, who and when contacted (E2-6). */
  waitingDetails?: KanbanWaitingDetails;
  /** Waiting: when to follow up (E2-6). */
  followUpDate?: string;
  /** Stuck: the blocker (E2-7). */
  blockerDetails?: KanbanBlockerDetails;
  /** Deferred: when to revisit (E2-8). */
  revisitDate?: string;
  /** Done: the closing summary (E2-9). */
  completionSummary?: KanbanCompletionSummary;
  /** Who may approve or return this card for its reviewer, who is away today. */
  reviewStandInName?: string;
  reviewStandInEndsOn?: string;
  /** How the card repeats, if it does (US-1.3). */
  recurrence?: KanbanRecurrence;
  /** People helping on the card, by name (card helpers). */
  helperNames?: string[];
  /** What every helper on the card may do. Undefined means the database default: all of them. */
  helperOperations?: KanbanHelperOperation[];
};

/** How far a card's subtasks have got: Done out of all (not archived). */
export type KanbanSubtaskProgress = {
  doneCount: number;
  totalCount: number;
};

export type KanbanTasksByStatus = Record<KanbanStatus, KanbanTask[]>;

export type ArchivedKanbanTask = KanbanTask & {
  archivedAt: string;
};

export type KanbanTaskFormValues = Pick<
  KanbanTask,
  "title" | "description" | "status" | "ownerName" | "priority" | "dueDate" | "estimatedTurnaround"
> & {
  /** Explanation for this change, recorded in the audit log and shown as the card's latest note. Required on edits, optional on create. */
  note: string;
  /** Create only: how the new card repeats, saved right after it is created (US-1.3). */
  recurrence?: KanbanRecurrenceFormValues;
};

/** Task fields an edit may change. Status is excluded: it only changes by moving the card. */
export type KanbanTaskEditableFields = Omit<KanbanTaskFormValues, "status" | "note" | "recurrence">;

export type KanbanTaskFormMode = "create" | "edit";

export type KanbanTaskDialogKind = "create" | "edit" | "rename";

/** An operation that needs a note or stage form in a dialog before it is saved. */
export type KanbanPendingNoteOperation =
  | {
      kind: "move";
      task: KanbanTask;
      previousStatus: KanbanStatus;
      newStatus: KanbanStatus;
      /** Set for drags, where the card is already previewed in its new column; restored on cancel. */
      tasksBeforeMove: KanbanTasksByStatus | null;
    }
  | { kind: "daily-update"; task: KanbanTask }
  | { kind: "add-update"; task: KanbanTask }
  | { kind: "approve-step"; task: KanbanTask; expectedReviewerName: string; nextApproverName: string }
  | { kind: "change-owner"; task: KanbanTask; newOwnerName: string }
  | { kind: "archive"; task: KanbanTask }
  | { kind: "attach-files"; task: KanbanTask; files: File[] }
  | { kind: "remove-attachment"; task: KanbanTask; attachment: KanbanAttachment };

/** Operations handled by the stage dialog (Epic 2 forms). */
export type KanbanStageOperation = Extract<KanbanPendingNoteOperation, { kind: "move" | "daily-update" }>;

/** Operations that only need a required note. */
export type KanbanNoteOnlyOperation = Exclude<KanbanPendingNoteOperation, KanbanStageOperation>;

/** Which list the touch card menu is showing. */
export type KanbanCardActionsView = "actions" | "status" | "owner";

export type KanbanTaskActions = {
  onOpenDetails: (task: KanbanTask) => void;
  /** Touch screens: holding a card opens its actions in a dialog. */
  onOpenCardActions: (task: KanbanTask) => void;
  /** Moves a card without dragging; the stage's required form still opens. */
  onSelectStatus: (task: KanbanTask, newStatus: KanbanStatus) => void;
  onClickEdit: (task: KanbanTask) => void;
  onClickRename: (task: KanbanTask) => void;
  onClickArchive: (task: KanbanTask) => void;
  onSelectOwner: (task: KanbanTask, ownerName: string) => void;
  onClickDailyUpdate: (task: KanbanTask) => void;
  /** A progress note or comment on a card in any stage, without changing it. */
  onClickAddUpdate: (task: KanbanTask) => void;
  /** Reviewer actions for cards in Needs Review (E2-5). */
  onClickApprove: (task: KanbanTask) => void;
  onClickReturn: (task: KanbanTask) => void;
  onSelectAttachments: (task: KanbanTask, files: File[]) => void;
  onClickRemoveAttachment: (task: KanbanTask, attachment: KanbanAttachment) => void;
};

export type KanbanBoardView = "board" | "list";

export type KanbanBoardViewOption = {
  value: KanbanBoardView;
  label: string;
  Icon: LucideIcon;
};

export type KanbanViewSwitcherProps = {
  selectedView: KanbanBoardView;
  onSelectView: (view: KanbanBoardView) => void;
};

export type KanbanTaskMenuProps = {
  task: KanbanTask;
  taskActions: KanbanTaskActions;
};

export type KanbanTaskListProps = {
  /** The cards that match the filters, in stage order. */
  tasks: KanbanTask[];
  /** Every card this person sees, in stage order, so a match can show under its parent. */
  allTasks: KanbanTask[];
  hasActiveFilters: boolean;
  taskActions: KanbanTaskActions;
};

/** A list view row with the subtasks nested under it. */
export type KanbanListGroup = {
  task: KanbanTask;
  /** Filtered or hidden itself; it shows only to say where its subtasks belong. */
  isContextOnly: boolean;
  subtasks: KanbanTask[];
};

export type KanbanTaskListRowProps = KanbanTaskMenuProps & {
  /** Indented under its parent. */
  isNested?: boolean;
  isContextOnly?: boolean;
  /** Set when the row has subtasks that can be hidden. */
  expansion?: { isExpanded: boolean; onToggle: () => void };
};

export type KanbanTaskFlagsProps = {
  task: KanbanTask;
};

export type KanbanSubtaskOfLabelProps = {
  parentTaskId: string;
  className?: string;
};

/** Only the first load counts; later reloads keep showing the cards. "error" means no cards have ever loaded. */
export type KanbanBoardLoadState =
  | { status: "loading" }
  | { status: "ready" }
  | { status: "error"; error: RequestErrorDescription };

export type KanbanCardPreviewProps = {
  task: KanbanTask;
  /** Set when the board mixes businesses. */
  businessName?: string;
};

export type KanbanBoardContextValue = {
  /**
   * Approves a step that isn't the last. `expectedReviewerName` is who held the card when the person
   * pressed Approve, so a second press can't approve the step after it.
   */
  approveReviewStep: (task: KanbanTask, expectedReviewerName: string, note: string, files?: File[]) => Promise<void>;
  /** Admins: sets a card's own extra approvers; null goes back to the business default. */
  /** False when the save was refused. */
  setTaskReviewApprovers: (task: KanbanTask, approverNames: string[] | null, note: string) => Promise<boolean>;
  loadState: KanbanBoardLoadState;
  /** False while the cards still belong to the business picked before this one. */
  isBoardCurrent: boolean;
  /** Tries the first load again. */
  reloadBoard: () => void;
  teamMembers: TeamMember[];
  mentionables: Mentionable[];
  /** Cards of the current business only. */
  tasksByStatus: KanbanTasksByStatus;
  /** Every business's cards. Only for drag snapshots, so restoring one never drops other businesses' cards. */
  allTasksByStatus: KanbanTasksByStatus;
  archivedTasks: ArchivedKanbanTask[];
  auditLogEntries: readonly KanbanAuditLogEntry[];
  /** Live drag preview only. Committed changes go through the actions below so they are logged. */
  setTasksByStatus: Dispatch<SetStateAction<KanbanTasksByStatus>>;
  /** `parentTaskId` makes the new card a subtask of that card. */
  /** Resolves to the new card's id, so a template can add its subtasks under it. */
  createTask: (formValues: KanbanTaskFormValues, parentTaskId?: string) => Promise<string | null>;
  /** False when the change wasn't saved (the reason is shown as a toast). The update calls below do the same. */
  updateTask: (task: KanbanTask, formValues: KanbanTaskFormValues) => Promise<boolean>;
  renameTask: (task: KanbanTask, title: string, note: string) => Promise<void>;
  /** Sets, changes or (with null) removes how a card repeats (US-1.3). Heads and admins only. */
  setTaskRecurrence: (task: KanbanTask, values: KanbanRecurrenceFormValues) => Promise<void>;
  changeTaskOwner: (task: KanbanTask, ownerName: string, note: string) => Promise<void>;
  /** Saves the helper list and the operation checkboxes for every helper on the card, in one note. */
  updateCardHelpers: (task: KanbanTask, formValues: CardHelpersFormValues) => Promise<string | null>;
  archiveTask: (task: KanbanTask, note: string) => Promise<void>;
  /**
   * Moves a card into a new stage with that stage's required details. For drags the card is
   * already in its new column; for buttons (approve, return) this moves it.
   */
  transitionTask: (
    taskId: string,
    previousStatus: KanbanStatus,
    transition: KanbanStageTransition,
    files?: File[],
  ) => Promise<void>;
  /** Saves a card's new position within its column after a drag (live mode). */
  reorderTask: (taskId: string, orderedTaskIds: string[]) => Promise<void>;
  /** `files` are posted with the update and shown under it in the activity log (E1-4). */
  postDailyUpdate: (task: KanbanTask, dailyUpdate: KanbanDailyUpdate, files?: File[]) => Promise<boolean>;
  addTaskUpdate: (task: KanbanTask, note: string, files?: File[]) => Promise<boolean>;
  /** Replies to an update. Doesn't change the card or its latest note. */
  addUpdateComment: (task: KanbanTask, parentActivityId: string, note: string) => Promise<boolean>;
  attachFiles: (task: KanbanTask, files: File[], note: string) => Promise<void>;
  removeAttachment: (task: KanbanTask, attachment: KanbanAttachment, note: string) => Promise<void>;
  /** Who the current user may give cards to: themselves and anyone who reports to them (G6). */
  assignableTeamMembers: TeamMember[];
  /** What the current user may do with a card, based on their role and ownership (E4-1). */
  getTaskPermissions: (task: KanbanTask) => KanbanTaskPermissions;
  /** Why the current user may not move `task` to `newStatus`, or null if allowed. */
  getMoveDeniedReason: (task: KanbanTask, newStatus: KanbanStatus) => string | null;
};
