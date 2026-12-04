import { arrayMove } from "@dnd-kit/sortable";
import { KANBAN_COLUMNS } from "@/constants/kanban-columns";
import { WORKDAY_TIME_ZONE } from "@/constants/time-zone";
import { sortTableRows } from "@/lib/table-sort";
import type {
  KanbanEstimatedTurnaround,
  KanbanListGroup,
  KanbanStatus,
  KanbanSubtaskProgress,
  KanbanTask,
  KanbanTaskPriority,
  KanbanTasksByStatus,
} from "@/types/kanban";
import type { KanbanListSortKey, TableSort, TableSortValue } from "@/types/table-sort";

const NOT_SET_LABEL = "Not set";
// Ascending shows the most urgent first.
const PRIORITY_SORT_RANKS: Record<KanbanTaskPriority, number> = { high: 0, medium: 1, low: 2 };

const KANBAN_DATE_FORMATTER = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});

export function groupTasksByStatus(tasks: KanbanTask[]): KanbanTasksByStatus {
  const tasksByStatus = Object.fromEntries(
    KANBAN_COLUMNS.map((column) => [column.status, [] as KanbanTask[]]),
  ) as KanbanTasksByStatus;

  for (const task of tasks) {
    tasksByStatus[task.status].push(task);
  }

  return tasksByStatus;
}

function isKanbanStatus(draggableId: string): draggableId is KanbanStatus {
  return KANBAN_COLUMNS.some((column) => column.status === draggableId);
}

/** Resolves a drag id (a column status or a task id) to the column it belongs to. */
export function findStatusOfDraggable(
  tasksByStatus: KanbanTasksByStatus,
  draggableId: string,
): KanbanStatus | undefined {
  if (isKanbanStatus(draggableId)) {
    return draggableId;
  }

  return KANBAN_COLUMNS.find((column) =>
    tasksByStatus[column.status].some((task) => task.id === draggableId),
  )?.status;
}

export function findTaskById(
  tasksByStatus: KanbanTasksByStatus,
  taskId: string,
): KanbanTask | undefined {
  return Object.values(tasksByStatus)
    .flat()
    .find((task) => task.id === taskId);
}

/** A card's subtasks (not archived), in board order. */
export function findSubtasksOf(tasksByStatus: KanbanTasksByStatus, parentTaskId: string): KanbanTask[] {
  return Object.values(tasksByStatus)
    .flat()
    .filter((task) => task.parentTaskId === parentTaskId);
}

/**
 * The list view's rows: each parent in stage order with its matching subtasks under it, whatever
 * stage they are in. A subtask whose parent this person can't see gets a row of its own.
 */
export function buildKanbanListGroups(
  matchingTasks: readonly KanbanTask[],
  allTasks: readonly KanbanTask[],
): KanbanListGroup[] {
  const matchingTaskIds = new Set(matchingTasks.map((task) => task.id));
  const allTaskIds = new Set(allTasks.map((task) => task.id));
  const subtasksByParentId = new Map<string, KanbanTask[]>();
  for (const task of matchingTasks) {
    if (task.parentTaskId && allTaskIds.has(task.parentTaskId)) {
      subtasksByParentId.set(task.parentTaskId, [...(subtasksByParentId.get(task.parentTaskId) ?? []), task]);
    }
  }
  return allTasks
    .filter((task) => !task.parentTaskId || !allTaskIds.has(task.parentTaskId))
    .map((task) => ({
      task,
      isContextOnly: !matchingTaskIds.has(task.id),
      subtasks: subtasksByParentId.get(task.id) ?? [],
    }))
    .filter((group) => !group.isContextOnly || group.subtasks.length > 0);
}

/** What a card sorts by in a list view column. */
export function getKanbanListSortValue(task: KanbanTask, sortKey: KanbanListSortKey): TableSortValue {
  switch (sortKey) {
    case "ticket":
      return task.ticketLabel;
    case "task":
      return task.title;
    case "stage":
      return KANBAN_COLUMNS.findIndex((column) => column.status === task.status);
    case "owner":
      return task.ownerName;
    case "priority":
      return PRIORITY_SORT_RANKS[task.priority];
    case "due":
      return task.dueDate;
    case "follow-up":
      return task.followUpDate ?? task.revisitDate ?? null;
    case "turnaround":
      return task.estimatedTurnaround
        ? task.estimatedTurnaround.amount * (task.estimatedTurnaround.unit === "days" ? 24 : 1)
        : null;
  }
}

/** Parents sorted among themselves, and each parent's subtasks the same way beneath it. */
export function sortKanbanListGroups(
  listGroups: readonly KanbanListGroup[],
  sort: TableSort<KanbanListSortKey>,
): KanbanListGroup[] {
  return sortTableRows(listGroups, sort, (group, sortKey) => getKanbanListSortValue(group.task, sortKey)).map(
    (group) => ({ ...group, subtasks: sortTableRows(group.subtasks, sort, getKanbanListSortValue) }),
  );
}

