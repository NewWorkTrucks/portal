"use client";

import { ChevronDown, ChevronRight } from "lucide-react";
import { type MouseEvent, useMemo, useState } from "react";
import RelativeDate from "@/components/relative-date";
import { useCurrentUser } from "@/components/current-user-provider";
import { useKanbanBoard } from "@/components/kanban/kanban-board-provider";
import KanbanSubtaskOfLabel from "@/components/kanban/kanban-subtask-of-label";
import KanbanSubtaskProgress from "@/components/kanban/kanban-subtask-progress";
import KanbanTaskContextMenuContent from "@/components/kanban/kanban-task-context-menu-content";
import KanbanTaskFlags from "@/components/kanban/kanban-task-flags";
import {
  KanbanListActionsButton,
  KanbanListOwner,
  KanbanListPriority,
  KanbanListStage,
} from "@/components/kanban/kanban-task-list-cells";
import KanbanTaskListSubtasks from "@/components/kanban/kanban-task-list-subtasks";
import MentionText from "@/components/mention-text";
import { Button } from "@/components/ui/button";
import { Empty } from "@/components/ui/empty";
import { ContextMenu, ContextMenuTrigger } from "@/components/ui/context-menu";
import {
  buildKanbanListGroups,
  findSubtasksOf,
  formatEstimatedTurnaround,
  getSubtaskProgress,
} from "@/lib/kanban";
import { toPlainNoteText } from "@/lib/rich-note";
import { cn } from "@/lib/utils";
import type { KanbanTaskListProps, KanbanTaskListRowProps } from "@/types/kanban";

const EMPTY_CELL_LABEL = "None";
const TABLE_HEADINGS = ["Ticket", "Task", "Stage", "Owner", "Priority", "Due", "Follow-up", "Turnaround", "Latest note"];

function KanbanTaskListRow({ task, taskActions, isContextOnly = false, expansion }: KanbanTaskListRowProps) {
  const { mentionables, tasksByStatus } = useKanbanBoard();
  const { currentUser } = useCurrentUser();

  const scheduledDate = task.followUpDate ?? task.revisitDate;
  const scheduledDateLabel = task.followUpDate ? "Follow up" : "Revisit";

  const subtaskProgress = task.parentTaskId ? null : getSubtaskProgress(findSubtasksOf(tasksByStatus, task.id));

  function handleClickToggleSubtasks(event: MouseEvent<HTMLButtonElement>) {
    event.stopPropagation();
    expansion?.onToggle();
  }

  return (
    <ContextMenu>
      <ContextMenuTrigger
        render={<tr />}
        // Faded cell by cell: fading the row would let the fixed actions column show through.
        className={cn("cursor-pointer transition-colors hover:bg-muted/50", isContextOnly && "[&>td>*]:opacity-60")}
        onClick={() => taskActions.onOpenDetails(task)}
      >
        <td className="px-3 py-2 text-xs font-medium whitespace-nowrap text-muted-foreground tabular-nums">
          <span>{task.ticketLabel}</span>
        </td>
        <td className="max-w-80 min-w-64 px-3 py-2">
          <div className="flex items-start gap-1.5">
            {expansion ? (
              <Button
                variant="ghost"
                size="icon-xs"
                className="shrink-0"
                aria-expanded={expansion.isExpanded}
                aria-label={`${expansion.isExpanded ? "Hide" : "Show"} subtasks of ${task.title}`}
                onClick={handleClickToggleSubtasks}
              >
                {expansion.isExpanded ? <ChevronDown aria-hidden /> : <ChevronRight aria-hidden />}
              </Button>
            ) : (
              // Keeps titles lined up with rows that have the arrow.
              <span aria-hidden className="size-6 shrink-0" />
            )}
            <div className="flex min-w-0 flex-1 flex-col items-start gap-1">
              {/* The row handles the click, so keyboard users get the same action from this button. */}
              <button type="button" className="block w-full rounded-sm text-left font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring">
                <span className="line-clamp-2">{task.title}</span>
                {isContextOnly && <span className="sr-only"> (shown for its subtasks)</span>}
              </button>
              {task.parentTaskId && <KanbanSubtaskOfLabel parentTaskId={task.parentTaskId} className="text-xs" />}
              <KanbanTaskFlags task={task} />
              {subtaskProgress && subtaskProgress.totalCount > 0 && (
                <KanbanSubtaskProgress subtaskProgress={subtaskProgress} className="w-40" />
              )}
            </div>
          </div>
        </td>
        <td className="px-3 py-2 whitespace-nowrap">
          <KanbanListStage task={task} />
        </td>
        <td className="px-3 py-2 whitespace-nowrap">
          <KanbanListOwner task={task} />
        </td>
        <td className="px-3 py-2">
          <KanbanListPriority task={task} />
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
          <KanbanListActionsButton task={task} taskActions={taskActions} />
        </td>
      </ContextMenuTrigger>
      <KanbanTaskContextMenuContent task={task} taskActions={taskActions} />
    </ContextMenu>
  );
}

/** Every visible task as a table, in stage order with subtasks under their parents. */
export default function KanbanTaskList({ tasks, allTasks, hasActiveFilters, taskActions }: KanbanTaskListProps) {
  const [collapsedTaskIds, setCollapsedTaskIds] = useState<string[]>([]);

  const listGroups = useMemo(() => buildKanbanListGroups(tasks, allTasks), [tasks, allTasks]);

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
              {TABLE_HEADINGS.map((tableHeading) => (
                <th key={tableHeading} scope="col" className="px-3 py-2 font-medium whitespace-nowrap">
                  {tableHeading}
                </th>
              ))}
              <th scope="col" className="sticky right-0 bg-popover px-3 py-2">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          {listGroups.map((group) => {
            // While filtering, nothing is tucked away: a collapsed parent would hide a match.
            const canCollapse = !hasActiveFilters && group.subtasks.length > 0;
            const isExpanded = !canCollapse || !collapsedTaskIds.includes(group.task.id);
            return (
              // One body per group, so the divider falls between groups and not above a subtask box.
              <tbody key={group.task.id} className="border-t">
                <KanbanTaskListRow
                  task={group.task}
                  taskActions={taskActions}
                  isContextOnly={group.isContextOnly}
                  expansion={canCollapse ? { isExpanded, onToggle: () => handleToggleSubtasks(group.task.id) } : undefined}
                />
                {isExpanded && group.subtasks.length > 0 && (
                  <KanbanTaskListSubtasks
                    parentTask={group.task}
                    subtasks={group.subtasks}
                    columnSpan={TABLE_HEADINGS.length}
                    taskActions={taskActions}
                  />
                )}
              </tbody>
            );
          })}
        </table>
      </div>
    </div>
  );
}
