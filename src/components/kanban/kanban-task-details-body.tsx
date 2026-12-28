"use client";

import {
  Archive,
  CalendarClock,
  CalendarDays,
  ChevronDown,
  ChevronUp,
  CircleCheck,
  ClipboardCheck,
  CornerLeftUp,
  CornerUpLeft,
  Lock,
  ListTree,
  MessageSquarePlus,
  Paperclip,
  Pencil,
  Plus,
  Repeat2,
  TextCursorInput,
  Timer,
  UserRoundPen,
  UserPlus,
  Link2,
} from "lucide-react";
import RelativeDate from "@/components/relative-date";
import PersonName from "@/components/people/person-name";
import { type ReactNode, useState } from "react";
import AttachmentPicker from "@/components/attachment-picker";
import AttachmentGrid from "@/components/attachments/attachment-grid";
import { useKanbanIdentity } from "@/components/kanban/kanban-identity-provider";
import { useKanbanBoard } from "@/components/kanban/kanban-board-provider";
import { DEFAULT_KANBAN_HELPER_OPERATIONS, KANBAN_HELPER_OPERATION_OPTIONS } from "@/constants/kanban-helper-operations";
import KanbanApprovalSection from "@/components/kanban/kanban-approval-section";
import KanbanCardHelpersDialog from "@/components/kanban/kanban-card-helpers-dialog";
import KanbanRecurrenceDialog from "@/components/kanban/kanban-recurrence-dialog";
import KanbanSubtaskProgress from "@/components/kanban/kanban-subtask-progress";
import KanbanSubtaskToday from "@/components/kanban/kanban-subtask-today";
import KanbanTaskActivity from "@/components/kanban/kanban-task-activity";
import ExpandableContent from "@/components/expandable-content";
import RichNoteText from "@/components/rich-note-text";
import { Button } from "@/components/ui/button";
import { copyTicketLink, copyTicketNumber } from "@/lib/ticket-links";
import { hasDailyUpdateToday } from "@/lib/daily-tasks";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import UserAvatar from "@/components/user-avatar";
import { MAX_ATTACHMENT_SIZE_BYTES } from "@/constants/attachments";
import { KANBAN_COLUMNS } from "@/constants/kanban-columns";
import { KANBAN_ROLE_DEFINITIONS } from "@/constants/kanban-role-capabilities";
import { KANBAN_TASK_PRIORITY_OPTIONS } from "@/constants/kanban-task-priorities";
import { formatEstimatedTurnaround, getSubtaskProgress } from "@/lib/kanban";
import { formatAuditLogTimestamp } from "@/lib/kanban-audit-log";
import { describeRecurrence } from "@/lib/kanban-recurrence";
import { showRequestErrorToast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import type { KanbanTaskDetailsBodyProps } from "@/types/kanban-task-details";
import type { KanbanRecurrenceFormValues } from "@/types/kanban-recurrence";
import { getApproveLabel } from "@/lib/kanban-review";
import { formatKanbanDate } from "@/lib/kanban";

/** Thumbnails shown before the rest are tucked behind "Show more": two rows of three. */
const VISIBLE_ATTACHMENT_COUNT = 6;

type DetailRowProps = {
  label: string;
  children: ReactNode;
};

function DetailRow({ label, children }: DetailRowProps) {
  return (
    <div className="flex flex-col gap-1">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="flex items-center gap-1.5 text-sm">{children}</dd>
    </div>
  );
}

/** A ticket's full details, actions and activity, shared by the side panel, the drawer and the pop-up. */
export default function KanbanTaskDetailsBody({
  task,
  taskActions,
  parentTask,
  subtasks,
  onOpenTask,
  onClickAddSubtask,
  headerStart,
  headerActions,
  isTwoColumn = false,
  taskIdWithAllAttachmentsShown,
  onChangeTaskIdWithAllAttachmentsShown,
}: KanbanTaskDetailsBodyProps) {
  const { mentionables, getTaskPermissions, assignableTeamMembers, setTaskRecurrence, auditLogEntries, teamMembers } =
    useKanbanBoard();
  const { currentUser } = useKanbanIdentity();

  const [isRecurrenceDialogOpen, setIsRecurrenceDialogOpen] = useState(false);
  const [isHelpersDialogOpen, setIsHelpersDialogOpen] = useState(false);

  const column = task ? KANBAN_COLUMNS.find((kanbanColumn) => kanbanColumn.status === task.status) : undefined;
  const priorityLabel = task
    ? KANBAN_TASK_PRIORITY_OPTIONS.find((option) => option.value === task.priority)?.label
    : undefined;
  const taskPermissions = task ? getTaskPermissions(task) : null;
  const hasPostedDailyUpdateToday = task ? hasDailyUpdateToday(task.id, auditLogEntries) : false;
  const isAnyActionLimited =
    taskPermissions !== null &&
    (!taskPermissions.canEdit ||
      !taskPermissions.canRename ||
      !taskPermissions.canChangeOwner ||
      !taskPermissions.canArchive);

  const areAllAttachmentsShown = task !== null && taskIdWithAllAttachmentsShown === task.id;
  const visibleAttachmentCount = areAllAttachmentsShown ? task.attachments.length : VISIBLE_ATTACHMENT_COUNT;
  const hiddenAttachmentCount = task ? task.attachments.length - visibleAttachmentCount : 0;

  // Empty sections are left out; what can still be added is offered in one row instead.
  const canHaveSubtasks = task !== null && !task.parentTaskId;
  const hasSubtasks = canHaveSubtasks && subtasks.length > 0;
  const hasHelpers = (task?.helperNames?.length ?? 0) > 0;
  const canAddFirstSubtask = canHaveSubtasks && !hasSubtasks && taskPermissions?.canEdit === true;
  const canAddRepeat = !task?.recurrence && taskPermissions?.canEdit === true;
  const canAddFirstHelper = !hasHelpers && taskPermissions?.canManageHelpers === true;

  async function handleSubmitRecurrence(values: KanbanRecurrenceFormValues) {
    if (!task) {
      return;
    }
    try {
      await setTaskRecurrence(task, values);
      setIsRecurrenceDialogOpen(false);
    } catch (error) {
      showRequestErrorToast(error, "save the repeat", "Your choices are still in the form.");
    }
  }

  function handleClickToggleAttachments() {
    onChangeTaskIdWithAllAttachmentsShown((currentTaskId) => (currentTaskId === task?.id ? null : (task?.id ?? null)));
  }

  if (!task || !taskPermissions) {
    return null;
  }

  const description = (
    <SheetDescription render={<div />}>
      <ExpandableContent collapsedHeightRem={5}>
        {task.description ? <RichNoteText note={task.description} /> : "No description."}
      </ExpandableContent>
    </SheetDescription>
  );

  const detailSections = (
    <>
      <dl className="grid grid-cols-2 gap-4">
        <DetailRow label="Owner">
          <UserAvatar name={task.ownerName} />
          <PersonName name={task.ownerName} />
        </DetailRow>
        {task.assignedByName && (
          <DetailRow label="Assigned by">
            <UserAvatar name={task.assignedByName} />
            <PersonName name={task.assignedByName} />
          </DetailRow>
        )}
        <DetailRow label="Due date">
          <CalendarDays aria-hidden className="size-3.5 text-muted-foreground" />
          {task.dueDate ? <RelativeDate date={task.dueDate} isFocusable /> : "Not set"}
        </DetailRow>
        <DetailRow label="Estimated turnaround">
          <Timer aria-hidden className="size-3.5 text-muted-foreground" />
          {formatEstimatedTurnaround(task.estimatedTurnaround)}
        </DetailRow>
        {task.followUpDate && (
          <DetailRow label="Follow up">
            <CalendarClock aria-hidden className="size-3.5 text-muted-foreground" />
            <RelativeDate date={task.followUpDate} isFocusable />
          </DetailRow>
        )}
        {task.revisitDate && (
          <DetailRow label="Revisit">
            <CalendarClock aria-hidden className="size-3.5 text-muted-foreground" />
            <RelativeDate date={task.revisitDate} isFocusable />
          </DetailRow>
        )}
        {task.status === "needs-review" && task.reviewerName && (
          <DetailRow label="Reviewer">
            <UserAvatar name={task.reviewerName} />
            <PersonName name={task.reviewerName} />
            {task.reviewStandInName && (
              <span className="text-amber-800 dark:text-amber-300">
                Away
                {task.reviewStandInEndsOn && ` until ${formatKanbanDate(task.reviewStandInEndsOn)}`} · {task.reviewStandInName} can
                approve
              </span>
            )}
          </DetailRow>
        )}
        {task.deferralCount > 0 && (
          <DetailRow label="Times deferred">{task.deferralCount}</DetailRow>
        )}
        {task.lastDailyUpdateAt && (
          <DetailRow label="Last daily update">
            <RelativeDate date={task.lastDailyUpdateAt} isFocusable />
          </DetailRow>
        )}
      </dl>

      {task.waitingDetails && (
        <dl className="grid gap-3 rounded-md border p-3">
          <DetailRow label="Waiting on">
            <ExpandableContent collapsedHeightRem={5}>{task.waitingDetails.waitingOnWhat}</ExpandableContent>
          </DetailRow>
          <DetailRow label="Who">{task.waitingDetails.waitingOnWho}</DetailRow>
          <DetailRow label="Contacted">
            <RelativeDate date={task.waitingDetails.contactedDate} isFocusable />
          </DetailRow>
        </dl>
      )}
      {task.blockerDetails && (
        <dl className="grid gap-3 rounded-md border border-destructive/30 p-3">
          <DetailRow label="Blocker">
            <ExpandableContent collapsedHeightRem={5}>{task.blockerDetails.blocker}</ExpandableContent>
          </DetailRow>
          <DetailRow label="Tried">
            <ExpandableContent collapsedHeightRem={5}>{task.blockerDetails.attempts}</ExpandableContent>
          </DetailRow>
          <DetailRow label="Help needed">
            <ExpandableContent collapsedHeightRem={5}>{task.blockerDetails.helpNeeded}</ExpandableContent>
          </DetailRow>
        </dl>
      )}
      {task.completionSummary && (
        <dl className="grid gap-3 rounded-md border border-emerald-500/30 p-3">
          <DetailRow label="Completed work">
            <ExpandableContent collapsedHeightRem={5}>{task.completionSummary.completedWork}</ExpandableContent>
          </DetailRow>
          <DetailRow label="Outcome">
            <ExpandableContent collapsedHeightRem={5}>{task.completionSummary.outcome}</ExpandableContent>
          </DetailRow>
        </dl>
      )}

      {task.status === "working-on-it" && task.revisionNotes && (
        <section aria-labelledby="task-details-revision-notes" className="flex flex-col gap-1.5">
          <h3 id="task-details-revision-notes" className="text-xs font-medium text-amber-800 dark:text-amber-300">
            Returned for revisions
          </h3>
          <ExpandableContent collapsedHeightRem={7} className="rounded-md bg-amber-100 px-3 py-2 dark:bg-amber-500/15">
            <RichNoteText
              note={task.revisionNotes}
              mentionables={mentionables}
              currentUserName={currentUser.name}
              className="text-sm"
            />
          </ExpandableContent>
        </section>
      )}

      {task.latestNote && task.latestNote !== task.revisionNotes && (
        <section aria-labelledby="task-details-latest-note" className="flex flex-col gap-1.5">
          <h3 id="task-details-latest-note" className="text-xs text-muted-foreground">
            Latest note
          </h3>
          <ExpandableContent collapsedHeightRem={7} className="rounded-md bg-muted px-3 py-2">
            <RichNoteText
              note={task.latestNote}
              mentionables={mentionables}
              currentUserName={currentUser.name}
              className="text-sm"
            />
          </ExpandableContent>
        </section>
      )}

      {parentTask && (
        <section aria-label="Parent card" className="flex flex-col gap-1.5">
          <h3 className="text-xs text-muted-foreground">Subtask of</h3>
          <Button variant="outline" className="h-auto justify-start py-2 text-left" onClick={() => onOpenTask(parentTask)}>
            <CornerLeftUp aria-hidden />
            <span className="min-w-0 break-words whitespace-normal">{parentTask.title}</span>
          </Button>
        </section>
      )}

      {hasSubtasks && (
        <section aria-labelledby="task-details-subtasks" className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <h3 id="task-details-subtasks" className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <ListTree aria-hidden className="size-3.5" />
              Subtasks ({subtasks.length})
            </h3>
            <Button variant="outline" size="sm" disabled={!taskPermissions.canEdit} onClick={() => onClickAddSubtask(task)}>
              <Plus aria-hidden />
              Add subtask
            </Button>
          </div>
          <KanbanSubtaskProgress subtaskProgress={getSubtaskProgress(subtasks)} />
          <ul className="flex flex-col gap-1.5">
            {subtasks.map((subtask) => (
              <li key={subtask.id}>
                <button
                  type="button"
                  onClick={() => onOpenTask(subtask)}
                  className="flex w-full items-center gap-2 rounded-md border px-3 py-2 text-left text-sm hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
                >
                  <UserAvatar name={subtask.ownerName} className="size-5 shrink-0" />
                  <span className="min-w-0 flex-1 break-words">{subtask.title}</span>
                  <span className="shrink-0 text-xs text-muted-foreground">
                    {KANBAN_COLUMNS.find((kanbanColumn) => kanbanColumn.status === subtask.status)?.title}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {task.recurrence && (
        <section aria-labelledby="task-details-repeat" className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-2">
            <h3 id="task-details-repeat" className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Repeat2 aria-hidden className="size-3.5" />
              Repeat
            </h3>
            {taskPermissions.canEdit && (
              <Button variant="outline" size="sm" onClick={() => setIsRecurrenceDialogOpen(true)}>
                <Repeat2 aria-hidden />
                Change repeat
              </Button>
            )}
          </div>
          <p className="text-sm">
            Repeats {describeRecurrence(task.recurrence.rule, task.recurrence.time)} (US Central).
            {task.recurrence.nextOccurrenceAt && (
              <span className="block text-xs text-muted-foreground">
                Next: {formatAuditLogTimestamp(task.recurrence.nextOccurrenceAt)}
              </span>
            )}
          </p>
        </section>
      )}

      {hasHelpers && (
        <section aria-labelledby="task-details-helpers" className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-2">
            <h3 id="task-details-helpers" className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <UserPlus aria-hidden className="size-3.5" />
              Helpers
            </h3>
            {taskPermissions.canManageHelpers && (
              <Button variant="outline" size="sm" onClick={() => setIsHelpersDialogOpen(true)}>
                <UserPlus aria-hidden />
                Edit helpers
              </Button>
            )}
          </div>
          <ul className="flex flex-col gap-1.5">
            {task.helperNames?.map((helperName) => (
              <li key={helperName} className="flex items-center gap-2 text-sm">
                <UserAvatar name={helperName} className="size-5 shrink-0" />
                <PersonName name={helperName} />
              </li>
            ))}
          </ul>
          <p className="text-xs text-muted-foreground">
            Every helper can:{" "}
            {(task.helperOperations ?? DEFAULT_KANBAN_HELPER_OPERATIONS).length === 0
              ? "nothing yet."
              : (task.helperOperations ?? DEFAULT_KANBAN_HELPER_OPERATIONS)
                  .map(
                    (operation) =>
                      KANBAN_HELPER_OPERATION_OPTIONS.find((option) => option.value === operation)?.label ??
                      operation,
                  )
                  .join(", ")
                  .toLowerCase()}
            .
          </p>
        </section>
      )}

      {(canAddFirstSubtask || canAddRepeat || canAddFirstHelper) && (
        <section aria-labelledby="task-details-add" className="flex flex-col gap-2">
          <h3 id="task-details-add" className="text-xs text-muted-foreground">
            Add to this ticket
          </h3>
          <div className="flex flex-wrap gap-2">
            {canAddFirstSubtask && (
              <Button variant="outline" size="sm" onClick={() => onClickAddSubtask(task)}>
                <ListTree aria-hidden />
                Subtask
              </Button>
            )}
            {canAddRepeat && (
              <Button variant="outline" size="sm" onClick={() => setIsRecurrenceDialogOpen(true)}>
                <Repeat2 aria-hidden />
                Repeat
              </Button>
            )}
            {canAddFirstHelper && (
              <Button variant="outline" size="sm" onClick={() => setIsHelpersDialogOpen(true)}>
                <UserPlus aria-hidden />
                Helpers
              </Button>
            )}
          </div>
        </section>
      )}

      {/* Outside their sections, which are hidden until there is something to show. */}
      {taskPermissions.canEdit && (
        <KanbanRecurrenceDialog
          taskTitle={task.title}
          initialRecurrence={task.recurrence ?? null}
          isOpen={isRecurrenceDialogOpen}
          onOpenChange={setIsRecurrenceDialogOpen}
          onSubmit={handleSubmitRecurrence}
        />
      )}
      {taskPermissions.canManageHelpers && (
        <KanbanCardHelpersDialog task={task} isOpen={isHelpersDialogOpen} onOpenChange={setIsHelpersDialogOpen} />
      )}

      {!task.parentTaskId && subtasks.length > 0 && <KanbanSubtaskToday subtasks={subtasks} onOpenTask={onOpenTask} />}

      <KanbanApprovalSection task={task} />

      <section aria-label="Update and stage actions" className="flex flex-wrap gap-2">
          {task.status === "working-on-it" && !hasPostedDailyUpdateToday && (
            <Button
              disabled={!taskPermissions.canPostDailyUpdate}
              onClick={() => taskActions.onClickDailyUpdate(task)}
            >
              <ClipboardCheck aria-hidden />
              Post daily update
            </Button>
          )}
          {task.status === "needs-review" && (
            <>
              <Button
                disabled={!taskPermissions.canReview}
                onClick={() => taskActions.onClickApprove(task)}
              >
                <CircleCheck aria-hidden />
                {getApproveLabel(task, teamMembers)}
              </Button>
              <Button
                variant="outline"
                disabled={!taskPermissions.canReview}
                onClick={() => taskActions.onClickReturn(task)}
              >
                <CornerUpLeft aria-hidden />
                Return for revisions
              </Button>
            </>
          )}
          {task.status !== "working-on-it" && (
            <Button
              variant={task.status === "needs-review" ? "outline" : "default"}
              disabled={!taskPermissions.canAddUpdate}
              onClick={() => taskActions.onClickAddUpdate(task)}
            >
              <MessageSquarePlus aria-hidden />
              Add update
            </Button>
          )}
          {task.status === "working-on-it" && hasPostedDailyUpdateToday && (
            <Button
              variant="outline"
              disabled={!taskPermissions.canAddUpdate}
              onClick={() => taskActions.onClickAddUpdate(task)}
            >
              <MessageSquarePlus aria-hidden />
              Add additional update
            </Button>
          )}
        </section>

      <section aria-label="Actions" className="flex flex-col gap-2">
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            disabled={!taskPermissions.canEdit}
            onClick={() => taskActions.onClickEdit(task)}
          >
            <Pencil aria-hidden />
            Edit
          </Button>
          <Button
            variant="outline"
            disabled={!taskPermissions.canRename}
            onClick={() => taskActions.onClickRename(task)}
          >
            <TextCursorInput aria-hidden />
            Rename
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger
              disabled={!taskPermissions.canChangeOwner}
              render={<Button variant="outline" />}
            >
              <UserRoundPen aria-hidden />
              Change owner
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-48">
              <DropdownMenuGroup>
                <DropdownMenuLabel>Reassign to</DropdownMenuLabel>
                <DropdownMenuRadioGroup
                  value={task.ownerName}
                  onValueChange={(ownerName: string) =>
                    taskActions.onSelectOwner(task, ownerName)
                  }
                >
                  {assignableTeamMembers.map((teamMember) => (
                    <DropdownMenuRadioItem
                      key={teamMember.id}
                      value={teamMember.name}
                      closeOnClick
                    >
                      <UserAvatar name={teamMember.name} className="size-5" />
                      {teamMember.name}
                    </DropdownMenuRadioItem>
                  ))}
                </DropdownMenuRadioGroup>
              </DropdownMenuGroup>
            </DropdownMenuContent>
          </DropdownMenu>
          <Button
            variant="destructive"
            disabled={!taskPermissions.canArchive}
            onClick={() => taskActions.onClickArchive(task)}
          >
            <Archive aria-hidden />
            Archive
          </Button>
        </div>
        {isAnyActionLimited && (
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Lock aria-hidden className="size-3 shrink-0" />
            Some actions are limited for your role (
            {KANBAN_ROLE_DEFINITIONS[currentUser.role].label}).
          </p>
        )}
      </section>
    </>
  );

  // Everything written or attached over time: the pop-up keeps it under the description.
  const updateSections = (
    <>
      <section aria-labelledby="task-details-attachments" className="flex flex-col gap-3">
        <AttachmentPicker
          heading={
            <h3 id="task-details-attachments" className="flex items-center gap-1.5 text-sm font-semibold">
              <Paperclip aria-hidden className="size-4 text-muted-foreground" />
              Attachments ({task.attachments.length})
            </h3>
          }
          maxFileSizeBytes={MAX_ATTACHMENT_SIZE_BYTES}
          disabled={!taskPermissions.canManageAttachments}
          onSelectFiles={(files) => taskActions.onSelectAttachments(task, files)}
        />

        {task.attachments.length > 0 && (
          <AttachmentGrid
            key={task.id}
            attachments={task.attachments}
            visibleCount={visibleAttachmentCount}
            label="Attachments"
            canRemove={taskPermissions.canManageAttachments}
            onRemove={(attachment) => taskActions.onClickRemoveAttachment(task, attachment)}
          />
        )}

        {task.attachments.length > VISIBLE_ATTACHMENT_COUNT && (
          <Button
            variant="outline"
            size="sm"
            className="self-start"
            aria-expanded={areAllAttachmentsShown}
            onClick={handleClickToggleAttachments}
          >
            {areAllAttachmentsShown ? <ChevronUp aria-hidden /> : <ChevronDown aria-hidden />}
            {areAllAttachmentsShown ? "Show fewer files" : `Show ${hiddenAttachmentCount} more`}
          </Button>
        )}
      </section>

      <KanbanTaskActivity key={task.id} task={task} subtasks={subtasks} isOpen onOpenTask={onOpenTask} />
    </>
  );

  return (
    <>
      <SheetHeader className={cn("gap-2 border-b pr-12", isTwoColumn && "shrink-0")}>
        {headerStart}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="flex items-center gap-1.5 rounded-full bg-muted px-2 py-0.5 font-medium">
            <span aria-hidden className={cn("size-2 rounded-full", column?.accentClassName)} />
            {column?.title}
          </span>
          <span className="rounded bg-muted px-1.5 py-0.5 font-semibold tracking-wide uppercase">
            {priorityLabel} priority
          </span>
          {headerActions && <div className="ml-auto flex items-center gap-1">{headerActions}</div>}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void copyTicketNumber(task.ticketLabel)}
            title="Copy number"
            aria-label={`Copy ${task.ticketLabel}`}
            className="rounded font-mono text-xs font-medium text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
          >
            {task.ticketLabel}
          </button>
          <Button variant="ghost" size="xs" onClick={() => void copyTicketLink(task.ticketLabel)}>
            <Link2 aria-hidden />
            Copy link
          </Button>
        </div>
        <SheetTitle className="text-base">{task.title}</SheetTitle>
        {!isTwoColumn && description}
      </SheetHeader>

      {isTwoColumn ? (
        // Wide: each column scrolls on its own under the heading. Narrow: one scroll, ordered
        // description, details, then updates.
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain lg:grid lg:grid-cols-[minmax(0,1fr)_22rem] lg:grid-rows-[minmax(0,1fr)] lg:overflow-hidden">
          <div className="contents lg:flex lg:min-h-0 lg:min-w-0 lg:flex-col lg:overflow-y-auto lg:overscroll-contain">
            <div className="order-1 min-w-0 shrink-0 px-4 pt-4">{description}</div>
            <div className="order-3 flex min-w-0 shrink-0 flex-col gap-6 p-4">{updateSections}</div>
          </div>
          <div className="order-2 flex min-w-0 shrink-0 flex-col gap-6 p-4 lg:min-h-0 lg:shrink lg:overflow-y-auto lg:overscroll-contain lg:border-l">
            {detailSections}
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-6 p-4">
          {detailSections}
          {updateSections}
        </div>
      )}
    </>
  );
}
