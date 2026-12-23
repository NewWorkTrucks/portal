"use client";

import { CalendarClock, CalendarDays, Eye, MessageSquareText, Paperclip, Repeat, Repeat2, Timer } from "lucide-react";
import { useKanbanBoard } from "@/components/kanban/kanban-board-provider";
import { Kbd } from "@/components/ui/kbd";
import { formatActualDate } from "@/lib/relative-date";
import { formatEstimatedTurnaround } from "@/lib/kanban";
import { describeRecurrence } from "@/lib/kanban-recurrence";
import { toPlainNoteText } from "@/lib/rich-note";
import type { KanbanCardPreviewProps } from "@/types/kanban";

/** The details a calm card leaves out. Read-only, so there's nothing to reach for before it closes. */
export default function KanbanCardPreview({ task, businessName }: KanbanCardPreviewProps) {
  const { getTaskPermissions } = useKanbanBoard();

  const scheduledDate = task.followUpDate ?? task.revisitDate;
  const details = [
    { Icon: CalendarDays, text: task.dueDate && `Due ${formatActualDate(task.dueDate)}` },
    {
      Icon: CalendarClock,
      text: scheduledDate && `${task.followUpDate ? "Follow up" : "Revisit"} ${formatActualDate(scheduledDate)}`,
    },
    {
      Icon: Timer,
      text: task.estimatedTurnaround && `Turnaround: ${formatEstimatedTurnaround(task.estimatedTurnaround)}`,
    },
    {
      Icon: Repeat2,
      text: task.recurrence && `Repeats ${describeRecurrence(task.recurrence.rule, task.recurrence.time)} (US Central)`,
    },
    { Icon: Eye, text: task.status === "needs-review" && task.reviewerName && `Reviewer: ${task.reviewerName}` },
    { Icon: Repeat, text: task.deferralCount > 0 && `Deferred ${task.deferralCount}×` },
    {
      Icon: Paperclip,
      text: task.attachments.length > 0 && `${task.attachments.length} ${task.attachments.length === 1 ? "file" : "files"}`,
    },
  ].filter((detail) => Boolean(detail.text));

  return (
    <div className="flex flex-col gap-3">
      <div>
        <p className="text-sm font-medium break-words">{task.title}</p>
        {businessName && <p className="text-muted-foreground">{businessName}</p>}
      </div>
      {task.description && <p className="line-clamp-6 break-words text-muted-foreground">{toPlainNoteText(task.description)}</p>}
      {task.latestNote && task.latestNote !== task.revisionNotes && (
        <p className="flex gap-1.5 rounded-md bg-muted px-2 py-1.5">
          <MessageSquareText aria-hidden className="mt-0.5 size-3 shrink-0" />
          <span className="line-clamp-4 min-w-0 break-words">{toPlainNoteText(task.latestNote)}</span>
        </p>
      )}
      {details.length > 0 && (
        <ul className="flex flex-col gap-1 text-muted-foreground">
          {details.map((detail) => (
            <li key={String(detail.text)} className="flex items-start gap-1.5">
              <detail.Icon aria-hidden className="mt-0.5 size-3 shrink-0" />
              {detail.text}
            </li>
          ))}
        </ul>
      )}
      <p className="flex items-center gap-3 border-t pt-2 text-muted-foreground">
        <span className="flex items-center gap-1.5">
          Open <Kbd>Enter</Kbd>
        </span>
        {getTaskPermissions(task).canMove && (
          <span className="flex items-center gap-1.5">
            Move <Kbd>Space</Kbd>
          </span>
        )}
      </p>
    </div>
  );
}
