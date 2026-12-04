import type { TableSort, TableSortValue } from "@/types/table-sort";

// Numeric, so NWT-2 comes before NWT-11.
const SORT_COLLATOR = new Intl.Collator("en-US", { numeric: true, sensitivity: "base" });

/** Clicking a heading sorts it, then reverses it, then returns to the table's normal order. */
export function getNextTableSort<SortKey extends string>(
  currentSort: TableSort<SortKey>,
  clickedKey: SortKey,
): TableSort<SortKey> {
  if (currentSort?.key !== clickedKey) {
    return { key: clickedKey, direction: "ascending" };
  }
  return currentSort.direction === "ascending" ? { key: clickedKey, direction: "descending" } : null;
}

/** A sorted copy of the rows. Rows that tie keep their normal order. */
export function sortTableRows<Row, SortKey extends string>(
  rows: readonly Row[],
  sort: TableSort<SortKey>,
  getSortValue: (row: Row, sortKey: SortKey) => TableSortValue,
): Row[] {
  if (!sort) {
    return [...rows];
  }
  const directionSign = sort.direction === "ascending" ? 1 : -1;
  return [...rows].sort((firstRow, secondRow) => {
    const firstValue = getSortValue(firstRow, sort.key);
    const secondValue = getSortValue(secondRow, sort.key);
    if (firstValue === null || secondValue === null) {
      return Number(firstValue === null) - Number(secondValue === null);
    }
    const comparison =
      typeof firstValue === "number" && typeof secondValue === "number"
        ? firstValue - secondValue
        : SORT_COLLATOR.compare(String(firstValue), String(secondValue));
    return comparison * directionSign;
  });
}
