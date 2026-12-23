import { KANBAN_COLUMNS } from "@/constants/kanban-columns";
import { EMPTY_KANBAN_TASK_FILTERS, KANBAN_DUE_DATE_FILTER_OPTIONS } from "@/constants/kanban-filters";
import { KANBAN_TASK_PRIORITY_OPTIONS } from "@/constants/kanban-task-priorities";
import { getTodayIsoDate } from "@/lib/kanban";
import { toPlainNoteText } from "@/lib/rich-note";
import type { KanbanTask, KanbanTasksByStatus } from "@/types/kanban";
import type { KanbanDueDateFilter, KanbanTaskFilters } from "@/types/kanban-filters";

function addDaysToIsoDate(isoDate: string, days: number): string {
  const date = new Date(`${isoDate}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function matchesDueDateFilter(task: KanbanTask, dueDateFilter: KanbanDueDateFilter, todayIsoDate: string) {
  if (dueDateFilter === "any") {
    return true;
  }
  // A card without a due date isn't overdue or due soon.
  if (!task.dueDate) {
    return false;
  }
  switch (dueDateFilter) {
    case "overdue":
      // Finished work isn't overdue.
      return task.status !== "done" && task.dueDate < todayIsoDate;
    case "due-today":
      return task.dueDate === todayIsoDate;
    case "due-next-7-days":
      return task.dueDate >= todayIsoDate && task.dueDate <= addDaysToIsoDate(todayIsoDate, 7);
  }
}

export function matchesKanbanTaskFilters(
  task: KanbanTask,
  filters: KanbanTaskFilters,
  todayIsoDate: string,
): boolean {
  const normalizedSearchText = filters.searchText.trim().toLowerCase();
  const matchesSearchText =
    !normalizedSearchText ||
    // The ticket number too, so "NWT-12" finds that card.
    [task.ticketLabel, task.title, toPlainNoteText(task.description), task.latestNote].some((text) =>
      text.toLowerCase().includes(normalizedSearchText),
    );

  return (
    matchesSearchText &&
    (filters.ownerNames.length === 0 || filters.ownerNames.includes(task.ownerName)) &&
    (filters.statuses.length === 0 || filters.statuses.includes(task.status)) &&
    (filters.priorities.length === 0 || filters.priorities.includes(task.priority)) &&
    matchesDueDateFilter(task, filters.dueDate, todayIsoDate)
  );
}

/**
 * The board's cards that match the filters, still grouped by column.
 * TODO: Filter on the server once cards come from the backend (E1-6: under 2 s for 5,000 cards).
 */
export function filterKanbanTasksByStatus(
  tasksByStatus: KanbanTasksByStatus,
  filters: KanbanTaskFilters,
): KanbanTasksByStatus {
  // Only read the clock when a due-date filter needs it: the board is prerendered, and
  // cacheComponents forbids `new Date()` during prerender. The default filter is "any".
  const todayIsoDate = filters.dueDate === "any" ? "" : getTodayIsoDate();

  return Object.fromEntries(
    Object.entries(tasksByStatus).map(([status, tasks]) => [
      status,
      tasks.filter((task) => matchesKanbanTaskFilters(task, filters, todayIsoDate)),
    ]),
  ) as KanbanTasksByStatus;
}

export function countActiveKanbanTaskFilters(filters: KanbanTaskFilters): number {
  return [
    filters.searchText.trim() !== "",
    filters.ownerNames.length > 0,
    filters.statuses.length > 0,
    filters.priorities.length > 0,
    filters.dueDate !== "any",
  ].filter(Boolean).length;
}

export function toggleListValue<ListValue>(list: ListValue[], value: ListValue): ListValue[] {
  return list.includes(value) ? list.filter((listValue) => listValue !== value) : [...list, value];
}

function readStringList<Value extends string>(rawValue: unknown, allowedValues?: readonly Value[]): Value[] {
  if (!Array.isArray(rawValue)) {
    return [];
  }
  return rawValue.filter(
    (listValue): listValue is Value =>
      typeof listValue === "string" && (!allowedValues || allowedValues.includes(listValue as Value)),
  );
}

/**
 * Reads filters saved in the database back into board filters. Anything missing or no longer valid,
 * such as a stage that was renamed, falls back to "any", so an old saved view still opens.
 */
export function readKanbanTaskFilters(rawFilters: unknown): KanbanTaskFilters {
  if (typeof rawFilters !== "object" || rawFilters === null || Array.isArray(rawFilters)) {
    return EMPTY_KANBAN_TASK_FILTERS;
  }
  const savedFilters = rawFilters as Record<string, unknown>;
  const dueDate = KANBAN_DUE_DATE_FILTER_OPTIONS.find((option) => option.value === savedFilters.dueDate)?.value;
  return {
    searchText: typeof savedFilters.searchText === "string" ? savedFilters.searchText : "",
    ownerNames: readStringList(savedFilters.ownerNames),
    statuses: readStringList(savedFilters.statuses, KANBAN_COLUMNS.map((column) => column.status)),
    priorities: readStringList(savedFilters.priorities, KANBAN_TASK_PRIORITY_OPTIONS.map((option) => option.value)),
    dueDate: dueDate ?? "any",
  };
}

/** Whether two sets of filters show the same cards, ignoring the order of choices and spaces around the search. */
export function areKanbanTaskFiltersEqual(firstFilters: KanbanTaskFilters, secondFilters: KanbanTaskFilters): boolean {
  function sameChoices(firstList: string[], secondList: string[]) {
    return firstList.length === secondList.length && firstList.every((listValue) => secondList.includes(listValue));
  }
  return (
    firstFilters.searchText.trim() === secondFilters.searchText.trim() &&
    sameChoices(firstFilters.ownerNames, secondFilters.ownerNames) &&
    sameChoices(firstFilters.statuses, secondFilters.statuses) &&
    sameChoices(firstFilters.priorities, secondFilters.priorities) &&
    firstFilters.dueDate === secondFilters.dueDate
  );
}

/** The filters in plain words, e.g. "Owner: Sam · Priority: High · Overdue". Empty when nothing is filtered. */
export function describeKanbanTaskFilters(filters: KanbanTaskFilters): string {
  const filterParts: string[] = [];
  const trimmedSearchText = filters.searchText.trim();
  if (trimmedSearchText) {
    filterParts.push(`Search: "${trimmedSearchText}"`);
  }
  if (filters.ownerNames.length > 0) {
    filterParts.push(`Owner: ${filters.ownerNames.join(", ")}`);
  }
  if (filters.statuses.length > 0) {
    const stageTitles = KANBAN_COLUMNS.filter((column) => filters.statuses.includes(column.status)).map(
      (column) => column.title,
    );
    filterParts.push(`Stage: ${stageTitles.join(", ")}`);
  }
  if (filters.priorities.length > 0) {
    const priorityLabels = KANBAN_TASK_PRIORITY_OPTIONS.filter((option) =>
      filters.priorities.includes(option.value),
    ).map((option) => option.label);
    filterParts.push(`Priority: ${priorityLabels.join(", ")}`);
  }
  if (filters.dueDate !== "any") {
    const dueDateOption = KANBAN_DUE_DATE_FILTER_OPTIONS.find((option) => option.value === filters.dueDate);
    filterParts.push(dueDateOption?.label ?? filters.dueDate);
  }
  return filterParts.join(" · ");
}
