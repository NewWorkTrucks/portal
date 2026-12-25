"use client";

import { ChevronDown, ChevronRight, MoreHorizontal } from "lucide-react";
import { Fragment, type MouseEvent, useMemo, useState } from "react";
import RelativeDate from "@/components/relative-date";
import { useKanbanIdentity } from "@/components/kanban/kanban-identity-provider";
import { useKanbanBoard } from "@/components/kanban/kanban-board-provider";
import KanbanSubtaskOfLabel from "@/components/kanban/kanban-subtask-of-label";
import KanbanSubtaskProgress from "@/components/kanban/kanban-subtask-progress";
import KanbanTaskContextMenuContent from "@/components/kanban/kanban-task-context-menu-content";
import KanbanTaskFlags from "@/components/kanban/kanban-task-flags";
import MentionText from "@/components/mention-text";
import SortableTableHeading from "@/components/sortable-table-heading";
import HintTooltip from "@/components/hint-tooltip";
import { Button } from "@/components/ui/button";
import { Empty } from "@/components/ui/empty";
import { ContextMenu, ContextMenuTrigger } from "@/components/ui/context-menu";
import UserAvatar from "@/components/user-avatar";
import { KANBAN_COLUMNS } from "@/constants/kanban-columns";
import { KANBAN_PRIORITY_BADGE_CLASS_NAMES } from "@/constants/kanban-task-priorities";
import {
  buildKanbanListGroups,
  findSubtasksOf,
  formatEstimatedTurnaround,
  getSubtaskProgress,
  sortKanbanListGroups,
} from "@/lib/kanban";
import { getNextTableSort } from "@/lib/table-sort";
import { toPlainNoteText } from "@/lib/rich-note";
import { cn } from "@/lib/utils";
import type { KanbanTaskListProps, KanbanTaskListRowProps } from "@/types/kanban";
import type { KanbanListSortKey, TableColumn, TableSort } from "@/types/table-sort";

const EMPTY_CELL_LABEL = "None";
const TABLE_COLUMNS: TableColumn<KanbanListSortKey>[] = [
  { label: "Ticket", sortKey: "ticket" },
  { label: "Task", sortKey: "task" },
  { label: "Stage", sortKey: "stage" },
  { label: "Owner", sortKey: "owner" },
  { label: "Priority", sortKey: "priority" },
  { label: "Due", sortKey: "due" },
  { label: "Follow-up", sortKey: "follow-up" },
  { label: "Turnaround", sortKey: "turnaround" },
  { label: "Latest note" },
];

function KanbanTaskListRow({ task, taskActions, isNested = false, isContextOnly = false, expansion }: KanbanTaskListRowProps) {
  const { mentionables, tasksByStatus } = useKanbanBoard();
  const { currentUser } = useKanbanIdentity();

  const taskColumn = KANBAN_COLUMNS.find((column) => column.status === task.status);
  const scheduledDate = task.followUpDate ?? task.revisitDate;
  const scheduledDateLabel = task.followUpDate ? "Follow up" : "Revisit";

  const subtaskProgress = task.parentTaskId ? null : getSubtaskProgress(findSubtasksOf(tasksByStatus, task.id));

  function handleClickToggleSubtasks(event: MouseEvent<HTMLButtonElement>) {
    event.stopPropagation();
    expansion?.onToggle();
  }

  function handleClickActions(event: MouseEvent<HTMLButtonElement>) {
    event.stopPropagation();
    taskActions.onOpenCardActions(task);
  }

  return (
    <ContextMenu>
      <ContextMenuTrigger
        render={<tr />}
        className={cn(
          "cursor-pointer transition-colors hover:bg-muted/50",
          // Subtasks read as secondary: tinted, quieter text, and an accent bar by the indented ticket.
          isNested && "bg-muted/40 text-muted-foreground",
          // Faded cell by cell: fading the row would let scrolled columns show through the fixed one.
          isContextOnly && "[&>td>*]:opacity-60",
        )}
        onClick={() => taskActions.onOpenDetails(task)}
      >
        <td
          className={cn(
            "border-l-3 border-l-transparent px-2 py-2 text-xs font-medium whitespace-nowrap text-muted-foreground tabular-nums",
            isNested && "border-l-primary pl-8",
          )}
        >
          <span className="flex items-center gap-1">
            {!isNested &&
              (expansion ? (
                <Button
                  variant="ghost"
                  size="icon-xs"
                  aria-expanded={expansion.isExpanded}
                  aria-label={`${expansion.isExpanded ? "Hide" : "Show"} subtasks of ${task.title}`}
                  onClick={handleClickToggleSubtasks}
                >
                  {expansion.isExpanded ? <ChevronDown aria-hidden /> : <ChevronRight aria-hidden />}
                </Button>
              ) : (
                // Keeps ticket numbers lined up with rows that have the arrow.
                <span aria-hidden className="size-6 shrink-0" />
              ))}
            {task.ticketLabel}
          </span>
        </td>
        <td className="max-w-80 min-w-64 px-3 py-2">
          <div className={cn("flex min-w-0 flex-col items-start gap-1", isNested && "pl-6")}>
            {/* The row handles the click, so keyboard users get the same action from this button. */}
            <button
              type="button"
              // Where focus goes when this card's ticket closes.
              data-task-id={task.id}
              className={cn(
                "block w-full rounded-sm text-left outline-none focus-visible:ring-2 focus-visible:ring-ring",
                !isNested && "font-medium",
              )}
            >
              <span className="line-clamp-2">{task.title}</span>
              {isNested && <span className="sr-only"> (subtask)</span>}
              {isContextOnly && <span className="sr-only"> (shown for its subtasks)</span>}
            </button>
            {!isNested && task.parentTaskId && <KanbanSubtaskOfLabel parentTaskId={task.parentTaskId} className="text-xs" />}
            <KanbanTaskFlags task={task} />
            {subtaskProgress && subtaskProgress.totalCount > 0 && (
              <KanbanSubtaskProgress subtaskProgress={subtaskProgress} className="w-40" />
            )}
          </div>
        </td>
        <td className="px-3 py-2 whitespace-nowrap">
          <span className="flex items-center gap-2">
            <span aria-hidden className={cn("size-2 shrink-0 rounded-full", taskColumn?.accentClassName)} />
            {taskColumn?.title}
          </span>
        </td>
        <td className="px-3 py-2 whitespace-nowrap">
          <span className="flex items-center gap-1.5">
            <UserAvatar name={task.ownerName} />
            {task.ownerName}
          </span>
        </td>
        <td className="px-3 py-2">
          <span
            className={cn(
              "rounded px-1.5 py-0.5 text-[10px] font-semibold tracking-wide uppercase",
              KANBAN_PRIORITY_BADGE_CLASS_NAMES[task.priority],
            )}
          >
            {task.priority}
          </span>
        </td>
        <td className="px-3 py-2 whitespace-nowrap text-muted-foreground">
          {task.dueDate ? <RelativeDate date={task.dueDate} /> : EMPTY_CELL_LABEL}
        </td>
        <td className="px-3 py-2 whitespace-nowrap text-muted-foreground">
          {scheduledDate ? (
            <>
              {scheduledDateLabel}: <RelativeDate date={scheduledDate} />
            </>
          ) : (
            EMPTY_CELL_LABEL
          )}
        </td>
        <td className="px-3 py-2 whitespace-nowrap text-muted-foreground">
          {task.estimatedTurnaround ? formatEstimatedTurnaround(task.estimatedTurnaround) : EMPTY_CELL_LABEL}
        </td>
        <td className="max-w-64 px-3 py-2 text-xs text-muted-foreground">
          {task.latestNote ? (
            <span className="line-clamp-2">
              <MentionText
                text={toPlainNoteText(task.latestNote)}
                mentionables={mentionables}
                currentUserName={currentUser.name}
              />
            </span>
          ) : (
            EMPTY_CELL_LABEL
          )}
        </td>
        <td className="sticky right-0 bg-popover px-2 py-1 text-right backdrop-blur-xl">
          <HintTooltip label="More actions" side="left">
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`Actions for ${task.title}`}
              onClick={handleClickActions}
            >
              <MoreHorizontal aria-hidden />
            </Button>
          </HintTooltip>
        </td>
      </ContextMenuTrigger>
      <KanbanTaskContextMenuContent task={task} taskActions={taskActions} />
    </ContextMenu>
  );
}