/** How many of a card's subtasks are Done, for its progress (Epic 5). */
export function getSubtaskProgress(subtasks: readonly KanbanTask[]): KanbanSubtaskProgress {
  return {
    doneCount: subtasks.filter((subtask) => subtask.status === "done").length,
    totalCount: subtasks.length,
  };
}

export function moveTaskToStatus(
  tasksByStatus: KanbanTasksByStatus,
  taskId: string,
  targetStatus: KanbanStatus,
  targetIndex: number,
): KanbanTasksByStatus {
  const sourceStatus = findStatusOfDraggable(tasksByStatus, taskId);
  const movingTask = sourceStatus
    ? tasksByStatus[sourceStatus].find((task) => task.id === taskId)
    : undefined;

  if (!sourceStatus || !movingTask || sourceStatus === targetStatus) {
    return tasksByStatus;
  }

  const targetTasks = [...tasksByStatus[targetStatus]];
  targetTasks.splice(targetIndex, 0, { ...movingTask, status: targetStatus });

  return {
    ...tasksByStatus,
    [sourceStatus]: tasksByStatus[sourceStatus].filter((task) => task.id !== taskId),
    [targetStatus]: targetTasks,
  };
}

export function reorderTaskWithinStatus(
  tasksByStatus: KanbanTasksByStatus,
  status: KanbanStatus,
  activeTaskId: string,
  overTaskId: string,
): KanbanTasksByStatus {
  const columnTasks = tasksByStatus[status];
  const activeIndex = columnTasks.findIndex((task) => task.id === activeTaskId);
  const overIndex = columnTasks.findIndex((task) => task.id === overTaskId);

  if (activeIndex < 0 || overIndex < 0 || activeIndex === overIndex) {
    return tasksByStatus;
  }

  return {
    ...tasksByStatus,
    [status]: arrayMove(columnTasks, activeIndex, overIndex),
  };
}

export function getColumnTitle(status: KanbanStatus): string {
  return KANBAN_COLUMNS.find((column) => column.status === status)?.title ?? status;
}

/** Formats a date-only ISO string (YYYY-MM-DD) without shifting it across time zones. */
export function formatKanbanDate(isoDate: string | null): string {
  if (!isoDate) {
    return NOT_SET_LABEL;
  }
  return KANBAN_DATE_FORMATTER.format(new Date(`${isoDate}T00:00:00Z`));
}

export function updateTaskById(
  tasksByStatus: KanbanTasksByStatus,
  taskId: string,
  changes: Partial<Omit<KanbanTask, "id" | "status">>,
): KanbanTasksByStatus {
  const status = findStatusOfDraggable(tasksByStatus, taskId);

  if (!status) {
    return tasksByStatus;
  }

  return {
    ...tasksByStatus,
    [status]: tasksByStatus[status].map((task) =>
      task.id === taskId ? { ...task, ...changes } : task,
    ),
  };
}

export function removeTaskById(
  tasksByStatus: KanbanTasksByStatus,
  taskId: string,
): KanbanTasksByStatus {
  const status = findStatusOfDraggable(tasksByStatus, taskId);

  if (!status) {
    return tasksByStatus;
  }

  return {
    ...tasksByStatus,
    [status]: tasksByStatus[status].filter((task) => task.id !== taskId),
  };
}

export function formatEstimatedTurnaround(estimatedTurnaround: KanbanEstimatedTurnaround | null): string {
  if (!estimatedTurnaround) {
    return NOT_SET_LABEL;
  }
  const { amount, unit } = estimatedTurnaround;
  const unitLabel = unit === "hours" ? "hour" : "day";
  return `${amount} ${unitLabel}${amount === 1 ? "" : "s"}`;
}

/** A positive turnaround amount from text input, or null if it is empty or invalid. */
export function parseTurnaroundAmount(amountInput: string): number | null {
  const turnaroundAmount = Number(amountInput);
  return amountInput.trim() && Number.isFinite(turnaroundAmount) && turnaroundAmount > 0
    ? turnaroundAmount
    : null;
}

const WORKDAY_ISO_DATE_FORMATTER = new Intl.DateTimeFormat("en-CA", {
  timeZone: WORKDAY_TIME_ZONE,
});

/** Today as YYYY-MM-DD in the workday time zone (US Central), for due dates and date inputs. */
export function getTodayIsoDate(): string {
  return WORKDAY_ISO_DATE_FORMATTER.format(new Date());
}

/** The workday (YYYY-MM-DD, US Central) a timestamp falls on. */
export function getWorkdayIsoDate(isoTimestamp: string): string {
  return WORKDAY_ISO_DATE_FORMATTER.format(new Date(isoTimestamp));
}
