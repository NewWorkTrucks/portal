"use client";

import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import { cn } from "@/lib/utils";
import type { SortableTableHeadingProps } from "@/types/table-sort";

/** A column heading that sorts its table, or plain text when the column can't be sorted. */
export default function SortableTableHeading<SortKey extends string>({
  column,
  sort,
  onSort,
  className,
}: SortableTableHeadingProps<SortKey>) {
  const { label, sortKey } = column;
  const activeDirection = sortKey && sort?.key === sortKey ? sort.direction : undefined;
  const SortIcon = activeDirection === "ascending" ? ArrowUp : activeDirection === "descending" ? ArrowDown : ArrowUpDown;

  return (
    <th scope="col" aria-sort={activeDirection} className={cn("px-3 py-2 font-medium whitespace-nowrap", className)}>
      {sortKey ? (
        <button
          type="button"
          onClick={() => onSort(sortKey)}
          className={cn(
            "group relative flex cursor-pointer items-center rounded-sm font-medium outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring",
            activeDirection && "text-foreground",
          )}
        >
          {label}
          {/* Sits in the cell's padding, so it adds no width. Hidden until sorted, hovered or focused. */}
          <SortIcon
            aria-hidden
            className={cn(
              "absolute left-full size-3",
              !activeDirection && "opacity-0 group-hover:opacity-60 group-focus-visible:opacity-60",
            )}
          />
        </button>
      ) : (
        label
      )}
    </th>
  );
}
