import { ListTree } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import type { KanbanSubtaskProgressProps } from "@/types/kanban-parent-reporting";

/** "2 of 3 subtasks done" with a bar, on a parent card and its details (Epic 5). */
export default function KanbanSubtaskProgress({ subtaskProgress, className }: KanbanSubtaskProgressProps) {
  const { doneCount, totalCount } = subtaskProgress;
  const progressLabel = `${doneCount} of ${totalCount} subtasks done`;

  return (
    <div className={cn("flex items-center gap-2 text-xs text-muted-foreground", className)}>
      <ListTree aria-hidden className="size-3 shrink-0" />
      <span className="shrink-0 tabular-nums">
        {doneCount}/{totalCount}
        <span className="sr-only"> subtasks done</span>
      </span>
      <Progress
        value={doneCount}
        max={totalCount}
        aria-label={progressLabel}
        getAriaValueText={() => progressLabel}
        className="min-w-8 flex-1"
        indicatorClassName={cn(doneCount === totalCount && "bg-emerald-500")}
      />
    </div>
  );
}
