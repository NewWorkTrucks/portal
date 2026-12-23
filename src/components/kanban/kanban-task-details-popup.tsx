"use client";

import KanbanTaskDetailsBody from "@/components/kanban/kanban-task-details-body";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import type { KanbanTaskDetailsViewProps } from "@/types/kanban-task-details";

/** A large pop-up over the board. It closes with X or Esc; a click outside does nothing. */
export default function KanbanTaskDetailsPopup({ isOpen, onOpenChange, ...bodyProps }: KanbanTaskDetailsViewProps) {
  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange} disablePointerDismissal>
      <DialogContent
        overlayClassName="bg-black/65"
        className="flex max-h-[90dvh] flex-col gap-0 overflow-hidden p-0 sm:max-w-5xl"
      >
        {/* The content scrolls inside, so the X stays in place. isolate keeps the sticky header under the X. */}
        <div className="isolate min-h-0 overflow-y-auto overscroll-contain">
          <KanbanTaskDetailsBody {...bodyProps} isTwoColumn />
        </div>
      </DialogContent>
    </Dialog>
  );
}
