import { ChevronRight } from "lucide-react";
import type { KanbanTaskBreadcrumbsProps } from "@/types/kanban-task-details";

/** Where a subtask sits: its parent, which opens on click, then itself. Kept to one line. */
export default function KanbanTaskBreadcrumbs({ task, parentTask, onOpenTask }: KanbanTaskBreadcrumbsProps) {
  return (
    <nav aria-label="Breadcrumb" className="min-w-0 text-xs">
      <ol className="flex min-w-0 items-center gap-1">
        <li className="min-w-0">
          <button
            type="button"
            onClick={() => onOpenTask(parentTask)}
            title={parentTask.title}
            className="flex max-w-full min-w-0 items-center gap-1.5 rounded text-muted-foreground hover:text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-ring"
          >
            <span className="shrink-0 font-mono font-medium">{parentTask.ticketLabel}</span>
            <span className="truncate">{parentTask.title}</span>
          </button>
        </li>
        <li aria-hidden className="shrink-0 text-muted-foreground">
          <ChevronRight className="size-3.5" />
        </li>
        <li aria-current="page" title={task.title} className="flex min-w-0 items-center gap-1.5">
          <span className="shrink-0 font-mono font-medium">{task.ticketLabel}</span>
          <span className="truncate">{task.title}</span>
        </li>
      </ol>
    </nav>
  );
}