/** Every visible task as a sortable table, normally in stage order, with subtasks under their parents. */
export default function KanbanTaskList({ tasks, allTasks, hasActiveFilters, taskActions }: KanbanTaskListProps) {
  const [collapsedTaskIds, setCollapsedTaskIds] = useState<string[]>([]);

  const [sort, setSort] = useState<TableSort<KanbanListSortKey>>(null);

  const listGroups = useMemo(
    () => sortKanbanListGroups(buildKanbanListGroups(tasks, allTasks), sort),
    [tasks, allTasks, sort],
  );

  function handleClickSortColumn(sortKey: KanbanListSortKey) {
    setSort((currentSort) => getNextTableSort(currentSort, sortKey));
  }

  function handleToggleSubtasks(taskId: string) {
    setCollapsedTaskIds((taskIds) =>
      taskIds.includes(taskId) ? taskIds.filter((collapsedId) => collapsedId !== taskId) : [...taskIds, taskId],
    );
  }

  if (tasks.length === 0) {
    return (
      <div className="px-4 pb-6 sm:px-6">
        <Empty>No cards yet</Empty>
      </div>
    );
  }

  return (
    <div className="min-h-0 flex-1 px-4 pb-6 sm:px-6">
      <div className="max-h-full overflow-auto rounded-lg border bg-card text-card-foreground">
        <table className="w-full min-w-5xl text-left text-sm">
          <caption className="sr-only">Kanban tasks</caption>
          <thead className="sticky top-0 z-10 bg-popover text-xs text-muted-foreground backdrop-blur-xl">
            <tr>
              {TABLE_COLUMNS.map((column) => (
                <SortableTableHeading
                  key={column.label}
                  column={column}
                  sort={sort}
                  onSort={handleClickSortColumn}
                  // "Ticket" lines up with the numbers, past the accent bar and the arrow.
                  className={column.sortKey === "ticket" ? "pl-10" : undefined}
                />
              ))}
              <th scope="col" className="sticky right-0 bg-popover px-3 py-2">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {listGroups.map((group) => {
              // While filtering, nothing is tucked away: a collapsed parent would hide a match.
              const canCollapse = !hasActiveFilters && group.subtasks.length > 0;
              const isExpanded = !canCollapse || !collapsedTaskIds.includes(group.task.id);
              return (
                <Fragment key={group.task.id}>
                  <KanbanTaskListRow
                    task={group.task}
                    taskActions={taskActions}
                    isContextOnly={group.isContextOnly}
                    expansion={canCollapse ? { isExpanded, onToggle: () => handleToggleSubtasks(group.task.id) } : undefined}
                  />
                  {isExpanded &&
                    group.subtasks.map((subtask) => (
                      <KanbanTaskListRow key={subtask.id} task={subtask} taskActions={taskActions} isNested />
                    ))}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
