export type TableSortDirection = "ascending" | "descending";

/** The column a table is sorted by; null keeps the table's normal order. */
export type TableSort<SortKey extends string> = { key: SortKey; direction: TableSortDirection } | null;

/** What a row sorts by in one column; null (nothing set) goes last in either direction. */
export type TableSortValue = string | number | null;

export type TableColumn<SortKey extends string> = {
  label: string;
  /** Left out for columns that can't be sorted. */
  sortKey?: SortKey;
};

export type SortableTableHeadingProps<SortKey extends string> = {
  column: TableColumn<SortKey>;
  sort: TableSort<SortKey>;
  onSort: (sortKey: SortKey) => void;
  className?: string;
};

export type KanbanListSortKey =
  | "ticket"
  | "task"
  | "stage"
  | "owner"
  | "priority"
  | "due"
  | "follow-up"
  | "turnaround";

export type KanbanAuditLogSortKey = "when" | "who" | "action" | "card";
